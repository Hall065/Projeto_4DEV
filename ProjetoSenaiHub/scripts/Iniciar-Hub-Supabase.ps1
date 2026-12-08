param(
    [ValidateSet(8080, 8083)]
    [int]$Porta = 8080,
    [switch]$Recompilar
)

$ErrorActionPreference = 'Stop'
$raiz = 'C:\laragon'
$projeto = 'C:\Users\Gabriel\OneDrive\Desktop\Git Hub\Projeto_4DEV\ProjetoSenaiHub\Senai HUB'
$apache = Join-Path $raiz 'bin\apache\httpd-2.4.71-261112-Win64-VS18'
$php = Join-Path $raiz 'bin\php\php-8.5.13-Win32-vs17-x64'
$local = Join-Path $raiz 'usr\senai-hub'
New-Item -ItemType Directory -Force $local | Out-Null
$env:SENAI_BACKEND = (Join-Path $projeto 'backend').Replace('\','/')
$mobile = Join-Path (Split-Path $projeto -Parent) 'Mobile\senai-hub-app'
$publica = @{}
foreach ($linha in (Get-Content -LiteralPath "$mobile\.env")) {
    if ($linha -match '^(EXPO_PUBLIC_SUPABASE_URL|EXPO_PUBLIC_SUPABASE_ANON_KEY|EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY)=(.*)$') {
        $publica[$Matches[1]] = $Matches[2].Trim()
    }
}
$url = $publica['EXPO_PUBLIC_SUPABASE_URL']
$chave = $publica['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY']
if (!$chave) { $chave = $publica['EXPO_PUBLIC_SUPABASE_ANON_KEY'] }
if ($url -ne 'https://nmaftnueudtwizccenrm.supabase.co' -or !$chave) {
    throw 'URL ou chave pública do projeto Senai Hub ausente.'
}
$desktop = [Environment]::GetFolderPath('Desktop')
$arquivoSenha = Join-Path $desktop 'Senha Banco de Dados.txt'
if (!(Test-Path -LiteralPath $arquivoSenha)) {
    $arquivoSenha = 'C:\Users\Gabriel\OneDrive\Desktop\Senha Banco de Dados.txt'
}
$confPrivada = $PSScriptRoot
$ca = Join-Path $raiz 'etc\ssl\senai-supabase-ca.crt'
$entry = Join-Path $confPrivada 'Entrada-Hub-Supabase.php'
$build = Join-Path $local 'dist-supabase'
$env:VITE_API_URL = '/api'
$env:VITE_SUPABASE_URL = $url
$env:VITE_SUPABASE_PUBLISHABLE_KEY = $chave
if ($Recompilar -or !(Test-Path -LiteralPath "$build\index.html")) {
    Push-Location "$projeto\frontend"
    try {
        npm.cmd run build -- --outDir $build --emptyOutDir
        if ($LASTEXITCODE -ne 0) { throw 'Falha na compilação do frontend Supabase.' }
    } finally {
        Pop-Location
    }
}
$env:HUB_USE_SUPABASE_AUTH = 'true'
$env:SUPABASE_URL = $url
$env:SUPABASE_PUBLISHABLE_KEY = $chave
$env:SUPABASE_ANON_KEY = $chave
$env:HUB_MEDIA_DRIVER = 'cloudinary_images'
$env:CLOUDINARY_CLOUD_NAME = 'db9yjt5er'
$env:CLOUDINARY_SIGNED_UPLOAD_PRESET = 'senai_hub_signed'
$env:CLOUDINARY_FOLDER = 'senai-hub'
# Segredos Cloudinary: arquivo local (não versionado), mesmo padrão da senha do banco
$arquivoCloudinary = Join-Path $desktop 'Cloudinary Hub.env'
if (!(Test-Path -LiteralPath $arquivoCloudinary)) {
    $arquivoCloudinary = 'C:\Users\Gabriel\OneDrive\Desktop\Cloudinary Hub.env'
}
if (Test-Path -LiteralPath $arquivoCloudinary) {
    foreach ($linha in (Get-Content -LiteralPath $arquivoCloudinary)) {
        if ($linha -match '^(CLOUDINARY_API_KEY|CLOUDINARY_API_SECRET|HUB_UPLOAD_SERVICE_TOKEN|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_DEFAULT_ENVIADO_POR)=(.*)$') {
            Set-Item -Path "env:$($Matches[1])" -Value $Matches[2].Trim()
        }
    }
}
if (!$env:CLOUDINARY_API_KEY -or !$env:CLOUDINARY_API_SECRET) {
    Write-Warning 'Cloudinary API key/secret ausentes. Crie Desktop\Cloudinary Hub.env com CLOUDINARY_API_KEY e CLOUDINARY_API_SECRET (mesmos da Edge). Uploads do Hub vão falhar até isso.'
}
if (!$env:HUB_UPLOAD_SERVICE_TOKEN) {
    Write-Warning 'HUB_UPLOAD_SERVICE_TOKEN ausente. Inclua no Desktop\Cloudinary Hub.env e no secret da Edge cloudinary-sign-upload.'
}
$env:CLOUDINARY_SIGN_MODE = if ($env:CLOUDINARY_SIGN_MODE) { $env:CLOUDINARY_SIGN_MODE } else { 'auto' }
$env:DB_CONNECTION = 'pgsql'
$env:DB_SHARED_UUID_KEYS = 'true'
$env:DB_HOST = 'aws-1-sa-east-1.pooler.supabase.com'
$env:DB_PORT = '5432'
$env:DB_DATABASE = 'postgres'
$env:DB_USERNAME = 'postgres.nmaftnueudtwizccenrm'
$env:DB_PASSWORD = (Get-Content -LiteralPath $arquivoSenha -Raw).Trim() -replace '^(?:senha|password|pass|postgres|banco|database)\b[\p{L} _.()-]*[:=][ \t]+',''
if (!$env:DB_PASSWORD -or $env:DB_PASSWORD -match '[\r\n]') { throw 'Formato de senha inválido.' }
$env:DB_SSLMODE = 'verify-full'
$env:DB_SSLROOTCERT = $ca.Replace('\','/')
$env:SESSION_DRIVER = 'array'
$env:CACHE_STORE = 'file'
$env:QUEUE_CONNECTION = 'sync'
foreach ($arquivo in @("$build\index.html", "$php\php8apache2_4.dll", "$apache\bin\httpd.exe", $entry, $ca)) {
    if (!(Test-Path -LiteralPath $arquivo)) { throw "Arquivo necessário ausente: $arquivo" }
}
New-Item -ItemType Directory -Force $local | Out-Null
$env:Path = "$php;$env:Path"
$env:PHPRC = $php
$env:DB_URL = ''
$env:MAIL_MAILER = 'array'
$env:APP_DEBUG = 'false'
$env:APP_URL = 'http://127.0.0.1:$Porta'
$config = @"
ServerRoot "$apache"
ServerName 127.0.0.1
Listen 127.0.0.1:$Porta
PidFile "$local/httpd-supabase-$Porta.pid"
ErrorLog "$local/apache-supabase-$Porta-error.log"
LoadModule mpm_winnt_module modules/mod_mpm_winnt.so
LoadModule authz_core_module modules/mod_authz_core.so
LoadModule alias_module modules/mod_alias.so
LoadModule dir_module modules/mod_dir.so
LoadModule mime_module modules/mod_mime.so
LoadModule rewrite_module modules/mod_rewrite.so
LoadModule php_module "$php/php8apache2_4.dll"
PHPIniDir "$php"
TypesConfig conf/mime.types
DirectoryIndex index.html
ServerTokens Prod
DocumentRoot "$build"
<Directory />
    AllowOverride None
    Require all denied
</Directory>
<Directory "$build">
    Require all granted
    Options -Indexes
    FallbackResource /index.html
</Directory>
RewriteEngine On
RewriteRule "^/api(?:/|$)" "/_senai_api.php" [PT]
Alias "/_senai_api.php" "$entry"
<Directory "$confPrivada">
    AllowOverride None
    Require all denied
    <Files "Entrada-Hub-Supabase.php">
        Require all granted
        SetHandler application/x-httpd-php
    </Files>
</Directory>
Alias "/storage/" "$projeto/backend/storage/app/public/"
<Directory "$projeto/backend/storage/app/public">
    Require all granted
    Options -Indexes -ExecCGI
</Directory>
"@
$config = $config.Replace('\', '/')
$conf = Join-Path $local "httpd-supabase-$Porta.conf"
# O MPM do pacote Windows pode estar compilado no próprio httpd.
if ((& "$apache\bin\httpd.exe" -l) -match 'mpm_winnt.c') {
    $config = $config.Replace('LoadModule mpm_winnt_module modules/mod_mpm_winnt.so', '')
}
[IO.File]::WriteAllText($conf, $config)
& "$apache\bin\httpd.exe" -t -f $conf
if ($LASTEXITCODE -ne 0) { throw 'Configuração Apache inválida.' }
& "$apache\bin\httpd.exe" -f $conf
exit $LASTEXITCODE
