<?php

namespace App\Auth;

use App\Models\User;
use App\Support\HubRole;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Resolve o User do Hub a partir do JWT do Supabase Auth (mesmo Auth do Mobile).
 */
class SupabaseUserResolver
{
    /**
     * @return array{id: string, email: string}|null
     */
    public function introspectAccessToken(string $accessToken): ?array
    {
        $base = rtrim((string) config('services.supabase.url'), '/');
        $anon = (string) config('services.supabase.anon_key');

        if ($base === '' || $anon === '' || $accessToken === '') {
            return null;
        }

        $response = Http::timeout(20)
            ->withHeaders([
                'apikey' => $anon,
                'Authorization' => 'Bearer '.$accessToken,
            ])
            ->get($base.'/auth/v1/user');

        if (! $response->successful()) {
            return null;
        }

        $id = (string) ($response->json('id') ?? '');
        $email = strtolower(trim((string) ($response->json('email') ?? '')));

        if ($id === '' || $email === '') {
            return null;
        }

        return ['id' => $id, 'email' => $email];
    }

    public function resolveLocalUser(string $supabaseUserId, string $email): User
    {
        $query = User::query()
            ->where(function ($builder) use ($supabaseUserId, $email): void {
                $builder->where('supabase_user_id', $supabaseUserId)
                    ->orWhere('email', $email);

                if (config('hub.shared_uuid_keys')) {
                    $builder->orWhere('id', $supabaseUserId);
                }
            });

        $user = $query->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => ['Perfil Hub nao encontrado para esta conta Supabase. Peça acesso ao administrador.'],
            ]);
        }

        $updates = [];
        if ($user->supabase_user_id !== $supabaseUserId) {
            $updates['supabase_user_id'] = $supabaseUserId;
        }
        if (strtolower((string) $user->email) !== $email) {
            $updates['email'] = $email;
        }

        $hubRole = $this->lookupHubUsuarioRole($supabaseUserId, $email);
        if ($hubRole && $user->role !== $hubRole) {
            $updates['role'] = $hubRole;
        }

        if ($updates !== []) {
            $user->forceFill($updates)->saveQuietly();
        }

        return $user->fresh() ?? $user;
    }

    /**
     * @return array{access_token: string, user: array{id: string, email: string}}
     */
    public function passwordGrant(string $email, string $password): array
    {
        $base = rtrim((string) config('services.supabase.url'), '/');
        $anon = (string) config('services.supabase.anon_key');

        $response = Http::timeout(20)
            ->withHeaders([
                'apikey' => $anon,
                'Authorization' => 'Bearer '.$anon,
                'Content-Type' => 'application/json',
            ])
            ->post($base.'/auth/v1/token?grant_type=password', [
                'email' => $email,
                'password' => $password,
            ]);

        if (! $response->successful()) {
            throw ValidationException::withMessages([
                'email' => ['E-mail ou senha invalidos.'],
            ]);
        }

        $accessToken = (string) ($response->json('access_token') ?? '');
        $id = (string) ($response->json('user.id') ?? '');
        $userEmail = strtolower(trim((string) ($response->json('user.email') ?? $email)));

        if ($accessToken === '' || $id === '') {
            throw ValidationException::withMessages([
                'email' => ['Falha ao autenticar no Supabase Auth.'],
            ]);
        }

        return [
            'access_token' => $accessToken,
            'user' => ['id' => $id, 'email' => $userEmail],
        ];
    }

    public function requestPasswordRecovery(string $email): void
    {
        $base = rtrim((string) config('services.supabase.url'), '/');
        $anon = (string) config('services.supabase.anon_key');
        $redirect = rtrim((string) config('hub.frontend_url'), '/').'/redefinir-senha';

        Http::timeout(20)
            ->withHeaders([
                'apikey' => $anon,
                'Authorization' => 'Bearer '.$anon,
                'Content-Type' => 'application/json',
            ])
            ->post($base.'/auth/v1/recover', [
                'email' => $email,
                'gotrue_meta_security' => [],
                'redirect_to' => $redirect,
            ]);
    }

    private function lookupHubUsuarioRole(string $supabaseUserId, string $email): ?string
    {
        if (config('database.default') !== 'pgsql') {
            return null;
        }

        try {
            $row = DB::table('hub.usuarios')
                ->select(['tipo_usuario', 'tipo', 'status'])
                ->where(function ($builder) use ($supabaseUserId, $email): void {
                    $builder->where('id', $supabaseUserId)
                        ->orWhereRaw('lower(email_institucional) = ?', [$email])
                        ->orWhereRaw('lower(email) = ?', [$email]);
                })
                ->first();
        } catch (\Throwable) {
            return null;
        }

        if (! $row) {
            return null;
        }

        $status = strtolower((string) ($row->status ?? 'ativo'));
        if (! in_array($status, ['ativo', 'active', ''], true)) {
            throw ValidationException::withMessages([
                'email' => ['Conta Hub inativa.'],
            ]);
        }

        $tipo = (string) ($row->tipo_usuario ?? $row->tipo ?? '');

        return $this->mapHubTipoToRole($tipo);
    }

    private function mapHubTipoToRole(string $tipo): ?string
    {
        $normalized = Str::lower(trim(str_replace(' ', '_', $tipo)));
        if ($normalized === '') {
            return null;
        }

        $map = [
            'admin' => HubRole::ADMIN,
            'direcao' => HubRole::ADMIN,
            'secretaria' => HubRole::CONNECT_SECRETARIA,
            'connect_secretaria' => HubRole::CONNECT_SECRETARIA,
            'connect_diretor' => HubRole::CONNECT_DIRETOR,
            'connect_aqv' => HubRole::CONNECT_AQV,
            'aqv' => HubRole::CONNECT_AQV,
            'professor' => HubRole::CONNECT_PROFESSOR,
            'connect_professor' => HubRole::CONNECT_PROFESSOR,
            'empresa' => HubRole::CONNECT_EMPRESA,
            'connect_empresa' => HubRole::CONNECT_EMPRESA,
            'aluno' => HubRole::CONNECT_ALUNO,
            'connect_aluno' => HubRole::CONNECT_ALUNO,
            'manutencao' => HubRole::GRID_FUNCIONARIO,
            'gerente_manutencao' => HubRole::GRID_CHEFE,
            'grid_chefe' => HubRole::GRID_CHEFE,
            'grid_funcionario' => HubRole::GRID_FUNCIONARIO,
            'grid_professor' => HubRole::GRID_PROFESSOR,
            'grid_secretaria' => HubRole::GRID_SECRETARIA,
            'safe_aqv' => HubRole::SAFE_AQV,
            'safe_professor' => HubRole::SAFE_PROFESSOR,
            'safe_portaria' => HubRole::SAFE_PORTARIA,
            'portaria' => HubRole::SAFE_PORTARIA,
        ];

        return $map[$normalized] ?? null;
    }
}
