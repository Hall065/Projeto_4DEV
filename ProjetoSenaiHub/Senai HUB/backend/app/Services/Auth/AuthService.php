<?php

namespace App\Services\Auth;

use App\Auth\SupabaseUserResolver;
use App\Mail\HubResetPasswordMail;
use App\Models\User;
use App\Services\Media\HubMediaUploadService;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthService
{
    public function __construct(
        private readonly HubMediaUploadService $media,
        private readonly SupabaseUserResolver $supabase,
    ) {}

    public function usesSupabaseAuth(): bool
    {
        return (bool) config('hub.use_supabase_auth', false)
            || config('auth.api_guard') === 'supabase';
    }

    /**
     * @return array{user: User, token: string}
     */
    public function login(string $email, string $password): array
    {
        if ($this->usesSupabaseAuth()) {
            $grant = $this->supabase->passwordGrant($email, $password);
            $user = $this->supabase->resolveLocalUser($grant['user']['id'], $grant['user']['email']);

            return [
                'user' => $user,
                'token' => $grant['access_token'],
            ];
        }

        $user = User::query()->where('email', $email)->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['E-mail ou senha invalidos.'],
            ]);
        }

        $token = $user->createToken('senai-hub-api')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
        ];
    }

    /**
     * @param  array{name: string, email: string}  $data
     */
    public function updateProfile(User $user, array $data): User
    {
        $user->update([
            'name' => $data['name'],
            'email' => $data['email'],
        ]);

        return $user->fresh();
    }

    public function updateAvatar(User $user, UploadedFile $file): User
    {
        $this->deleteStoredAvatar($user);

        $ownerId = app(\App\Services\Media\HubArquivosRepository::class)->resolveEnviadoPor($user);
        $uploaded = $this->media->uploadFile(
            $file,
            HubMediaUploadService::PURPOSE_PERFIL,
            'usuario',
            $user->id,
            $user,
            $ownerId,
        );

        $user->update([
            'avatar_url' => $uploaded['url_segura'],
            'foto_arquivo_id' => $uploaded['arquivo_id'],
        ]);

        return $user->fresh();
    }

    public function removeAvatar(User $user): User
    {
        $this->deleteStoredAvatar($user);
        $user->update([
            'avatar_url' => null,
            'foto_arquivo_id' => null,
        ]);

        return $user->fresh();
    }

    private function deleteStoredAvatar(User $user): void
    {
        if (filled($user->foto_arquivo_id)) {
            $this->media->deleteArquivo((string) $user->foto_arquivo_id);
        }

        $avatarUrl = $user->avatar_url;

        if (! filled($avatarUrl) || str_contains((string) $avatarUrl, 'res.cloudinary.com/')) {
            return;
        }

        $relativePath = $this->avatarStoragePath($avatarUrl);

        if ($relativePath === null) {
            return;
        }

        if ($relativePath !== '') {
            Storage::disk('public')->delete($relativePath);
        }
    }

    public function changePassword(User $user, string $currentPassword, string $newPassword): void
    {
        if ($this->usesSupabaseAuth()) {
            $this->supabase->passwordGrant((string) $user->email, $currentPassword);

            $base = rtrim((string) config('services.supabase.url'), '/');
            $service = (string) config('services.supabase.service_role_key');
            $uid = (string) ($user->supabase_user_id ?: $user->id);

            $response = Http::timeout(20)
                ->withHeaders([
                    'apikey' => $service,
                    'Authorization' => 'Bearer '.$service,
                    'Content-Type' => 'application/json',
                ])
                ->put($base.'/auth/v1/admin/users/'.$uid, [
                    'password' => $newPassword,
                ]);

            if (! $response->successful()) {
                throw ValidationException::withMessages([
                    'password' => ['Nao foi possivel atualizar a senha no Supabase Auth.'],
                ]);
            }

            return;
        }

        if (! Hash::check($currentPassword, $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Senha atual incorreta.'],
            ]);
        }

        $user->update([
            'password' => $newPassword,
        ]);
    }

    private function avatarStoragePath(string $avatarUrl): ?string
    {
        if (str_starts_with($avatarUrl, '/storage/')) {
            return ltrim(substr($avatarUrl, strlen('/storage/')), '/');
        }

        $publicBase = rtrim(Storage::disk('public')->url(''), '/').'/';

        if (str_starts_with($avatarUrl, $publicBase)) {
            return ltrim(substr($avatarUrl, strlen($publicBase)), '/');
        }

        $parsedPath = parse_url($avatarUrl, PHP_URL_PATH);

        if (is_string($parsedPath) && str_starts_with($parsedPath, '/storage/')) {
            return ltrim(substr($parsedPath, strlen('/storage/')), '/');
        }

        return null;
    }

    public function logout(?Authenticatable $user): void
    {
        if ($this->usesSupabaseAuth()) {
            Auth::guard('web')->logout();

            return;
        }

        if ($user instanceof User) {
            $token = $user->currentAccessToken();
            if ($token !== null) {
                $token->delete();
            }
        }

        Auth::guard('web')->logout();
    }

    public function sendPasswordResetLink(string $email): void
    {
        if ($this->usesSupabaseAuth()) {
            $this->supabase->requestPasswordRecovery($email);

            return;
        }

        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            return;
        }

        $token = Password::broker()->createToken($user);
        $frontend = rtrim((string) config('hub.frontend_url', 'http://127.0.0.1:5173'), '/');
        $resetUrl = $frontend.'/redefinir-senha?token='.$token.'&email='.urlencode($email);

        $target = config('hub.mail.redirect_all', false)
            ? (string) config('hub.mail.notification_email', $email)
            : $email;

        Mail::to($target)->send(new HubResetPasswordMail($resetUrl, $user->name));
    }

    /**
     * @param  array{email: string, password: string, password_confirmation: string, token: string}  $data
     */
    public function resetPassword(array $data): void
    {
        if ($this->usesSupabaseAuth()) {
            throw ValidationException::withMessages([
                'email' => ['No modo Supabase, use o link de recuperacao enviado por e-mail (Auth).'],
            ]);
        }

        $status = Password::broker()->reset(
            [
                'email' => $data['email'],
                'password' => $data['password'],
                'password_confirmation' => $data['password_confirmation'],
                'token' => $data['token'],
            ],
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                $user->tokens()->delete();
            },
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }
    }
}
