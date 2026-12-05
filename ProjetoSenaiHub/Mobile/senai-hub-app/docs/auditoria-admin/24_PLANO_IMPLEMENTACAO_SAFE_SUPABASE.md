# Plano de implementação — SENAI SAFE Mobile + Supabase

Data da análise: 03/11/2026  
Escopo: planejamento e diagnóstico somente. Nenhuma migration, policy, tabela, função ou dado remoto foi alterado.

## 1. Objetivo

Fazer o módulo SENAI SAFE funcionar no aplicativo mobile com o mesmo fluxo de negócio já validado no portal web, usando Supabase diretamente, sem duplicar o cadastro acadêmico do Connect e sem conceder escrita direta às tabelas pelo cliente.

## 2. Diagnóstico confirmado

### 2.1 Supabase remoto

Projeto analisado: `Senai Hub` (`nmaftnueudtwizccenrm`, região `sa-east-1`).

- O schema `safe` já existe.
- `safe.autorizacoes` e `safe.logs_autorizacao` existem, têm RLS habilitada e estão vazias.
- Os RPCs `criar_autorizacao`, `decidir_professor` e `decidir_portaria` existem.
- As tabelas permitem somente `SELECT` para `authenticated`; as transições são feitas por RPC.
- Os cinco estados esperados existem: `pendente_aqv`, `aguardando_professor`, `liberado_portaria`, `finalizado` e `negado`.
- O schema `safe` não está exposto na Data API. Essa é a causa imediata do erro `Invalid schema: safe` exibido pelo mobile.
- A função `safe.dashboard_metrics()`, chamada pela tela inicial mobile, não existe no remoto.
- O histórico remoto registra apenas as migrations `00001`, `00002` e `00003`; portanto, a estrutura SAFE atual foi aplicada fora do fluxo oficial de migrations e há drift entre código e banco.
- Existem três tabelas legadas no schema `public`: `safe_students`, `safe_authorizations` e `safe_authorization_logs`. Todas estão vazias e com RLS habilitada.
- A aplicação `senai_safe` está ativa e atribuída a dois usuários ativos, ambos com papel `admin`.
- Nenhum usuário possui atualmente os papéis `safe_aqv`, `safe_professor` ou `safe_portaria`.
- O Connect possui dados suficientes para o fluxo: 111 alunos, 8 turmas, 5 professores e 8 vínculos ativos professor-turma.

### 2.2 Mobile

O mobile já usa o contrato correto para a arquitetura Supabase:

- consulta alunos diretamente em `connect.alunos`;
- lê autorizações e logs em `safe`;
- cria e decide autorizações apenas por RPC;
- usa paginação de 50 registros;
- chama `safe.dashboard_metrics()` no dashboard;
- possui telas separadas para AQV, professor e portaria.

O primeiro erro ocorre antes de RLS ou dos RPCs: o PostgREST rejeita o schema porque ele não está na lista de schemas expostos.

### 2.3 Portal web funcional

O portal web é uma referência de regras e experiência, mas não deve ser copiado literalmente para o banco mobile: ele usa Laravel, API própria e tabelas SQL próprias.

Regras confirmadas no web:

1. AQV cria a solicitação e ela entra em `aguardando_professor`.
2. Professor responsável aprova ou nega.
3. Entrada aprovada é finalizada pelo professor.
4. Saída aprovada vai para `liberado_portaria`.
5. Portaria confirma ou recusa somente saídas liberadas.
6. Toda transição cria log.
7. Alunos têm origem no Connect.
8. Solicitações finalizadas ou negadas não podem ser editadas.

## 3. Arquitetura-alvo

### Fonte canônica

- `connect.alunos`, `connect.turmas`, `connect.professores` e `connect.professor_turmas`: identidade acadêmica e vínculo professor-turma.
- `safe.autorizacoes`: estado operacional e snapshot histórico de nome/turma.
- `safe.logs_autorizacao`: auditoria append-only.
- `hub.usuarios` e `hub.usuario_aplicacoes`: identidade, papel e acesso ao módulo.

Não criar uma nova tabela `safe.alunos`. O Connect continuará sendo a fonte única de alunos. O snapshot `aluno_nome`/`turma_nome` na autorização preserva o histórico mesmo se o aluno mudar de turma.

### Fronteira de segurança

- O cliente mobile recebe apenas leitura nas tabelas SAFE.
- Criação e mudança de estado passam exclusivamente por RPC.
- Cada RPC valida sessão ativa, acesso à aplicação `senai_safe`, papel permitido, estado atual e vínculo acadêmico.
- `anon` não recebe acesso ao schema, tabelas, sequências ou RPCs.
- `service_role` nunca vai para o aplicativo.

## 4. Plano de execução recomendado

### Fase 0 — Preparar ambiente seguro

1. Criar uma branch de banco/staging sem dados reais ou usar um projeto Supabase de staging.
2. Fazer dump somente de schema e registrar os advisors antes da mudança.
3. Registrar o estado atual das tabelas, funções, policies, grants e configurações da Data API.
4. Não executar primeiro em produção.

**Gate:** staging disponível, backup validado e nenhuma credencial real incluída nos seeds.

### Fase 1 — Eliminar o drift de migrations

1. Não reaplicar cegamente `00011_senai_safe.sql`, pois boa parte dele já existe remotamente.
2. Criar uma migration incremental e idempotente, com timestamp, que parta do estado real do remoto.
3. Incluir preflight que aborte se schemas/tabelas-base do Hub ou Connect estiverem ausentes.
4. Registrar nela apenas o delta necessário: endurecimento dos helpers, grants, policies, função de dashboard, constraints e comentários.
5. Manter `00011_senai_safe.sql` como referência histórica até concluir a consolidação; depois documentar sua substituição, sem apagar histórico.

**Gate:** banco vazio recriado pelas migrations e staging atualizado pelo mesmo conjunto de arquivos.

### Fase 2 — Expor `safe` na Data API com privilégio mínimo

1. Em **Integrations > Data API > Exposed schemas**, acrescentar `safe`, preservando os schemas já expostos.
2. Conceder `USAGE` no schema somente a `authenticated` e `service_role`.
3. Conceder `SELECT` em `safe.autorizacoes` e `safe.logs_autorizacao` a `authenticated`.
4. Conceder `EXECUTE` a `authenticated` somente para:
   - `safe.criar_autorizacao(...)`;
   - `safe.decidir_professor(uuid, boolean)`;
   - `safe.decidir_portaria(uuid, boolean)`;
   - `safe.dashboard_metrics()`.
5. Revogar privilégios de `PUBLIC` e `anon` nas tabelas, sequências e funções.
6. Revogar o acesso direto de `authenticated` à sequência de protocolo; o RPC `SECURITY DEFINER` deve gerar o protocolo internamente.
7. Recarregar o schema da Data API e testar uma leitura autenticada.

Expor um schema não libera seus dados por si só: grants e RLS continuam sendo as barreiras efetivas.

**Gate:** o erro `Invalid schema: safe` desaparece; usuário sem acesso recebe lista vazia/erro de autorização, nunca dados.

### Fase 3 — Corrigir identidade e autorização

Criar um helper central, por exemplo `safe.has_app_access()`, que exija simultaneamente:

- usuário ativo em `hub.usuarios`;
- vínculo ativo com a aplicação `senai_safe` em `hub.usuario_aplicacoes`;
- papel compatível com a operação.

Matriz proposta:

| Capacidade | Papéis aceitos | Condição adicional |
| --- | --- | --- |
| Operação AQV | `admin`, `direcao`, `safe_aqv` | aplicação `senai_safe` |
| Aprovação docente | `professor`, `connect_professor`, `safe_professor` | aplicação + turma do aluno |
| Validação na portaria | `safe_portaria` | aplicação `senai_safe` |
| Sem acesso | aluno ou qualquer papel não listado | negar |

O helper atual considera alguns papéis, mas não verifica dentro do banco o vínculo à aplicação. A interface esconde rotas, porém RLS/RPC também precisam exigir o vínculo; segurança não pode depender apenas da navegação.

**Gate:** remover a aplicação do usuário revoga o acesso mesmo que ele conheça a rota ou chame a API manualmente.

### Fase 4 — Consolidar tabelas e integridade

Manter como modelo canônico:

- `safe.autorizacoes`;
- `safe.logs_autorizacao`;
- enums `safe.tipo_autorizacao` e `safe.status_autorizacao`;
- sequência de protocolo no schema `safe`.

Validar/adicionar:

1. FK opcional `aluno_id -> connect.alunos(id)` com snapshot obrigatório de nome/turma.
2. checks de tamanho, faltas de 0 a 5 e coerência entre tipo, status e timestamps.
3. índices para `(status, agendada_em desc)`, `(aluno_id, created_at desc)` e logs por autorização/data.
4. trigger de `updated_at`.
5. logs sem `UPDATE`/`DELETE` pelo cliente.
6. proteção contra duplo toque: adicionar uma chave de idempotência gerada pelo cliente ou outra estratégia equivalente no RPC de criação.
7. protocolo único gerado de modo concorrente pela sequência.

As tabelas legadas de `public` devem permanecer inicialmente. Depois de confirmar zero consumidores e zero registros em staging e produção, criar uma migration separada para removê-las. Não misturar essa remoção com a ativação inicial do SAFE.

**Gate:** duas criações concorrentes não produzem protocolo duplicado nem solicitações duplicadas; transições concorrentes resultam em uma única decisão válida.

### Fase 5 — RLS e RPCs do fluxo

Policies de leitura:

- AQV: todas as autorizações e seus logs.
- Professor: fila `aguardando_professor` apenas de alunos vinculados às suas turmas; definir explicitamente se poderá consultar também decisões feitas por ele para histórico.
- Portaria: saídas `liberado_portaria`; definir explicitamente a consulta das decisões feitas pelo próprio usuário para métricas/histórico.
- Outros usuários: nenhum registro.

RPCs:

- `criar_autorizacao`: AQV; busca aluno/turma no Connect, grava snapshot, inicia em `aguardando_professor` e cria log.
- `decidir_professor`: lock `FOR UPDATE`; exige turma correta e estado atual; entrada vai a `finalizado`, saída a `liberado_portaria`, recusa vai a `negado`.
- `decidir_portaria`: lock `FOR UPDATE`; exige saída liberada; confirmação finaliza e recusa nega.
- `dashboard_metrics`: `SECURITY INVOKER`, respeitando RLS, sem limite artificial de 100 registros.

Padronizar erros para o mobile distinguir: sem sessão, sem aplicação, papel inválido, aluno fora da turma, estado já alterado e registro inexistente.

**Gate:** nenhuma escrita direta funciona com token `authenticated`; todas as transições válidas funcionam apenas pela RPC apropriada.

### Fase 6 — Paridade funcional mobile/web

Primeiro ciclo obrigatório:

- dashboard contextual;
- busca de alunos Connect;
- criação AQV;
- fila do professor;
- fila da portaria;
- detalhe e histórico de logs;
- filtros e paginação;
- mensagens de erro amigáveis e refresh após decisão.

Segundo ciclo, após estabilização:

- edição de solicitação somente por RPC própria, com lock, log e retorno formal para análise do professor;
- notificações em `hub.notificacoes`;
- atualização em tempo real, se houver benefício comprovado;
- equivalência visual e de KPIs com o portal.

Não copiar para o mobile o CRUD local de `safe_students` do Laravel. A própria versão web mais recente já usa o Connect como origem e mantém a tabela local apenas como ponte de compatibilidade.

### Fase 7 — Testes obrigatórios

#### Banco/pgTAP

1. `anon` não acessa schema/tabelas/RPCs.
2. autenticado sem aplicação não acessa.
3. AQV com aplicação lista alunos e cria autorização.
4. AQV não altera tabela diretamente.
5. professor de outra turma não vê nem decide.
6. professor correto aprova/nega uma única vez.
7. entrada aprovada finaliza.
8. saída aprovada chega à portaria.
9. portaria não decide entrada nem item fora do estado.
10. cada transição gera exatamente um log.
11. dashboard respeita RLS e conta mais de 100 registros.
12. RPCs não são executáveis por `PUBLIC`/`anon`.
13. `SECURITY DEFINER` usa `search_path` fixo e não aceita escalada por objetos maliciosos.

#### Integração mobile

- testes de serviço para schemas, RPCs, paginação e tradução dos erros;
- testes dos guards por papel/aplicação;
- criação e decisões com duplo toque;
- estados de loading, vazio, erro e retry;
- fluxo completo com contas sintéticas AQV, professor correto, professor incorreto, portaria e aluno.

#### Regressão

- autenticação Hub;
- telas Connect usadas pelo SAFE;
- acesso aos módulos Grid e Connect;
- lint, TypeScript, testes Node, Expo Doctor e export web.

Após cada alteração de banco, executar os advisors de segurança e desempenho e registrar os resultados.

### Fase 8 — Implantação controlada

1. Aplicar migration em staging.
2. Configurar `safe` nos schemas expostos de staging.
3. Criar apenas contas/dados sintéticos.
4. Executar pgTAP, testes mobile e fluxo E2E completo.
5. Corrigir todos os achados críticos/altos.
6. Gerar diff final de schema, policies, grants e funções.
7. Solicitar autorização explícita antes de aplicar em produção.
8. Em produção, aplicar migration antes de liberar a versão mobile.
9. Atribuir aplicação e papéis apenas aos operadores autorizados.
10. Fazer smoke test sem dados reais sensíveis e monitorar erros de API/RPC.

## 5. Critérios de aceite

- Nenhuma tela exibe `Invalid schema: safe`.
- Usuário sem aplicação SAFE não acessa dados, rotas nem RPCs.
- AQV cria uma autorização usando aluno real do Connect.
- Professor só vê/decide alunos de sua turma.
- Entrada encerra no professor; saída passa obrigatoriamente pela portaria.
- Duplo toque e concorrência não duplicam criação ou decisão.
- Histórico registra autor, ação e data de cada transição.
- Dashboard mostra contagens exatas e coerentes com o papel.
- Não há escrita direta em tabelas SAFE pelo cliente.
- Todas as migrations necessárias estão versionadas e reproduzem um banco novo.
- Advisors não apresentam achado crítico/alto criado pela implementação.

## 6. Rollback

- Desabilitar temporariamente o acesso à aplicação `senai_safe` em vez de apagar dados.
- Reverter grants/exposição da Data API se houver vazamento de escopo.
- Restaurar funções/policies pela migration de rollback revisada.
- Não remover `safe.autorizacoes` ou logs em rollback.
- Não remover as tabelas legadas de `public` até o SAFE canônico passar pela janela de estabilização.
- Se o mobile novo depender de contrato incompatível, manter a versão anterior disponível até restaurar o contrato.

## 7. Ordem exata para a próxima sessão

1. Criar staging/branch de banco e obter baseline.
2. Escrever a migration incremental de reconciliação, sem reaplicar `00011` inteira.
3. Expor `safe` na Data API de staging e aplicar grants mínimos.
4. Endurecer acesso por aplicação + papel.
5. Criar/aplicar `safe.dashboard_metrics()`.
6. Executar pgTAP de RLS/RPC e advisors.
7. Ajustar o contrato mobile e mensagens de erro, se necessário.
8. Executar fluxo E2E com cinco perfis sintéticos.
9. Documentar evidências, rollback e diff.
10. Parar e pedir autorização antes de qualquer mudança em produção.

## 8. Referências oficiais

- Supabase — Custom Schemas: https://supabase.com/docs/guides/api/using-custom-schemas
- Supabase — Row Level Security: https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase — Securing your API: https://supabase.com/docs/guides/api/securing-your-api
- Supabase — explicit grants for new tables: https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically

## 9. Registro de execução local — 03/11/2026

**Implementado localmente:**

- migration `20261103191739_reconcile_safe_access_and_metrics.sql`;
- helper de acesso que exige usuário ativo, vínculo ativo à aplicação `senai_safe` e papel permitido;
- endurecimento de grants, sequência de protocolo e `search_path` dos RPCs privilegiados;
- `safe.dashboard_metrics()` integrado à migration de reconciliação;
- teste pgTAP `safe_access_hardening.test.sql`;
- manifesto Supabase atualizado com checksum da nova migration.

**Arquivos afetados:**

- `supabase/migrations/20261103191739_reconcile_safe_access_and_metrics.sql`;
- `supabase/tests/database/safe_access_hardening.test.sql`;
- `supabase/deployment-manifest.json`.

**Testes concluídos:**

- `npm run supabase:verify`: aprovado (19 migrations, 7 funções classificadas);
- `node --test tests/safe-role.test.mjs tests/safe-dashboard-service.test.mjs`: aprovado (4/4);
- `git diff --check`: aprovado.

**Pendente:** expor `safe` na Data API de staging, aplicar a migration em staging, rodar pgTAP/advisors e testar o fluxo com perfis sintéticos. Nenhuma alteração foi aplicada no Supabase remoto.

## 10. Implantação controlada no Supabase existente — 03/11/2026

**Implementado no remoto:**

- migration registrada como `20261103211048_reconcile_safe_access_and_metrics`;
- `safe.dashboard_metrics()` disponível;
- escrita direta permanece bloqueada para `authenticated`;
- `anon` não executa RPC de criação;
- sequência de protocolos não está acessível diretamente pelo cliente;
- `admin@senaihub.local` já possuía usuário ativo, papel `admin` e vínculo ativo com `senai_safe`; nenhuma alteração adicional de conta foi necessária.

**Testes remotos aprovados:** verificação de migration, dashboard, grants de leitura, bloqueio de escrita, bloqueio de `anon` e sequência privada.

**Limitação confirmada:** pgTAP não está instalado (`function plan(integer) does not exist`), portanto esse teste não foi executado. Advisors não apontaram problema novo no schema `safe`; os avisos encontrados pertencem a tabelas/funções legadas fora deste escopo.

**Ação manual obrigatória restante:** entrar no dashboard Supabase, em **Integrations > Data API > Exposed schemas**, adicionar `safe` e salvar. O painel aberto exige verificação no GitHub Mobile, que precisa ser concluída pelo proprietário da conta. Após isso, o erro `Invalid schema: safe` deixa de ocorrer e o teste autenticado no app pode ser feito.

## 11. Redesign do perfil do aluno — 03/11/2026

**Implementado:** perfil acadêmico com cabeçalho, identidade do aluno, resumo de curso/turma/empresa, dados pessoais, contrato, consentimento de presença e sessão. Os fluxos de dados, geofence e logout foram preservados.

**Arquivos:** `app/aluno/perfil.tsx` e `tests/student-profile-design.test.mjs`.

**Validação:** TypeScript aprovado; teste estático 2/2 aprovado; renderização confirmada em `http://localhost:8082/aluno/perfil`.

