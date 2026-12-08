<?php

namespace App\Services\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

/**
 * Upload canônico compartilhado com o Mobile:
 * Cloudinary (preset assinado) + metadados em hub.arquivos.
 */
class CloudinaryMediaService
{
    public const MAX_BYTES = 8 * 1024 * 1024;

    /** @var list<string> */
    public const ALLOWED_MIME = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
        'application/pdf',
    ];

    public function enabled(): bool
    {
        $cfg = config('services.cloudinary');

        return filled($cfg['cloud_name'] ?? null)
            && filled($cfg['api_key'] ?? null)
            && filled($cfg['api_secret'] ?? null)
            && filled($cfg['upload_preset'] ?? null);
    }

    /**
     * @return array{
     *   secure_url: string,
     *   public_id: string,
     *   bytes: int,
     *   format: string,
     *   resource_type: string,
     *   arquivo_id: string|null
     * }
     */
    public function upload(
        UploadedFile|string $fileOrContents,
        string $purpose,
        string $targetId,
        ?string $ownerId = null,
        ?string $originalName = null,
        ?string $mimeType = null,
        ?string $relationshipType = null,
    ): array {
        if (! $this->enabled()) {
            throw new RuntimeException(
                'Cloudinary não configurado. Defina CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET e CLOUDINARY_SIGNED_UPLOAD_PRESET.'
            );
        }

        if ($fileOrContents instanceof UploadedFile) {
            $bytes = (int) ($fileOrContents->getSize() ?: 0);
            $mime = $mimeType ?: ($fileOrContents->getMimeType() ?: 'application/octet-stream');
            $name = $originalName ?: $fileOrContents->getClientOriginalName();
            $path = $fileOrContents->getRealPath();
            if ($path === false || $bytes <= 0) {
                throw ValidationException::withMessages(['file' => 'Arquivo inválido ou vazio.']);
            }
            $contents = file_get_contents($path);
        } else {
            $contents = $fileOrContents;
            $bytes = strlen($contents);
            $mime = $mimeType ?: 'application/octet-stream';
            $name = $originalName ?: 'upload.bin';
        }

        if ($bytes <= 0 || $bytes > self::MAX_BYTES) {
            throw ValidationException::withMessages([
                'file' => 'Arquivo excede o limite de 8 MB ou está vazio.',
            ]);
        }

        $owner = $ownerId ?: (string) Str::uuid();
        $resourceType = str_starts_with($mime, 'image/') ? 'image' : 'raw';
        $extension = pathinfo($name, PATHINFO_EXTENSION) ?: ($resourceType === 'image' ? 'jpg' : 'bin');
        $nonce = (string) Str::uuid();
        $timestamp = time();

        // Contrato idêntico ao Mobile / Edge cloudinary-sign-upload (SHA-256).
        $params = [
            'allowed_formats' => 'jpg,jpeg,png,webp,heic',
            'context' => "owner_id={$owner}|purpose={$purpose}|target_id={$targetId}",
            'overwrite' => 'false',
            'public_id' => sprintf('senai-hub/%s/%s/%s', $owner, $purpose, $nonce),
            'return_delete_token' => 'true',
            'timestamp' => (string) $timestamp,
            'upload_preset' => (string) config('services.cloudinary.upload_preset'),
        ];

        if ($resourceType !== 'image') {
            unset($params['allowed_formats'], $params['return_delete_token']);
        }

        $signature = $this->sign($params);
        $endpoint = sprintf(
            'https://api.cloudinary.com/v1_1/%s/%s/upload',
            rawurlencode((string) config('services.cloudinary.cloud_name')),
            $resourceType
        );

        $request = Http::asMultipart()
            ->timeout(60)
            ->attach('file', $contents, $name);

        foreach ($params as $key => $value) {
            $request = $request->attach($key, $value);
        }

        $response = $request
            ->attach('api_key', (string) config('services.cloudinary.api_key'))
            ->attach('signature', $signature)
            ->post($endpoint);

        if (! $response->successful()) {
            $message = $response->json('error.message') ?: $response->body();
            throw new RuntimeException('Cloudinary recusou o upload: '.$message);
        }

        $payload = $response->json();
        $secureUrl = (string) ($payload['secure_url'] ?? '');
        $returnedPublicId = (string) ($payload['public_id'] ?? '');
        $returnedBytes = (int) ($payload['bytes'] ?? 0);

        if ($secureUrl === '' || $returnedPublicId === '' || $returnedBytes <= 0) {
            throw new RuntimeException('Cloudinary retornou metadados incompletos.');
        }

        $arquivoId = $this->insertArquivo([
            'url_segura' => $secureUrl,
            'public_id' => $returnedPublicId,
            'tipo_arquivo' => $purpose,
            'tamanho_bytes' => $returnedBytes,
            'enviado_por' => $owner,
            'relacionamento_tipo' => $relationshipType,
            'relacionamento_id' => $targetId,
        ]);

        return [
            'secure_url' => $secureUrl,
            'public_id' => $returnedPublicId,
            'bytes' => $returnedBytes,
            'format' => (string) ($payload['format'] ?? $extension),
            'resource_type' => (string) ($payload['resource_type'] ?? $resourceType),
            'arquivo_id' => $arquivoId,
        ];
    }

    public function destroy(string $publicId, string $resourceType = 'image'): bool
    {
        if (! $this->enabled() || $publicId === '') {
            return false;
        }

        $timestamp = time();
        $params = [
            'public_id' => $publicId,
            'timestamp' => (string) $timestamp,
        ];
        $signature = $this->sign($params);
        $endpoint = sprintf(
            'https://api.cloudinary.com/v1_1/%s/%s/destroy',
            rawurlencode((string) config('services.cloudinary.cloud_name')),
            $resourceType
        );

        $response = Http::asForm()->timeout(30)->post($endpoint, [
            ...$params,
            'api_key' => config('services.cloudinary.api_key'),
            'signature' => $signature,
        ]);

        return $response->successful();
    }

    /**
     * @param  array<string, mixed>  $row
     */
    public function insertArquivo(array $row): ?string
    {
        if (! $this->hubArquivosAvailable()) {
            return null;
        }

        $id = (string) Str::uuid();
        $payload = array_filter([
            'id' => $id,
            'url_segura' => $row['url_segura'] ?? null,
            'public_id' => $row['public_id'] ?? null,
            'tipo_arquivo' => $row['tipo_arquivo'] ?? null,
            'tamanho_bytes' => $row['tamanho_bytes'] ?? null,
            'enviado_por' => $row['enviado_por'] ?? null,
            'relacionamento_tipo' => $row['relacionamento_tipo'] ?? null,
            'relacionamento_id' => $row['relacionamento_id'] ?? null,
        ], static fn ($value) => $value !== null && $value !== '');

        DB::table('hub.arquivos')->insert($payload);

        return $id;
    }

    public function linkChamadoAnexo(string $chamadoId, string $arquivoId, string $tipo, string $url): void
    {
        if (! $this->tableExists('grid', 'anexos_chamado')) {
            return;
        }

        DB::table('grid.anexos_chamado')->insert([
            'id' => (string) Str::uuid(),
            'chamado_id' => $chamadoId,
            'arquivo_id' => $arquivoId,
            'tipo' => $tipo,
            'url' => $url,
            'criado_em' => now(),
            'created_at' => now(),
        ]);
    }

    public function deleteArquivo(?string $arquivoId, ?string $publicId = null, string $resourceType = 'image'): void
    {
        if ($publicId) {
            $this->destroy($publicId, $resourceType);
        }

        if ($arquivoId && $this->hubArquivosAvailable()) {
            DB::table('hub.arquivos')->where('id', $arquivoId)->delete();
        }
    }

    private function hubArquivosAvailable(): bool
    {
        return config('database.default') === 'pgsql' && $this->tableExists('hub', 'arquivos');
    }

    private function tableExists(string $schema, string $table): bool
    {
        if (config('database.default') !== 'pgsql') {
            return false;
        }

        try {
            $found = DB::selectOne(
                'select to_regclass(?) as reg',
                [$schema.'.'.$table]
            );

            return filled($found->reg ?? null);
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * @param  array<string, string>  $params
     */
    private function sign(array $params): string
    {
        ksort($params);
        $pairs = [];
        foreach ($params as $key => $value) {
            $pairs[] = $key.'='.$value;
        }

        return hash('sha256', implode('&', $pairs).(string) config('services.cloudinary.api_secret'));
    }
}
