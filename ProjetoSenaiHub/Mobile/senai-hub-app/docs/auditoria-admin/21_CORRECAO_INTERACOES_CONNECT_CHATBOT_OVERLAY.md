# Correção das interações da tela Connect

Data: 2026-11-03

## Sintoma

Na tela inicial do SENAI Connect, somente o botão flutuante do Nexus respondia. Rolagem, menu, notificações, navegação inferior e demais controles ficavam sem interação.

## Causa raiz

O `ChatbotFloatingButton` usa uma `View` com `StyleSheet.absoluteFill` para posicionar o botão acima das rotas. Essa camada ocupa toda a viewport. O valor especial `box-none` estava declarado dentro do objeto de estilos, em vez da propriedade `pointerEvents` do componente React Native. No React Native Web, a camada transparente continuava participando da captura de eventos e bloqueava a página abaixo dela.

## Correção

O contêiner passou a declarar `pointerEvents="box-none"` diretamente na `View`. Assim, a área vazia da camada deixa os eventos chegarem à tela Connect, enquanto o botão Nexus continua clicável.

Também foi adicionado um teste de regressão em `tests/nexo-contract.test.mjs` para impedir que `pointerEvents` volte a ser colocado no estilo da camada de tela inteira.

## Arquivos alterados

- `src/components/chatbot/ChatbotFloatingButton.tsx`
- `tests/nexo-contract.test.mjs`
- `docs/auditoria-admin/21_CORRECAO_INTERACOES_CONNECT_CHATBOT_OVERLAY.md`

## Validações

As validações executadas e seus resultados devem ser registrados no encerramento desta correção.
