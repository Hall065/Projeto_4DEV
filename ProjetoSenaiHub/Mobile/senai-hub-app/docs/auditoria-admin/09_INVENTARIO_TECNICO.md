# Inventário técnico

## Baseline

- Repositório: `Gabriel-cruz209/Projeto_4DEV`
- Branch: `main`
- Commit: `daa3a5d4820c3a9470afbbe40b3f8846dd928457`
- Gerenciador: npm com `package-lock.json`
- Node: 24.14.0
- npm: 11.19.1
- Expo CLI local: 54.0.24

## Stack mobile

- Expo `54.0.34` instalado pelo lockfile (`package.json` aceita `~54.0.33`)
- React Native 0.81.5, React 19.1.0, Expo Router 6.0.23
- TypeScript 5.9, Zustand 5, React Hook Form 7, Zod 3.25
- Supabase JS 2.112.0
- Reanimated 4, Three/Expo Three, ApexCharts, XLSX
- AsyncStorage no nativo; localStorage no web

## Rotas

- Públicas: `/`, `/login`, `/recuperar-senha`, `/redefinir-senha`.
- Hub/perfil: `/hub`, `/perfil`.
- Connect: dashboard, alunos, professores, usuários, turmas, cursos, empresas, frequência, gestão de frequência, relatórios, localização, contratos e salário.
- Grid: dashboard, chamados, tarefas, estoque, mapa, relatórios e usuários.
- SAFE: dashboard, autorizações, aprovações e portaria.
- Aluno: dashboard, frequência, grade e perfil.

## Serviços

- Auth/perfil/aplicações: Supabase Auth + schemas `hub`/legado `public`.
- Connect/Grid/SAFE: consultas diretas, RLS e RPCs SAFE.
- Arquivos: Cloudinary direto + metadados `hub.arquivos`.
- Chatbot: API Python configurável, JWT Supabase e histórico no schema `hub`.
- Tradução: Edge Function `translate-ui` + Azure.
- Exportação: CSV/XLSX e download/share conforme plataforma.
- Geofence: Expo Location/Task Manager e `connect.localizacoes_alunos`.

## Variáveis esperadas

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET`
- `EXPO_PUBLIC_SENAI_LATITUDE`
- `EXPO_PUBLIC_SENAI_LONGITUDE`
- `EXPO_PUBLIC_SENAI_RAIO_METROS`
- `EXPO_PUBLIC_CHATBOT_API_URL`
- `EXPO_PUBLIC_DEV_TEST_EMAIL`
- `EXPO_PUBLIC_DEV_TEST_PASSWORD`
- `EXPO_PUBLIC_DEV_TEST_LABEL`

Valores não foram copiados para os relatórios.

## Supabase remoto

- Projeto: `Senai Hub` (`nmaftnueudtwizccenrm`)
- Região: `sa-east-1`
- Status: `ACTIVE_HEALTHY`
- PostgreSQL: 17.6
- Schemas usados: `hub`, `connect`, `grid`, `safe`, além de compatibilidade `public`
- Migrations registradas: `00001`, `00002`, `00003`
- Migrations no repositório: `00001–00012`
- Edge Functions publicadas: `create-user-profile`, `translate-ui`
- Edge Functions locais: 7

## Dados agregados observados

Somente contagens, sem registros pessoais: 24 perfis, 111 alunos, 8 turmas, 2 chamados, 1 tarefa, 2 itens de estoque, 0 autorizações SAFE e 18 conversas de chatbot.

## Testes existentes

- `tests/student-role.test.mjs`
- `tests/safe-role.test.mjs`
- `tests/chatbot-context.test.mjs`
- Total executado: 10 testes, todos aprovados.

## Referência web

Portal React/Vite com backend Laravel/Sanctum, separado do Supabase mobile. As rotas web incluem administração global, Connect, Grid, SAFE, planilhas, arquivo, configurações e temas.
