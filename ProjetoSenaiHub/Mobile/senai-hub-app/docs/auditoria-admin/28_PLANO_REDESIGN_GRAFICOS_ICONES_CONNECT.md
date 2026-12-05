# Redesign de gráficos, ícones e cores do SENAI Connect

Plano proposto em 14/11/2026. Revisão do checkout local do Projeto_4DEV na base `daa3a5d`. As capturas correspondem ao painel Connect do Expo, também exibido no navegador. O portal React separado deve receber as mesmas regras visuais depois da validação do piloto.

## Paleta por função

| Função | Tema claro | Tema escuro |
| --- | --- | --- |
| Fundo da página | `#F6F7F9` | `#0F141D` |
| Superfície do cartão | `#FFFFFF` | `#171E29` |
| Texto principal | `#17212F` | `#F1F5F9` |
| Texto secundário e ícones comuns | `#475569` | `#CBD5E1` |
| Borda decorativa e trilho | `#E2E8F0` | `#334155` |
| Série principal | `#355C7D` | `#8FB5D5` |
| Foco visível | `#2563EB` | `#93C5FD` |
| Marca SENAI | `#E30613` | `#E30613` |

Preservar o vermelho no logotipo e como acento institucional. Usar uma cor de texto validada para botões preenchidos e reservar tons semânticos para estados reais. Em frequência, começar com verde discreto para presença (`#166534`), azul neutro para justificativa (`#475569`) e vinho para falta (`#991B1B`). Para tema escuro, usar respectivamente `#86EFAC`, `#CBD5E1` e `#FCA5A5`. Identificar cada estado com texto e valor. Medir contraste na composição final, especialmente onde as séries encostam. Manter cores de Connect, Grid e SAFE nos identificadores de navegação dos módulos.

## Aplicação às telas das capturas

| Área | Mudança |
| --- | --- |
| Atalhos rápidos | Usar Lucide com traço uniforme e tamanho de 18 a 20. Manter Users, GraduationCap, CalendarCheck e BookOpen. Aplicar a mesma cor neutra nos quatro atalhos, rótulo visível e destaque de foco. |
| Cabeçalhos dos gráficos | Substituir o bloco vermelho repetido por ícones neutros de contorno. Usar ChartBar para comparações, ChartPie para frequência e ChartLine para evolução. Marcar ícones decorativos para evitar leitura duplicada. |
| Cursos por período | Barras horizontais sólidas na mesma cor, com Manhã, Tarde, Noite e Integral em ordem natural, contagem e percentual. Manter o zero visível e usar uma escala comum iniciada em zero. |
| Turmas por curso | Barras horizontais ordenadas por quantidade, com rótulo completo e valor. Remover selos de posição e cartão duplicado do líder. Em empate, mostrar valores iguais sem sugerir prioridade diferente. |
| Frequência geral | Usar barra de composição com legenda textual de presença, justificativa e falta. Conferir o denominador e a classificação dos registros antes de mostrar a taxa. Distinguir 0% confirmado de dados indisponíveis ou incompletos. |
| Lançamentos por data | Linha azul discreta, pontos visíveis e eixo em ordem cronológica. Usar segmentos retos, sem preenchimento intenso. Deixar lacunas quando faltarem dados e informar a unidade no título ou eixo. |
| Salários por mês | Colunas de uma cor, meses em ordem cronológica e valor em reais. Informar o período exibido e manter valores disponíveis em texto. |

## Referências e ordem de implementação

1. Adotar do [IBM Carbon](https://www.carbondesignsystem.com/building-blocks/data-visualization/color-palettes) a distinção entre séries únicas, categorias e estados de alerta. Adotar do [Atlassian Design System](https://atlassian.design/guidelines/product/foundations/iconography) a consistência dos ícones e das cores por função. Aplicar os princípios com Lucide e componentes já presentes.
2. Definir os tokens de gráfico e ícone nos temas do Expo. Aplicá-los primeiro em `app/connect/index.tsx`, `ChartCard`, `InteractiveBarChart` e `TrendLineChart`. Pilotar Atalhos rápidos, Cursos por período e Lançamentos por data.
3. Após aprovar o piloto, aplicar Turmas por curso, Frequência geral e Salários por mês. Revisar `DonutStatusChart` e `ChartLegend` conforme o padrão adotado. Replicar os tokens semânticos no portal React, começando por `ConnectOverviewPage` e `ConnectCharts`.
4. Validar em navegador e no Redmi, nos temas claro e escuro, com fonte ampliada, teclado e TalkBack. Exercitar zero, vazio, falha, série com lacunas, categorias longas e empate. Confirmar que rótulos e valores são legíveis sem interação por toque ou mouse. Verificar contraste conforme [Uso de cor](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) e [Contraste de elementos não textuais](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

Aceite do piloto: nenhuma categoria nominal recebe cor semântica, a mesma métrica apresenta os mesmos valores de antes, títulos e ações continuam disponíveis com fonte ampliada, e cada gráfico oferece leitura textual equivalente.

## Execução local — 14/11/2026

Aplicado no painel Connect do Expo: atalhos neutros, cabeçalhos por tipo de gráfico, barras horizontais sólidas, composição de frequência, tendência por data com trechos tracejados para intervalos e colunas mensais em reais. O cálculo de presença usa apenas status reconhecidos e sinaliza registros sem classificação. Carregamento, falha e vazio têm estados próprios.

Validado com componentes renderizados isoladamente no Chromium a 320 px, em claro e escuro, com amostras de rótulo longo, zero, moeda e lacuna. Pendente: testar a tela completa com sessão sintética, fonte ampliada e TalkBack no Redmi, e aplicar o padrão ao portal React após a validação do piloto.
