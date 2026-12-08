<?php

namespace App\Providers;

use App\Auth\SupabaseUserResolver;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Auth::viaRequest('supabase', function (Request $request) {
            $token = $request->bearerToken();
            if (! is_string($token) || $token === '') {
                return null;
            }

            /** @var SupabaseUserResolver $resolver */
            $resolver = app(SupabaseUserResolver::class);
            $identity = $resolver->introspectAccessToken($token);
            if (! $identity) {
                return null;
            }

            try {
                return $resolver->resolveLocalUser($identity['id'], $identity['email']);
            } catch (\Throwable) {
                return null;
            }
        });
    }
}
