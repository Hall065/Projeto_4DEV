# Matriz de testes pós-correção — Fase B

Data: 2026-11-02  
Ambiente efetivamente usado: local, sem `.env`, sem contas/dados reais.

## Automatizados executados

| Gate | Resultado | Evidência |
|---|---|---|
| Manifesto Supabase | PASS | 18 migrations e 7 funções; hashes válidos |
| Segredos no cliente | PASS | 165 arquivos; zero marcadores proibidos |
| TypeScript | PASS | `tsc --noEmit` |
| Lint | PASS | `expo lint --no-cache`, zero erro/warning |
| i18n estrito | PASS | zero textos diretos |
| Testes Node | PASS | 47/47; zero falhas/erros |
| JUnit/cobertura | PASS | `reports/junit.xml`; 22 arquivos raw V8 |
| Expo Doctor | PASS | 18/18 |
| Expo install check | PASS | dependências compatíveis com SDK 54 |
| Export web sem env | PASS | 37 rotas estáticas |
| Orçamento web | PASS | entrada 5.516.836/6.291.456 bytes; total 7.380.290/10.485.760 bytes |
| Diff whitespace | PASS | `git diff --check` |
| Audit produção | PASS COM RISCO ACEITO | 0 crítica, 5 alta, 54 moderada, 1 baixa; residuais transitivos do SDK 54 |

## Casos cobertos pelos 47 testes

- URL de recuperação web/nativa, origem hostil, esquemas Expo e uso único PKCE.
- Estado de recuperação, expiração e isolamento da sessão normal.
- Matriz de administração de identidade e cenários negativos de elevação.
- Autorização de rotas por papel.
- Assinatura Cloudinary: JWT/perfil/papel/finalidade/MIME/tamanho/owner.
- Compensação do upload quando metadata ou vínculo falha.
- Export XLSX sem `xlsx` vulnerável.
- Métricas SAFE acima de 100 registros.
- Resiliência do bootstrap sem splash infinito.
- Testes preexistentes de aliases, SAFE e chatbot.

## Banco/pgTAP preparados, não executados

| Suite | Estado | Motivo |
|---|---|---|
| `rls_hardening.test.sql` | BLOQUEADO | sem Docker/PostgreSQL/staging |
| `function_hardening.test.sql` | BLOQUEADO | sem banco controlado |
| `media_upload_hardening.test.sql` | BLOQUEADO | sem banco controlado |
| `safe_dashboard_metrics.test.sql` | BLOQUEADO | sem banco controlado |
| `location_consent.test.sql` | BLOQUEADO | sem banco controlado |

## Validação visual pública executada

| Caso | Resultado |
|---|---|
| Inicialização sem Supabase | PASS; aviso seguro, sem crash/splash infinito |
| Login 320×568 | PASS; rolagem interna e botão acessível |
| Login 768×1024 | PASS; sem overflow horizontal |
| Semântica dos campos | PASS; `E-mail`, `Senha`, `Mostrar senha` |
| Navegação por teclado | PASS; foco E-mail → Senha → Mostrar senha |

## Matriz obrigatória de staging

| Área | Casos | Estado atual |
|---|---|---|
| RLS Grid/Connect/public | anon, perfil inativo, cada papel e tentativa cross-role | PENDENTE STAGING |
| Identidade | criar/editar/reset/excluir/trocar papel por cada caller | PENDENTE STAGING |
| Auth/PKCE | convite, link válido, expirado, reutilizado, origem hostil | PENDENTE STAGING |
| Cloudinary | upload permitido/negado, replay, compensação e ownership | PENDENTE STAGING |
| SAFE | totais exatos >100, paginação, detalhe e histórico por papel | PENDENTE STAGING |
| Geolocalização | conceder/revogar, background, purge e acesso por papel | PENDENTE DISPOSITIVO/STAGING |
| Mobile | Android/iOS, orientação, teclado, leitor de tela, claro/escuro | PENDENTE DISPOSITIVO |
| Performance | rede lenta, base volumosa e memória em aparelho de entrada | PENDENTE STAGING/DISPOSITIVO |

Critério de liberação: nenhum caso crítico/alto pendente ou falho; bloqueios devem ter aceite explícito do responsável. Produção não pode ser usada para completar esta matriz.
