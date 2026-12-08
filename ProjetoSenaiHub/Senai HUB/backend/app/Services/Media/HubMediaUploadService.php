<?php

namespace App\Services\Media;

use App\Models\User;
use App\Support\HubRelationshipUuid;
use Illuminate\Http\UploadedFile;
use RuntimeException;

/**
 * Canonical Hub media path shared with Mobile:
 * 1) authorize via Edge cloudinary-sign-upload (or local mirror)
 * 2) upload to Cloudinary preset senai_hub_signed
 * 3) insert hub.arquivos
 */
class HubMediaUploadService
{
    public const PURPOSE_PERFIL = 'perfil';

    public const PURPOSE_CHAMADO = 'chamado';

    public const PURPOSE_CONTRATO = 'contrato';

    public const PURPOSE_ALUNO = 'aluno';

    public const PURPOSE_EVIDENCIA = 'evidencia_conclusao';

    public function __construct(
        private readonly CloudinarySignClient $signer,
        private readonly CloudinaryUploader $uploader,
        private readonly HubArquivosRepository $arquivos,
    ) {}

    /**
     * @return array{
     *   arquivo_id: string,
     *   url_segura: string,
     *   public_id: string,
     *   tamanho_bytes: int,
     *   mime_type: string,
     *   original_name: string,
     *   delete_token: string|null,
     *   cloud_name: string,
     *   owner_id: string,
     *   relacionamento_id: string
     * }
     */
    public function uploadFile(
        UploadedFile $file,
        string $purpose,
        string $relacionamentoTipo,
        int|string $relacionamentoLocalId,
        ?User $user = null,
        ?string $relacionamentoId = null,
    ): array {
        $mimeType = $file->getMimeType() ?: 'application/octet-stream';
        $bytes = (int) ($file->getSize() ?: 0);
        $originalName = $file->getClientOriginalName() ?: 'upload.bin';
        $contents = file_get_contents($file->getRealPath() ?: '');

        if ($contents === false) {
            throw new RuntimeException('Nao foi possivel ler o arquivo enviado.');
        }

        return $this->uploadContents(
            $contents,
            $originalName,
            $mimeType,
            $bytes,
            $purpose,
            $relacionamentoTipo,
            $relacionamentoLocalId,
            $user,
            $relacionamentoId,
        );
    }

    /**
     * @return array{
     *   arquivo_id: string,
     *   url_segura: string,
     *   public_id: string,
     *   tamanho_bytes: int,
     *   mime_type: string,
     *   original_name: string,
     *   delete_token: string|null,
     *   cloud_name: string,
     *   owner_id: string,
     *   relacionamento_id: string
     * }
     */
    public function uploadContents(
        string $contents,
        string $originalName,
        string $mimeType,
        int $bytes,
        string $purpose,
        string $relacionamentoTipo,
        int|string $relacionamentoLocalId,
        ?User $user = null,
        ?string $relacionamentoId = null,
    ): array {
        $ownerId = $this->arquivos->resolveEnviadoPor($user);
        $targetId = $relacionamentoId
            ?? HubRelationshipUuid::for($relacionamentoTipo, $relacionamentoLocalId);
        $resourceType = $this->resourceTypeForMime($mimeType);

        $authorization = $this->signer->sign(
            $purpose,
            $targetId,
            $mimeType,
            $bytes > 0 ? $bytes : strlen($contents),
            $ownerId,
            $this->mapHubRole($user),
            'ativo',
            $resourceType,
        );

        $cloudinary = $this->uploader->uploadAuthorized(
            $contents,
            $originalName,
            $mimeType,
            $authorization,
        );

        try {
            $arquivo = $this->arquivos->insert([
                'url_segura' => $cloudinary['secure_url'],
                'public_id' => $cloudinary['public_id'],
                'tipo_arquivo' => $purpose,
                'tamanho_bytes' => $cloudinary['bytes'] > 0 ? $cloudinary['bytes'] : strlen($contents),
                'enviado_por' => $cloudinary['owner_id'],
                'relacionamento_tipo' => $relacionamentoTipo,
                'relacionamento_id' => $targetId,
                'nome_original' => $originalName,
                'mime_type' => $mimeType,
            ]);
        } catch (\Throwable $exception) {
            $this->uploader->deleteByToken($cloudinary['cloud_name'], $cloudinary['delete_token']);
            throw $exception;
        }

        return [
            'arquivo_id' => $arquivo['id'],
            'url_segura' => $arquivo['url_segura'],
            'public_id' => $arquivo['public_id'],
            'tamanho_bytes' => $cloudinary['bytes'] > 0 ? $cloudinary['bytes'] : strlen($contents),
            'mime_type' => $mimeType,
            'original_name' => $originalName,
            'delete_token' => $cloudinary['delete_token'],
            'cloud_name' => $cloudinary['cloud_name'],
            'owner_id' => $cloudinary['owner_id'],
            'relacionamento_id' => $targetId,
        ];
    }

    public function deleteArquivo(?string $arquivoId, ?string $cloudName = null, ?string $deleteToken = null): void
    {
        if (filled($arquivoId)) {
            try {
                $this->arquivos->delete($arquivoId);
            } catch (\Throwable) {
                // Best-effort: local row may still be removed by caller.
            }
        }

        $this->uploader->deleteByToken($cloudName, $deleteToken);
    }

    private function resourceTypeForMime(string $mimeType): string
    {
        $mimeType = strtolower($mimeType);

        if (str_starts_with($mimeType, 'image/')) {
            // GIF is accepted by Hub forms but not by Edge image allow-list — treat as raw fallback.
            if ($mimeType === 'image/gif') {
                return 'raw';
            }

            return 'image';
        }

        return 'raw';
    }

    private function mapHubRole(?User $user): string
    {
        $role = strtolower((string) ($user?->role ?? 'admin'));

        return match (true) {
            $role === 'admin', str_starts_with($role, 'connect_') => $role === 'admin' ? 'admin' : 'secretaria',
            str_starts_with($role, 'grid_') => $role === 'grid_chefe' ? 'grid_chefe' : 'grid_funcionario',
            default => 'admin',
        };
    }
}
