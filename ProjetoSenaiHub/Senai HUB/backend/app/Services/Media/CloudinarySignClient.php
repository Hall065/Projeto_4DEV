<?php

namespace App\Services\Media;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Obtains Cloudinary signed upload params via Supabase Edge Function
 * `cloudinary-sign-upload` (preferred) or local SHA-256 signing (tests / offline).
 *
 * Contract mirrors Mobile: preset senai_hub_signed, folder senai-hub/<owner>/<purpose>/<nonce>.
 */
class CloudinarySignClient
{
    public const IMAGE_MIME_TYPES = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/heic',
    ];

    public const IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'webp', 'heic'];

    public const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

    /**
     * @return array{
     *   apiKey: string,
     *   cloudName: string,
     *   expiresAt: int,
     *   ownerId: string,
     *   resourceType: string,
     *   signature: string,
     *   uploadParams: array<string, string>
     * }
     */
    public function sign(
        string $purpose,
        string $targetId,
        string $mimeType,
        int $bytes,
        string $ownerId,
        string $ownerRole = 'admin',
        string $ownerStatus = 'ativo',
        string $resourceType = 'image',
    ): array {
        $mimeType = strtolower(trim($mimeType));
        if ($bytes <= 0 || $bytes > self::MAX_UPLOAD_BYTES) {
            throw new RuntimeException('Arquivo invalido ou acima do limite de 8 MB.');
        }

        if ($resourceType === 'image' && ! in_array($mimeType, self::IMAGE_MIME_TYPES, true)) {
            throw new RuntimeException('Formato de imagem nao permitido. Use JPEG, PNG, WebP ou HEIC.');
        }

        $mode = (string) config('services.cloudinary.sign_mode', 'auto');
        if ($mode === 'auto') {
            $mode = $this->canCallEdge() ? 'edge' : 'local';
        }

        return $mode === 'edge'
            ? $this->signViaEdge($purpose, $targetId, $mimeType, $bytes, $ownerId, $ownerRole, $ownerStatus, $resourceType)
            : $this->signLocally($purpose, $targetId, $ownerId, $resourceType);
    }

    public function canCallEdge(): bool
    {
        return filled(config('services.supabase.url'))
            && filled(config('services.supabase.hub_upload_service_token'));
    }

    /**
     * @return array{
     *   apiKey: string,
     *   cloudName: string,
     *   expiresAt: int,
     *   ownerId: string,
     *   resourceType: string,
     *   signature: string,
     *   uploadParams: array<string, string>
     * }
     */
    private function signViaEdge(
        string $purpose,
        string $targetId,
        string $mimeType,
        int $bytes,
        string $ownerId,
        string $ownerRole,
        string $ownerStatus,
        string $resourceType,
    ): array {
        $base = rtrim((string) config('services.supabase.url'), '/');
        $url = $base.'/functions/v1/cloudinary-sign-upload';

        $response = Http::timeout(20)
            ->withHeaders([
                'Authorization' => 'Bearer '.(string) config('services.supabase.anon_key', config('services.supabase.service_role_key')),
                'apikey' => (string) config('services.supabase.anon_key', config('services.supabase.service_role_key')),
                'x-hub-upload-token' => (string) config('services.supabase.hub_upload_service_token'),
                'Content-Type' => 'application/json',
            ])
            ->post($url, [
                'purpose' => $purpose,
                'targetId' => $targetId,
                'resourceType' => $resourceType,
                'mimeType' => $mimeType,
                'bytes' => $bytes,
                'callerId' => $ownerId,
                'callerRole' => $ownerRole,
                'callerStatus' => $ownerStatus,
            ]);

        if (! $response->successful()) {
            $message = $response->json('error') ?? $response->body();
            throw new RuntimeException('Falha ao autorizar upload no Edge cloudinary-sign-upload: '.$message);
        }

        $data = $response->json();
        if (! is_array($data) || empty($data['signature']) || empty($data['uploadParams'])) {
            throw new RuntimeException('Resposta invalida do Edge cloudinary-sign-upload.');
        }

        return [
            'apiKey' => (string) $data['apiKey'],
            'cloudName' => (string) $data['cloudName'],
            'expiresAt' => (int) $data['expiresAt'],
            'ownerId' => (string) ($data['ownerId'] ?? $ownerId),
            'resourceType' => (string) ($data['resourceType'] ?? $resourceType),
            'signature' => (string) $data['signature'],
            'uploadParams' => array_map('strval', $data['uploadParams']),
        ];
    }

    /**
     * @return array{
     *   apiKey: string,
     *   cloudName: string,
     *   expiresAt: int,
     *   ownerId: string,
     *   resourceType: string,
     *   signature: string,
     *   uploadParams: array<string, string>
     * }
     */
    private function signLocally(
        string $purpose,
        string $targetId,
        string $ownerId,
        string $resourceType,
    ): array {
        $apiKey = (string) config('services.cloudinary.api_key');
        $apiSecret = (string) config('services.cloudinary.api_secret');
        $cloudName = (string) config('services.cloudinary.cloud_name');
        $preset = (string) config('services.cloudinary.signed_upload_preset', 'senai_hub_signed');

        if ($apiKey === '' || $apiSecret === '' || $cloudName === '') {
            throw new RuntimeException(
                'Cloudinary nao configurado. Defina CLOUDINARY_* no .env do Hub ou HUB_UPLOAD_SERVICE_TOKEN para chamar o Edge.'
            );
        }

        $timestamp = time();
        $nonce = (string) Str::uuid();
        $uploadParams = [
            'overwrite' => 'false',
            'public_id' => "senai-hub/{$ownerId}/{$purpose}/{$nonce}",
            'return_delete_token' => 'true',
            'timestamp' => (string) $timestamp,
            'upload_preset' => $preset,
            'context' => "owner_id={$ownerId}|purpose={$purpose}|target_id={$targetId}",
        ];

        if ($resourceType === 'image') {
            $uploadParams['allowed_formats'] = implode(',', self::IMAGE_FORMATS);
        }

        ksort($uploadParams);
        $toSign = collect($uploadParams)
            ->map(fn (string $value, string $key) => $key.'='.$value)
            ->implode('&');

        return [
            'apiKey' => $apiKey,
            'cloudName' => $cloudName,
            'expiresAt' => $timestamp + 300,
            'ownerId' => $ownerId,
            'resourceType' => $resourceType,
            'signature' => hash('sha256', $toSign.$apiSecret),
            'uploadParams' => $uploadParams,
        ];
    }
}
