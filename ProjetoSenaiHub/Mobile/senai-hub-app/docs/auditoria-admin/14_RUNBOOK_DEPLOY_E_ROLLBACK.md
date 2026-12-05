# Runbook de deploy e rollback — Fase B

Status: preparado; **nenhuma etapa remota foi executada**.

## Regras obrigatórias

- Promover primeiro em staging isolado, com contas e dados sintéticos.
- Confirmar o project ref e fazer backup antes de qualquer alteração.
- Não usar produção para testes nem aplicar `db push`, functions, Auth/RLS ou secrets sem autorização explícita no momento da ação.
- Não editar migration aplicada. Rollback de banco deve ser forward-only por nova migration revisada.
- Não usar `--include-all`, `--force`, reset remoto ou comandos destrutivos automáticos.

## 1. Pré-flight local

```bash
npm ci
npm run ci:check
git diff --check
```

Confirmar que o manifesto relata 18 migrations/7 funções e registrar o SHA do commit candidato. Revisar `git status` para excluir arquivos do usuário e artefatos `reports/`.

## 2. Banco vazio e staging

1. Criar/selecionar projeto Supabase de staging sem dados reais.
2. Vincular explicitamente o CLI ao project ref de staging e conferir o destino duas vezes.
3. Recriar o schema em banco vazio com o histórico versionado.
4. Executar `supabase test db` e interromper a promoção em qualquer falha.
5. Fazer dry-run do diff/push quando suportado pelo CLI instalado; revisar SQL antes de aplicar.
6. Aplicar, nesta ordem, as migrations novas:
   1. `20261102090207_harden_grid_and_exposed_tables.sql`;
   2. `20261102090508_identity_administration_audit.sql`;
   3. `20261102094500_harden_function_execution.sql`;
   4. `20261102111500_harden_media_upload_ownership.sql`;
   5. `20261102113000_safe_dashboard_metrics.sql`;
   6. `20261102114500_location_consent_and_retention.sql`.
7. Reexecutar pgTAP, Supabase Advisors e consultas de grants/policies. Comparar com o manifesto e guardar as saídas como artefatos da promoção.

Gate: não avançar se `anon` mantiver CRUD, se função trigger estiver executável pelo cliente, se policies permitirem perfil inativo ou se contagens SAFE divergirem.

## 3. Edge Functions em staging

Configurar secrets somente em staging. Nunca expor `SUPABASE_SERVICE_ROLE_KEY` ou secrets Cloudinary em `EXPO_PUBLIC_*`.

Implantar primeiro `create-user-profile`, validar matriz de papéis e auditoria; depois implantar `cloudinary-sign-upload` e seguir `16_RUNBOOK_CLOUDINARY_STAGING.md`.

Testes mínimos:

- JWT ausente/inválido, perfil inativo e papel fora da matriz → negados;
- criação/edição/reset/exclusão permitidos somente abaixo do privilégio do caller e auditados sem senha/PII desnecessária;
- upload fora do MIME/tamanho/finalidade → negado;
- falha de metadata → asset compensado pelo delete token.

## 4. Auth, recuperação e privacidade em staging

- Ativar proteção contra senhas vazadas e manter mínimo compatível com 12 caracteres.
- Cadastrar URLs web e `senaihubapp://redefinir-senha` na allowlist de redirect.
- Testar convite e recuperação com caixa de e-mail fictícia; código PKCE deve ser aceito uma vez.
- Testar consentimento de localização concedido/revogado em Android e iOS. Validar política LGPD/DPIA antes de agendar purge.
- Se aprovada, agendar `connect.purge_expired_student_locations(30)` com service role/cron controlado e monitorado.

## 5. Smoke de aplicação em staging

- Executar matriz completa de `15_MATRIZ_TESTES_POS_CORRECAO.md`.
- Validar cada papel com conta sintética, logout/expiração, rotas diretas, CRUD autorizado/negado, SAFE >100 itens e upload.
- Testar 320 px, tablet, claro/escuro, teclado, leitor de tela e localização background em dispositivos.
- Gerar builds candidatos Android/iOS somente após todos os gates verdes.

## 6. Promoção para produção

Exige nova autorização explícita. Repetir backup, confirmação do project ref e gates; promover o mesmo artefato/commit aprovado em staging, em janela controlada. Aplicar banco antes das funções que dependem dele. Monitorar Auth, erros das functions, negações RLS, upload e latência SAFE.

## Rollback

1. Interromper tráfego/deploy adicional e registrar o horário/versão.
2. Edge Functions: republicar a versão previamente aprovada.
3. Secrets: revogar/rotacionar se houver suspeita de exposição.
4. Banco: aplicar migration corretiva forward-only previamente revisada; restaurar backup somente como incidente formal e com aprovação específica.
5. Cliente: retirar o release pelos canais oficiais ou promover o build anterior.
6. Reexecutar smoke e documentar o incidente.

## Próxima ação exata

Obter um project ref de staging vazio e autorização explícita para vincular o CLI; então executar o pré-flight, a recriação do banco vazio e `supabase test db`. Não iniciar pela produção.
