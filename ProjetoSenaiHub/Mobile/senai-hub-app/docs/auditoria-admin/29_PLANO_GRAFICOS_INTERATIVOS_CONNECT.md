# Gráficos interativos para o SENAI Connect

Proposta de evolução do piloto em `28_PLANO_REDESIGN_GRAFICOS_ICONES_CONNECT.md`. Manter azul aço como série principal, cinza para comparação e cores semânticas para presença e faltas. A maior parte da expressão visual vem da hierarquia, do detalhe sob demanda e da animação de atualização.

| Plano | Referência | Aplicação no Connect | Interação e animação |
| --- | --- | --- | --- |
| A. Frequência ao longo do tempo | [Área interativa do shadcn/ui](https://ui.shadcn.com/charts/area) | Linha azul aço com preenchimento leve opcional e comparação tracejada com período anterior equivalente. Separar **volume de lançamentos** de **taxa de presença** em um seletor, cada qual com sua unidade. | Filtros de 7, 30 e 90 dias, cursor vertical e detalhe com data, valor e total considerado. Entrada sutil e atualização em 220–300 ms. Dias sem registro geram lacunas e ficam identificados na lista. |
| B. Composição da frequência por turma | [Barras empilhadas do Apache ECharts](https://echarts.apache.org/examples/en/editor.html?c=bar-stack-normalization) | Barras horizontais de 100% com presença, falta justificada e falta injustificada. Mostrar contagem e porcentagem, tamanho da amostra e registros sem classificação. | Seletor entre proporção e quantidade, ordenação e filtro por turma. Animar a largura dos segmentos em 180–240 ms. Em amostras pequenas, exibir o número de registros ao lado da taxa. |
| C. Ranking de cursos com comparação | [Barras do shadcn/ui](https://ui.shadcn.com/charts/bar) | Manter cursos por período em ordem natural e oferecer ranking separado de turmas por curso, com contagem visível. Acrescentar referência discreta ao período anterior somente se houver histórico comparável. | Mostrar cinco itens inicialmente e permitir expandir. Ao mudar o filtro, atualizar a largura das barras mantendo os nomes e os empates legíveis. Duração de 180–240 ms. |
| D. Calendário de lançamentos | [Calendar do Observable Plot](https://observablehq.com/@observablehq/plot-calendar) | Mapa de calor de volume diário para identificar concentração de trabalho. Diferenciar dia não letivo, dia sem registro e dia com dados. Classificar calendário letivo somente quando a fonte existir. | Toque ou foco abre o resumo do dia. Troca de mês com transição de opacidade de 120–160 ms. Em telas estreitas, abrir por mês e oferecer lista de datas. |
| E. Evolução salarial | [Barras interativas do shadcn/ui](https://ui.shadcn.com/charts/bar) | Colunas mensais em reais com total do recorte e variação apenas entre meses comparáveis. Identificar mês parcial e respeitar permissões. | Seleção de coluna abre o detalhe do mês. Entrada por altura de 200–280 ms e troca de período mantendo a escala estável quando a comparação exigir. |

## Regras do painel

- Um gráfico principal por seção, com título, unidade e período. Usar grade discreta e destacar a série selecionada com espessura e texto. Evitar efeitos de brilho e gradientes intensos.
- Duração sugerida para dicas e mudança de seleção: 120–160 ms. Atualização de séries: até 300 ms, sem repetição contínua. Com movimento reduzido, mostrar o estado final imediatamente. No Expo, seguir o hook de movimento existente.
- Todo detalhe acionável por toque também deve funcionar por teclado no navegador. Mostrar valores em lista ou tabela, permitir fechar detalhes com Escape e garantir que o gesto de selecionar não bloqueie a rolagem.
- Validar denominadores e janelas de comparação. Distinguir zero, dado ausente e erro de consulta. Confirmar paginação ou agregação do backend antes de oferecer períodos que ultrapassem o recorte carregado. Em salários, preservar o escopo de acesso do usuário.

## Ordem de entrega

1. Prototipar **A e C** com amostras sintéticas, incluindo rótulo longo, igualdade de valores, zero e lacuna. Reusar React Native SVG e o mecanismo de movimento existente no Expo.
2. Implementar **B** após validar status e denominador por turma. Se o volume de dados exigir agregação, fechar o contrato de retorno antes de conectar o gráfico.
3. Adicionar **D e E** depois de confirmar os recortes e as permissões. No portal React, avaliar Apache ECharts com importação modular ou os exemplos do shadcn/ui como referência para os componentes existentes. Escolher uma única solução de renderização por superfície para esse conjunto de gráficos.
4. Testar claro/escuro, largura de 320 px, fonte ampliada, toque, teclado e TalkBack. No Redmi, medir tempo até o primeiro gráfico útil e observar rolagem e troca de filtro. Comparar o tamanho do bundle e a fluidez com a versão anterior antes de aprovar.

## Execução local · A e C

O Connect do Expo ganhou filtros de 7, 30 e 90 dias, alternância entre lançamentos e taxa de presença, seleção de data e lista textual. O ranking começa com cinco cursos e pode expandir. As atualizações têm transição de 240 ms e seguem movimento reduzido. O gráfico deixa lacunas em dias sem dados e diferencia ausência de classificação de taxa zero.

A consulta atual carrega um recorte sem paginação explícita. Os filtros mostram somente os registros carregados, com janelas ancoradas na última data válida do recorte. A comparação histórica aguarda uma fonte capaz de garantir cobertura. Frequência por turma, calendário, evolução salarial interativa e validação no Redmi continuam nas etapas seguintes.

## Reuso

O [shadcn/ui usa MIT](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md), o [Apache ECharts usa Apache 2.0](https://github.com/apache/echarts/blob/master/LICENSE) e o [Observable Plot usa ISC](https://github.com/observablehq/plot/blob/main/LICENSE). Usar as demos como referência e conferir a licença do código específico antes de incorporar trechos. O app já declara ApexCharts 7.0.0 como faixa mínima. A [licença atual do ApexCharts](https://apexcharts.com/license/) tem condições por organização e uso, portanto conferir a versão e os termos aplicáveis antes de expandir essa dependência.
