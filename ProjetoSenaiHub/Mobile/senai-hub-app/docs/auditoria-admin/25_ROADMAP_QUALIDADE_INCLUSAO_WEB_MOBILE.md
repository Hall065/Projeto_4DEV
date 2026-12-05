# SENAI HUB — roadmap de qualidade e inclusão

Verificado em 12/11/2026 no checkout `C:\Users\gabri\OneDrive\Desktop\Senai\Projeto_4DEV`, branch `main`, base `daa3a5d` com alterações locais não commitadas. Este documento planeja trabalho; não registra implementação nova.

Execução parcial iniciada em 12/11/2026. Estado, testes e próximos comandos em `26_CHECKPOINT_ROADMAP_QUALIDADE_INCLUSAO.md`.

Plano de execução focado em pessoas com deficiência: `27_PLANO_INCLUSAO_DIGITAL_ACESSIBILIDADE.md`.

## Estado e princípio

- O portal web é Laravel/React; o mobile é Expo/React Native com Supabase direto. Compartilham regras de domínio, mas não a mesma API.
- Hub, Connect, Grid, SAFE e Nexus já têm implementação local. Há testes, componentes de movimento acessível e skip link no web; não duplicar essas entregas.
- O diagnóstico remoto do SAFE em 03/11 apontou `safe` fora da Data API; a migration de reconciliação foi aplicada depois. Em 12/11 o PostgREST aceitou `Accept-Profile: safe` e negou o papel anônimo com `42501`; resta validar fluxo autenticado e RLS por papel em staging. Notas antigas de “remoto inalterado” estão desatualizadas.
- O worktree está sujo. Preservar todas as mudanças existentes; cada entrega deve ter diff isolado e testes proporcionais.

## Ordem de execução

### 1. Fechar jornadas críticas (P0, 1–2 sessões)

**Back:** inventariar o estado remoto de Data API, migrations e grants; testar RLS/RPC por papel em SAFE e Connect com contas sintéticas. Verificar se o `safe` está exposto antes de mexer no cliente. Auditar as seis tabelas expostas sem RLS e as funções privilegiadas ainda apontadas pelos Advisors; corrigir em migrations pequenas, com rollback e teste negativo. Não usar credenciais reais nem executar limpeza destrutiva.

**Front:** testar login, recuperação de senha, dashboard, criação/decisão SAFE e consentimento de localização nos caminhos reais de usuário. Corrigir erros e estados vazios, com mensagens que expliquem a ação possível.

**Aceite:** fluxo AQV → professor → portaria completo; aluno/professor de outra turma não conseguem ler/decidir; nenhuma regressão em Connect/Grid. Evidência de API, teste por papel e screenshot dos estados de interface.

**Alvos:** no mobile, `supabase/migrations/`, `supabase/tests/database/`, `src/services/safe.service.ts` e `app/safe/`; no portal, `Senai HUB/backend/routes/api.php` e testes de Feature SAFE.

### 2. Inclusão no portal web (P1, 2–3 sessões)

Adotar WCAG 2.2 AA como critério de projeto e testar jornadas reais, não apenas presença de atributos HTML.

1. Auditar Login, Hub, Connect (alunos/frequência), Grid (chamados) e SAFE (autorização/aprovação) com teclado: ordem de foco, foco visível, menus/modais sem armadilha, retorno de foco e skip link.
2. Corrigir rótulos, mensagens de erro vinculadas a campos, anúncio de sucesso/erro, cabeçalhos semânticos e nomes de ícones; preservar informação textual além de cores.
3. Revisar contraste claro/escuro, zoom/reflow, alvos de toque e preferência de movimento reduzido, inclusive loader, mapa, gráficos e transições.
4. Oferecer alternativa em lista/tabela ao mapa e aos gráficos para tarefas essenciais; legenda/descrição textual para dados visuais.
5. Testar NVDA no Windows e navegação por teclado; automatizar axe/Playwright nas cinco jornadas e fazer conferência manual dos achados.

**Aceite:** nenhum bloqueio de teclado/leitor de tela nas cinco jornadas, critérios AA aplicáveis verificados e falhas registradas com evidência. Já existe `SkipToMainLink`; conferir seu funcionamento antes de alterá-lo.

**Alvos:** `Senai HUB/frontend/src/components/layout/`, `frontend/src/pages/` (Login, Connect, Grid e SAFE), estilos/temas e `frontend/e2e/`.

### 3. Inclusão no aplicativo mobile (P1, 2 sessões)

1. Auditar TalkBack/VoiceOver nas jornadas aluno, professor SAFE, portaria e Grid. Corrigir nome, papel, estado e ordem de leitura de botões, cartões, filtros, gráficos, mapa, abas e modais.
2. Suportar tamanho de fonte do sistema sem corte, inclusive perfil do aluno, formulários e navegação inferior. Permitir rolagem quando a fonte crescer.
3. Garantir alvo de toque confortável, alternativas textuais aos indicadores visuais, feedback de carregamento/erro anunciado e foco após abrir/fechar modal.
4. Manter a preferência de movimento já implementada; validar no aparelho se todos os novos componentes respeitam a configuração.
5. No Nexus, anunciar resposta e erro, permitir controlar sugestões pelo leitor de tela e evitar que animação ou sobreposição capture toques/rolagem.

**Aceite:** concluir as quatro jornadas com TalkBack e VoiceOver; fonte ampliada e modo de movimento reduzido sem perda de conteúdo ou ações. Automatizar contratos relevantes, mas a validação física é obrigatória.

**Alvos:** `app/aluno/`, `app/safe/`, `app/grid/`, `src/components/common/`, `src/components/chatbot/`, `src/hooks/useMotionPreference.ts`.

### 4. Confiabilidade e desempenho (P2, 2–3 sessões)

**Back mobile:** consolidar migrations e manifesto para recriar um banco vazio sem drift; aplicar testes de autorização e concorrência em RPCs; revisar índices a partir de consultas reais e Advisors. Manter segredo fora do cliente e uploads assinados. Definir retenção e exclusão de dados de localização.

**Back web:** adicionar teste de contrato para estados SAFE, escopo docente e portaria; revisar paginação de Connect/Grid e limites de exportação; evitar divergência de nomenclatura/estado entre Laravel e Supabase com um contrato documentado e testes, sem criar uma ponte de identidade prematura.

**Front:** reduzir carregamento inicial de mapas/gráficos/planilhas por rota; manter orçamento de bundle e medir tempos em aparelho de entrada. Uniformizar estados de loading, vazio, erro e retry nas listagens. Persistir rascunhos apenas para formulários não sensíveis e com expiração.

**Aceite:** testes de integração por papel, export sem dados indevidos, métricas corretas acima de 100 registros, regressão mobile/web verde e comparação de performance antes/depois.

### 5. Recursos inclusivos de alto valor (P3, após base acessível)

- **Modo leitura simples:** instruções curtas e exemplos para faltas, autorização SAFE e contrato, com linguagem clara; revisar com alunos, sem mudar regras do domínio.
- **Ajuda contextual no Nexus e no site:** explicar termos e indicar a ação/rota correta; resposta sempre cita a fonte de dados e oferece saída para atendimento humano quando não souber.
- **Preferências pessoais:** densidade visual e movimento, mantendo os ajustes do sistema operacional como padrão. Não prometer recurso novo de tradução automática sem testar qualidade.
- **Conteúdo multimodal:** legendas/transcrições em vídeos e alternativa textual para mapas, gráficos e PDFs/relatórios.

**Aceite:** teste com pelo menos uma pessoa usuária de leitor de tela e uma pessoa com dificuldade de leitura; tarefas concluídas sem instrução externa. Registrar feedback sem dados pessoais.

## Cadência e gates

- Uma entrega por PR pequeno: evidência do problema, diff, teste, captura manual quando visual, rollback quando envolve banco.
- Não promover novos recursos enquanto um bloqueio P0 de permissão ou navegação estiver aberto.
- Reavaliar P2/P3 após P0/P1, pois o banco e as interfaces podem ter mudado desde esta análise.
- Não fazer deploy ou alterar dados de produção como parte deste plano; executar cada etapa mediante solicitação de implementação específica.

## Referências de acessibilidade

- W3C WCAG 2.2 Quick Reference: https://www.w3.org/WAI/WCAG22/quickref/
- React Native Accessibility: https://reactnative.dev/docs/accessibility
- Supabase RLS e grants: https://supabase.com/docs/guides/database/postgres/row-level-security
