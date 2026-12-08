<?php

namespace App\Services\Grid;

use App\Models\Grid\GridTicket;
use App\Models\Grid\GridTicketAttachment;
use App\Models\User;
use App\Services\Auth\PermissionService;
use App\Services\Media\HubMediaPolicy;
use App\Services\Media\HubMediaUploadService;
use App\Support\HubRole;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class GridTicketAttachmentService
{
    public const MAX_ATTACHMENTS = 10;

    public function __construct(
        private readonly HubMediaUploadService $media,
    ) {}

    public function store(GridTicket $ticket, UploadedFile $file, ?User $user = null): GridTicketAttachment
    {
        if ($ticket->attachments()->count() >= self::MAX_ATTACHMENTS) {
            throw ValidationException::withMessages([
                'file' => 'Limite de '.self::MAX_ATTACHMENTS.' anexos por chamado.',
            ]);
        }

        $mime = $file->getMimeType() ?? 'application/octet-stream';

        if (HubMediaPolicy::shouldUseCloudinary($mime, HubMediaUploadService::PURPOSE_CHAMADO)) {
            try {
                $uploaded = $this->media->uploadFile(
                    $file,
                    HubMediaUploadService::PURPOSE_CHAMADO,
                    'chamado',
                    $ticket->id,
                    $user,
                );
            } catch (\Throwable $exception) {
                throw ValidationException::withMessages([
                    'file' => $exception->getMessage(),
                ]);
            }

            return $ticket->attachments()->create([
                'uploaded_by_user_id' => $user?->id,
                'arquivo_id' => $uploaded['arquivo_id'],
                'original_name' => $uploaded['original_name'],
                'mime_type' => $uploaded['mime_type'],
                'size_bytes' => $uploaded['tamanho_bytes'],
                'disk_path' => '',
                'url' => $uploaded['url_segura'],
                'public_id' => $uploaded['public_id'],
            ]);
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $filename = Str::uuid()->toString().'.'.$extension;
        $path = $file->storeAs('tickets/'.$ticket->id, $filename, 'public');

        return $ticket->attachments()->create([
            'uploaded_by_user_id' => $user?->id,
            'original_name' => $file->getClientOriginalName(),
            'mime_type' => $mime,
            'size_bytes' => $file->getSize() ?: 0,
            'disk_path' => $path,
            'url' => Storage::disk('public')->url($path),
        ]);
    }

    public function delete(GridTicketAttachment $attachment): void
    {
        if (filled($attachment->arquivo_id)) {
            $this->media->deleteArquivo((string) $attachment->arquivo_id);
        } elseif (filled($attachment->disk_path)) {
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
        if (filled($attachment->url)) {
            return (string) $attachment->url;
        }

        if (filled($attachment->disk_path)) {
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
}
