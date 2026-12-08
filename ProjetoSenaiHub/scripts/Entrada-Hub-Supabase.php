<?php

declare(strict_types=1);

use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

define('LARAVEL_START', microtime(true));
$backend = getenv('SENAI_BACKEND');
if ($backend === false) {
    http_response_code(503);
    exit;
}

require $backend.'/vendor/autoload.php';
$app = require $backend.'/bootstrap/app.php';
$app->usePublicPath($backend.'/public');

$request = Request::capture();
if (! $request->headers->has('Authorization') && function_exists('getallheaders')) {
    $headers = array_change_key_case(getallheaders(), CASE_LOWER);
    if (isset($headers['authorization'])) {
        $request->headers->set('Authorization', $headers['authorization']);
    }
}

$app->instance('request', $request);
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

if (config('database.default') !== 'pgsql' || config('auth.api_guard') !== 'supabase') {
    http_response_code(503);
    exit;
}

Http::globalOptions(['verify' => 'C:/laragon/etc/ssl/cacert.pem']);

$response = $kernel->handle($request);
if ($request->is('api/health') && $response->getStatusCode() === 200) {
    try {
        $setting = \Illuminate\Support\Facades\DB::selectOne('show transaction_read_only');
        $response->headers->set('X-Senai-Database-Mode', $setting->transaction_read_only === 'off' ? 'read-write' : 'read-only');
    } catch (Throwable) {
        $response->setStatusCode(503);
    }
}
$response->send();
$kernel->terminate($request, $response);
