# SENAI HUB Mobile · Plano de entrega de 16 a 22 de novembro de 2026

## Prompt melhorado

> Atue como responsável por produto e engenharia do SENAI HUB Mobile. Use o checkout `C:\Users\gabri\OneDrive\Desktop\Senai\Projeto_4DEV` e leia o checkpoint de qualidade e o plano de gráficos interativos. Faça um inventário curto dos fluxos de login, Aluno, Connect, Grid, SAFE e Nexus. Distinga funcionalidades existentes, validações pendentes e propostas novas.
>
> Consulte documentação oficial de sistemas conhecidos, como Canvas Student, Google Classroom e Jira Service Management. Para cada ideia, informe o padrão observado, como adaptá-lo ao SENAI HUB, quais dados ou permissões são necessários e como testar o resultado.
>
> Monte um plano de entrega para 16 a 22/11/2026. Priorize um APK Android testado em aparelho, jornadas confiáveis por perfil e melhorias que aproveitem telas, serviços e dados existentes. Classifique cada item em obrigatório, melhoria curta ou continuidade. Para cada dia, defina o entregável, o critério de aceite e o que pode ser adiado se houver atraso.
>
> Use dados sintéticos nos testes. Reserve tempo para rede instável, acessibilidade, compilação e instalação fora do localhost. Registre os bloqueios que dependem de ambiente ou perfil de teste. Entregue o plano antes de implementar. Mantenha alterações de produção, publicação e push sujeitos a autorização explícita.

## Meta e ponto de partida

**Meta em 22/11:** APK candidato instalado e aberto no Redmi, com demonstração das jornadas estáveis e uma lista objetiva de limitações. Alvo interno: fechar o candidato na sexta, 20/11. O fim de semana fica para regressões, entrega e contingência. Publicação em loja tem cronograma próprio.

O checkout já tem login e recuperação, painel do aluno com grade e frequência, gestão Connect, chamados e tarefas Grid, telas SAFE e Nexus contextual. Os gráficos Connect já têm filtros de 7/30/90 dias e ranking expansível sobre os registros carregados. Ainda precisam de validação em sessão autenticada e aparelho. As notas existentes registram autorização SAFE por papel e distribuição Android como pendências. Rechecar o ambiente no início da execução.

## Recursos e prioridades

| Prioridade | Recurso | Implementação e aceite |
| --- | --- | --- |
| Obrigatório | Instalação Android | Gerar uma build independente do Metro pelo fluxo de build disponível. Instalar no Redmi, abrir após reinício e verificar versão, login, logout e retorno do link de recuperação, com conta sintética. [Distribuição interna Expo](https://docs.expo.dev/build/internal-distribution/) |
| Obrigatório | Jornadas por perfil | Aluno consulta grade e frequência. Perfil acadêmico autorizado registra ou consulta frequência. Grid abre e acompanha chamado com dados sintéticos. SAFE valida criação, aprovação e portaria por perfil em ambiente isolado. Confirmar que o perfil incorreto recebe a resposta prevista. |
| Obrigatório | Rede e inclusão | Separar vazio, falha e falta de conexão. Mostrar ação de tentar novamente em telas críticas. Evitar envio duplicado durante espera. Validar fonte ampliada, TalkBack e movimento reduzido no Redmi. |
| Melhoria curta | **Hoje no SENAI** | No painel do aluno, mostrar próxima aula, agenda do dia e atalho para frequência a partir da grade existente. Para ausência de horários ou dados, exibir mensagem explícita. [Canvas Student](https://community.instructure.com/en/kb/articles/662784-unknown) |
| Melhoria curta | **Pendências por perfil** | Exibir até três ações úteis no Hub usando dados já autorizados. Exemplo: chamados abertos no Grid ou aprovações SAFE quando o fluxo estiver validado. Cada cartão abre a lista já filtrada, com estado e contagem corretos. [Google Classroom](https://support.google.com/edu/classroom/answer/6020284?co=GENIE.Platform%3DAndroid&hl=en-GB) |
| Melhoria curta | **Meus chamados** | Aproveitar a lista Grid para oferecer filtros de estado e um caminho evidente para o detalhe. Mostrar protocolo, estado e última atualização quando existir. A lista respeita o escopo já aplicado pelo serviço. [Jira Service Management](https://support.atlassian.com/jira-service-management-cloud/docs/see-the-requests-lists-from-your-customers-point-of-view/) |
| Melhoria curta | **Nexus com ações rápidas** | Exibir sugestões que apontem para telas existentes, como ver frequência ou abrir chamados, conforme módulo e perfil. Manter acesso pela interface quando o chat estiver indisponível. Testar retorno de rota, rolagem, foco e abertura/fechamento. |
| Continuidade | Gráficos e avisos | Validar os gráficos atuais primeiro. Reservar calendário de lançamentos, comparações históricas, frequência por turma e notificações push para quando houver cobertura de dados, regras de acesso e tempo de teste. |

## Calendário de execução

| Dia | Entregável | Critério para avançar |
| --- | --- | --- |
| Seg 16 | Gerar e instalar a primeira build. Confirmar contas sintéticas e ambiente SAFE. | Login e abertura fluem em build própria. Se o APK falhar, dedicar o restante do dia à compilação. |
| Ter 17 | Corrigir problemas nos fluxos Aluno, Connect, Grid e SAFE. | Registrar resultado por papel, incluindo rede interrompida e nova tentativa. Separar o SAFE do roteiro principal se o ambiente isolado continuar indisponível. |
| Qua 18 | Entregar Hoje no SENAI e Meus chamados se os fluxos-base estiverem estáveis. | Cada ação leva à tela correta em até dois toques a partir do painel. Rodar regressão com dados sintéticos. |
| Qui 19 | Adicionar pendências e sugestões Nexus, em pares pequenos. | Cada item usa fonte autorizada, tem ação clara e não expõe informação de outro perfil. Encerrar a inclusão de recursos ao fim do dia. |
| Sex 20 | Gerar APK candidato, verificar instalação e executar roteiro no Redmi. | TypeScript, testes focados e jornadas críticas do candidato passam. Registrar versão e resultados. |
| Sáb 21 | Corrigir regressões encontradas e retestar os fluxos afetados. | Nenhum bloqueio crítico nas jornadas apresentadas. |
| Dom 22 | Entregar APK, instruções de instalação, roteiro de demonstração e pendências. | Instalação reproduzível por outra pessoa. Funcionalidades dependentes de validação aparecem como pendentes. |

Se houver atraso, cortar nesta ordem: expansão visual dos gráficos, sugestões extras do Nexus e pendências unificadas. Preservar a instalação, as jornadas estáveis e os testes do APK que será entregue.

## Primeira execução local

- **Aluno:** cartão Hoje no SENAI com registros da data e acesso à frequência. A grade agora filtra os lançamentos do mês pelo dia da semana. Painel, grade e frequência diferenciam falha de consulta e permitem tentar novamente. A fonte atual contém lançamentos e ainda não fornece horários de aulas futuras.
- **Grid:** Meus chamados combina autoria ou solicitação da sessão com os filtros de status, prioridade e busca existentes. A consulta com erro oferece nova tentativa.
- **Hub e Nexus:** atalhos de frequência e chamados verificam o módulo e a rota permitida. No Nexus, a ação pertence ao módulo aberto. Pendências com contagem aguardam fonte adequada por perfil.
- **Validação local:** TypeScript, 63 testes e verificação de segredos no cliente passaram. Instalação e jornadas autenticadas com dados sintéticos seguem como critérios para aprovar o candidato.
- **Android:** a primeira tentativa com dependências no OneDrive encontrou erro do Ninja em caminho longo. A cópia em `C:\Users\gabri\shqa` avançou até o NDK, que falhou ao abrir um cabeçalho existente e legível pelo Windows. A nova tentativa usa um worker Gradle. Log em `C:\Users\gabri\shqa\android-retry.log`. A build usa o endereço HTTPS e a chave pública do Supabase existente. Respostas do Nexus dependem de uma URL pública HTTPS. SAFE por perfil segue dependente de ambiente isolado e credenciais sintéticas.

### Instalação do APK após a compilação

A tentativa com NDK 28 também falhou ao abrir cabeçalhos C++ de dependências. Os cabeçalhos citados nos erros foram localizados e lidos pelo Windows. Não há APK gerado. O log mais recente está em `C:\Users\gabri\shqa\android-ndk28.log`. Para retomar em ambiente limpo, usar a cópia de código atual com Expo SDK 54, JDK 17 e o NDK padrão do SDK em Linux, ou configurar uma build Android de distribuição interna no EAS com `android.buildType: "apk"`. No EAS, configurar a conta e o projeto e fornecer somente as variáveis públicas necessárias ao aplicativo.

A cópia para `C:\Users\gabri\Downloads\SENAI-HUB-Android-2026-11-15.apk` exige assinatura válida, bundle JavaScript incluído e bibliotecas ARM64 no pacote. Transfira esse arquivo ao Redmi pelo cabo ou por armazenamento privado, abra em Arquivos e permita a instalação de apps dessa origem se o Android solicitar. Abra **SENAI HUB QA** e confira a tela de login. A versão de teste usa o identificador `local.senaihub.qa`.
