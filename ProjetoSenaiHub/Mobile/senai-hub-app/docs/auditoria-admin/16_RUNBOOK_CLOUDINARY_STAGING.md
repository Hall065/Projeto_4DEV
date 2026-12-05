# Runbook de staging — upload assinado do Cloudinary

Status: preparado localmente; **não executado em produção**.

## Pré-condições

1. Usar projeto Supabase de staging sem dados ou contas reais.
2. Criar no Cloudinary um upload preset exclusivo, por exemplo `senai_hub_signed`.
3. Desabilitar upload unsigned no preset, limitar a 8 MB e permitir somente `jpg`, `jpeg`, `png`, `webp` e `heic`.
4. Configurar somente nos secrets da Edge Function:
   - `CLOUDINARY_CLOUD_NAME`;
   - `CLOUDINARY_API_KEY`;
   - `CLOUDINARY_API_SECRET`;
   - `CLOUDINARY_SIGNED_UPLOAD_PRESET`;
   - `CORS_ALLOWED_ORIGINS`, com origens exatas separadas por vírgula.
5. Não criar variável `EXPO_PUBLIC_CLOUDINARY_*`.

## Ordem segura de validação

1. Aplicar as migrations candidatas em banco vazio ou clone de staging e executar `supabase test db`.
2. Publicar `cloudinary-sign-upload` somente em staging.
3. Confirmar que requisições sem JWT, de perfil inativo, papel incorreto, MIME proibido ou arquivo maior que 8 MB falham antes do Cloudinary.
4. Confirmar upload JPEG/PNG permitido com conta fictícia de cada área autorizada.
5. Confirmar `public_id` iniciado por `senai-hub/<auth.uid()>/<finalidade>/`, `overwrite=false` e owner em `hub.arquivos` igual ao `auth.uid()`.
6. Forçar falha no insert de metadata e verificar que o delete token remove o asset.
7. Reutilizar a assinatura e confirmar que o segundo upload não sobrescreve o primeiro.
8. Conferir nos bundles exportados que não existem preset unsigned, API secret ou service role.

## Rollback de staging

- Reverter a Edge Function para a versão anterior apenas em staging.
- Corrigir banco com nova migration revisada; não editar migration já aplicada.
- Revogar/rotacionar imediatamente `CLOUDINARY_API_SECRET` se ele aparecer em log, bundle ou artefato.

Deploy, migration remota, alteração de preset e rotação de segredo em produção exigem autorização explícita no momento da ação.
