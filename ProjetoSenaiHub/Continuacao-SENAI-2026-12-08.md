# Continuação SENAI HUB — 08/12/2026 (fechamento)

Branch: `cursor/hub-supabase-completo-85ad` → merge em `integracao/hub-supabase`  
Projeto: `nmaftnueudtwizccenrm` · Cloudinary: `db9yjt5er` / `senai_hub_signed`

## Feito neste fechamento

1. **Supabase Auth no Hub** (`HUB_USE_SUPABASE_AUTH=true`)
   - Guard `supabase` (JWT via `/auth/v1/user`)
   - Login Laravel faz password-grant no Auth (mesmo do Mobile) e devolve `access_token`
   - Resolve `User` por `supabase_user_id` / e-mail / UUID e sincroniza papel a partir de `hub.usuarios`
   - Safe REST Laravel só no Sanctum; no modo Auth o Safe fica no RPC/SDK Mobile

2. **UUID compartilhado** (`DB_SHARED_UUID_KEYS=true`)
   - Trait `UsesSharedUuidKeys` em User, Grid*, Connect* principais e HubNotification

3. **Cloudinary só imagens** (`HUB_MEDIA_DRIVER=cloudinary_images`)
   - Perfil / inventário / evidência imagem → Cloudinary + `hub.arquivos`
   - PDF/anexo genérico de contrato e chamado não-imagem → disco local

4. **Scripts**
   - `scripts/Iniciar-Hub-Supabase.ps1` + `Entrada-Hub-Supabase.php`
   - Pacote SQL em `sql/000`–`008`

## No Note_Gabriel (ordem)

```powershell
cd "C:\Users\Gabriel\OneDrive\Desktop\Git Hub\Projeto_4DEV\ProjetoSenaiHub"
git fetch origin
git checkout integracao/hub-supabase
git pull
```

`.env` do backend (além do que o Iniciar injeta):

```env
HUB_USE_SUPABASE_AUTH=true
DB_SHARED_UUID_KEYS=true
HUB_MEDIA_DRIVER=cloudinary_images
SUPABASE_SERVICE_ROLE_KEY=...
HUB_UPLOAD_SERVICE_TOKEN=...
SUPABASE_DEFAULT_ENVIADO_POR=<uuid hub.usuarios>
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

Edge secret: `HUB_UPLOAD_SERVICE_TOKEN` = mesmo valor.  
SQL Editor se faltar coluna: `sql/008_midia_cloudinary_compartilhada.sql`  
`php artisan migrate`  
Tethering → `.\scripts\Iniciar-Hub-Supabase.ps1`

## Teste de equivalência Mobile

1. Login web com conta que existe em Auth **e** `hub.usuarios`
2. Foto de perfil no Hub → URL Cloudinary + linha em `hub.arquivos` → aparece no Mobile
3. Chamado com imagem → Mobile lê o mesmo chamado (UUID)
4. PDF de contrato no Hub → fica em disco/local URL (não exige Cloudinary)
