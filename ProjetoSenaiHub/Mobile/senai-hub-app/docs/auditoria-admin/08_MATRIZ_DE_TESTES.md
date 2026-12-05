# Matriz de testes

Estados: aprovado, reprovado, bloqueado, não executado, não aplicável.

| ID | Área | Teste | Estado | Evidência/observação |
|---|---|---|---|---|
| BASE-001 | Git | HEAD igual a `origin/main` antes da auditoria | Aprovado | `daa3a5d`, ahead/behind 0/0 |
| BUILD-001 | Dependências | `npm ci --ignore-scripts` | Aprovado com alertas | Peer/deprecações; 1.013 pacotes |
| BUILD-002 | Tipos | `npx tsc --noEmit` | Aprovado | Exit 0 |
| BUILD-003 | Lint | `npm run lint` | Aprovado | Sem saída de erro |
| BUILD-004 | Expo Doctor | 18 checks | Reprovado | 14 passam, 4 falham |
| BUILD-005 | Web sem env | Export estático | Reprovado | `supabaseUrl is required` |
| BUILD-006 | Web com placeholders | Export estático | Aprovado | 37 rotas; sem usar credencial real |
| I18N-001 | i18n | Audit estrito | Reprovado | 43 textos fora do catálogo |
| UNIT-001 | Chatbot | Bloqueio de alunos | Aprovado | 2/2 |
| UNIT-002 | SAFE | Papéis e isolamento | Aprovado | 2/2 |
| UNIT-003 | Chatbot | Contexto/concorrência | Aprovado | 6/6 |
| UI-001 | Login | Renderização Chrome | Aprovado parcialmente | Campos, recuperação e entrar visíveis |
| UI-002 | Console | Erros fatais no login configurado | Aprovado com alertas | Sem erro; 4 warnings de deprecação/animação |
| AUTH-001 | Login admin real | Credencial válida | Bloqueado | Senha não disponível por canal seguro |
| AUTH-002 | Logout/refresh/restart | Sessão real | Bloqueado | Depende de login seguro |
| AUTH-003 | Recuperação | Link→nova senha | Não executado | Não alterar credencial; análise estática reprovou desenho |
| ADMIN-001 | Usuários | Criar/editar/excluir | Não executado | Produção/desconhecido; risco externo |
| RLS-001 | Grid | Policies efetivas | Reprovado | 25 policies genéricas em 5 tabelas |
| RLS-002 | Schemas expostos | RLS habilitada | Reprovado | 6 tabelas sem RLS |
| RLS-003 | SAFE | Policies/RPCs por papel | Aprovado estaticamente | Policies específicas presentes; E2E pendente |
| EDGE-001 | Administração | Código implantado vs autorização | Reprovado | Elevação/reset amplo confirmado |
| EDGE-002 | Inventário | Funções locais vs publicadas | Reprovado | 7 locais, 2 publicadas |
| DB-001 | Migrations | Registro vs repositório | Reprovado | 3 registradas, 12 locais |
| SEC-001 | Advisor | Security lints | Reprovado | 6 RLS off, 39 search paths, 11 definer, password leak off |
| PERF-001 | Advisor | Performance lints | Reprovado | 65 FKs, 33 initplans, 211 policies múltiplas |
| DEP-001 | Audit prod | `npm audit --omit=dev` | Reprovado | 57 vulnerabilidades |
| CLOUD-001 | Cloudinary | Upload real | Não executado | Proibido em recurso produtivo nesta fase |
| CLOUD-002 | Cloudinary | Fluxo estático | Reprovado parcialmente | Unsigned; signer não implantado/sem auth |
| SAFE-001 | Métricas | Mais de 100 autorizações | Reprovado estaticamente | Cálculo usa lista limitada a 100 |
| UX-001 | Responsividade autenticada | 320/tablet/dark | Bloqueado | Sem sessão; automação do viewport ficou instável |
| A11Y-001 | Leitor/teclado | Jornada completa | Não executado | Requer ambiente autenticado e aparelho |
| MIL-001 | Milanote | Leitura do quadro | Bloqueado | Aba autenticada não pôde ser assumida com estabilidade |

## Matriz mínima futura de papéis

| Recurso | Anon | Aluno | Professor | Secretaria | AQV | Grid funcionário | Grid chefe | Admin |
|---|---|---|---|---|---|---|---|---|
| Perfis de terceiros | Negar | Negar | Escopo | Gerenciar Connect limitado | Leitura limitada | Negar | Equipe Grid limitada | Gerenciar |
| Chamados | Negar | Próprios se aplicável | Próprios | Conforme regra | Conforme regra | Atribuídos | Gerenciar | Gerenciar |
| Estoque | Negar | Negar | Negar | Negar | Negar | Ler/operar limitado | Gerenciar | Gerenciar |
| SAFE autorizações | Negar | Negar | Fila própria | Negar | Criar/gerenciar | Negar | Negar | Auditoria |
| Criar admin | Negar | Negar | Negar | **Negar** | **Negar** | Negar | Negar | Permitir controlado |
| Redefinir admin | Negar | Negar | Negar | **Negar** | **Negar** | Negar | Negar | Permitir auditado |
