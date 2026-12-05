# Checkpoint — execução do roadmap de qualidade e inclusão

Data: 12/11/2026. Checkout: `C:\Users\gabri\OneDrive\Desktop\Senai\Projeto_4DEV`, branch `main`, base `daa3a5d` com alterações preexistentes. Fonte do escopo: `25_ROADMAP_QUALIDADE_INCLUSAO_WEB_MOBILE.md`.

## Concluído nesta sessão

- Portal: menu da conta agora tem nome acessível, abertura por seta para baixo, navegação por setas/Home/End, fechamento por Escape e retorno do foco ao gatilho.
- Portal: diálogo de confirmação agora move o foco para Cancelar, limita Tab ao diálogo, fecha por Escape e devolve foco ao elemento anterior; restaura o valor prévio de `body.style.overflow`.
- Portal: páginas de Grid, Connect e SAFE são carregadas por rota, reutilizando `LazyPage` (loader e captura de erros). O JS inicial minificado caiu de 1,54 MB para 1,09 MB (cerca de 29%); gzip de 433,63 KB para 337,97 KB. O chunk de `campusMap3DCache` permanece grande e será analisado separadamente.
- Mobile: perfil do aluno não afirma “Conta ativa” quando o cadastro indica outro estado; cartões e títulos usam cores do tema, têm cabeçalhos/descrições acessíveis e deixam o texto crescer.
- Mobile: sugestões do Nexus não truncam mais o título em duas linhas.
- Conferido: o carregador de rotas já informa `aria-busy`/`aria-live`, e o mapa Grid já apresenta tarefas e chamados em lista textual. Não foram duplicados.
- Banco remoto consultado somente para leitura: `safe.dashboard_metrics()` existe, `safe.autorizacoes` contém 0 registros, há dois vínculos ativos com `senai_safe` e `authenticated` possui USAGE no schema; histórico inclui `20261103211048_reconcile_safe_access_and_metrics`.

## Arquivos modificados nesta sessão

- `Senai HUB/frontend/src/components/layout/UserAccountMenu.tsx`
- `Senai HUB/frontend/src/components/ui/ConfirmModal.tsx`
- `Senai HUB/frontend/src/routes/index.tsx`
- `Mobile/senai-hub-app/app/aluno/perfil.tsx`
- `Mobile/senai-hub-app/src/components/chatbot/QuickSuggestionRail.tsx`
- Este checkpoint.

## Validação

- Portal: `npm run build` aprovado após divisão por rota; ESLint dos dois componentes e das rotas aprovado; `npx playwright test e2e/smoke.spec.ts` aprovado (3/3) após instalar o Chromium de teste. O build ainda alerta sobre chunks grandes; bundle inicial ~1,09 MB minificado.
- Mobile: `npm run typecheck` aprovado; quatro testes relevantes aprovados.
- Não houve teste físico de teclado/NVDA/TalkBack/VoiceOver nem fluxo E2E autenticado. Não alegar conformidade WCAG completa.
- Testes Feature SAFE do Laravel não foram executados neste checkout: `backend/vendor/bin/phpunit` não está instalado. Eles permanecem como validação antes de promover mudanças no backend.

## Pendente, em ordem

1. O PostgREST reconhece `safe` (verificação de 12/11 abaixo). Executar o fluxo SAFE com perfis sintéticos AQV, professor correto/incorreto, portaria e aluno em staging; ainda não foi validado acesso autenticado.
2. Revisar em staging as seis tabelas expostas sem RLS e funções privilegiadas apontadas pelos Advisors; migration local `20261102090207_harden_grid_and_exposed_tables.sql` já cobre parte do trabalho e deve ser testada antes de qualquer aplicação.
3. Auditar cinco jornadas web por teclado e NVDA; incluir testes de foco/contraste e alternativas textuais para mapa/gráficos.
4. Validar quatro jornadas mobile com TalkBack/VoiceOver, fonte ampliada e movimento reduzido em aparelhos físicos; corrigir cortes e ordem de leitura encontrados.
5. Medir carga por rota e o chunk `campusMap3DCache` em aparelho de entrada; avaliar as demais dependências do bundle inicial. Depois executar recursos de linguagem simples e ajuda contextual com teste de usuários.

## Próxima ação exata

Disponibilizar staging e perfis sintéticos para executar o smoke test SAFE autenticado, registrando códigos HTTP e políticas por papel. Preservar todos os dados e alterações existentes; não executar mutações em produção.

## Execução adicional do plano 27 — 12/11/2026

**Implementado:** formulários web de login, recuperação, redefinição e solicitação de acesso anunciam falhas; campos de autenticação referenciam o erro. `AuthField` associa erros específicos ao campo e `AuthButton` preserva o nome durante o carregamento. Login foi adaptado para largura estreita e fonte 200%, mantendo formulário e suporte alcançáveis. No SAFE web, `OutlineButton` e `PrimaryButton` repassam atributos HTML, o botão de visualizar anuncia o protocolo, e a paginação tem nomes e página atual em pt/en/es. No mobile, `CrudModal` lê rótulos humanos e estado das opções, libera nomes completos; `ListRow` libera título/subtítulo e anuncia o conteúdo dos cartões acionáveis; `ModuleListScreen` distingue erro de vazio e anuncia carregamento. Nexus preserva o contexto sem truncar, redimensiona a lista de mensagens, respeita movimento reduzido e anuncia conclusão de resposta apenas ao leitor de tela nativo.

**Arquivos alterados nesta rodada:** `Senai HUB/frontend/src/components/auth/{AuthField,AuthButton,AuthSidebar}.tsx`, `src/layouts/AuthLayout.tsx`, `src/pages/{LoginPage,ForgotPasswordPage,ResetPasswordPage,RequestAccessPage}.tsx`, `src/components/connect/ConnectShared.tsx`, `src/pages/safe/SafeAuthorizationsPage.tsx`, `src/i18n/locales/supplement/{pt,en,es}.json`, `frontend/e2e/{smoke,safe-flow}.spec.ts`; `Mobile/senai-hub-app/src/components/common/{CrudModal,VisualPrimitives}.tsx`, `src/components/screens/ModuleListScreen.tsx`, `src/components/chatbot/ChatbotModal.tsx`; este checkpoint.

**Verificação:** build/TypeScript web aprovados; smoke Playwright 5/5, SAFE com API simulada 2/2; ESLint dos arquivos de autenticação e testes aprovado. TypeScript mobile aprovado; testes focados de movimento e perfil 6/6. `git diff --check` aprovado. ESLint isolado em `ConnectShared.tsx` e `SafeAuthorizationsPage.tsx` ainda aponta regras já presentes antes desta rodada (exports não componentes no arquivo compartilhado e efeito que chama `load`); nenhuma das linhas alteradas gerou esses avisos. O teste de 200% reproduziu botão oculto antes da correção e passou depois.

**Pendente:** validar NVDA, TalkBack/VoiceOver e zoom real em aparelhos/sessões de usuário; testar SAFE com perfis sintéticos em staging e confirmar RLS. Testes web com mocks não comprovam autorização remota. Próxima ação de acessibilidade: percorrer login e SAFE com NVDA e o formulário SAFE/Nexus com TalkBack e VoiceOver, registrar bloqueios e corrigir os observados. Não houve alteração remota, deploy, commit ou push do app.

## Verificação de teclado e Data API — 12/11/2026

- **SAFE remoto, somente leitura:** requisição GET `autorizacoes?select=id&limit=0` com `Accept-Profile: safe` e chave pública devolveu HTTP 401, código PostgreSQL `42501`, `permission denied for schema safe`. Isso confirma que o PostgREST aceitou o perfil `safe` e barrou o papel anônimo; schema não exposto retornaria `PGRST106`. Não comprova acesso do papel autenticado nem política por usuário. Referências: https://supabase.com/docs/guides/api/rest/postgrest-error-codes e https://supabase.com/kb/troubleshooting/database-api-42501-errors.
- **Staging:** conector Supabase listou apenas a branch principal. Não há branch de teste disponível para aplicar migration ou executar fluxo com dados sintéticos sem tocar produção. Docker e Supabase CLI não estão instalados neste PC.
- **Portal:** `ConnectDrawer` agora recebe foco ao abrir, mantém Tab dentro do diálogo, fecha por Escape, retorna foco ao acionador e restaura rolagem; título/subtítulo nomeiam o diálogo. O teste Playwright do SAFE por teclado passou; teste do login por teclado também passou. `npx tsc -b`, ESLint dos arquivos desta rodada e `git diff --check` aprovados.
- **Arquivos desta rodada:** `Senai HUB/frontend/src/components/connect/ConnectDrawer.tsx`, `frontend/e2e/safe-flow.spec.ts`, `frontend/e2e/smoke.spec.ts` e este checkpoint.
- **Validação manual pendente:** NVDA não foi encontrado nos caminhos usuais, o `adb` não está disponível como comando e não foi possível confirmar dispositivo Android conectado; VoiceOver requer ambiente Apple. Não declarar conformidade de leitor de tela com base nos testes de teclado.

## Revalidação dos grants SAFE e do ambiente Android — 12/11/2026

- Consulta somente de leitura ao catálogo remoto confirmou RLS ativa em `safe.autorizacoes` e `safe.logs_autorizacao`. Há somente políticas `SELECT` para `authenticated`. O papel `anon` segue sem `USAGE` no schema.
- Os grants de `INSERT`, `UPDATE` e `DELETE` nessas tabelas estão presentes para `anon` e `authenticated`. O catálogo também indica `EXECUTE` para `anon` nas quatro RPCs principais, apesar da ausência de `USAGE` no schema. Isso diverge da migration `20261103191739_reconcile_safe_access_and_metrics.sql`. Os grants não demonstram que a Data API permite essas operações. O fluxo por perfil segue sem validação.
- O conector continua listando somente `main`. Próximo teste de banco: em ambiente isolado, restaurar o contrato de grants da migration de reconciliação e executar `safe_access_hardening.test.sql` e o fluxo com perfis sintéticos. Não foram executadas mutações.
- ADB localizado no Android SDK. O Pixel 4 virtual iniciou, mas ficou `unauthorized` para o host. O emulador aberto para esta verificação foi encerrado. Para retomar o TalkBack, abrir o AVD de forma interativa ou conectar um Android, autorizar o ADB e confirmar que `adb devices` lista o alvo como `device`. NVDA e VoiceOver seguem pendentes.

## Redmi Note 12 autorizado — 12/11/2026

- ADB reconheceu o aparelho físico com Android 15 e TalkBack instalado. A porta 8082 servia outro aplicativo. O ambiente de teste do SENAI HUB foi separado na porta 8094 com encaminhamento USB. Expo Go instalado é versão 58, enquanto o projeto usa SDK 54. A build Android de teste foi iniciada em cópia temporária com identificador `local.senaihub.qa`.
- `app/login.tsx` e `app/recuperar-senha.tsx` ganharam títulos navegáveis e anúncios de erro de campo. No web, cada campo inválido referencia sua mensagem. A recuperação também ganhou rolagem para acomodar fonte ampliada e teclado.
- TypeScript e 11 testes focados de recuperação de senha e movimento passaram. O primeiro teste web no Redmi expirou enquanto o Metro compilava. O servidor de teste foi reiniciado com um worker após falta de memória.
