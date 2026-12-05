# Checkpoint — Fase B do SENAI HUB Mobile

Última atualização: 2026-11-02 11:53 -03:00  
Branch: `codex/fase-b-completa`  
HEAD inicial: `daa3a5d4820c3a9470afbbe40b3f8846dd928457`  
Ambiente remoto Supabase: **produção/desconhecido; somente leitura**  
Estado geral: **implementação local concluída; validação e promoção remotas pendentes de staging/autorização**

## Regras de segurança ativas

- Nenhuma migration, alteração de RLS/Auth, Edge Function ou deploy será aplicada ao ambiente remoto sem autorização explícita no momento da ação.
- Nenhuma conta ou dado real será usado nos testes.
- Nenhum push, merge, release ou commit será realizado sem autorização.
- Os documentos de auditoria preexistentes e quaisquer alterações do usuário serão preservados.

## Registro de etapas

### 2026-11-02 — Retomada e baseline inicial

- Etapa: `ETAPA 0 — Baseline e ambiente seguro`.
- IDs relacionados: todos; preparação para `BUG-001`, `RISK-002` e `BUG-003`.
- Estado: **em implementação**.
- Trabalho concluído:
  - lidos integralmente `AGENTS.md`, `CLAUDE.md`, `README.md`, o prompt mestre e os documentos `00–10`;
  - consultada a documentação oficial atual do Expo e do Supabase;
  - baixado e inspecionado o changelog oficial do Supabase;
  - confirmado branch `main`, HEAD inicial e remote;
  - confirmado que o repositório contém somente `docs/` não rastreado antes das alterações da Fase B.
- Arquivos alterados:
  - `docs/auditoria-admin/12_CHECKPOINT_FASE_B.md` — criado este checkpoint.
- Comandos executados:
  - `git branch --show-current` — `main`;
  - `git rev-parse HEAD` — `daa3a5d4820c3a9470afbbe40b3f8846dd928457`;
  - `git remote -v` — `origin` em `Gabriel-cruz209/Projeto_4DEV`;
  - `git status --short` — `?? docs/`;
  - `node --version` — `v24.14.0`;
  - `npm --version` — `11.19.1`.
- Decisões:
  - tratar o Supabase conectado como produção/desconhecido e mantê-lo estritamente somente leitura;
  - implementar migrations e funções localmente, com validação em banco local ou staging sintético quando disponível.
- Riscos restantes:
  - baseline completo ainda precisa ser repetido nesta execução;
  - banco Supabase local/staging ainda não foi preparado;
  - os achados críticos permanecem ativos no ambiente remoto até implantação posterior autorizada.
- Próxima ação exata:
  - executar `npm ci --ignore-scripts` e todos os gates de baseline; depois exportar metadados somente leitura e iniciar a migration local de contenção de RLS.

## Estado por etapa

| Etapa | Estado | Próxima evidência necessária |
|---|---|---|
| 0 — baseline e ambiente seguro | Concluído localmente | Repetir somente após mudanças amplas |
| 1 — RLS e exposição do banco | Preparado localmente | Executar migration e pgTAP em staging |
| 2 — administração de identidade | Validado localmente | Type-check Deno e integração em staging |
| 3 — migrations e Edge Functions | Parcialmente validado | Executar baseline do banco vazio em staging/Docker |
| 4 — autenticação e recuperação | Validado localmente | Exercitar e-mail/PKCE real em staging |
| 5 — hardening PostgreSQL/Auth | Preparado localmente | Executar migration, pgTAP e Advisor em staging |
| 6 — dependências e Expo | Concluído localmente | Smoke test nativo em staging/dispositivo |
| 7 — Cloudinary | Concluído localmente | Deploy e integração somente em staging autorizado |
| 8 — testes e CI | Concluído localmente | Executar workflow remoto após autorização de push |
| 9 — i18n, escala, desempenho e UX | Concluído no escopo local seguro | Repetir matriz autenticada/nativa em staging e dispositivos |

### 2026-11-02 06:11 -03:00 — Baseline concluído e P0 preparado localmente

- Etapas: `ETAPA 0`, `ETAPA 1` e `ETAPA 2`.
- IDs tratados: `BUG-001`, `RISK-002`, `BUG-003`, `RISK-009` (parcial) e `BUG-012`.
- Estado:
  - etapa 0: **concluída localmente**;
  - etapa 1: **em implementação; migration e testes preparados, execução em staging pendente**;
  - etapa 2: **validada localmente no código; integração Supabase/Deno em staging pendente**.
- Trabalho concluído:
  - criada a branch local `codex/fase-b-completa`, sem commit ou push;
  - repetido o baseline local, reproduzindo integralmente os resultados da auditoria;
  - consultados em modo somente leitura policies, grants, helpers e tabelas do Supabase remoto;
  - criada migration idempotente que remove somente as 25 policies Grid genéricas, restringe policies restantes a `authenticated`, fecha grants de `anon`, habilita RLS nas seis tabelas expostas e cria policies mínimas para as duas tabelas de agenda Connect;
  - adicionados 24 testes pgTAP estruturais e negativos de RLS;
  - reescrita `create-user-profile` com matriz chamador→destino, allowlists, bloqueio de caller inativo, auto-administração, papéis equivalentes/superiores e campos desconhecidos;
  - removido o fallback que reutilizava conta existente e podia trocar senha/papel durante criação;
  - criação sem senha fixa passou a usar convite; senha explícita exige 12 caracteres;
  - criada auditoria sem PII para criação, edição, reset, exclusão e troca de papel;
  - UI passou a mostrar somente papéis administráveis pelo caller e a encaminhar edição/exclusão para a Edge Function;
  - removidos senha demo default, guest admin, fallback de perfil ausente para admin e logs de e-mail no login.
- Arquivos alterados nesta etapa:
  - `supabase/migrations/20261102090207_harden_grid_and_exposed_tables.sql`;
  - `supabase/tests/database/rls_hardening.test.sql`;
  - `supabase/migrations/20261102090508_identity_administration_audit.sql`;
  - `supabase/functions/create-user-profile/index.ts`;
  - `supabase/functions/create-user-profile/authorization.ts`;
  - `tests/create-user-profile-authorization.test.mjs`;
  - `src/lib/identity-authorization.ts`;
  - telas e serviços administrativos de usuários, Auth store e login listados por `git status`.
- Comandos e resultados:
  - `npm ci --ignore-scripts` — aprovado; 1.013 pacotes, 70 vulnerabilidades totais;
  - `npx tsc --noEmit` — aprovado antes e após as correções;
  - `npm run lint` — aprovado antes e após as correções;
  - testes existentes — 10/10 aprovados;
  - teste novo de autorização — 8/8 aprovado;
  - `npm run i18n:check` — reprovado com 43 ocorrências, conforme baseline;
  - `npx expo-doctor` — 14/18 checks aprovados;
  - `npm audit --omit=dev` — 57 vulnerabilidades de produção: 2 críticas, 22 altas, 31 moderadas e 2 baixas;
  - export web sem env — reprovado em `supabaseUrl is required`, conforme `BUG-005`;
  - `git diff --check` — aprovado.
- Limitações reais:
  - Docker/PostgreSQL local não está disponível; `supabase test db` e migrations não puderam ser executados localmente;
  - nenhuma migration ou Edge Function foi aplicada ao Supabase remoto;
  - o Supabase remoto continua contendo os achados críticos até implantação posterior autorizada;
  - a Edge Function ainda precisa de type-check Deno e testes de integração em staging.
- Próxima ação exata:
  - reconciliar o histórico `00001–00012` com o schema remoto somente leitura, produzir baseline/runbook de drift e depois implementar Auth/configuração sem tocar produção.

### 2026-11-02 06:43 -03:00 — Governança de deploy e Auth/PKCE validados localmente

- Etapas: `ETAPA 3` e `ETAPA 4`.
- IDs tratados: `BUG-005`, `BUG-012`, `RISK-009` e governança de migrations/Edge Functions.
- Estado:
  - etapa 3: **parcialmente validada**; inventário, hashes e manifesto reproduzíveis concluídos, mas a recriação do banco vazio depende de Docker/PostgreSQL ou staging;
  - etapa 4: **validada localmente**; export, parser de deep link, PKCE e estados de recuperação cobertos, restando integração real de e-mail em staging.
- Trabalho concluído:
  - criado `supabase/deployment-manifest.json` com inventário de 14 migrations e 7 Edge Functions, versões remotas observadas e classificação explícita do que pode ou não ser implantado;
  - criado `scripts/verify-supabase-manifest.mjs` e o gate `npm run supabase:verify` para detectar drift de conteúdo por SHA-256;
  - configurado o cliente Supabase para PKCE, tratamento manual do retorno e inicialização segura quando o build não contém configuração;
  - implementado deep link de recuperação com allowlist de origem/esquema, troca única de código, retry seguro após falha e estado separado da sessão normal;
  - removida enumeração de e-mail na tela de recuperação e exigida senha nova de ao menos 12 caracteres;
  - corrigido `BUG-005`: export web sem `.env` concluído com 37 rotas estáticas;
  - adicionados 7 testes unitários para links web/nativos, origem hostil, esquemas Expo, erro do provedor, código ausente e reutilização.
- Arquivos alterados nesta etapa:
  - `supabase/deployment-manifest.json`;
  - `scripts/verify-supabase-manifest.mjs`;
  - `src/lib/supabase.ts`;
  - `src/lib/auth-recovery.ts`;
  - `src/lib/auth-recovery-url.ts`;
  - `src/stores/password-recovery.store.ts`;
  - `src/services/auth.service.ts`;
  - `app/_layout.tsx`, `app/recuperar-senha.tsx` e `app/redefinir-senha.tsx`;
  - `tests/auth-recovery-url.test.mjs`, `.env.example` e `package.json`.
- Comandos e resultados:
  - `npm run supabase:verify` — aprovado para 14 migrations e 7 funções;
  - `EXPO_NO_DOTENV=1 npx expo export --platform web` — aprovado; 37 rotas, bundle principal de 6,58 MB;
  - `npm run test:auth-recovery` — 7/7 aprovados;
  - `npx tsc --noEmit` — aprovado;
  - `npm run lint` — aprovado.
- Limitações reais:
  - nenhum e-mail real foi enviado e nenhum código PKCE foi trocado contra produção;
  - o bundle web ainda alerta sobre exports inválidos de loaders em `three`, relacionado ao `expo-three` legado;
  - o histórico local anterior não representa sozinho o schema remoto completo; o manifesto impede implantação acidental, mas a baseline de banco vazio ainda precisa de ambiente controlado.
- Próxima ação exata:
  - preparar migration local de hardening das funções PostgreSQL `SECURITY DEFINER`/`search_path`, com base no inventário remoto somente leitura, e adicionar seus testes sem aplicar nada ao Supabase remoto.

### 2026-11-02 07:02 -03:00 — Hardening de funções PostgreSQL preparado

- Etapa: `ETAPA 5`.
- Estado: **preparada localmente; execução bloqueada até existir staging/Docker autorizado**.
- Trabalho concluído:
  - inventariadas em modo somente leitura todas as funções SQL/PLpgSQL próprias de `hub`, `connect`, `grid`, `safe` e `public`;
  - confirmadas 12 rotinas `SECURITY DEFINER` indevidamente executáveis por `anon`;
  - criada migration que fixa `search_path = ''` em funções próprias, sem alterar assinaturas ou corpos;
  - preservados para `authenticated` somente helpers RLS e RPCs SAFE necessários;
  - removido acesso direto de `anon` e acesso direto de clientes às funções exclusivas de triggers;
  - adicionados 4 testes pgTAP agregados para `search_path`, privilégios anônimos, RPCs autenticados e triggers;
  - manifesto Supabase atualizado com hash da 15ª migration.
- Arquivos:
  - `supabase/migrations/20261102094500_harden_function_execution.sql`;
  - `supabase/tests/database/function_hardening.test.sql`;
  - `supabase/deployment-manifest.json`.
- Validações:
  - `npm run supabase:verify` — aprovado: 15 migrations e 7 funções classificadas;
  - `git diff --check` — aprovado, com apenas aviso de normalização LF/CRLF.
- Limitação:
  - migration e pgTAP não foram executados porque não há PostgreSQL/Docker local nem branch de staging; produção permaneceu intocada.
- Próxima ação exata:
  - iniciar `ETAPA 6`: mapear uso de `expo-three`, alinhar pacotes ao SDK 54 sem upgrades forçados, repetir Expo Doctor e reduzir vulnerabilidades com mudanças compatíveis.

### 2026-11-02 08:14 -03:00 — Expo SDK 54 e dependências estabilizados

- Etapa: `ETAPA 6`.
- Estado: **concluída localmente; smoke test nativo ainda depende de dispositivo/staging**.
- Trabalho concluído:
  - removido `expo-three` e seu subgrafo incompatível de 37 pacotes; o mapa 3D agora usa um adaptador local mínimo sobre `three`, `expo-gl`, `expo-file-system` e `expo-asset` do SDK 54;
  - alinhadas as versões Expo recomendadas sem salto de SDK e declarados plugins `expo-asset`/`expo-font`;
  - corrigido `app.config.js` para consumir o objeto `config` oficial e impedir logs do `dotenv` de corromper saídas JSON do Expo;
  - corrigido o preset Babel para não depender do caminho interno de `node_modules`;
  - isolado o cache Metro por caminho de projeto, evitando concorrência com outro processo Expo do usuário;
  - removido `xlsx` vulnerável e substituído por `write-excel-file`, mantendo geração XLSX web/nativa;
  - atualizado `zod` para v4 compatível;
  - fixado React Native do grafo no `0.81.5` do SDK 54 e deduplicado o pacote espúrio `0.88.1` introduzido transitoriamente pelo audit;
  - eliminadas todas as vulnerabilidades críticas e as vulnerabilidades diretas de `xlsx`/`zod`.
- Arquivos principais:
  - `src/lib/three-expo.ts`, `src/components/maps/CampusMap3D.tsx`;
  - `src/lib/spreadsheet-export.ts`, `src/services/export.service.ts`;
  - `tests/spreadsheet-export.test.mjs`;
  - `app.json`, `app.config.js`, `babel.config.js`, `metro.config.js`;
  - `package.json` e `package-lock.json`.
- Validações:
  - testes existentes + novos — 31/31 aprovados;
  - `npx tsc --noEmit` — aprovado;
  - `npm run lint` — aprovado;
  - `npx expo-doctor` — 18/18 checks aprovados;
  - `npx expo install --check` — dependências compatíveis;
  - export web sem `.env` — aprovado, 37 rotas, bundle principal 6,43 MB;
  - `npm audit --omit=dev` — 0 críticas, 5 altas, 54 moderadas e 1 baixa.
- Risco residual aceito nesta etapa:
  - os 5 achados altos restantes pertencem ao toolchain do Expo SDK 54 (`expo-router/query-string`, `image-size` e `postcss`); o audit propõe somente upgrades incompatíveis para SDK 58 ou alterações transitivas de risco. Nenhum `--force` foi aplicado.
- Próxima ação exata:
  - implementar `ETAPA 7`: autenticação/autorização da Edge Function Cloudinary, assinatura restrita, validação de arquivo no cliente, testes e atualização do manifesto, sem deploy remoto.

### 2026-11-02 11:22 -03:00 — Upload Cloudinary assinado e ownership endurecido

- Etapa: `ETAPA 7`.
- Estado: **concluída localmente; deploy, preset e migration remota pendentes de staging/autorização**.
- Trabalho concluído:
  - substituído o upload unsigned direto por autorização assinada na Edge Function `cloudinary-sign-upload`;
  - exigidos JWT válido, perfil ativo, finalidade conhecida e papel autorizado antes da assinatura;
  - restringidos resource type a imagem, MIME a JPEG/PNG/WebP/HEIC e tamanho a 8 MB no cliente e no servidor;
  - derivados no servidor `owner_id`, pasta, `public_id`, contexto, preset e `overwrite=false`, com nonce por autorização;
  - removidas todas as variáveis `EXPO_PUBLIC_CLOUDINARY_*`; API secret e preset passam a existir somente nos secrets da Edge Function;
  - removido o parâmetro cliente `enviadoPor`; o metadata `hub.arquivos.enviado_por` agora vem exclusivamente do `auth.uid()` retornado pelo assinador;
  - implementada compensação pelo delete token se o insert do metadata, o vínculo do chamado ou a atualização do perfil falhar;
  - preparada migration que remove grants/policies anônimas de `hub.arquivos` e `grid.anexos_chamado`, exige perfil ativo e ownership;
  - adicionados 10 testes pgTAP de estrutura RLS e 9 testes unitários negativos/positivos da autorização;
  - criado `16_RUNBOOK_CLOUDINARY_STAGING.md` com configuração, validação e rollback controlados;
  - manifesto atualizado para 16 migrations e para o deploy futuro controlado dos dois arquivos da função.
- Arquivos principais:
  - `src/lib/cloudinary.ts`, `src/services/upload.service.ts`;
  - `src/services/connect.service.ts`, `src/services/grid.service.ts`;
  - `supabase/functions/cloudinary-sign-upload/index.ts` e `authorization.ts`;
  - `supabase/migrations/20261102111500_harden_media_upload_ownership.sql`;
  - `supabase/tests/database/media_upload_hardening.test.sql`;
  - `tests/cloudinary-upload-authorization.test.mjs`;
  - `.env.example`, `supabase/deployment-manifest.json` e `docs/auditoria-admin/16_RUNBOOK_CLOUDINARY_STAGING.md`.
- Validações:
  - testes Node existentes e novos — 36/36 aprovados;
  - `npx tsc --noEmit` — aprovado;
  - `npx expo lint --no-cache` — aprovado, zero warnings;
  - `npx expo-doctor` — 18/18 checks aprovados;
  - `npm run supabase:verify` — aprovado: 16 migrations e 7 funções classificadas;
  - `git diff --check` — aprovado; somente avisos esperados de normalização LF/CRLF.
- Limitações reais:
  - nenhum asset foi enviado e nenhum preset/secret foi criado no Cloudinary real;
  - Edge Function, migration e pgTAP não foram executados porque não há staging/PostgreSQL local;
  - a assinatura do Cloudinary deve ser integrada primeiro em staging com contas fictícias;
  - produção e o processo Expo do usuário permaneceram intocados.
- Próxima ação exata:
  - iniciar `ETAPA 8`: criar comando único de testes/checks e workflow CI sem secrets, ampliar testes de serviços críticos e repetir todos os gates locais.

### 2026-11-02 11:40 -03:00 — Pipeline CI local e cobertura crítica concluídos

- Etapa: `ETAPA 8`.
- IDs tratados: `GAP-015`, `RISK-008`, `RISK-013`, `BUG-004`, `BUG-005` e autorização de rotas.
- Estado: **concluída localmente; workflow remoto não executado porque push não foi autorizado**.
- Trabalho concluído:
  - criado runner único que descobre todos os `*.test.mjs`, gera JUnit e cobertura V8;
  - criado scanner de segredos proibidos no bundle cliente;
  - criado `npm run ci:check` com manifesto, segredos, TypeScript, lint, i18n, testes, Expo Doctor, versões e export web;
  - criado workflow GitHub Actions com permissões mínimas e upload de relatórios;
  - ampliada a cobertura de recuperação, estado PKCE, identidade, rotas, Cloudinary, compensação de upload, export XLSX, SAFE e resiliência do bootstrap.
- Arquivos principais:
  - `scripts/run-node-tests.mjs`, `scripts/check-client-secrets.mjs`, `scripts/export-web-no-env.mjs`;
  - `.github/workflows/mobile-ci.yml`;
  - `tests/*.test.mjs`, `package.json` e `.gitignore`.
- Validações:
  - 47/47 testes aprovados, sem falhas/erros;
  - JUnit gerado e 22 arquivos raw de cobertura V8;
  - 165 arquivos cliente sem marcadores proibidos de segredo.
- Limitação:
  - o workflow somente poderá executar no GitHub após commit/push autorizados.
- Próxima ação exata:
  - concluir `ETAPA 9` com i18n, métricas SAFE, localização, performance, acessibilidade e documentação final.

### 2026-11-02 11:53 -03:00 — Fase B concluída no escopo local seguro

- Etapa: `ETAPA 9` e fechamento documental.
- IDs tratados: `BUG-006`, `BUG-014`, `GAP-016`, `IMP-017`, `HYP-018`, além de acessibilidade e resiliência de bootstrap.
- Estado: **concluída localmente; staging/dispositivos e produção permanecem intocados**.
- Trabalho concluído:
  - i18n estrito zerado e textos ausentes catalogados;
  - métricas SAFE movidas para RPC exata sob RLS, listagens paginadas e detalhe/histórico adicionados;
  - consentimento explícito de localização, revogação e purge de 30 dias preparados em código/migration;
  - mapa 3D e export XLSX carregados sob demanda; orçamento de bundle automatizado;
  - corrigidos avisos web de props/sombras e adicionados nomes acessíveis às telas de autenticação;
  - bootstrap de sessão/preferências protegido contra espera infinita;
  - login validado em 320×568 e 768×1024, com rolagem, ausência de overflow e ordem de foco por teclado;
  - criados relatório por ID, runbook de deploy/rollback e matriz pós-correção;
  - README atualizado para o fluxo seguro atual.
- Arquivos principais adicionais:
  - `supabase/migrations/20261102113000_safe_dashboard_metrics.sql`;
  - `supabase/migrations/20261102114500_location_consent_and_retention.sql`;
  - `src/components/maps/LazyCampusMap3D.tsx`;
  - `src/components/safe/SafeAuthorizationDetailsModal.tsx`;
  - `src/services/safe.service.ts`, `src/stores/safe.store.ts`, `src/tasks/geofenceTask.ts`;
  - `docs/auditoria-admin/13_RELATORIO_IMPLEMENTACAO_FASE_B.md`;
  - `docs/auditoria-admin/14_RUNBOOK_DEPLOY_E_ROLLBACK.md`;
  - `docs/auditoria-admin/15_MATRIZ_TESTES_POS_CORRECAO.md`.
- Gates finais:
  - `npm run ci:check` — aprovado integralmente;
  - manifesto — 18 migrations/7 funções;
  - TypeScript, lint e i18n — aprovados;
  - Expo Doctor — 18/18;
  - export sem env — 37 rotas, entrada 5.516.836 bytes, JS total 7.380.290 bytes;
  - `npm audit --omit=dev` — 0 críticas, 5 altas, 54 moderadas e 1 baixa, residuais do toolchain Expo SDK 54;
  - `git diff --check` — aprovado.
- Problemas restantes/bloqueios legítimos:
  - migrations e pgTAP precisam de banco vazio/staging;
  - Edge Functions, Auth/PKCE e Cloudinary precisam de integração em staging com contas fictícias;
  - Android/iOS, background location, dark mode autenticado e leitor de tela físico precisam de dispositivos;
  - paridade global administrativa/calendário/planilhas e paginação das consultas amplas restantes permanecem backlog de produto;
  - nenhuma correção crítica está efetiva no remoto até promoção autorizada.
- Próxima ação exata:
  - obter um projeto Supabase de staging vazio e autorização explícita para vinculá-lo; executar a seção 1–2 de `14_RUNBOOK_DEPLOY_E_ROLLBACK.md`, incluindo banco vazio e `supabase test db`. Não iniciar pela produção.

### 2026-11-03 — Sistema de movimento Animata Native concluído localmente

- Estado: **implementado e validado estaticamente; validação visual autenticada/dispositivos permanece manual**.
- Trabalho concluído:
  - sistema nativo de modais com entrada/saída e movimento reduzido;
  - navegação e filtros com indicador fluido;
  - skeletons de listas, botão com estados, timeline SAFE e contadores animados;
  - Speed Dial do Nexus com três ações e rascunho contextual editável;
  - ripple de notificações e borda temporária durante processamento do Nexus;
  - pausa automática de loops quando o app está em segundo plano;
  - testes contratuais do sistema de movimento adicionados.
- Validações:
  - TypeScript, lint e i18n estrito aprovados;
  - 58/58 testes aprovados;
  - Expo Doctor 18/18;
  - export web de 37 rotas, entrada 5.717.909 bytes e JS total 6.648.968 bytes.
- Documentação:
  - `docs/auditoria-admin/23_SISTEMA_MOVIMENTO_ANIMATA_NATIVE.md`.
- Limitação:
  - automação visual do Chrome foi encerrada porque a URL do navegador não pôde ser confirmada pelo mecanismo de segurança; repetir checklist visual no localhost e em dispositivo.
- Próxima ação exata:
  - abrir `http://localhost:8082`, autenticar com conta fictícia e executar o checklist manual da seção "Limitação de validação visual" do documento 23.
