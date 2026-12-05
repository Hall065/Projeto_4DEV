# Checkpoint — redesign e identidade Nexus

Data: 2026-11-02  
Status: implementação local concluída e validada; homologação visual autenticada em dispositivo permanece pendente  
Branch: `codex/fase-b-completa`  
Escopo: identidade, marca, experiência e movimento do chatbot mobile

## Resultado

O nome provisório **Nexo — Assistente SENAI HUB** foi substituído por **Nexus — Seu copiloto no SENAI HUB**. O chatbot agora possui linguagem visual própria, escura e roxa, sem perder o contexto, as evidências e as proteções já implementadas.

### Marca

- Criada uma marca original e minimalista em PNG RGBA transparente, com um N construído por elos conectados e dois pontos que representam conversa, conexão e orientação.
- Paleta principal: grafite `#07060D`, índigo profundo, roxo `#8B5CF6`, violeta forte `#7C3AED` e lavanda `#C4B5FD`.
- Ativo versionado em `assets/images/nexus/nexus-mark-v1.png` e renderizado por `NexusAvatar.tsx`.
- A marca foi gerada com ImageGen e tratada como ativo do produto, sem texto embutido, rosto de robô, mockup ou clichê de balão de fala.

Prompt de geração preservado para reprodutibilidade:

> Use case: logo-brand; mobile app chatbot logo mark; original minimal symbol for chatbot named Nexus, subtle letter N with two connected conversational nodes/interlocking links, intelligence/connection/guidance/movement; crisp vector-friendly flat/geometric enterprise style, legible at 28px; centered; deep near-black/indigo/royal purple/soft violet; transparent; icon only; no wordmark, no robot face, no speech bubble cliché, no 3D/mockup/watermark.

### Experiência

- Cabeçalho refeito com marca Nexus, subtítulo de produto, estado pronto e contexto protegido.
- Histórico transformado em painel recolhível vertical para evitar a faixa horizontal comprimida da versão anterior.
- Estado vazio orienta o usuário com a promessa “Pergunte, entenda e aja”.
- Sugestões contextuais agora se apresentam como atalhos inteligentes com ícones e indicação de ação.
- Mensagens, métricas, evidências, limitações e planos usam superfícies e hierarquia visual coerentes.
- Composer recebeu rótulo Nexus, foco evidente, contraste escuro e ação de envio em roxo.
- Botão flutuante exibe a marca, o nome Nexus e a chamada “Pergunte agora”.

### Movimento e acessibilidade

- Entrada do modal combina opacidade, deslocamento e escala.
- Logo possui aura e pulso discretos; botão flutuante usa entrada spring e flutuação leve.
- Sugestões, mensagens, digitação e histórico possuem transições curtas e funcionais.
- Todas as animações respeitam a preferência de redução de movimento por meio de `useMotionPreference`.

## Arquivos principais desta etapa

- `assets/images/nexus/nexus-mark-v1.png`
- `src/constants/nexusTheme.ts`
- `src/components/chatbot/NexusAvatar.tsx`
- `src/components/chatbot/ChatbotModal.tsx`
- `src/components/chatbot/ChatbotFloatingButton.tsx`
- `src/components/chatbot/QuickSuggestionRail.tsx`
- `src/components/chatbot/ChatMessageBubble.tsx`
- `src/components/chatbot/ChatInput.tsx`
- `src/components/chatbot/ConversationList.tsx`
- `src/components/chatbot/AnalysisDetails.tsx`
- `src/hooks/useI18n.ts`
- `tests/nexo-contract.test.mjs`

O componente provisório `NexoAvatar.tsx` foi removido e substituído pelo ativo de marca definitivo.

## Validações

- `npm run typecheck` — aprovado.
- `npm run i18n:check` — aprovado, sem texto direto fora do catálogo.
- `npm test`/`npm run test:ci` — 50/50 testes aprovados, incluindo o contrato visual Nexus.
- `python -m unittest discover -s tests -v` — 32/32 testes do chatbot aprovados.
- `npm run ci:check` — aprovado integralmente: manifesto Supabase, busca de segredos, TypeScript, lint, i18n, testes, Expo Doctor 18/18, alinhamento de dependências e export web de 37 rotas.
- Teste de contrato visual verifica marca, tema escuro, nome Nexus e respeito à redução de movimento.

## Pendência segura

A inspeção visual autenticada em Android/iOS ainda deve ser feita com uma conta sintética de staging. O servidor que já estava aberto em `localhost:8081` pertence a outro checkout e não foi alterado, evitando mistura de código ou uso acidental de dados reais.

## Próxima ação exata

Quando houver staging e conta sintética autorizada, iniciar o app em uma porta isolada, abrir uma tela compatível, acionar o Nexus e validar teclado, áreas seguras, rotação, contraste e redução de movimento em Android e iOS.
