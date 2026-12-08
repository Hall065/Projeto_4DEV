<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Supabase (mesmo projeto do Mobile — nmaftnueudtwizccenrm)
    |--------------------------------------------------------------------------
    |
    | service_role_key: apenas no backend Laravel (insert hub.arquivos).
    | hub_upload_service_token: compartilhado com secret HUB_UPLOAD_SERVICE_TOKEN
    | da Edge Function cloudinary-sign-upload.
    */
    'supabase' => [
        'url' => env('SUPABASE_URL', 'https://nmaftnueudtwizccenrm.supabase.co'),
        'anon_key' => env('SUPABASE_ANON_KEY', env('SUPABASE_PUBLISHABLE_KEY')),
        'service_role_key' => env('SUPABASE_SERVICE_ROLE_KEY'),
        'hub_upload_service_token' => env('HUB_UPLOAD_SERVICE_TOKEN'),
        'default_enviado_por' => env('SUPABASE_DEFAULT_ENVIADO_POR'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Cloudinary (cloud db9yjt5er, preset senai_hub_signed, folder senai-hub)
    |--------------------------------------------------------------------------
    |
    | Preferencial: assinatura via Edge cloudinary-sign-upload.
    | Fallback local (sign_mode=local|auto): usa api_secret no Laravel — nunca no frontend.
    */
    'cloudinary' => [
        'cloud_name' => env('CLOUDINARY_CLOUD_NAME', 'db9yjt5er'),
        'api_key' => env('CLOUDINARY_API_KEY'),
        'api_secret' => env('CLOUDINARY_API_SECRET'),
        'signed_upload_preset' => env('CLOUDINARY_SIGNED_UPLOAD_PRESET', 'senai_hub_signed'),
        'sign_mode' => env('CLOUDINARY_SIGN_MODE', 'auto'), // auto|edge|local
    ],

];
