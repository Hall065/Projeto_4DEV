<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class PublicConfigController extends Controller
{
    public function index(): JsonResponse
    {
        $apiGuard = (string) config('auth.api_guard', 'sanctum');

        return response()->json([
            'data' => [
                'campus_map_simulation' => (bool) config('hub.campus_map_simulation', true),
                'campus_blocks' => config('hub.campus_blocks', []),
                'auth_mode' => $apiGuard === 'supabase' ? 'supabase' : 'sanctum',
                'api_guard' => $apiGuard,
                'shared_uuid_keys' => (bool) config('hub.shared_uuid_keys', false),
                'media_driver' => (string) config('hub.media_driver', 'cloudinary_images'),
                'supabase_url' => $apiGuard === 'supabase'
                    ? (string) config('services.supabase.url')
                    : null,
            ],
        ]);
    }
}
