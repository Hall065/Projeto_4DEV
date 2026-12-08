<?php

namespace App\Services\Grid;

use App\Models\Grid\GridTicket;
use App\Models\Grid\GridTicketAttachment;
use App\Models\User;
use App\Services\Auth\PermissionService;
use App\Services\Media\CloudinaryMediaService;
use App\Support\HubRole;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GridTicketAttachmentService
{
    public const MAX_ATTACHMENTS = 10;

    public function __construct(
        private readonly CloudinaryMediaService $media,
    ) {}

    public function store(GridTicket $ticket, UploadedFile $file, ?User $user = null): GridTicketAttachment
    {
        if ($ticket->attachments()->count() >= self::MAX_ATTACHMENTS) {
            throw ValidationException::withMessages([
                'file' => 'Limite de '.self::MAX_ATTACHMENTS.' anexos por chamado.',
            ]);
        }

        $driver = (string) config('hub.media_driver', 'cloudinary');
        $ownerId = $this->resolveOwnerUuid($user);
        $targetId = $this->resolveTicketUuid($ticket);

        if ($driver !== 'local') {
            $uploaded = $this->media->upload(
                $file,
                'chamado',
                $targetId,
                $ownerId,
                $file->getClientOriginalName(),
                $file->getMimeType(),
                'chamado',
            );

            // Só espelha em grid.anexos_chamado quando o chamado já é UUID compartilhado.
            if ($uploaded['arquivo_id'] && Str::isUuid((string) $ticket->getKey())) {
                $this->media->linkChamadoAnexo(
                    (string) $ticket->getKey(),
                    $uploaded['arquivo_id'],
                    'abertura',
                    $uploaded['secure_url'],
                );
            } elseif ($uploaded['arquivo_id'] && Str::isUuid($targetId) && $targetId === (string) $ticket->getAttribute('uuid')) {
                $this->media->linkChamadoAnexo(
                    $targetId,
                    $uploaded['arquivo_id'],
                    'abertura',
                    $uploaded['secure_url'],
                );
            }

            return $ticket->attachments()->create([
                'uploaded_by_user_id' => $user?->id,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
                'size_bytes' => $uploaded['bytes'],
                'disk_path' => '',
                'arquivo_id' => $uploaded['arquivo_id'],
                'public_id' => $uploaded['public_id'],
                'public_url' => $uploaded['secure_url'],
            ]);
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = $file->storeAs('tickets/'.$ticket->id, $filename, 'public');

        return $ticket->attachments()->create([
            'uploaded_by_user_id' => $user?->id,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'size_bytes' => $file->getSize() ?: 0,
            'disk_path' => $path,
        ]);
    }

    public function delete(GridTicketAttachment $attachment): void
    {
        if ($attachment->public_id) {
            $this->media->deleteArquivo($attachment->arquivo_id, $attachment->public_id);
        } elseif ($attachment->disk_path !== '') {
            Storage::disk('public')->delete($attachment->disk_path);
        }

        $attachment->delete();
    }

    public function deleteAllForTicket(GridTicket $ticket): void
    {
        $ticket->attachments()->each(fn (GridTicketAttachment $attachment) => $this->delete($attachment));
    }

    public function publicUrl(GridTicketAttachment $attachment): string
    {
        if (filled($attachment->public_url)) {
            return (string) $attachment->public_url;
        }

        if ($attachment->disk_path !== '') {
            return Storage::disk('public')->url($attachment->disk_path);
        }

        return '';
    }

    public function canDelete(?User $user, GridTicketAttachment $attachment): bool
    {
        if (! $user) {
            return false;
        }

        if (HubRole::isAdmin($user->role)) {
            return true;
        }

        $permissions = app(PermissionService::class)->permissionsFor($user);

        if (in_array('*', $permissions, true) || in_array('grid.tickets.manage', $permissions, true)) {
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

    private function resolveTicketUuid(GridTicket $ticket): string
    {
        foreach (['uuid', 'shared_id', 'id'] as $attribute) {
            $value = $ticket->getAttribute($attribute);
            if (is_string($value) && Str::isUuid($value)) {
                return $value;
            }
        }

        return (string) Str::uuid();
    }
}
