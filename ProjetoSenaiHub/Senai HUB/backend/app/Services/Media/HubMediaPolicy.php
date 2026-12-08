<?php

namespace App\Services\Media;

/**
 * Política de mídia do Hub alinhada ao Mobile:
 * Cloudinary só para imagens (perfil, aluno, evidência/chamado imagem, inventário).
 * PDF/anexos genéricos ficam em disco local (ou cloudinary_all se forçado).
 */
final class HubMediaPolicy
{
    public static function driver(): string
    {
        return (string) config('hub.media_driver', 'cloudinary_images');
    }

    public static function usesCloudinaryForImages(): bool
    {
        $driver = self::driver();

        return $driver === 'cloudinary_images' || $driver === 'cloudinary_all' || $driver === 'cloudinary';
    }

    public static function usesCloudinaryForAllUploads(): bool
    {
        $driver = self::driver();

        return $driver === 'cloudinary_all' || $driver === 'cloudinary';
    }

    public static function isImageMime(?string $mime): bool
    {
        $mime = strtolower(trim((string) $mime));

        return str_starts_with($mime, 'image/');
    }

    public static function shouldUseCloudinary(?string $mime, string $purpose = ''): bool
    {
        if (self::driver() === 'local') {
            return false;
        }

        if (self::usesCloudinaryForAllUploads()) {
            return true;
        }

        // cloudinary_images (padrão): só imagens
        if (! self::isImageMime($mime)) {
            return false;
        }

        $purpose = strtolower($purpose);
        if ($purpose === HubMediaUploadService::PURPOSE_CONTRATO) {
            // Contrato PDF não; foto anexada em contrato (raro) sim se for image/*
            return self::isImageMime($mime);
        }

        return true;
    }
}
