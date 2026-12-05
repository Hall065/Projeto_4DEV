# SENAI HUB Mobile · Plano de implementação para nota 10

Revisão em 15/11/2026. Checkout `C:\Users\gabri\OneDrive\Desktop\Senai\Projeto_4DEV`, base `daa3a5d` com mudanças locais. Este plano complementa os documentos 26, 29 e 30. Escopo de entrega inicial: Android. A meta de nota 10 é um critério interno de qualidade, verificado por evidências abaixo.

**Situação atual:** instalação do APK adiada por decisão do usuário. O cronograma Android fica em espera. A seção de execução local registra as entregas e evidências web desta rodada.

## Ponto de partida e duas entregas

O SENAI HUB já reúne Aluno, Connect, Grid, SAFE e Nexus. A versão local tem 63 testes aprovados, gráficos interativos sobre o recorte carregado, atalhos por perfil e recuperação de falhas em algumas telas. Os bloqueios para a versão institucional são o APK ainda inexistente, as jornadas autenticadas sem evidência em aparelho, a validação de permissões SAFE e o endereço remoto do serviço de respostas do Nexus.

1. **Até 22/11: candidato Android instalável.** APK identificado, instalação em Redmi sem Metro, demonstração com perfis sintéticos e lista das limitações. Um módulo impedido de passar nos critérios deve ficar fora da demonstração institucional ou marcado como pendente no roteiro, conforme o caso.
2. **Após o candidato: aceite institucional.** Fechar os cinco critérios de qualidade, medir os resultados em piloto com usuários e repetir as jornadas na versão que será entregue. Qualquer mudança de prazo depende do APK, do ambiente isolado e da disponibilidade dos participantes.

## 1. Utilidade para o SENAI · 9 → 10

**Objetivo:** cada perfil consegue identificar o que precisa fazer e concluir a tarefa no módulo correto.

| Entrega | Implementação | Aceite |
| --- | --- | --- |
| Aluno · Hoje no SENAI | Manter os lançamentos da data e o atalho de frequência. Investigar se existe fonte oficial de horários para próxima aula. Caso exista, vincular turma, fuso e calendário. | Lançamento recebido e aula futura são identificados como coisas distintas. Ausência de horário tem tratamento explícito. Aluno vê apenas seus dados. |
| Connect · Rotina docente | Expor acesso direto a turma e frequência conforme papel. Consolidar os estados salvo, pendente e com falha nos fluxos de registro existentes. | Docente localiza a turma autorizada e recebe confirmação inequívoca ao registrar. Coordenação consegue consultar o resultado. |
| Grid · Acompanhar chamado | Evoluir Meus chamados com protocolo, situação, última mudança disponível e próxima ação. Usar o histórico existente antes de propor tabela nova. | Solicitante acompanha um chamado do início à conclusão. Operador vê somente as ações permitidas no estágio atual. |
| SAFE · Autorizações | Documentar a sequência oficial AQV, professor e portaria. Mostrar responsável ou etapa atual e atualizar a lista após decisão confirmada. | A autorização percorre as etapas com histórico. Fluxos de entrada e saída seguem as regras reais e são aprovados com perfis sintéticos. |
| Nexus · Atalho com contexto | Preservar navegação direta. Configurar o serviço de respostas em ambiente HTTPS autorizado. Dar a fonte e o recorte na resposta quando disponíveis. | O atalho abre a rota permitida em até dois toques a partir do painel. A indisponibilidade do serviço mantém a navegação utilizável. |

**Evidência de 10:** observar pelo menos um representante de cada perfil operacional incluído. Registrar começo, resultado, tempo, pedidos de ajuda e bloqueios. Cada jornada essencial deve ser concluída sem instrução externa e sem expor dados de outro perfil.

## 2. Experiência e design · 8 → 10

1. Padronizar títulos, chips, ícones, bordas, foco, espaçamentos e cores usando o padrão já aplicado ao Connect. Reservar a cor institucional para marca e ações principais. Mostrar estado por texto, além da cor.
2. Revisar Hub, aluno, lista Grid e formulário SAFE em sequência. Priorizar uma ação principal por tela, botões compreensíveis e navegação que preserve filtro e posição ao voltar, quando aplicável.
3. Consolidar visualmente os estados carregando, vazio, erro, indisponível e sucesso. Em listas, manter filtro e permitir repetir a consulta. Em formulários, indicar o campo com problema e preservar os dados digitados em falha recuperável.
4. Nos gráficos, exibir intervalo efetivo, unidade, contagem e cobertura. Validar o filtro de 7/30/90 dias contra a cobertura disponível. Implementar comparação somente com dois períodos comparáveis e paginação ou agregação autorizada. Animações de 180–300 ms nas atualizações, com respeito a movimento reduzido.

**Evidência de 10:** revisar as telas em claro e escuro, a 320 px no web e no Redmi, com textos longos e fonte ampliada. Confirmar ausência de ações cortadas e rolagem horizontal involuntária. Em testes com usuários, cada uma das ações principais deve ser encontrada sem instrução, com retorno previsível.

## 3. Qualidade funcional · 7,5 → 10

1. Preparar ambiente isolado com contas e registros sintéticos. Congelar a matriz de papéis e rotas. Registrar a expectativa de leitura, escrita e transição para cada papel antes dos testes.
2. Validar autenticação e recuperação com sessão nova, senha incorreta, sessão expirada, link de recuperação e logout. Confirmar que trocar de conta remove dados e contexto anteriores.
3. Testar Aluno, Connect, Grid e SAFE pela interface e pelos contratos normais do ambiente de teste. Para SAFE, conferir grants e RLS contra a migration de reconciliação e validar permissões de perfil. Produção requer autorização explícita no momento da ação.
4. Exercitar rede lenta, queda durante gravação, toque duplo, retorno do app e falha do serviço Nexus. Manter indicador de envio e estado consistente após erro. Quando o resultado da gravação for incerto, recarregar o registro antes de oferecer novo envio.
5. Conferir dados acima de uma página e totais compatíveis com o recorte. Validar zero, lacuna, status desconhecido, mês parcial e registros fora da janela nos gráficos. Registrar a origem dos dados e o denominador de cada taxa.

**Evidência de 10:** TypeScript, suíte completa, verificação de segredos no cliente e testes críticos do candidato aprovados. Nenhum travamento ou resultado incorreto nas jornadas essenciais. Nenhum problema de acesso indevido ou perda de dados aberto. [Row Level Security no Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security)

## 4. Acessibilidade · 7 → 10

1. Executar login, frequência, chamado e autorização com TalkBack no Redmi. Incluir Nexus para os perfis que podem acessá-lo. Conferir nome, função, estado, ordem de leitura, foco de diálogo e retorno ao controle de origem.
2. Testar fonte ampliada no Android, teclado nos caminhos web equivalentes e movimento reduzido. Verificar que botões, menus, mensagens de erro e ações no rodapé continuam alcançáveis.
3. Medir contraste em ambos os temas. Manter valores em texto nos gráficos e comandos equivalentes para ações por gesto ou arraste. Conferir que cores e som têm equivalentes visuais ou textuais conforme a informação.
4. Repetir com uma pessoa que usa leitor de tela e uma pessoa que usa ampliação, quando disponíveis. Registrar feedback com consentimento e sem dados acadêmicos reais. Separar critérios cobertos no Android de validações futuras em iOS e portal web.

**Evidência de 10:** nenhuma jornada crítica bloqueada com TalkBack, fonte ampliada ou movimento reduzido. No web, avaliar os critérios aplicáveis antes de declarar conformidade. [Testes de acessibilidade no Android](https://developer.android.com/guide/topics/ui/accessibility/testing) · [Referência WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/)

## 5. Prontidão para entrega · 6 → 10

1. Gerar APK com EAS de distribuição interna após autorizar conta, projeto e envio do código, ou usar um ambiente Linux compatível. Definir perfil de build, identificador, versão, código da versão, assinatura e variáveis públicas por ambiente. Guardar somente as credenciais adequadas no mecanismo de build correspondente.
2. Verificar assinatura, hash SHA-256, ABI ARM64 e presença do bundle. Confirmar que a aplicação usa os endereços de teste corretos. Registrar commit e, se houver mudanças locais, a origem exata do snapshot utilizado.
3. Instalar APK limpo no Redmi, abrir sem computador e repetir após reiniciar. Validar atualização sobre um APK interno anterior quando houver. Conferir link de recuperação, permissões do Android e comportamento com conexão móvel.
4. Entregar arquivo, instruções de instalação, roteiro de demonstração, notas da versão, limitações e responsável por suporte. Guardar o APK anterior compatível e descrever como retomar uma versão se surgir regressão.
5. Antes de ampliar a distribuição, obter aceite do responsável do SENAI para o escopo, papéis, ambiente e canal de entrega. Definir quem recebe incidentes e como registrar falhas sem dados pessoais. 

**Evidência de 10:** outra pessoa consegue gerar a mesma versão de forma reproduzível, instalar o candidato identificado e cumprir as jornadas autorizadas. A equipe sabe identificar a versão e retomar após uma falha. [Distribuição interna Expo](https://docs.expo.dev/build/internal-distribution/)

## Roteiro da semana

| Data | Ação | Saída para avançar |
| --- | --- | --- |
| 16/11 | Resolver canal da build e autorização de envio, se usar EAS. Confirmar Redmi e contas sintéticas. | APK de teste instalado, com abertura e login registrados; ou impedimento com responsável e próxima decisão. |
| 17/11 | Rodar cenários Aluno, Connect, Grid e SAFE. Priorizar instalação, autenticação, acesso e gravação. | Matriz por papel preenchida e falhas críticas com responsável. |
| 18/11 | Corrigir falhas reproduzidas. Padronizar estados nas telas que integram o roteiro de entrega. | Nova execução passa nos fluxos corrigidos sem regressão. |
| 19/11 | Validar TalkBack, fonte ampliada, tema escuro e rede instável. Fechar alterações de funcionalidade. | Lista de bloqueios tratada. Recursos extras saem se ameaçarem a entrega. |
| 20/11 | Gerar APK candidato e testar o arquivo exato no Redmi. | Versão, hash, roteiro, resultados e limitações registrados. |
| 21–22/11 | Corrigir regressão crítica, se necessária, e repetir o roteiro no APK final. | APK e instruções entregues. Itens sem evidência continuam com status pendente. |
| Após 22/11 | Piloto por perfil, conclusão SAFE/Nexus se pendentes e validação da cobertura dos gráficos. | Aprovação dos cinco critérios conforme evidências, com responsável pelo aceite. |

## Matriz de evidências e corte

Cada teste registra **versão do APK, data, dispositivo, perfil sintético, ação, resultado esperado, resultado observado, evidência e estado**. Use `Aprovado`, `Falhou` ou `Bloqueado`. A engenharia mantém o checklist, o revisor funcional valida as regras e o responsável pela entrega confirma a versão. Uma mesma pessoa pode acumular funções no projeto acadêmico.

**Bloqueia entrega institucional:** APK não instala ou fica preso ao Metro, trava em jornada crítica, expõe dados indevidos, grava estados incoerentes ou impede tarefa essencial com a configuração de acessibilidade avaliada. **Pode ser adiado:** novos gráficos, novos avisos e automações, além de ajustes cosméticos que não afetam leitura ou uso.

**Primeira ação:** confirmar o ambiente de build e o conjunto de contas sintéticas. A partir daí, gerar o candidato Android, executar instalação e registrar a primeira evidência antes de ampliar o escopo.

## Execução local com a instalação Android adiada · 15/11/2026

Por decisão do usuário, a instalação do APK e as verificações que dependem dela ficam adiadas. O Expo Web é o canal de validação local desta rodada. O aceite Android e o piloto por perfil continuam com os critérios acima.

| Frente | Trabalho desta rodada | Evidência restante |
| --- | --- | --- |
| Aluno | Preservados o cartão de lançamentos do dia, filtro por dia da semana e tratamento de falha. A grade existente deriva de frequência. O cadastro de turma tem horários gerais, sem evidência de uma agenda futura por disciplina. | Validar os lançamentos com conta sintética. Usar uma fonte de calendário confirmada pelo SENAI para próxima aula. |
| Connect | O painel oferece nova tentativa quando a leitura falha, sem mostrar totais zerados como resposta bem-sucedida. Os totais usam contagem exata no servidor. Docentes podem abrir frequência na turma selecionada, entre as turmas disponíveis para o papel. O lançamento oferece confirmação na tela, bloqueio de envio concorrente e nova leitura quando o resultado da gravação é incerto. | Confirmar fluxo de gravação e consulta da coordenação em staging. Comparação histórica dos gráficos depende de cobertura verificável. |
| Grid | O chamado identifica protocolo, etapa, último registro de data disponível e próxima ação. O status cancelado é identificado separadamente no cartão e nos detalhes. | Percorrer o ciclo completo com solicitante e operador sintéticos. |
| SAFE | Professor e portaria recebem confirmação, atualização da fila e opção de recarregar após resposta incerta. Mudança de conta limpa o estado e descarta respostas antigas. Fila e dashboard têm estados de leitura independentes. | Validar grants, RLS e histórico em staging. O professor conclui entrada ou encaminha saída aprovada, e a portaria decide a saída liberada. Conferir também negações e regras do AQV com registros sintéticos. |
| Nexus | Navegação contextual preservada. Falha de rede do serviço de respostas recebe mensagem em português com acesso aos atalhos. | Configurar HTTPS no ambiente autorizado e confirmar respostas, fontes e recorte. |
| Formulários e inclusão | Formulário compartilhado bloqueia envios consecutivos durante a gravação e conserva valores enquanto aberto. Na chamada, os controles têm nomes acessíveis completos. O perfil do aluno e os textos apontados pela auditoria passaram pelo catálogo de i18n. | Medir contraste e percorrer as jornadas com leitor de tela e fonte ampliada em aparelho. |

**Próxima ação após a validação web:** em staging autorizado, usar contas sintéticas de AQV, professor e portaria para percorrer uma entrada e uma saída. Registrar a alteração e o histórico de cada etapa. Incluir acesso do aluno e visibilidade entre turmas conforme a matriz já documentada. Em seguida, repetir lançamento e consulta de frequência e validar o Nexus com o serviço HTTPS daquele ambiente.

O conector Supabase listou apenas a branch principal em 15/11/2026. Os testes desta rodada usam dados e autenticação simulados ou código local. Nenhuma migration ou função foi aplicada remotamente.

### Evidências e arquivos desta rodada

- TypeScript, lint dos arquivos alterados, 67 testes de código, manifesto Supabase, verificação de segredos do cliente, auditoria i18n e `git diff --check` aprovados. As quatro regressões adicionadas cobrem toque duplo, resultado incerto, fila concorrente e troca de conta no SAFE.
- Expo Web exportado com 37 páginas, entrada de 5.759.550 bytes e total de 6.690.636 bytes de JavaScript. Ambos ficaram dentro dos limites existentes de 6 MiB e 10 MiB. A exportação usa endereços de teste, em diretório temporário, com `EXPO_NO_DOTENV=1`.
- Chrome via Playwright, 16/11/2026, a 320 px e com movimento reduzido, aprovou os nove cenários com API simulada. O teste docente reproduziu a sobreposição do Nexus no botão de salvar. A ação passou para o conteúdo rolável e a repetição confirmou um único envio para a turma escolhida. Os demais cenários cobrem login e recuperação por teclado nos dois temas, senha incorreta, nova tentativa e total acima de uma página no Connect, acompanhamento Grid, consulta de frequência pelo aluno, Nexus indisponível e decisões SAFE de professor e portaria. A matriz de aceite em staging continua em aberto.
- Base Git `daa3a5d`, com alterações locais do projeto. Arquivos desta rodada em `app/connect/{index,frequencia,turmas}.tsx`, `app/grid/chamados.tsx`, `app/safe/{_layout,index,aprovacoes,portaria}.tsx`, `app/aluno/perfil.tsx`, `src/components/common/CrudModal.tsx`, `src/components/screens/ModuleScreen.tsx`, `src/hooks/{useEmpresaContext,useI18n}.ts`, `src/services/{connect,chatbot}.service.ts`, `src/stores/safe.store.ts` e `tests/safe-decision-store.test.mjs`.
- A chamada ainda grava aula e presença em operações separadas. Validar a consistência após queda de rede em staging antes do aceite. O bloqueio e a nova leitura desta rodada atuam sobre o fluxo da interface.

### Validação de gravação e verificação de ambientes · 16/11/2026

- **Frequência:** o serviço valida os identificadores antes da gravação. Só tenta o formato legado quando o banco identifica uma coluna ausente. Uma resposta perdida preserva a aula e os registros já gravados. Ao recarregar uma chamada incompleta, a tela pede revisão das marcações. A gravação de aula e presença continua em duas operações e requer validação integrada em staging.
- **Evidências locais:** 71 testes do app e 32 testes do Nexus aprovados. Os quatro novos testes do app verificam perda de resposta após criação da aula e gravação da frequência, compatibilidade com colunas legadas e validação prévia de IDs. O Nexus foi executado com credenciais fictícias e serviços simulados.
- **Ambiente:** o conector listou somente `main`. A consulta adicional aos metadados de grants exigiu reautenticação do conector. O computador não apresentou PostgreSQL local nem Docker ou WSL disponíveis. A configuração do Nexus do app aponta para HTTP local. Nenhuma alteração foi aplicada ao Supabase remoto.
- **Próxima ação:** acessar o Supabase de staging autorizado e o endereço HTTPS do Nexus desse ambiente. Rodar as verificações de grants e RLS em `supabase/tests/database/safe_access_hardening.test.sql` e percorrer entrada e saída com perfis sintéticos. Na mesma turma sintética, interromper a resposta da gravação de frequência, recarregar e conferir aula, registros e ausência de duplicata.
