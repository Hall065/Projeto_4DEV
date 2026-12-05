# Relatório de implementação — Fase B do SENAI HUB Mobile

Data: 2026-11-02  
Branch local: `codex/fase-b-completa`  
Base: `daa3a5d4820c3a9470afbbe40b3f8846dd928457`  
Estado: **implementação local concluída; promoção remota não executada**.

## Resultado executivo

A Fase B foi implementada no código, migrations, Edge Functions, testes e documentação. O pipeline local completo está verde. Nenhuma migration, policy, configuração Auth, Edge Function, conta, dado ou asset real foi alterado; também não houve commit, push, merge ou release.

As correções críticas de RLS e identidade permanecem **preparadas, mas ainda não efetivas no ambiente remoto**, pois não existe staging/Docker PostgreSQL disponível e produção não pode ser usada como substituto.

## Rastreabilidade por achado

| ID | Estado após a Fase B | Evidência principal |
|---|---|---|
| BUG-001 | Corrigido no código; implantação pendente | migration `20261102090207_harden_grid_and_exposed_tables.sql` + pgTAP negativo |
| RISK-002 | Contido na migration; implantação pendente | RLS/grants mínimos para seis tabelas expostas |
| BUG-003 | Corrigido localmente | matriz caller→destino, auditoria e 8 testes de autorização da Edge Function |
| BUG-004 | Corrigido localmente; integração de e-mail pendente | PKCE, allowlist de URL, uso único e testes web/nativos |
| BUG-005 | Corrigido | cliente seguro sem env, export de 37 rotas e timeout de hidratação sem splash infinito |
| BUG-006 | Corrigido | auditoria i18n estrita com zero textos diretos |
| RISK-007 | Mitigado | removidos `xlsx`/`expo-three`, Zod 4; 0 críticas, 5 altas, 54 moderadas, 1 baixa residuais no toolchain SDK 54 |
| RISK-008 | Governado; staging pendente | manifesto SHA-256 de 18 migrations/7 funções e verificador de drift |
| RISK-009 | Corrigido no cliente/servidor; setting remoto pendente | sem defaults de senha/guest admin/log de e-mail; mínimo 12; proteção contra senha vazada requer autorização no Auth |
| RISK-010 | Corrigido em migration; implantação pendente | `search_path` fixo e grants mínimos com pgTAP |
| BUG-011 | Corrigido | Expo Doctor 18/18 e `expo install --check` verde |
| BUG-012 | Corrigido | removidos fallback admin e sessão guest; perfil ausente falha fechado |
| RISK-013 | Corrigido localmente; integração staging pendente | upload assinado, JWT/perfil/papel, MIME/tamanho, owner servidor e compensação por delete token |
| BUG-014 | Corrigido localmente | RPC `safe.dashboard_metrics()` calcula sobre conjunto RLS completo; listagens SAFE paginadas |
| GAP-015 | Cobertura ampliada | 47 testes Node, JUnit, V8 raw coverage e pgTAP para RLS/funções/uploads/SAFE/localização |
| GAP-016 | Parcialmente atendido | detalhe/histórico SAFE e paginação; administração global, calendário e planilhas densas continuam como backlog de produto |
| IMP-017 | Parcialmente atendido | mapa 3D e export XLSX lazy; entrada web caiu para 5,52 MB; paginação SAFE; consultas amplas restantes devem evoluir por tela |
| HYP-018 | Controles técnicos implementados; validação legal/dispositivo pendente | consentimento explícito por usuário, revogação, policy própria e purge configurável de 30 dias |
| BLK-019 | Bloqueio preservado | nenhum teste autenticado/destrutivo contra dados reais |

## Registro operacional por achado

| ID | Causa raiz | Correção e arquivos | Teste/evidência | Risco residual, implantação e rollback |
|---|---|---|---|---|
| BUG-001 | Policies CRUD genéricas coexistiam com as restritivas | remoção nominal e policies mínimas em `20261102090207_harden_grid_and_exposed_tables.sql` | `rls_hardening.test.sql` preparado | remoto continua exposto até staging/produção; rollback somente por migration corretiva revisada |
| RISK-002 | tabelas em schemas expostos não possuíam RLS/grants mínimos | RLS habilitado, grants anônimos removidos e agenda Connect limitada na mesma migration | inventário/pgTAP estrutural | validar consumidores legados em staging; rollback forward-only |
| BUG-003 | function verificava apenas se o caller podia administrar, não o papel de destino | allowlists e matriz caller→destino em `create-user-profile/{index,authorization}.ts` e UI filtrada | 8 testes unitários e scanner de segredo | deploy da function e integração staging pendentes; rollback republica versão anterior apenas se policies do banco continuarem seguras |
| BUG-004 | cliente desativava detecção automática sem trocar código PKCE/validar origem | `auth-recovery*.ts`, store, layout e telas com redirect/uso único | testes de URL/store e export sem env | e-mail real/allowlist pendentes; rollback de cliente/build e redirects controlados |
| BUG-005 | cliente Supabase era construído com URL/chave ausentes e bootstrap podia aguardar indefinidamente | configuração sentinela, aviso seguro e timeouts em stores | export de 37 rotas, teste de resiliência e smoke público | configuração real ainda obrigatória em staging; rollback não necessário, fallback falha fechado |
| BUG-006 | textos diretos escapavam do catálogo | catálogo `useI18n.ts` e chamadas `t()` nas telas/componentes | audit estrito com zero achados | idiomas não ingleses continuam dependentes do tradutor configurado; rollback por commit/build |
| RISK-007 | dependências legadas/incompatíveis (`xlsx`, `expo-three`, Zod antigo) ampliavam CVEs e duplicações | `write-excel-file`, adaptador Three local, Zod 4 e alinhamento SDK 54 | Doctor 18/18, install check e audit | 5 altas/54 moderadas/1 baixa transitivas; atualizar junto do próximo SDK, nunca `--force` |
| RISK-008 | estado remoto e histórico Git não eram reproduzíveis | `deployment-manifest.json` e verificador SHA-256 | 18 migrations/7 funções verificadas | banco vazio/staging ainda obrigatório; rollback usa artefato/manifesto aprovado |
| RISK-009 | defaults de demonstração, senha curta e logs de identificador enfraqueciam credenciais | defaults/fallbacks/log removidos e mínimo 12 | TypeScript, testes Auth/identidade e busca de segredos | proteção contra senha vazada é setting remoto; reverter somente se houver incompatibilidade confirmada e aprovada |
| RISK-010 | funções próprias tinham `search_path` mutável e grants amplos | `20261102094500_harden_function_execution.sql` | `function_hardening.test.sql` preparado | validar RPCs/triggers em staging; correção forward-only se consumidor legítimo for afetado |
| BUG-011 | pacotes/configuração estavam desalinhados ao Expo 54 | `app.json`, `app.config.js`, Babel, Metro e lockfile alinhados | Doctor 18/18 e export | smoke nativo pendente; rollback pelo lockfile/build anterior |
| BUG-012 | `__DEV__` promovia perfil ausente e existia guest admin | fallbacks removidos em Auth/login/constants | testes de rota/identidade | contas de teste somente por env em staging; rollback proibido se reintroduzir bypass |
| RISK-013 | upload unsigned confiava em preset público e owner fornecido pelo cliente | signer autenticado, validações, owner do JWT, RLS e compensação em Cloudinary/upload service | 9 testes de autorização, 3 de compensação e pgTAP preparado | preset/secrets/deploy staging pendentes; rollback da function + rotação de segredo conforme runbook |
| BUG-014 | dashboard somava lista truncada em 100 | RPC `safe.dashboard_metrics()`, paginação e store incremental | teste com 275 registros e pgTAP preparado | aplicar migration antes do cliente; rollback para build/function anterior apenas com métricas sinalizadas como indisponíveis |
| GAP-015 | suíte cobria poucos helpers e nenhum fluxo crítico negativo | runner, JUnit/V8, workflow e testes de Auth/services/RLS/Functions/rotas/uploads | 47/47 e suites pgTAP versionadas | E2E por papel depende de staging; rollback do CI não deve reduzir gates |
| GAP-016 | mobile não possuía detalhe/histórico SAFE e parte das telas densas web | modal de detalhe/histórico e paginação SAFE; paridade restante mantida como backlog/deep link futuro | testes de serviços + smoke público | decisão de produto/URL segura necessária para deep links; rollback por build |
| IMP-017 | listas e dependências pesadas eram hidratadas/agregadas no cliente | paginação SAFE, RPC server-side e lazy chunks para mapa/XLSX/Apex já isolado | orçamento: 5,52 MB entrada/7,38 MB total | Connect/Grid ainda têm consultas amplas; paginar por jornada após testes de volume, sem cortar resultados silenciosamente |
| HYP-018 | localização iniciava sem consentimento/retention explícitos | consentimento local+servidor, revogação, indicador e `purge_expired_student_locations(30)` | teste pgTAP preparado e revisão estática | DPIA, cron e aparelhos pendentes; revogar consentimento apaga localização atual, rollback deve preservar essa garantia |
| BLK-019 | ambiente remoto tem dados reais e não havia credenciais sintéticas/staging | produção mantida somente leitura; matriz e runbooks preparados | nenhum teste real executado | desbloqueio somente com staging/contas fictícias; não há rollback porque nenhuma mutação ocorreu |

## Mudanças adicionais encontradas durante a validação

- A inicialização podia permanecer indefinidamente no splash quando o armazenamento web não respondia; sessão e preferências agora têm timeout e fallback seguro.
- Os campos de autenticação receberam nomes acessíveis no web/nativo; o botão de visibilidade da senha anuncia sua função.
- A tela de login foi exercitada em 320×568 e 768×1024: rolagem funcional, sem overflow horizontal e ordem de foco por teclado validada.
- Avisos de propriedades web obsoletas foram removidos e sombras ganharam implementação específica por plataforma.

## Evidências finais locais

- `npm run ci:check`: aprovado.
- Manifesto: 18 migrations e 7 Edge Functions classificadas.
- Varredura cliente: 165 arquivos sem marcadores proibidos de segredo.
- TypeScript, lint e i18n estrito: aprovados.
- Testes: 47/47, zero falhas/erros; JUnit e 22 arquivos raw de cobertura V8.
- Expo Doctor: 18/18; dependências alinhadas.
- Export web sem `.env`: 37 rotas; entrada 5.516.836 bytes; JS total 7.380.290 bytes.
- `git diff --check`: aprovado; apenas avisos de normalização LF/CRLF.

## Itens não executados por segurança/ambiente

- recriação completa do banco vazio e execução pgTAP;
- aplicação de migrations/RLS/Auth e Advisor pós-migration;
- deploy e integração das Edge Functions;
- fluxo real de convite, recuperação PKCE e upload Cloudinary;
- testes autenticados, Android/iOS, background location, leitor de tela físico e release;
- commit, push, merge e release.

O procedimento de promoção e rollback está em `14_RUNBOOK_DEPLOY_E_ROLLBACK.md`; a evidência de testes está em `15_MATRIZ_TESTES_POS_CORRECAO.md`.
