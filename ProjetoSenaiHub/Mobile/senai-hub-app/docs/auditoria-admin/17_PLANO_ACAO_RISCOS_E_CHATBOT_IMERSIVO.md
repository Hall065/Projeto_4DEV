# Plano de ação — riscos restantes e evolução do chatbot SENAI HUB

Data: 2026-11-02  
Base analisada: branch local `codex/fase-b-completa`, baseada em `daa3a5d`  
Escopo: app Expo, backend Python do chatbot e widget do portal web  
Estado: **execução local parcial concluída em 2026-11-02; nenhuma mudança remota autorizada ou realizada**

> Atualização de identidade — 2026-11-02: o nome provisório **Nexo** foi substituído por **Nexus** por decisão do produto. As ocorrências de Nexo abaixo permanecem apenas como registro histórico deste plano. A implementação visual vigente está documentada em `19_CHECKPOINT_REDESIGN_NEXUS.md`.

## Resultado da execução local — 2026-11-02

Concluído sem alterar produção:

- segredo Groq restrito ao backend; fallbacks mobile e `service_role` não utilizado removidos;
- rate limit, limite de concorrência, `429` com retry e logs estruturados sem conteúdo;
- `POST /suggestions` determinístico por rota/papel/fonte e respostas rápidas para resumos verificados;
- contrato tipado com headline, summary, metrics, follow-ups, limitações e freshness;
- identidade e shell mobile do Nexo, histórico recolhível, cards, evidências e composer acessível;
- 32 testes Python e 49 testes mobile aprovados; pipeline mobile completo verde, Expo Doctor 18/18 e 37 rotas exportadas.

Bloqueios mantidos:

- staging Supabase, pgTAP/Advisors, contas sintéticas, dispositivos físicos e promoção remota continuam dependentes de ambiente e autorização;
- o portal web atual autentica pelo Laravel (`senai_hub_token`), não por Supabase JWT. Conectar esse token diretamente ao backend do Nexo violaria o contrato de identidade; a paridade web depende de proxy/identity exchange ou autenticação unificada aprovada.

Checkpoint detalhado: `18_CHECKPOINT_EXECUCAO_NEXO.md`.

## 1. Objetivo do produto

Transformar o chatbot de um modal de perguntas em um **copiloto operacional do SENAI HUB**: ele deve antecipar o que é importante, responder com dados verificáveis e permitir que o usuário conclua jornadas em menos passos do que navegando manualmente pelas telas.

Direção recomendada de identidade: **Nexo — Assistente SENAI HUB**. O nome comunica conexão entre Hub, Connect, Grid e SAFE. Antes de incorporá-lo definitivamente, validar nome e tom com os responsáveis pela marca SENAI.

Promessa de experiência:

> “Pergunte, entenda e aja sem sair do seu contexto.”

Princípios:

1. dados antes de opinião;
2. resposta curta primeiro, detalhes sob demanda;
3. toda afirmação operacional relevante aponta evidência;
4. sugestões mudam conforme página, filtros, papel e estado dos dados;
5. ações sensíveis sempre geram prévia e exigem confirmação na tela responsável;
6. nenhuma conveniência reduz RLS, escopo ou privacidade.

## 2. Diagnóstico confirmado

### Pontos fortes atuais

- Backend FastAPI valida JWT, perfil ativo, rota e papel antes da coleta.
- Consultas usam o JWT do usuário e respeitam RLS.
- Contexto é limitado por fonte/IDs/tempo e campos privados são removidos.
- Respostas estruturadas validam evidências e podem trazer até seis ações.
- Estado mobile impede respostas tardias após logout ou troca de usuário.
- Planos podem ser salvos e uma sugestão Grid pode virar rascunho de tarefa.
- Testes atuais: 47/47 no app e 21/21 no backend Python.

### Lacunas de experiência

- `getAnalysisSuggestions()` oferece apenas três frases genéricas para todas as telas.
- O modal tem aparência funcional, mas não uma identidade reconhecível ou um “modo copiloto”.
- Resposta e plano aparecem como texto denso; prioridade, evidências, próximos passos e ações competem visualmente.
- Histórico horizontal ocupa espaço e escala mal com muitas conversas.
- Não há follow-ups contextuais após cada resposta.
- Não há respostas rápidas determinísticas para métricas simples; toda consulta útil tende a passar pelo modelo.
- O widget web `SupportChatWidget` é uma simulação com resposta fixa e não usa o backend real.
- Não existe telemetria de utilidade, latência, sugestão escolhida ou jornada evitada.

### Lacunas técnicas e riscos do chatbot

- Backend ainda aceita `EXPO_API_GROQ` e tenta ler `.env` do app mobile; o segredo deve existir somente no backend.
- `SUPABASE_SERVICE_ROLE_KEY` é declarado/documentado, mas não é utilizado e amplia o risco de configuração indevida.
- Não há rate limit explícito por usuário/IP/conversa nem limite de concorrência por usuário.
- O contrato não possui endpoint de sugestões contextuais nem `follow_up_suggestions` validados.
- Há dois estilos de resposta: fluxo legado curto e fluxo contextual estruturado; isso enfraquece consistência de voz e UI.
- O E2E autenticado permanece bloqueado até existir staging com contas sintéticas.

## 3. Ordem de execução

| Fase | Prioridade | Resultado | Estimativa |
|---|---:|---|---:|
| 0. Baseline e decisões | P0 | escopo, identidade, métricas e staging aprovados | 1–2 dias |
| 1. Encerrar riscos remanescentes | P0 | banco/Functions/Auth/chatbot validados em staging | 3–5 dias |
| 2. Fundação do Nexo | P1 | novo design system e shell responsivo/acessível | 3–5 dias |
| 3. Sugestões e respostas rápidas | P1 | atalhos contextuais realmente úteis | 4–6 dias |
| 4. Respostas acionáveis | P1 | cards, follow-ups, drafts e navegação inteligente | 4–6 dias |
| 5. Paridade portal web | P2 | mesmo copiloto autenticado no mobile e portal | 3–5 dias |
| 6. Performance, observabilidade e piloto | P1 | metas de qualidade medidas e rollout seguro | 4–6 dias |

Estimativa total para uma pessoa full-stack: **4–6 semanas**, mantendo gates de segurança. As fases 2 e 3 podem caminhar em paralelo somente depois do gate de staging da fase 1.

## 4. Fase 0 — baseline e decisões

### Ações

1. Criar projeto Supabase de staging vazio e contas sintéticas por papel.
2. Validar o nome “Nexo”, personalidade e limites de marca.
3. Definir os cinco casos prioritários por módulo com usuários reais de negócio, sem usar dados reais no desenvolvimento.
4. Congelar métricas iniciais: tempo para encontrar informação manualmente, número de cliques, latência e taxa de conclusão.
5. Registrar contratos atuais de `/chat`, conversas e metadata como testes de regressão.

### Gate

- Staging disponível, sem dados reais.
- Matriz de papéis e cinco jornadas prioritárias aprovadas.
- Nenhuma implementação visual começa dependendo de endpoint ainda indefinido.

## 5. Fase 1 — encerrar riscos remanescentes

### 5.1 Supabase e aplicação

Seguir `14_RUNBOOK_DEPLOY_E_ROLLBACK.md` somente em staging:

1. recriar banco vazio com as 18 migrations;
2. executar `supabase test db` e todos os pgTAP;
3. executar Advisors e confirmar ausência de CRUD anônimo/RLS desabilitado;
4. validar `create-user-profile` e `cloudinary-sign-upload` com matriz negativa;
5. ativar proteção contra senhas vazadas e validar política de 12 caracteres;
6. testar PKCE, Cloudinary, SAFE >100 registros e consentimento de localização;
7. validar Android/iOS e acessibilidade em dispositivo.

As políticas devem combinar grants e RLS; `TO authenticated` isolado não é autorização. Edge Functions de usuário devem manter validação de JWT e usar o cliente no escopo do caller sempre que possível.

### 5.2 Hardening específico do chatbot

1. Remover leitura do `.env` mobile e fallback `EXPO_API_GROQ`.
2. Remover `SUPABASE_SERVICE_ROLE_KEY` do código, README e exemplos enquanto não houver caso legítimo.
3. Usar apenas `GROQ_API_KEY`, `SUPABASE_URL`, chave publicável/anon e origens explícitas no backend.
4. Adicionar rate limit por `auth_id` e janela, limite de concorrência e resposta `429` com retry seguro.
5. Fixar orçamento por requisição: fontes, registros, tempo, tokens e tamanho do histórico.
6. Adicionar logs estruturados sem conteúdo da conversa: request ID, papel normalizado, rota, fontes, latência, status e motivo de falha.
7. Criar testes de prompt injection em campos do banco, replay, token expirado, troca de papel, CORS e burst de requisições.

### Critério de aceite P0

- Zero falha crítica/alta na matriz de staging.
- `401` sem token, `403` para perfil/rota proibidos e `429` em abuso.
- Nenhum segredo de IA ou service role no cliente, histórico, logs ou exemplos.
- Produção permanece bloqueada até aprovação explícita.

## 6. Fase 2 — identidade e novo design do Nexo

### Identidade recomendada

- Nome: **Nexo**.
- Assinatura: “Assistente SENAI HUB”.
- Personalidade: confiável, direto, calmo e orientado à próxima ação.
- Voz: “Encontrei 4 chamados críticos. Dois estão sem responsável. Quer priorizá-los?”
- Evitar: linguagem infantil, excesso de emojis, animações contínuas e afirmações sem fonte.

### Sistema visual

- Avatar próprio com monograma/elo “N”, preservando vermelho SENAI, navy do Hub e um azul elétrico secundário para inteligência.
- Estado online representado por pulso discreto, respeitando redução de movimento.
- Floating button evolui de ícone genérico para avatar + badge de insight novo, sem notificações artificiais.
- Mobile estreito: folha quase full-screen; tablet/web: painel lateral de 420–520 px.
- Cabeçalho com identidade, página analisada, status dos dados e menu de histórico.
- Histórico sai da faixa horizontal e vira drawer/painel pesquisável.
- Composer fixo com texto multilinha, contador apenas próximo do limite e atalhos acima do teclado.

### Componentes propostos

```text
src/components/chatbot/
  NexoShell.tsx
  NexoHeader.tsx
  NexoAvatar.tsx
  ContextStatus.tsx
  QuickSuggestionRail.tsx
  AnswerSummaryCard.tsx
  EvidenceDrawer.tsx
  ActionCard.tsx
  FollowUpRail.tsx
  ConversationDrawer.tsx
  NexoComposer.tsx
  NexoEmptyState.tsx
```

### Estados obrigatórios

- preparando contexto;
- pronto com sugestões;
- consultando dados;
- gerando resposta;
- resposta parcial/limitada;
- sem dados;
- sem permissão;
- offline/timeout com retry;
- contexto alterado desde a resposta;
- plano salvo/concluído.

### Acessibilidade

- touch targets ≥44 px;
- ordem de foco previsível e focus trap no web;
- status anunciados por região viva, sem repetir toda a conversa;
- contraste ≥4,5:1 para texto normal;
- cards e gráficos com resumo textual;
- teclado, VoiceOver/TalkBack e redução de movimento no gate.

## 7. Fase 3 — sugestões que economizam navegação

### Arquitetura

Criar `POST /suggestions`, autenticado, que recebe o mesmo `PageContext`. As sugestões iniciais devem ser **determinísticas**, geradas por allowlist de rota/papel/fonte; não precisam consumir Groq.

Contrato sugerido:

```json
{
  "context_fingerprint": "...",
  "suggestions": [
    {
      "id": "grid.critical_open",
      "label": "Quais chamados críticos exigem ação agora?",
      "query": "Liste os chamados críticos deste recorte, priorize e explique o motivo.",
      "kind": "insight",
      "icon": "alert-triangle",
      "estimated_seconds": 5
    }
  ]
}
```

Regras:

- máximo de quatro sugestões iniciais e três follow-ups;
- somente ações compatíveis com papel/rota/dados disponíveis;
- filtros visíveis aparecem no rótulo quando relevantes;
- nenhuma sugestão promete dado ausente ou fonte truncada;
- sugestões iguais não se repetem na mesma conversa;
- cache curto por `auth_id + papel + fingerprint`.

### Matriz inicial de sugestões

| Contexto | Sugestões de alto valor |
|---|---|
| Hub | “O que exige minha atenção hoje?”, “Resuma pendências por módulo”, “Onde há maior risco operacional?” |
| Connect/alunos | “Quem está sem turma ou contrato?”, “Quais cadastros precisam revisão?”, “Resuma o recorte por turma” |
| Connect/frequência | “Quem está abaixo da frequência esperada?”, “Quais faltas exigem acompanhamento?”, “Compare status deste recorte” |
| Connect/contratos | “Quais contratos estão pendentes ou próximos do fim?”, “Que alunos estão sem vínculo ativo?” |
| Grid/chamados | “Quais críticos estão sem responsável?”, “O que está parado há mais tempo?”, “Crie uma priorização com evidências” |
| Grid/tarefas | “Quem está sobrecarregado?”, “Quais tarefas estão atrasadas?”, “Agrupe por prioridade e status” |
| Grid/estoque | “O que está abaixo do mínimo?”, “Que itens podem bloquear manutenção?”, “Sugira ordem de reposição” |
| SAFE | “Quais autorizações aguardam decisão?”, “Há solicitações urgentes?”, “Resuma entradas e saídas recentes” |

### Respostas rápidas

Métricas simples e seguras devem usar agregadores determinísticos antes do LLM. O modelo entra para explicar, comparar e recomendar; não para somar contagens já disponíveis.

Meta inicial:

- sugestão determinística: P95 ≤1 s;
- primeira resposta útil simples: P95 ≤3 s;
- análise com Groq: P95 ≤8 s, com feedback progressivo.

## 8. Fase 4 — respostas acionáveis e versáteis

### Novo contrato de resposta

Evoluir `AnalyticalAnswer` com campos opcionais validados:

- `headline`: resposta em uma frase;
- `summary`: até três bullets;
- `metrics`: cards tipados com unidade e origem;
- `evidence_ids`: referências válidas;
- `actions`: ações propostas atuais;
- `follow_up_suggestions`: até três IDs allowlisted;
- `limitations`: limitações relevantes;
- `freshness`: horário/fingerprint do recorte.

### Apresentação

1. headline e KPI principal;
2. fatos em bullets;
3. ação recomendada destacada;
4. chips de continuação;
5. evidências e limitações recolhidas em drawer.

Não renderizar JSON ou Markdown irrestrito. Usar componentes tipados para evitar inconsistência e reduzir superfície de injeção.

### Ações rápidas seguras

- abrir registro/tela já filtrada;
- aplicar filtro local;
- preparar rascunho de tarefa/chamado/nota;
- salvar plano e marcar andamento;
- copiar/exportar resumo sem dados ocultos.

Criação, edição, aprovação, exclusão, reset de senha e outras mutações permanecem na tela de domínio, com prévia e confirmação explícita. O chatbot nunca confirma uma ação sensível sozinho.

## 9. Fase 5 — portal web

Separar dois produtos atualmente misturados:

1. **Suporte público** na landing/login: FAQ e contato, sem acesso a dados internos.
2. **Nexo autenticado** dentro do portal: deve usar o mesmo contrato e regras do mobile, mas exige primeiro uma ponte de identidade segura, pois o portal atual usa token Laravel e o backend do Nexo valida Supabase JWT.

Substituir a resposta fixa do `SupportChatContext` por um cliente real somente depois de implementar proxy/identity exchange validado. Reutilizar contratos TypeScript compartilhados ou gerados do OpenAPI. O portal deve enviar contexto mínimo da rota/filtros/IDs e nunca HTML de página ou estado completo. Até esse gate, manter o suporte público separado e não encaminhar tokens Laravel ao backend Supabase.

Critério de aceite:

- mobile e web produzem o mesmo significado para a mesma pergunta/escopo;
- suporte público não acessa `/chat` autenticado;
- histórico pertence ao usuário e continua isolado por RLS;
- layout web funciona como painel lateral e mantém teclado/foco.

## 10. Fase 6 — qualidade, observabilidade e rollout

### Testes

- App: manter os 47 atuais e adicionar sugestões, follow-ups, cards, acessibilidade e drafts.
- Backend: manter os 21 atuais e adicionar contrato, rate limit, segredo ausente, cache, prompt injection e follow-ups.
- Web: testes de contexto, sessão, suporte público versus Nexo autenticado e responsividade.
- Staging: E2E por papel, 320 px/tablet/desktop, claro/escuro, teclado, VoiceOver/TalkBack e rede lenta.
- Avaliação semântica: conjunto versionado de perguntas e respostas esperadas por módulo, com dados sintéticos.

### Métricas de produto propostas

- ≥35% das aberturas usando uma sugestão contextual;
- ≥60% das perguntas respondidas sem o usuário navegar antes da resposta;
- redução ≥40% no tempo das cinco jornadas prioritárias;
- satisfação média ≥4,2/5;
- zero referência inválida aceita pelos validadores;
- taxa de erro <2% e timeout <1% em staging/piloto;
- custo e tokens por intenção monitorados sem registrar conteúdo sensível.

### Rollout

1. feature flag por papel;
2. piloto com administradores/gestores usando dados sintéticos ou staging;
3. piloto limitado em produção somente após gates e autorização;
4. expansão por módulo;
5. rollback por flag para o modal atual, preservando histórico.

## 11. Definition of Done

O plano estará concluído quando:

- todos os riscos P0 forem validados em staging e aprovados para promoção;
- segredo do modelo existir apenas no backend e houver rate limit;
- Nexo tiver identidade, layout responsivo e acessibilidade aprovados;
- sugestões forem contextuais por rota/papel, rápidas e testadas;
- respostas exibirem resumo, métricas, evidências, limitações e follow-ups de forma tipada;
- mobile e portal autenticado usarem o mesmo contrato seguro;
- nenhuma mutação sensível ocorrer sem prévia/confirmação na tela de domínio;
- métricas de latência, uso e utilidade forem observáveis;
- testes automatizados e E2E de staging estiverem verdes;
- documentação, checkpoint e memória do projeto estiverem atualizados.

## 12. Próxima ação exata

Disponibilizar um Supabase de staging vazio e aprovar a identidade provisória **“Nexo — Assistente SENAI HUB”**. Em seguida executar a fase 1, começando pela recriação do banco e pgTAP; paralelamente, produzir um protótipo estático do novo shell sem conectar a dados reais.

## 13. Evidências desta análise

- App: `npm test` — 47/47 aprovados.
- Backend: `python -m unittest discover -s tests -v` — 21/21 aprovados.
- Serviço local `http://localhost:8000/health` — saudável.
- Endpoint protegido sem token — `401`.
- Expo `http://localhost:8081` — login público carregado; E2E autenticado não executado para evitar dados/contas reais.
- Referências oficiais verificadas em 02/11/2026: RLS, pgTAP, segurança de senhas, autenticação e secrets de Edge Functions do Supabase.
