<?php

namespace App\Services\Connect;

use App\Models\Connect\ConnectContract;
use App\Models\Connect\ConnectContractAttachment;
use App\Models\User;
use App\Services\Media\CloudinaryMediaService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ConnectContractAttachmentService
{
    public const MAX_ATTACHMENTS = 5;

    public function __construct(
        private readonly CloudinaryMediaService $media,
    ) {}

    public function store(ConnectContract $contract, UploadedFile $file, ?User $user = null, bool $isGenerated = false): ConnectContractAttachment
    {
        if ($contract->attachments()->count() >= self::MAX_ATTACHMENTS) {
            throw ValidationException::withMessages([
                'file' => 'Limite de '.self::MAX_ATTACHMENTS.' anexos por contrato.',
            ]);
        }

        $driver = (string) config('hub.media_driver', 'cloudinary');
        $ownerId = $this->resolveOwnerUuid($user);
        $targetId = $this->resolveContractUuid($contract);

        if ($driver !== 'local') {
            $uploaded = $this->media->upload(
                $file,
                'contrato',
                $targetId,
                $ownerId,
                $file->getClientOriginalName(),
                $file->getMimeType(),
                'contrato',
            );

            return $contract->attachments()->create([
                'uploaded_by_user_id' => $user?->id,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
                'size_bytes' => $uploaded['bytes'],
                'disk_path' => '',
                'is_generated' => $isGenerated,
                'arquivo_id' => $uploaded['arquivo_id'],
                'public_id' => $uploaded['public_id'],
                'public_url' => $uploaded['secure_url'],
            ]);
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = $file->storeAs('contracts/'.$contract->id, $filename, 'public');

        return $contract->attachments()->create([
            'uploaded_by_user_id' => $user?->id,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'size_bytes' => $file->getSize() ?: 0,
            'disk_path' => $path,
            'is_generated' => $isGenerated,
        ]);
    }

    public function storeFromContents(
        ConnectContract $contract,
        string $contents,
        string $originalName,
        string $mimeType,
        ?User $user = null,
        bool $isGenerated = false,
    ): ConnectContractAttachment {
        if ($contract->attachments()->count() >= self::MAX_ATTACHMENTS) {
            throw ValidationException::withMessages([
                'file' => 'Limite de '.self::MAX_ATTACHMENTS.' anexos por contrato.',
            ]);
        }

        $driver = (string) config('hub.media_driver', 'cloudinary');
        $ownerId = $this->resolveOwnerUuid($user);
        $targetId = $this->resolveContractUuid($contract);

        if ($driver !== 'local') {
            $uploaded = $this->media->upload(
                $contents,
                'contrato',
                $targetId,
                $ownerId,
                $originalName,
                $mimeType,
                'contrato',
            );

            return $contract->attachments()->create([
                'uploaded_by_user_id' => $user?->id,
                'original_name' => $originalName,
                'mime_type' => $mimeType,
                'size_bytes' => $uploaded['bytes'],
                'disk_path' => '',
                'is_generated' => $isGenerated,
                'arquivo_id' => $uploaded['arquivo_id'],
                'public_id' => $uploaded['public_id'],
                'public_url' => $uploaded['secure_url'],
            ]);
        }

        $extension = pathinfo($originalName, PATHINFO_EXTENSION) ?: 'bin';
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = 'contracts/'.$contract->id.'/'.$filename;

        Storage::disk('public')->put($path, $contents);

        return $contract->attachments()->create([
            'uploaded_by_user_id' => $user?->id,
            'original_name' => $originalName,
            'mime_type' => $mimeType,
            'size_bytes' => strlen($contents),
            'disk_path' => $path,
            'is_generated' => $isGenerated,
        ]);
    }

    public function delete(ConnectContractAttachment $attachment): void
    {
        if ($attachment->public_id) {
            $this->media->deleteArquivo($attachment->arquivo_id, $attachment->public_id, 'raw');
            $this->media->deleteArquivo(null, $attachment->public_id, 'image');
        } elseif ($attachment->disk_path !== '') {
            Storage::disk('public')->delete($attachment->disk_path);
        }

        $attachment->delete();
    }

    public function deleteAllForContract(ConnectContract $contract): void
    {
        $contract->attachments()->each(fn (ConnectContractAttachment $attachment) => $this->delete($attachment));
    }

    public function publicUrl(ConnectContractAttachment $attachment): string
    {
        if (filled($attachment->public_url)) {
            return (string) $attachment->public_url;
        }

        if ($attachment->disk_path !== '') {
            return Storage::disk('public')->url($attachment->disk_path);
        }

        return '';
    }

    public function canDelete(?User $user, ConnectContractAttachment $attachment): bool
    {
        if (! $user) {
            return false;
        }

        $permissions = app(\App\Services\Auth\PermissionService::class)->permissionsFor($user);

        if (in_array('*', $permissions, true) || in_array('connect.contracts.manage', $permissions, true)) {
            return true;
        }

        return $attachment->uploaded_by_user_id !== null
            && $attachment->uploaded_by_user_id === $user->id;
    }

    private function resolveOwnerUuid(?User $user): string
    {
        if (! $user) {
            return (string) Str::uuid();
        }

        foreach (['supabase_user_id', 'auth_user_id', 'uuid', 'id'] as $attribute) {
            $value = $user->getAttribute($attribute);
            if (is_string($value) && Str::isUuid($value)) {
                return $value;
            }
        }

        return (string) Str::uuid();
    }

    private function resolveContractUuid(ConnectContract $contract): string
    {
        foreach (['uuid', 'shared_id', 'id'] as $attribute) {
            $value = $contract->getAttribute($attribute);
            if (is_string($value) && Str::isUuid($value)) {
                return $value;
            }
        }

        return (string) Str::uuid();
    }
}
