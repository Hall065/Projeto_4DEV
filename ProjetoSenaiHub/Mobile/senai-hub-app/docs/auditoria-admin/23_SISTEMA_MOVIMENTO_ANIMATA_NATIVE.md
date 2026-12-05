# Sistema de movimento inspirado no Animata

Data: 2026-11-03

## Resultado

Foi implementada uma camada nativa de movimento para Expo/React Native inspirada nos padrões do Animata. Nenhum componente React DOM, Tailwind, `motion/react`, `tsparticles` ou Lenis foi adicionado ao aplicativo.

## Implementado

- `MotionModal`: entrada e saída padronizadas, posições central/inferior, backdrop animado, teclado e movimento reduzido.
- Navegação fluida: indicador compartilhado animado no `BottomNav` e indicador medido nos filtros de workflow do Grid.
- `StatusButton`: estados `idle`, `loading`, `success` e `error`; aplicado ao login.
- Skeleton de lista: linhas compatíveis com avatar, conteúdo e ação; aplicado às telas de listagem por módulo.
- `MotionTimeline`: histórico animado aplicado aos detalhes das autorizações SAFE.
- Speed Dial do Nexus: atalhos para analisar a tela, identificar gargalos e criar plano; a ação abre o modal com um rascunho contextual editável.
- `AttentionRing`: ripple limitado a dois ciclos para notificações não lidas.
- `AnimatedBorderTrail`: sinalização temporária durante o envio do Nexus.
- Métricas numéricas usam `CountUp`; gráficos de donut e tendência recebem entrada progressiva.
- Login recebeu revelação curta do hero e do formulário.
- Loops de animação são interrompidos quando o aplicativo deixa o estado ativo por meio do `AppState`.

## Modais migrados

- confirmação;
- CRUD;
- exportação;
- notificações;
- formulários inferiores;
- workflow do Grid;
- detalhes SAFE;
- evidências do Nexus.

O modal principal do Nexus, o drawer lateral e o mapa 3D mantêm animações específicas por terem comportamento próprio.

## Arquivos centrais

- `src/components/common/MotionModal.tsx`;
- `src/components/common/MotionTimeline.tsx`;
- `src/components/common/StatusButton.tsx`;
- `src/components/common/MotionPrimitives.tsx`;
- `src/components/common/AnimataPrimitives.tsx`;
- `src/components/layout/BottomNav.tsx`;
- `src/components/grid/GridWorkflowUI.tsx`;
- `src/components/chatbot/ChatbotFloatingButton.tsx`;
- `src/stores/chatbot.store.ts`;
- `tests/motion-system-contract.test.mjs`.

## Validação

- `npm run typecheck`: aprovado;
- `npm run lint`: aprovado, zero avisos;
- `npm run i18n:check`: aprovado;
- `npm test`: 58/58 testes aprovados;
- `npx expo-doctor`: 18/18 verificações aprovadas;
- `npm run export:web:no-env`: 37 rotas exportadas, entrada web de 5.717.909 bytes e total JS de 6.648.968 bytes;
- nenhuma dependência nova instalada.

## Limitação de validação visual

A tentativa de automação visual do Chrome foi interrompida pelo mecanismo de segurança porque a URL atual do navegador não pôde ser confirmada com confiança. A validação visual autenticada deve ser repetida manualmente em `http://localhost:8082` e em dispositivo Android/iOS.

Checklist manual recomendado:

1. confirmar a entrada do login sem deslocamento de layout;
2. navegar entre abas e observar o indicador fluido;
3. abrir e fechar confirmação, CRUD, notificações e exportação;
4. abrir o Speed Dial do Nexus e selecionar cada um dos três atalhos;
5. confirmar que o rascunho aparece no campo do Nexus sem envio automático;
6. verificar a timeline em uma autorização SAFE com histórico;
7. ativar a preferência de redução de movimento do sistema e repetir os fluxos.

## Segurança operacional

- Supabase, migrations, Edge Functions e produção não foram alterados.
- Nenhum commit, push, merge, deploy ou release foi realizado.

