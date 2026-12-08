# Entrega mídia Cloudinary compartilhada — 8 dez 2026

## Objetivo

Web (Senai HUB) e Mobile usam o **mesmo** contrato de mídia no Supabase, sem disco local Laragon como fonte canônica e sem fallbacks de colunas no client.

## Contrato canônico

| Peça | Uso |
| --- | --- |
| Cloudinary `db9yjt5er` + preset `senai_hub_signed` | Arquivo binário |
| `hub.arquivos` | Metadados (`url_segura`, `public_id`, `tipo_arquivo`, `enviado_por`, relacionamento) |
| `grid.anexos_chamado` | Vínculo chamado ↔ arquivo (`arquivo_id`, `tipo`, `url`) |
| `hub.usuarios.foto_arquivo_id` + `foto_url` | Foto de perfil |

## Hub web (Laravel)

- `CloudinaryMediaService` assina upload (SHA-256, mesmo contrato da Edge `cloudinary-sign-upload`).
- Anexos de chamado/contrato e imagem de inventário gravam Cloudinary + `hub.arquivos`.
- Chamados também inserem em `grid.anexos_chamado` para o Mobile enxergar o anexo.
- Driver: `HUB_MEDIA_DRIVER=cloudinary` (padrão). `local` só para SQLite de ensaio.
- Variáveis: ver `Senai HUB/backend/.env.example`.

## Mobile

- Removidos payloads alternativos em upload de anexo e atualização de foto.
- Insert único em `hub.arquivos` e `grid.anexos_chamado`.

## SQL

Aplicar `008_midia_cloudinary_compartilhada.sql` no SQL Editor se as colunas espelho ainda não existirem.

## Demo amanhã

1. Tethering/hotspot (Wi‑Fi SENAI bloqueia Postgres do Hub).
2. Secrets Cloudinary já salvos na Edge; replicar as mesmas quatro variáveis no `.env` do Laravel Hub.
3. Hub: `Iniciar-Hub-Supabase.ps1` → http://127.0.0.1:8080/login
4. Mobile: Expo com `EXPO_PUBLIC_SUPABASE_URL` + publishable key.
5. Teste cruzado: anexar imagem no Hub → abrir o mesmo chamado no Mobile (e vice-versa).

## Branch

`cursor/hub-cloudinary-shared-85ad` (a partir de `main`).

A branch local `integracao/hub-supabase` (@ ~40db49e) ainda precisa ser **pushed do Note_Gabriel** para o GitHub — contém Auth Supabase + UUID shared keys. Esta entrega de mídia é mergeável em cima dela.
