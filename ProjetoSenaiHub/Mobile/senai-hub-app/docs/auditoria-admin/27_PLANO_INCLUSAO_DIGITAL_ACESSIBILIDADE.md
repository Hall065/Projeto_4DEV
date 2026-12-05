# SENAI HUB — execução focada em inclusão digital e acessibilidade

Data: 12/11/2026. Complementa o `25_ROADMAP_QUALIDADE_INCLUSAO_WEB_MOBILE.md`; estado da implementação em `26_CHECKPOINT_ROADMAP_QUALIDADE_INCLUSAO.md`. Checkout: `C:\Users\gabri\OneDrive\Desktop\Senai\Projeto_4DEV`.

## Objetivo e critério de conclusão

Permitir que pessoas com deficiência visual, motora, auditiva ou dificuldade de leitura concluam as tarefas essenciais no portal e no mobile. No portal, verificar os critérios aplicáveis de WCAG 2.2 AA; no aplicativo, validar o comportamento real com TalkBack e VoiceOver. Um teste automatizado isolado não comprova acessibilidade.

**Jornadas essenciais:** entrar/recuperar acesso; consultar Connect e frequência; abrir e acompanhar chamado Grid; criar, aprovar e consultar autorização SAFE conforme o papel; abrir o Nexus, escolher sugestão, ler resposta e fechar o chat. Testar somente com contas e dados sintéticos.

## Estado aproveitado

- Portal: skip link, lista textual no mapa Grid, carregador com anúncio de espera, foco no menu da conta e no diálogo de confirmação já existem. O carregamento por rota e o smoke E2E estão verificados.
- Mobile: preferência de movimento reduzido, rótulos em partes do Nexus e ajustes recentes de texto no perfil do aluno já existem.
- P0 anterior permanece: a Data API reconhece `safe` na verificação de 12/11; testar permissões por papel em staging antes de declarar a jornada SAFE funcional. Este plano não autoriza alteração de produção.

## Entregas, na ordem

### 1. Levantar barreiras nas jornadas (P0 de acessibilidade)

**Executar:** percorrer cada jornada web com teclado e NVDA; no mobile, com TalkBack/VoiceOver e fonte do sistema ampliada. Registrar para cada bloqueio: tela, passo, resultado esperado/observado, tecnologia assistiva e captura curta. Verificar ordem de leitura, foco, rolagem, orientação, mensagem de erro, alvos de toque e contraste claro/escuro. Priorizar primeiro qualquer ação impossível de concluir.

**Saída:** lista curta de problemas reproduzíveis ordenada por gravidade, sem cadastro de dados pessoais. Reusar `frontend/e2e/` e os testes mobile existentes; adicionar testes apenas para regressões observadas.

### 2. Restaurar operação com teclado e leitor de tela (P1)

**Portal:** corrigir nomes de botões, rótulos de campos, associação entre erro e campo, foco ao abrir/fechar modal, foco após troca de rota e ordem de navegação em tabelas/filtros. Nas listas de SAFE e Connect, anunciar carregamento, vazio, falha e sucesso sem repetir mensagens a cada render. Toda ação disponível por arrastar em Grid precisa de botão/controle equivalente.

**Mobile:** nos fluxos `app/safe/`, `app/grid/`, `app/aluno/` e `src/components/chatbot/`, corrigir `accessibilityRole`, nome, estado e ordem de leitura de controles. Garantir foco previsível após abrir/fechar modal e após enviar uma ação. Aumentar área clicável onde necessário sem mudar o desenho desnecessariamente.

**Aceite:** cada tarefa essencial pode ser concluída sem toque preciso no portal e com TalkBack/VoiceOver no mobile; foco nunca desaparece nem fica preso fora de um diálogo aberto. Testes automatizados cobrem os bloqueios encontrados, seguidos de repetição manual.

### 3. Preservar leitura e compreensão (P1)

**Texto e layout:** testar 200% de zoom no portal, reflow em largura móvel e tamanhos de fonte ampliados no Android/iOS. Remover truncamentos de instruções, erros, nomes e ações essenciais; permitir rolagem e manter botões visíveis quando o teclado virtual abrir. Conferir que estado, prioridade e aprovação têm texto além da cor.

**Formulários:** nas telas de acesso e SAFE, usar instruções curtas, exemplo quando o formato exigir, erro específico junto ao campo e resumo após envio. Manter termos institucionais e regras; explicar siglas como AQV/SAFE na primeira ocorrência ou em ajuda contextual.

**Conteúdo visual/auditivo:** conservar lista ou tabela equivalente para mapas e gráficos usados em tarefas. Inventariar vídeos e áudio antes de produzir legendas/transcrições; aplicar apenas onde houver mídia essencial. Evitar aviso sonoro como único feedback.

**Aceite:** conteúdo e ações permanecem disponíveis com fonte ampliada, cores desativadas e movimento reduzido; uma pessoa consegue entender como corrigir cada erro sem ajuda externa.

### 4. Tornar o Nexus uma ajuda acessível (P2, após as jornadas)

No `ChatbotModal`, `ChatInput`, `QuickSuggestionRail` e mensagens: anunciar uma resposta concluída ou erro uma vez, sem interromper digitação; dar nomes objetivos às sugestões, estado desabilitado e ação; manter histórico e botão de fechar alcançáveis; impedir que a sobreposição bloqueie rolagem da página quando fechada. A ajuda contextual deve indicar a tela/ação de origem e o próximo passo em linguagem simples. Se não souber, informar isso e oferecer o caminho de suporte existente.

**Aceite:** usuário de leitor de tela abre o Nexus, escolhe sugestão, entende a resposta, volta ao contexto e fecha o painel; movimento reduzido desativa transições não essenciais. Não adicionar entrada por voz até haver necessidade validada e teste de privacidade/usabilidade.

### 5. Verificar com usuários e manter regressão (P2)

Executar cinco jornadas web com teclado/NVDA e quatro jornadas mobile com TalkBack e VoiceOver; incluir ao menos uma pessoa usuária de leitor de tela e uma pessoa com dificuldade de leitura. Rodar axe/Playwright nas telas web críticas, build/lint/typecheck e testes focados mobile. Registrar plataforma, versão, evidência, falhas e correção. Repetir apenas o fluxo afetado por cada ajuste.

**Gate final:** nenhum bloqueio grave de tarefa; erros e estados são compreensíveis; verificações manuais documentadas. Falhas remanescentes recebem prioridade, responsável e ação exata. O status de conformidade WCAG só pode ser declarado após verificar todos os critérios aplicáveis.

## Sequência prática e arquivos principais

| Lote | Escopo pequeno | Verificação principal |
| --- | --- | --- |
| A | `Senai HUB/frontend/src/pages/LoginPage.tsx`, layouts e `frontend/e2e/` | Teclado, NVDA, formulário, zoom |
| B | `Senai HUB/frontend/src/pages/connect/`, `pages/grid/`, `pages/safe/` | Tabela/filtro/modal, ação alternativa, estados |
| C | `Mobile/senai-hub-app/app/aluno/`, `app/safe/`, `app/grid/` | TalkBack/VoiceOver, fonte ampliada, toque |
| D | `Mobile/senai-hub-app/src/components/chatbot/` | Anúncio, foco, sugestões e rolagem |

Cada lote começa com uma falha reproduzida, aplica correção pontual, passa por teste automatizado pertinente e termina com validação manual. Preservar o worktree existente. Não criar tabela, serviço pago ou nova dependência para preferências que já podem seguir o sistema operacional.

## Referências

- WCAG 2.2 Quick Reference: https://www.w3.org/WAI/WCAG22/quickref/
- React Native Accessibility: https://reactnative.dev/docs/accessibility
