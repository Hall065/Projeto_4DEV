# Merge a branch de midia Cloudinary na integracao local e faz push.
# Execute no Note_Gabriel, a partir de ProjetoSenaiHub ou Projeto_4DEV.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $root 'Senai HUB'))) {
  $root = Join-Path $root 'ProjetoSenaiHub'
}

Set-Location $root
Write-Host "Repo: $root"

git fetch origin
git checkout integracao/hub-supabase
if ($LASTEXITCODE -ne 0) {
  throw 'Branch integracao/hub-supabase nao encontrada. Confirme o nome com: git branch'
}

git merge --no-edit origin/cursor/hub-cloudinary-shared-85ad
if ($LASTEXITCODE -ne 0) {
  throw 'Merge com conflito. Resolva e rode git push -u origin integracao/hub-supabase'
}

git push -u origin integracao/hub-supabase
Write-Host ''
Write-Host 'OK. Proximos passos:'
Write-Host '1) No .env do Laravel Hub, confirme CLOUDINARY_* e HUB_MEDIA_DRIVER=cloudinary'
Write-Host '2) No Supabase SQL Editor, rode 008_midia_cloudinary_compartilhada.sql se ainda nao aplicou'
Write-Host '3) Iniciar-Hub-Supabase.ps1 + Mobile Expo (tethering)'
