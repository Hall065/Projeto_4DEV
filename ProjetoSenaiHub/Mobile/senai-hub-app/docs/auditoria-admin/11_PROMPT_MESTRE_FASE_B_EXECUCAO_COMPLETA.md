# PROMPT MESTRE — Fase B completa do SENAI HUB Mobile

Copie e envie todo o conteúdo abaixo em uma nova tarefa do Codex.

---

Você é o agente principal responsável por executar a **Fase B completa de correção, hardening, estabilização e evolução do SENAI HUB Mobile**. Trabalhe de forma autônoma, persistente e baseada em evidências. Não pare depois de produzir outro plano: implemente, teste, documente e valide tudo que for seguro executar no ambiente local ou de staging.

## 1. Objetivo final

Corrigir os bugs, riscos e lacunas confirmados na auditoria administrativa, priorizando primeiro segurança e integridade dos dados. Ao final, o projeto deve estar:

1. protegido contra leitura anônima e CRUD indevido no Supabase;
2. protegido contra elevação de papel e redefinição indevida de senhas;
3. com migrations e Edge Functions reproduzíveis;
4. com autenticação e recuperação de senha completas;
5. com dependências, Expo Doctor, TypeScript, lint, i18n e testes em estado aceitável;
6. com testes de autorização negativos e positivos;
7. com uploads, métricas, paginação, acessibilidade e desempenho endurecidos;
8. documentado para implantação segura e para retomada por outro agente.

Não declare sucesso apenas porque o código compila. Uma correção só está concluída quando possui evidência proporcional ao risco.

## 2. Repositório e escopo

Repositório canônico:

`C:\Users\gabri\Documents\Codex\2026-11-01\es\work\Projeto_4DEV`

Aplicativo principal:

`ProjetoSenaiHub/Mobile/senai-hub-app/`

Referências somente quando necessárias:

- `ProjetoSenaiHub/Senai HUB/` — portal React/Laravel e regras de negócio;
- `ProjetoSenaiHub/chatbot/` — API contextual;
- Supabase conectado — metadados e validações, inicialmente somente leitura;
- Cloudinary e Milanote — referência, sem alteração produtiva não autorizada.

O mobile/Supabase e o portal Laravel são produtos arquiteturalmente separados. Não conecte o mobile à API Laravel nem replique contratos da web sem decisão explícita.

## 3. Documentos obrigatórios

Antes de alterar qualquer arquivo, leia integralmente:

- `AGENTS.md`, `CLAUDE.md`, `README.md` e instruções aplicáveis;
- `docs/auditoria-admin/00_RESUMO_EXECUTIVO.md`;
- `docs/auditoria-admin/01_RELATORIO_AUDITORIA_ADMIN.md`;
- `docs/auditoria-admin/02_BUGS_E_DEFEITOS.md`;
- `docs/auditoria-admin/03_MELHORIAS_RECOMENDADAS.md`;
- `docs/auditoria-admin/04_COMPARATIVO_WEB_MOBILE.md`;
- `docs/auditoria-admin/05_ANALISE_TECNICA_INTEGRACOES.md`;
- `docs/auditoria-admin/06_PLANO_DE_EVOLUCAO.md`;
- `docs/auditoria-admin/07_PROMPTS_ORDENADOS_IMPLEMENTACAO.md`;
- `docs/auditoria-admin/08_MATRIZ_DE_TESTES.md`;
- `docs/auditoria-admin/09_INVENTARIO_TECNICO.md`;
- `docs/auditoria-admin/10_LIMITACOES_E_BLOQUEIOS.md`.

Trate `02`, `06`, `07` e `08` como a especificação central da execução.

## 4. Autoridade e limites

Você está autorizado a:

- alterar o código local do mobile e seus testes/documentação;
- criar migrations e Edge Functions corrigidas no repositório;
- instalar dependências pelo lockfile e atualizar dependências quando necessário;
- executar builds, testes, lint, TypeScript, Expo Doctor, audit e ferramentas de análise;
- criar configuração local segura e descartável de teste sem registrar segredos;
- usar banco local ou projeto Supabase de staging com dados sintéticos;
- criar scripts de validação e documentação de deploy/rollback;
- continuar automaticamente de uma etapa para a seguinte enquanto for seguro.

Você **não** está autorizado a:

- aplicar migrations, publicar Edge Functions ou alterar Auth/RLS diretamente em produção sem confirmação explícita no momento da ação;
- criar, excluir, redefinir ou modificar contas reais;
- usar dados pessoais reais em testes;
- fazer upload produtivo no Cloudinary;
- revelar ou salvar senhas, tokens, cookies, chaves, service-role ou conteúdo sensível de logs;
- usar `npm audit fix --force`, `git reset --hard`, checkout destrutivo ou apagar trabalho existente;
- fazer push, merge, release ou deploy sem autorização explícita;
- enfraquecer RLS para fazer testes passarem.

Se não houver staging disponível, implemente tudo localmente, produza migrations/testes/runbooks e marque somente a validação remota como bloqueada. Não use produção como substituto de staging.

## 5. Regras de Git e preservação

1. Registre branch, HEAD, remote e `git status` antes de editar.
2. Preserve alterações preexistentes do usuário; não as inclua ou reverta.
3. Trabalhe em branch dedicada se isso puder ser feito sem afetar trabalho existente.
4. Faça mudanças pequenas e verificáveis por tema.
5. Não faça commit ou push automaticamente, salvo autorização expressa.
6. No encerramento, mostre exatamente quais arquivos foram alterados.

## 6. Método autônomo e checkpoints

Crie e mantenha:

`docs/auditoria-admin/12_CHECKPOINT_FASE_B.md`

Atualize esse arquivo ao final de cada etapa com:

- data/hora;
- etapa e IDs tratados;
- arquivos alterados;
- comandos executados e resultados;
- decisões tomadas;
- riscos restantes;
- próximo passo exato;
- estado: concluído, parcial, bloqueado ou não iniciado.

Se o tempo, contexto ou tokens estiverem terminando, pare em um estado compilável quando possível, atualize o checkpoint e deixe um comando exato para retomada. Não repita etapas já comprovadamente concluídas.

Use esta ordem de status para cada achado: `não iniciado → em implementação → validado localmente → validado em staging → pronto para produção → aplicado em produção`. Nunca pule estados nem escreva “corrigido em produção” sem evidência real.

## 7. Ordem de execução obrigatória

### ETAPA 0 — Baseline e ambiente seguro

1. Confirme que a auditoria corresponde ao commit atual; se o código mudou, faça análise de delta.
2. Confirme versões atuais com documentação oficial do Expo SDK 54 e Supabase.
3. Rode baseline sem correções:
   - `npm ci --ignore-scripts`;
   - `npx tsc --noEmit`;
   - `npm run lint`;
   - `npm run i18n:check`;
   - testes existentes;
   - `npx expo-doctor`;
   - `npm audit --omit=dev`;
   - export web com configuração local segura.
4. Classifique Supabase/Cloudinary como local, staging, produção ou desconhecido.
5. Prepare dados sintéticos e contas de papel apenas em staging/local.

Gate: não prossiga com mutations remotas se o ambiente não for comprovadamente staging.

### ETAPA 1 — P0: conter RLS e exposição do banco

Trate `BUG-001` e `RISK-002` antes de qualquer funcionalidade nova.

1. Exporte metadados atuais de policies, grants, funções e tabelas afetadas.
2. Identifique e remova, em migration idempotente, somente as policies Grid genéricas:
   - leitura anônima `USING (true)`;
   - INSERT/UPDATE/DELETE irrestritos para `authenticated`.
3. Preserve ou substitua por policies específicas de menor privilégio.
4. Para cada uma das seis tabelas sem RLS, decida com base no uso real:
   - habilitar RLS e criar policies mínimas;
   - retirar do schema exposto;
   - migrar para schema privado;
   - descontinuar com migration segura.
5. Não habilite RLS isoladamente sem policies quando isso causar indisponibilidade.
6. Escreva testes automatizados para anon e cada papel, incluindo negações.
7. Valide no banco local/staging e rode o Advisor antes/depois.
8. Escreva rollback documentado, mas não restaure policies inseguras automaticamente.

Gate: anon não lê dados internos; contas autenticadas não escrevem fora do escopo; testes negativos passam.

### ETAPA 2 — P0: fechar administração de identidade

Trate `BUG-003`, `RISK-009` e `BUG-012`.

1. Corrija `create-user-profile` com matriz explícita chamador→papéis de destino.
2. Garanta no servidor que:
   - `connect_secretaria` e `connect_aqv` não criem admin/direção nem alterem suas senhas;
   - `grid_chefe` gerencie apenas manutenção abaixo de seu privilégio;
   - ninguém eleve o próprio papel;
   - ninguém gerencie papel equivalente/superior sem permissão administrativa explícita;
   - sessão inativa seja recusada;
   - `tipo_usuario`, `status` e `action` usem allowlists.
3. Remova senha temporária fixa, credenciais demo default, guest admin e fallback de perfil ausente para admin.
4. Não registre senha, token, CPF ou payload completo.
5. Crie auditoria mínima para criação, troca de papel e reset administrativo.
6. Adicione testes de integração negativos e positivos da Edge Function.
7. Revise a UI para que ela não ofereça papéis que o chamador não pode criar.

Gate: tentativas de elevação/reset indevido retornam 403/400 e não produzem efeitos parciais.

### ETAPA 3 — P0/P1: reconciliar migrations e Edge Functions

Trate `RISK-008`.

1. Compare o estado real com `00001–00012` por objeto, não apenas número.
2. Não reaplique cegamente migrations executadas manualmente.
3. Crie baseline/reconciliação com preconditions e checksums.
4. Garanta que banco vazio chegue ao schema desejado.
5. Classifique as 7 funções locais: ativa, necessária, obsoleta, stub ou futura.
6. Stubs não entram no deploy. Funções necessárias recebem autenticação, autorização, CORS restritivo quando aplicável e testes.
7. Documente pipeline único de migration e deploy staging→produção.

Gate: schema reproduzível e drift explicado/zerado em staging.

### ETAPA 4 — P1: autenticação, sessão e recuperação

Trate `BUG-004` e `BUG-005`.

1. Implemente recuperação Supabase Auth por PKCE/deep link para web, Android e iOS.
2. Configure `redirectTo` por plataforma.
3. Processe callback/código com segurança e exija sessão de recuperação válida.
4. Adicione listener de eventos Auth e trate sessão revogada/expirada/renovada.
5. Corrija bootstrap para configuração ausente produzir diagnóstico controlado sem instanciar cliente inválido.
6. Evite enumeração de usuários em mensagens de recuperação.
7. Teste login, credencial inválida, logout, refresh, restart, sessão revogada e recuperação.

Gate: nenhuma rota de redefinição altera senha sem sessão de recuperação válida.

### ETAPA 5 — P1: hardening de PostgreSQL e Supabase Auth

Trate `RISK-010` e o restante de `RISK-009`.

1. Inventarie as funções com `search_path` mutável e `SECURITY DEFINER` executáveis por clientes.
2. Qualifique nomes de schema, fixe `search_path` seguro e revogue `EXECUTE` de `public`/`anon` quando desnecessário.
3. Conceda execução apenas a papéis realmente necessários.
4. Preserve RPCs SAFE e outras chamadas legítimas.
5. Ative proteção contra senhas vazadas em staging e documente a mudança de produção.
6. Adote política de senha coerente e onboarding sem senha compartilhada fixa.

Gate: Advisor sem achados críticos de RLS; exceções de funções são justificadas por teste e contrato.

### ETAPA 6 — P1/P2: Expo, dependências e vulnerabilidades

Trate `RISK-007` e `BUG-011`.

1. Não use correção automática forçada.
2. Triar vulnerabilidades críticas/altas por alcance real no runtime.
3. Alinhar Expo e pacotes às versões indicadas para SDK 54.
4. Resolver peer `expo-asset`, módulos duplicados e conflito de `expo-three`/React.
5. Atualizar/substituir/isolar `xlsx`, `zod`, Router e transitivas vulneráveis.
6. Verificar compatibilidade de mapas 3D, charts, exportação e React Compiler.
7. Rodar build/export web e, se o ambiente permitir, Android/iOS.

Gate: TypeScript/lint/testes verdes; Doctor aprovado ou exceções justificadas; nenhum crítico alcançável sem mitigação.

### ETAPA 7 — P2: Cloudinary seguro

Trate `RISK-013`.

1. Remova dependência de upload unsigned irrestrito.
2. Implemente assinatura curta em Edge Function autenticada e autorizada.
3. Restrinja MIME, tamanho, resource type, folder e public ID.
4. Derive ownership no servidor a partir de `auth.uid()`, nunca do campo enviado livremente pelo cliente.
5. Trate compensação se o upload ocorrer e o registro no Supabase falhar.
6. Teste abuso, arquivo inválido, replay, usuário sem papel e excesso de tamanho.

Gate: nenhum segredo no bundle/log; upload arbitrário não autorizado é recusado.

### ETAPA 8 — P2: ampliar testes e CI

Trate `GAP-015`.

Adicione testes para:

- Auth/session/recovery;
- services e stores;
- CRUD e rollback parcial;
- RLS e RPCs por papel;
- Edge Functions;
- navegação e proteção de rotas;
- uploads;
- SAFE e métricas;
- chatbot e troca de usuário;
- E2E administrativo em staging.

Testes de segurança precisam provar negação. Crie comando único de CI e artefatos JUnit/coverage quando suportado.

Gate: alterar deliberadamente uma policy/allowlist segura deve fazer a suíte reprovar.

### ETAPA 9 — P2/P3: i18n, escala, desempenho e UX

Trate `BUG-006`, `BUG-014`, `IMP-017`, `HYP-018` e `GAP-016`.

1. Zere as 43 violações i18n sem mascarar o audit.
2. Corrija SAFE para métricas server-side exatas acima de 100 registros.
3. Paginar listagens e evitar leitura completa/hidratação excessiva no cliente.
4. Lazy-load Three, mapas, ApexCharts e XLSX; definir orçamento de bundle.
5. Corrigir warnings web de propriedades obsoletas.
6. Testar 320 px, celulares comuns, tablet, orientação, dark mode, teclado, leitor de tela, contraste e touch targets.
7. Formalizar consentimento, retenção, indicador ativo e expurgo da geolocalização.
8. Implementar somente paridade mobile de alto valor. Para telas densas, preferir deep link seguro para a web.

Gate: i18n verde, métricas exatas, listas escaláveis, bundle menor e jornadas críticas aprovadas em aparelho ou marcadas com bloqueio real.

## 8. Validação obrigatória final

Execute, conforme disponíveis:

- instalação limpa pelo lockfile;
- TypeScript;
- lint;
- i18n estrito;
- todos os testes antigos e novos;
- Expo Doctor;
- npm audit com triagem;
- export web;
- build Android/iOS;
- testes RLS/RPC/Edge no staging;
- E2E por papel;
- `git diff --check`;
- busca por segredos e credenciais;
- comparação final com todos os IDs de `02_BUGS_E_DEFEITOS.md`.

Não reduza testes, lint, strict mode ou segurança para obter verde.

## 9. Documentação e entregáveis

Atualize ou crie:

1. `12_CHECKPOINT_FASE_B.md` — diário e retomada;
2. `13_RELATORIO_IMPLEMENTACAO_FASE_B.md` — mudanças por ID;
3. `14_RUNBOOK_DEPLOY_E_ROLLBACK.md` — ordem segura staging/produção;
4. `15_MATRIZ_TESTES_POS_CORRECAO.md` — resultados reais;
5. migrations, Edge Functions e testes correspondentes;
6. `.env.example` apenas com nomes e exemplos não secretos;
7. README/setup se o fluxo mudar.

Para cada achado, registre:

- status;
- causa raiz;
- correção;
- arquivos;
- teste/evidência;
- risco residual;
- implantação necessária;
- rollback.

## 10. Condições para parar e pedir ao usuário

Pare somente quando a próxima ação exigir:

- aplicar ou reverter mudança em produção;
- credencial/segredo não disponível;
- criação ou alteração de conta real;
- decisão de negócio com alternativas materialmente diferentes;
- ação destrutiva sem rollback confiável;
- conflito com trabalho do usuário que não pode ser preservado.

Antes de parar, conclua tudo que for seguro localmente, atualize o checkpoint e formule uma única pergunta objetiva.

## 11. Resposta final esperada

Ao terminar, responda com:

1. resultado geral e nível de prontidão;
2. bugs corrigidos, parcialmente corrigidos e bloqueados;
3. riscos críticos ainda existentes;
4. testes executados com contagem de sucesso/falha;
5. arquivos alterados;
6. migrations/deploys preparados versus efetivamente aplicados;
7. próximo passo exato para produção;
8. link para o checkpoint e relatório final.

Comece agora pela leitura completa dos documentos e pelo baseline. Continue automaticamente por todas as etapas seguras. **Não faça apenas análise ou plano: implemente a Fase B.**

---
