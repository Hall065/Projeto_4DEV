# SENAI HUB App

Aplicação mobile **React Native + Expo** — hub de acesso ao **SENAI Connect** (acadêmico) e **SENAI Grid** (manutenção predial).

## Stack

- Expo Router (navegação por arquivos)
- TypeScript
- Supabase (Auth + PostgreSQL + Realtime + Edge Functions)
- Cloudinary (mídia e documentos)
- Zustand, React Hook Form, Zod

## Estrutura

```
app/           # Rotas (login, hub, connect/*, grid/*)
src/
  components/  # Design system (AppHeader, BottomNav, etc.)
  lib/         # Supabase, auth, permissions, geofence
  services/    # Camada de API
  stores/      # Estado global
  types/       # Tipos TypeScript
  constants/   # Cores, rotas, perfis
  utils/       # Validadores e formatadores
supabase/
  migrations/  # SQL do banco
  functions/   # Edge Functions
```

## Configuração

1. Copie `.env.example` para `.env` e preencha as chaves públicas:

```bash
cp .env.example .env
```

2. **URL do Supabase:** use apenas a base (`https://xxx.supabase.co`), sem `/rest/v1/`.

3. Instale dependências e inicie:

```bash
npm install
npx expo start
```

O aplicativo abre em modo de configuração segura quando as variáveis públicas do Supabase não existem. Segredos de `service_role`, Cloudinary e presets assinados nunca pertencem ao `.env` do cliente.

## Gates locais e CI

```bash
npm ci
npm run ci:check
```

`ci:check` valida o manifesto Supabase, procura segredos no bundle cliente, executa TypeScript, lint, i18n, testes com JUnit/cobertura, Expo Doctor, alinhamento de dependências e export web sem `.env`. Os relatórios gerados em `reports/` são artefatos locais/CI e não são versionados.

## Supabase, Cloudinary e deploy

- As migrations e Edge Functions devem ser promovidas primeiro em staging, conforme `docs/auditoria-admin/14_RUNBOOK_DEPLOY_E_ROLLBACK.md`.
- O upload Cloudinary usa assinatura autenticada em `cloudinary-sign-upload`; configure `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_SIGNED_UPLOAD_PRESET` e `CORS_ALLOWED_ORIGINS` apenas como secrets da Edge Function.
- O fluxo de recuperação usa PKCE e o deep link `senaihubapp://redefinir-senha`.
- Localização de aluno exige consentimento explícito e a rotina de retenção deve ser agendada somente após aprovação de privacidade e validação em staging.

## Fluxo principal

1. Login (`/login`) — Supabase Auth
2. Hub (`/hub`) — cards Connect e Grid conforme permissões
3. Módulos `/connect/*` e `/grid/*`

## Nexus — copiloto contextual

- A identidade usa marca própria em forma de N conectado, paleta grafite/roxa, interface escura e animações que respeitam a preferência de redução de movimento.
- O botão **Nexus** fica disponível somente para perfis autorizados e analisa o recorte carregado na tela.
- Até quatro atalhos são obtidos de `POST /suggestions` conforme rota, papel e fontes disponíveis; uma matriz local equivalente é usada apenas quando o serviço está offline.
- Resumos simples usam contagens determinísticas verificadas. Análises mais complexas retornam título, bullets, métricas, evidências, limitações, ações e continuidades tipadas.
- O backend relê os IDs com o JWT do usuário e RLS. O app nunca recebe `GROQ_API_KEY` ou `service_role`.
- Ações sensíveis não são executadas no chat: o Nexus prepara rascunhos e encaminha o usuário para confirmação na tela responsável.

Configuração pública do cliente:

```env
EXPO_PUBLIC_CHATBOT_API_URL=http://localhost:8000
```

Segredos e limites pertencem exclusivamente ao `.env` de `ProjetoSenaiHub/chatbot`.

## Estado de implantação

As correções da Fase B estão preparadas e validadas localmente. Aplicação de migrations, deploy de Edge Functions, alterações de Auth/RLS em ambiente remoto e releases exigem autorização explícita e os testes de staging do runbook.

Documento de referência: `../Ideia/ideia/PRD_SENAI_HUB_React_Expo_Supabase_Cloudinary.md`
