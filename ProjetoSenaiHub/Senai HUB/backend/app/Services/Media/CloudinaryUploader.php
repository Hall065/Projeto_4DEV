<?php

namespace App\Services\Media;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class CloudinaryUploader
{
    /**
     * @param  array{
     *   apiKey: string,
     *   cloudName: string,
     *   expiresAt: int,
     *   ownerId: string,
     *   resourceType: string,
     *   signature: string,
     *   uploadParams: array<string, string>
     * }  $authorization
     * @return array{
     *   secure_url: string,
     *   public_id: string,
     *   resource_type: string,
     *   format: string|null,
     *   bytes: int,
     *   delete_token: string|null,
     *   cloud_name: string,
     *   owner_id: string
     * }
     */
    public function uploadAuthorized(UploadedFile|string $fileOrContents, string $filename, string $mimeType, array $authorization): array
    {
        $resourceType = $authorization['resourceType'] === 'raw' ? 'raw' : 'image';
        $endpoint = sprintf(
            'https://api.cloudinary.com/v1_1/%s/%s/upload',
            rawurlencode($authorization['cloudName']),
            $resourceType,
        );

        if ($fileOrContents instanceof UploadedFile) {
            $path = $fileOrContents->getRealPath();
            if ($path === false) {
                throw new RuntimeException('Nao foi possivel ler o arquivo enviado.');
            }
            $contents = file_get_contents($path);
            if ($contents === false) {
                throw new RuntimeException('Nao foi possivel ler o arquivo enviado.');
            }
        } else {
            $contents = $fileOrContents;
        }

        $fields = array_merge($authorization['uploadParams'], [
            'api_key' => $authorization['apiKey'],
            'signature' => $authorization['signature'],
        ]);

        $response = Http::timeout(60)
            ->asMultipart()
            ->attach('file', $contents, $filename)
            ->post($endpoint, $fields);

        if (! $response->successful()) {
            $message = $response->json('error.message') ?? $response->body();
            throw new RuntimeException('Cloudinary recusou o upload: '.$message);
        }

        $body = $response->json();
        if (! is_array($body) || empty($body['secure_url']) || empty($body['public_id'])) {
            throw new RuntimeException('Cloudinary retornou metadados de upload invalidos.');
        }

        return [
            'secure_url' => (string) $body['secure_url'],
            'public_id' => (string) $body['public_id'],
            'resource_type' => (string) ($body['resource_type'] ?? $resourceType),
            'format' => isset($body['format']) ? (string) $body['format'] : null,
            'bytes' => (int) ($body['bytes'] ?? 0),
            'delete_token' => isset($body['delete_token']) ? (string) $body['delete_token'] : null,
            'cloud_name' => $authorization['cloudName'],
            'owner_id' => $authorization['ownerId'],
        ];
    }

    public function deleteByToken(?string $cloudName, ?string $deleteToken): bool
    {
        if (! filled($cloudName) || ! filled($deleteToken)) {
            return false;
        }

        $response = Http::asMultipart()
            ->post(sprintf(
                'https://api.cloudinary.com/v1_1/%s/delete_by_token',
                rawurlencode($cloudName),
            ), [
                'token' => $deleteToken,
            ]);

        return $response->successful();
    }
}
