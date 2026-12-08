# Continuação SENAI HUB — 08/12/2026

Integração **presentation-ready** do armazenamento de mídia Web ↔ Mobile (Cloudinary + `hub.arquivos`), sem disco local como fonte canônica.

**Branch:** `integracao/hub-supabase`  
**Projeto Supabase:** `nmaftnueudtwizccenrm`  
**Cloudinary:** cloud `db9yjt5er` · preset `senai_hub_signed` · pasta `senai-hub`

---

## O que mudou

### Hub Web (Laravel)

- Novos serviços em `Senai HUB/backend/app/Services/Media/`:
  - `CloudinarySignClient` — chama Edge `cloudinary-sign-upload` (ou assina local em fallback)
  - `CloudinaryUploader` — POST assinado no Cloudinary
  - `HubArquivosRepository` — insert/delete em `hub.arquivos` via service role
  - `HubMediaUploadService` — orquestra o contrato Mobile
- Serviços atualizados (não usam mais `Storage::disk('public')` como canônico):
  - `GridTicketAttachmentService`
  - `ConnectContractAttachmentService`
  - `InventoryImageResolver::storeUpload`
  - `AuthService::updateAvatar`
- Migration `2026_12_08_180000_add_cloudinary_arquivo_id_to_media_tables.php`:
  - `arquivo_id` / `url` / `public_id` em anexos
  - `foto_arquivo_id` em users e inventário
  - `users.supabase_user_id` para mapear `enviado_por`

### Edge Function

- `cloudinary-sign-upload` aceita header `x-hub-upload-token` (= secret `HUB_UPLOAD_SERVICE_TOKEN`)
- Permite `resourceType: raw` (PDF) para o Hub Laravel; Mobile continua image-only com JWT do usuário

### Mobile

- Confirmado: cliente usa só `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (compat `ANON_KEY`)
- Removidos dual-writes de anexo/foto que conflitavam com o contrato Web (`arquivo_id` / `foto_arquivo_id` + URL Cloudinary)

---

## Setup no PC do Gabriel (Laragon) — antes da demo

1. `git fetch && git checkout integracao/hub-supabase && git pull`
2. Em `Senai HUB/backend/.env` (valores **não** vão no git):

```env
SUPABASE_URL=https://nmaftnueudtwizccenrm.supabase.co
SUPABASE_ANON_KEY=<publishable ou anon>
SUPABASE_SERVICE_ROLE_KEY=<service_role — só Laravel>
HUB_UPLOAD_SERVICE_TOKEN=<gere um token longo e aleatório>
SUPABASE_DEFAULT_ENVIADO_POR=<uuid de hub.usuarios do admin demo>
CLOUDINARY_CLOUD_NAME=db9yjt5er
CLOUDINARY_API_KEY=<já usado no Edge>
CLOUDINARY_API_SECRET=<já usado no Edge>
CLOUDINARY_SIGNED_UPLOAD_PRESET=senai_hub_signed
CLOUDINARY_SIGN_MODE=auto
```

3. No Supabase (projeto `nmaftnueudtwizccenrm`):
   - Redeploy Edge:  
     `npx supabase functions deploy cloudinary-sign-upload --project-ref nmaftnueudtwizccenrm`
   - Secret:  
     `npx supabase secrets set HUB_UPLOAD_SERVICE_TOKEN=<mesmo do .env>`
   - Confirmar secrets `CLOUDINARY_*` já salvos

4. Migrar Hub:  
   `php artisan migrate`

5. Ideal: vincular `users.supabase_user_id` ao UUID de `hub.usuarios` (ou confiar no match por e-mail / `SUPABASE_DEFAULT_ENVIADO_POR`)

---

## Como demonstrar amanhã

> **Wi‑Fi SENAI:** use tether do celular (rede do SENAI costuma bloquear APIs externas).

### Roteiro curto (5–7 min)

1. **Mobile** — login → abrir chamado com foto → mostrar URL `res.cloudinary.com` e linha em `hub.arquivos` (Table Editor).
2. **Hub Web** — Grid → anexar imagem no chamado → URL Cloudinary na UI + mesmo `hub.arquivos`.
3. **Contrato** — Connect → gerar/anexar PDF → `arquivo_id` preenchido (raw no Cloudinary).
4. **Inventário / avatar** — upload de imagem → `foto_arquivo_id` + URL Cloudinary (sem `/storage/...`).

### Checklist de sucesso

- [ ] Nenhum anexo novo em `storage/app/public/tickets|contracts|inventory|avatars` como canônico
- [ ] `hub.arquivos` recebe `url_segura`, `public_id`, `tipo_arquivo`, `tamanho_bytes`, `enviado_por`, `relacionamento_*`
- [ ] Mobile e Web leem a mesma URL Cloudinary
- [ ] Edge `cloudinary-sign-upload` responde 200 (user JWT **ou** `x-hub-upload-token`)

---

## Blockers / o que só o Gabriel pode fazer

| Item | Por quê |
|------|---------|
| Colar `SUPABASE_SERVICE_ROLE_KEY` e `CLOUDINARY_*` no `.env` Laragon | Segredos não estão (e não devem estar) no repositório |
| Definir `HUB_UPLOAD_SERVICE_TOKEN` + secret no Edge | Token compartilhado Hub↔Edge |
| `SUPABASE_DEFAULT_ENVIADO_POR` ou sync de e-mails | FK `enviado_por` → `hub.usuarios.id` |
| Redeploy da Edge Function | Código novo do service token |
| Tethering na demo | Egress SENAI |

---

## Nota de arquitetura (sem gambiarra)

- Mobile continua: JWT Supabase → Edge → Cloudinary → `hub.arquivos`
- Hub Web (Sanctum): Laravel → Edge com `x-hub-upload-token` → Cloudinary → `hub.arquivos` (service role)
- `relacionamento_id` no Hub usa UUIDv5 estável (`HubRelationshipUuid`) porque PKs Laravel ainda são int; Mobile já usa UUID nativo
- Disco local só permanece como leitura legacy de anexos antigos
