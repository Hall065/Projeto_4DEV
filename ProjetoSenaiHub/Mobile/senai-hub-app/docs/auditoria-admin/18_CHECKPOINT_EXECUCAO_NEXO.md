# Checkpoint — execução do plano de riscos e evolução do Nexo

Data: 2026-11-02  
Status: implementação local segura concluída; gates externos pendentes  
Branch: `codex/fase-b-completa`, baseada em `daa3a5d`  
Escopo: backend Python do chatbot, aplicativo Expo e auditoria da paridade web

> Documento histórico: após este checkpoint, a identidade **Nexo** foi substituída por **Nexus**. Consulte `19_CHECKPOINT_REDESIGN_NEXUS.md` para a implementação vigente.

## Trabalho concluído

### Backend do Nexo

- Removida a leitura do `.env` mobile e todos os fallbacks `EXPO_API_GROQ`/`EXPO_PUBLIC_SUPABASE_*`.
- Removido `SUPABASE_SERVICE_ROLE_KEY` do código, exemplo, README e especificação do chatbot.
- CORS permanece com allowlist explícita; não existe fallback `*`.
- Adicionados rate limit por usuário, janela configurável, limite de concorrência e `429` com `Retry-After`.
- Logs estruturados contêm somente request ID, referência opaca do ator, papel, rota, fontes, latência, status e categoria de erro.
- Criado `POST /suggestions`, autenticado e determinístico, com no máximo quatro sugestões compatíveis com rota, papel e fontes carregadas.
- Resumos `*_overview` agora retornam métricas verificadas sem chamar Groq.
- `AnalyticalAnswer` passou a validar headline, até três bullets, até quatro métricas, evidências, ações, follow-ups allowlisted, limitações e freshness.
- Falhas de provider não persistem nem devolvem detalhes internos.

### Aplicativo mobile

- Identidade implementada: **Nexo — Assistente SENAI HUB**.
- Avatar próprio em código, FAB com nome, modal quase full-screen, contexto protegido visível e histórico recolhível.
- Atalhos contextuais vêm do endpoint e usam fallback local somente em indisponibilidade de rede/serviço.
- Composer multilinha possui rótulo acessível e contador próximo do limite.
- Respostas estruturadas usam headline, bullets, cartões de métricas, limitações, evidências, planos e chips de continuidade.
- Ações sensíveis continuam como rascunho/navegação e exigem confirmação na tela de domínio.
- Traduções em inglês adicionadas e auditoria i18n estrita preservada.

### Portal web

- Confirmado que o portal usa autenticação Laravel (`senai_hub_token`) e o Nexo usa Supabase JWT.
- Integração direta não foi implementada porque um token Laravel não pode ser tratado como identidade Supabase.
- O suporte público existente permaneceu separado e não recebeu acesso ao backend autenticado.

## Arquivos principais alterados nesta etapa

- `ProjetoSenaiHub/chatbot/python.py`
- `ProjetoSenaiHub/chatbot/contextual.py`
- `ProjetoSenaiHub/chatbot/guardrails.py`
- `ProjetoSenaiHub/chatbot/suggestions.py`
- `ProjetoSenaiHub/chatbot/quick_answers.py`
- `ProjetoSenaiHub/chatbot/tests/`
- `src/components/chatbot/ChatbotModal.tsx`
- `src/components/chatbot/NexoAvatar.tsx`
- `src/components/chatbot/QuickSuggestionRail.tsx`
- `src/components/chatbot/ChatMessageBubble.tsx`
- `src/components/chatbot/AnalysisDetails.tsx`
- `src/components/chatbot/ChatInput.tsx`
- `src/components/chatbot/ChatbotFloatingButton.tsx`
- `src/services/chatbot.service.ts`
- `src/stores/chatbot.store.ts`
- `src/lib/chatbotContext.ts`
- `src/hooks/useI18n.ts`
- `tests/nexo-contract.test.mjs`

## Testes executados

- Backend: `python -m unittest discover -s tests -v` — **32/32 aprovados**.
- Mobile: `npm test` — **49/49 aprovados**.
- Mobile: `npm run ci:check` — aprovado integralmente:
  - manifesto Supabase: 18 migrations e 7 funções classificadas;
  - busca de segredos: 167 arquivos sem marcadores proibidos;
  - TypeScript, lint e i18n estrito aprovados;
  - Expo Doctor: **18/18**;
  - dependências Expo alinhadas;
  - export web: **37 rotas**, entrada 5,53 MB.
- Smoke isolado do backend em `127.0.0.1:8001` com variáveis sintéticas:
  - `GET /health` — `200`, versão `1.1.0`;
  - `POST /suggestions` sem token — `401`;
  - processo isolado encerrado após o teste.
- Frontend web: build/lint não executados porque o checkout não possui `node_modules` nem `package-lock.json`; `npm ci` recusou corretamente a instalação sem lockfile.

## Problemas e riscos restantes

1. Staging Supabase vazio não foi disponibilizado; migrations, pgTAP, Advisors, Auth, RLS e Edge Functions não foram aplicados nem validados remotamente.
2. Não há contas sintéticas por papel para E2E autenticado e matriz negativa completa.
3. Android/iOS físico, teclado, VoiceOver/TalkBack, redução de movimento e redes lentas ainda exigem laboratório de staging.
4. O rate limiter atual é por processo; múltiplos workers exigem gateway/Redis com o mesmo contrato.
5. Paridade web exige decisão de arquitetura entre proxy Laravel com troca de identidade, autenticação Supabase no portal ou backend específico do portal.
6. Cache/repetição de sugestões por conversa, avaliação semântica versionada, métricas de produto e rollout por feature flag ainda não foram implementados.
7. A instância Expo em `localhost:8081` pertence a outro checkout; não foi alterada nem usada para validar esta implementação autenticada.

## Próxima ação exata

Disponibilizar um projeto Supabase de staging vazio e contas sintéticas. Depois executar `docs/auditoria-admin/14_RUNBOOK_DEPLOY_E_ROLLBACK.md`, começando por vincular o CLI ao staging, recriar o banco, rodar `supabase test db` e Advisors; nenhuma promoção para produção deve ocorrer sem autorização explícita.

Para a paridade web, registrar primeiro uma decisão de arquitetura de identidade. Não substituir o suporte fixo por `/chat` enquanto o portal fornecer apenas token Laravel.

## Garantias mantidas

- Nenhum deploy, push, merge, release ou alteração remota foi realizado.
- Nenhuma migration, policy, configuração de Auth ou Edge Function foi aplicada fora do workspace.
- Nenhuma conta ou dado real foi usado em teste novo.
- Alterações anteriores da Fase B no worktree foram preservadas.
