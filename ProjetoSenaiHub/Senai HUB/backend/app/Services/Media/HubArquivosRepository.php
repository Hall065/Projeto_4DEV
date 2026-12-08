<?php

namespace App\Services\Media;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Writes media metadata into Supabase hub.arquivos (same table Mobile uses).
 */
class HubArquivosRepository
{
    /**
     * @param  array{
     *   url_segura: string,
     *   public_id: string,
     *   tipo_arquivo: string,
     *   tamanho_bytes: int,
     *   enviado_por: string,
     *   relacionamento_tipo?: string|null,
     *   relacionamento_id: string,
     *   nome_original?: string|null,
     *   mime_type?: string|null
     * }  $metadata
     * @return array{id: string, url_segura: string, public_id: string}
     */
    public function insert(array $metadata): array
    {
        $payload = array_filter([
            'url_segura' => $metadata['url_segura'],
            'public_id' => $metadata['public_id'],
            'tipo_arquivo' => $metadata['tipo_arquivo'],
            'tamanho_bytes' => $metadata['tamanho_bytes'],
            'enviado_por' => $metadata['enviado_por'],
            'relacionamento_tipo' => $metadata['relacionamento_tipo'] ?? null,
            'relacionamento_id' => $metadata['relacionamento_id'],
            'nome_original' => $metadata['nome_original'] ?? null,
            'mime_type' => $metadata['mime_type'] ?? null,
            'bucket' => 'senai-hub',
        ], fn ($value) => $value !== null && $value !== '');

        $row = $this->rest('POST', '/rest/v1/arquivos?select=id,url_segura,public_id', $payload, [
            'Prefer' => 'return=representation',
            'Accept-Profile' => 'hub',
            'Content-Profile' => 'hub',
        ]);

        $first = is_array($row[0] ?? null) ? $row[0] : $row;
        if (! is_array($first) || empty($first['id'])) {
            throw new RuntimeException('Supabase hub.arquivos nao retornou id.');
        }

        return [
            'id' => (string) $first['id'],
            'url_segura' => (string) ($first['url_segura'] ?? $metadata['url_segura']),
            'public_id' => (string) ($first['public_id'] ?? $metadata['public_id']),
        ];
    }

    public function delete(string $arquivoId): void
    {
        if (! Str::isUuid($arquivoId)) {
            return;
        }

        $this->rest('DELETE', '/rest/v1/arquivos?id=eq.'.rawurlencode($arquivoId), null, [
            'Accept-Profile' => 'hub',
            'Content-Profile' => 'hub',
            'Prefer' => 'return=minimal',
        ]);
    }

    /**
     * Resolve hub.usuarios.id (UUID) for enviado_por.
     */
    public function resolveEnviadoPor(?User $user): string
    {
        if ($user && filled($user->supabase_user_id) && Str::isUuid((string) $user->supabase_user_id)) {
            return (string) $user->supabase_user_id;
        }

        if ($user && filled($user->email)) {
            $found = $this->findUsuarioIdByEmail((string) $user->email);
            if ($found !== null) {
                if ($user->supabase_user_id !== $found) {
                    $user->forceFill(['supabase_user_id' => $found])->saveQuietly();
                }

                return $found;
            }
        }

        $fallback = (string) config('services.supabase.default_enviado_por', '');
        if ($fallback !== '' && Str::isUuid($fallback)) {
            return $fallback;
        }

        throw new RuntimeException(
            'Nao foi possivel resolver enviado_por (UUID em hub.usuarios). '
            .'Vincule users.supabase_user_id, garanta o e-mail no Supabase, ou defina SUPABASE_DEFAULT_ENVIADO_POR.'
        );
    }

    public function findUsuarioIdByEmail(string $email): ?string
    {
        try {
            $rows = $this->rest(
                'GET',
                '/rest/v1/usuarios?select=id&or=(email.eq.'.rawurlencode($email).',email_institucional.eq.'.rawurlencode($email).')&limit=1',
                null,
                [
                    'Accept-Profile' => 'hub',
                ],
            );
        } catch (RuntimeException) {
            return null;
        }

        $id = $rows[0]['id'] ?? null;

        return is_string($id) && Str::isUuid($id) ? $id : null;
    }

    /**
     * @param  array<string, string>  $extraHeaders
     * @return array<int|string, mixed>
     */
    private function rest(string $method, string $path, ?array $body, array $extraHeaders = []): array
    {
        $base = rtrim((string) config('services.supabase.url'), '/');
        $serviceKey = (string) config('services.supabase.service_role_key');

        if ($base === '' || $serviceKey === '') {
            throw new RuntimeException(
                'Supabase nao configurado no Hub. Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.'
            );
        }

        $headers = array_merge([
            'apikey' => $serviceKey,
            'Authorization' => 'Bearer '.$serviceKey,
            'Content-Type' => 'application/json',
        ], $extraHeaders);

        $pending = Http::timeout(30)->withHeaders($headers);
        $url = $base.$path;

        $response = match (strtoupper($method)) {
            'GET' => $pending->get($url),
            'POST' => $pending->post($url, $body ?? []),
            'DELETE' => $pending->delete($url),
            default => throw new RuntimeException('Metodo HTTP nao suportado: '.$method),
        };

        if (! $response->successful()) {
            throw new RuntimeException('Falha Supabase '.$method.' '.$path.': '.$response->body());
        }

        if ($response->status() === 204 || $response->body() === '') {
            return [];
        }

        $json = $response->json();

        return is_array($json) ? $json : [];
    }
}
