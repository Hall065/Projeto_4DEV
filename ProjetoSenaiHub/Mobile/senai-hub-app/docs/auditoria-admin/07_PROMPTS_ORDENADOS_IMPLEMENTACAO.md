# Prompts ordenados para implementação — Fase B

Use um prompt por vez, em ordem. Cada execução deve começar confirmando branch, ambiente e backup; nunca usar produção para testes destrutivos.

## Prompt 1 — Conter exposição RLS do Grid e tabelas públicas

> Trabalhe no SENAI HUB Mobile, commit-base `daa3a5d`, para corrigir BUG-001 e RISK-002. Antes de editar, leia `docs/auditoria-admin` e inspecione todas as policies, grants, dependências e usos das 11 tabelas afetadas. Crie migrations idempotentes que: removam apenas as policies Grid genéricas `USING/WITH CHECK (true)`; preservem policies específicas; definam o destino seguro de cada tabela sem RLS; e mantenham o app funcional por papel. Não aplique em produção. Crie um projeto/staging ou banco local com contas sintéticas para anon, aluno, professor, secretaria, AQV, Grid funcionário, Grid chefe e admin. Teste SELECT/INSERT/UPDATE/DELETE com asserts positivos e negativos. Entregue migration, rollback documentado, matriz de resultados e diff de grants/policies. Critérios: anon não lê dados internos; usuários autenticados não operam fora do papel; Advisor sem RLS desabilitada; UI continua funcional no staging.

## Prompt 2 — Fechar elevação de privilégio da Edge Function

> Corrija BUG-003 em `supabase/functions/create-user-profile`. Modele uma matriz explícita de papéis do chamador e papéis de destino. `connect_secretaria` jamais pode criar/transformar conta em admin/direção nem redefinir senha desses papéis; `grid_chefe` gerencia apenas papéis de manutenção abaixo dele; somente administradores expressamente definidos podem gerir equivalentes privilegiados. Valide `tipo_usuario` e `status` contra enum allowlist, rejeite campos desconhecidos e registre evento de auditoria sem senha/PII excessiva. Remova password default do cliente e gere credencial temporária segura ou convite. Implemente testes de unidade/integração para criação, atualização de senha, tentativa de autoelevação, alvo superior e sessão inativa. Não publique até revisão. Critério: todos os testes negativos retornam 403/400 e nenhum caminho usa service role sem autorização prévia.

## Prompt 3 — Reconciliar migrations e Edge Functions

> Resolva RISK-008 sem alterar dados de negócio. Compare o schema real do projeto Supabase com `00001–00012`, funções, triggers, policies, grants e Edge Functions. Gere um baseline versionado e migrations de reconciliação com preconditions, sem reaplicar objetos já existentes. Defina um pipeline único para `db push`/deploy, checksums e promoção staging→produção. Classifique cada Edge Function local como ativa, obsoleta, stub ou futura; remova do caminho de deploy os stubs ou complete-os em tarefa separada. Valide criando banco vazio e comparando schema final ao staging. Entregue runbook, rollback e relatório de drift zero.

## Prompt 4 — Recuperação de senha e sessão Expo

> Corrija BUG-004 e BUG-005. Implemente fluxo Supabase Auth PKCE/deep link para Expo Router e web: `redirectTo` por plataforma, parsing seguro do callback, `exchangeCodeForSession`/evento `PASSWORD_RECOVERY`, tela de redefinição acessível somente com sessão de recuperação válida, expiração e mensagens genéricas. Adicione listener de mudanças de Auth e bootstrap que trate configuração ausente sem instanciar cliente inválido. Remova o fallback `admin` de desenvolvimento e o guest administrativo. Teste login, credencial inválida, refresh, sessão revogada, restart, logout e recuperação em web/Android/iOS. Não registre e-mail, token ou senha. Critério: todos os fluxos fecham sem navegação manual e sem sessão privilegiada sintética.

## Prompt 5 — Hardening de PostgreSQL/Auth

> Trate RISK-009 e RISK-010. Inventarie as 39 funções com `search_path` mutável e as 11 `SECURITY DEFINER` executáveis por clientes. Para cada função, documente chamadores e privilégio necessário; fixe `search_path` seguro, qualifique objetos, revogue EXECUTE de `public`/`anon` e conceda somente a papéis necessários. Ative proteção contra senhas vazadas e política de senha compatível com UX. Faça testes de regressão de RPC SAFE, autenticação e administração. Não quebre funções usadas pelo cliente. Entregue migration idempotente e prova de Advisor antes/depois.

## Prompt 6 — Expo SDK 54 e vulnerabilidades

> Resolva BUG-011 e RISK-007 sem `npm audit fix --force`. Parta do lockfile, rode Expo Doctor e faça triagem de cada vulnerabilidade crítica/alta por caminho executável. Alinhe pacotes às versões recomendadas pelo SDK 54, elimine duplicatas nativas e decida entre atualizar, substituir ou isolar `expo-three`. Atualize `xlsx`, `zod` e Router com testes de compatibilidade. Preserve Android/iOS/web. Critérios: `npm ci`, TypeScript, lint, testes, Expo Doctor e exportações passam; advisories remanescentes têm justificativa e mitigação documentadas.

## Prompt 7 — Suite de segurança e E2E administrativo

> Amplie GAP-015. Crie testes de services, stores, componentes, RLS, RPCs, Edge Functions e E2E das jornadas admin/secretaria/Grid/SAFE em staging com dados sintéticos. Cubra CRUD e rollback, troca de papel, acesso negado, filtros, paginação, anexos, logout/restart e recuperação. Testes devem provar ausência de acesso, não apenas sucesso. Nunca usar contas ou dados reais. Gere relatório JUnit/coverage e um comando único de CI. Critério: falha deliberada de uma policy ou allowlist faz o pipeline reprovar.

## Prompt 8 — Upload Cloudinary autenticado

> Resolva RISK-013. Substitua upload unsigned direto por assinatura curta emitida por Edge Function com JWT verificado e autorização por tipo de recurso. Restrinja MIME, bytes, resource type, folder e public ID; associe ownership ao `auth.uid()` no servidor. Se o registro no Supabase falhar, implemente compensação segura/limpeza. Adicione testes de arquivo inválido, excesso de tamanho, papel indevido e replay. Não exponha secret/API key privada no bundle ou logs. Critério: preset público não aceita upload arbitrário e cada arquivo é rastreável ao usuário/entidade autorizada.

## Prompt 9 — Escala, i18n, acessibilidade e paridade útil

> Corrija BUG-006, BUG-014, IMP-017 e as lacunas prioritárias de GAP-016. Paginar listagens, mover contagens para SQL/RPC, tornar SAFE exato, lazy-load mapas/Three/Apex/XLSX e definir orçamento de bundle. Zere o audit i18n e corrija avisos web obsoletos. Faça auditoria de teclado, leitor de tela, touch targets, contraste, modo escuro, 320 px, tablet e aparelho físico. Implemente somente paridade móvel de alto valor; para recursos densos, use deep link seguro para a web. Critérios: métricas exatas acima de 100 registros, bundle reduzido, gate i18n verde e matriz de acessibilidade aprovada.
