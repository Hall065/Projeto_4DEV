<?php

return [
    /*
    |--------------------------------------------------------------------------
    | E-mail transacional (padrão confeccaoTB → Hub)
    |--------------------------------------------------------------------------
    |
    | notification_email: caixa usada quando redirect_all está ativo (dev/testes).
    | redirect_all: em ambientes não-produção, todos os e-mails vão para notification_email.
    |
    | O envio em si usa HubMailDispatcher + HubNotificationMail (equivalente a
    | AtelierNotifier + AtelierMail do projeto confeccaoTB).
    */
    'mail' => [
        'notification_email' => env('HUB_NOTIFICATION_EMAIL', 'hall065.2022@gmail.com'),
        'redirect_all' => env('HUB_REDIRECT_ALL_MAIL', env('APP_ENV') !== 'production'),
    ],

    'frontend_url' => env('FRONTEND_URL', 'http://127.0.0.1:5173'),

    /*
    | Auth da API: true = mesmo Supabase Auth do Mobile (JWT).
    | false = Sanctum local (SQLite/Laragon clássico).
    */
    'use_supabase_auth' => filter_var(env('HUB_USE_SUPABASE_AUTH', false), FILTER_VALIDATE_BOOLEAN),

    /*
    | Chaves UUID textuais nos modelos (public.users / grid_tickets views).
    | Ativar junto com DB pgsql do projeto nmaftnueudtwizccenrm.
    */
    'shared_uuid_keys' => filter_var(env('DB_SHARED_UUID_KEYS', false), FILTER_VALIDATE_BOOLEAN),

    /*
    | Mídia: cloudinary_images = só imagens (perfil/aluno/evidência);
    | cloudinary_all = anexos também (legado); local = disco.
    */
    'media_driver' => env('HUB_MEDIA_DRIVER', 'cloudinary_images'),

    /*
    | Posições no mapa 3D do campus: true = simulação (demo), false = ocultar aviso (futuro: coords reais).
    */
    'campus_map_simulation' => env('CAMPUS_MAP_SIMULATION', true),

    /*
    | Metadados dos blocos do campus (fonte única para mapa 3D e APIs públicas).
    | Gerados a partir de salas-geo.json — regenerar com:
    |   node frontend/scripts/generate-campus-rooms.mjs
    */
    'campus_blocks' => require __DIR__.'/campus_blocks.generated.php',

    /*
    | Catálogo de salas (id estável A-0-11, centróide em dm).
    | Regenerar com o mesmo script do frontend.
    */
    'campus_rooms' => require __DIR__.'/campus_rooms.generated.php',
];
