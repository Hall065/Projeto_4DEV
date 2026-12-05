# Bugs, riscos, hipóteses e lacunas

Legenda: `BUG` comportamento defeituoso confirmado; `RISK` exposição confirmada ou condição perigosa; `HYP` hipótese que requer teste; `GAP` ausência de cobertura; `IMP` melhoria técnica; `BLK` bloqueio de auditoria.

## Inventário consolidado

### BUG-001 — Políticas Grid ignoram autorização

- Severidade: **Crítica**
- Evidência: políticas ativas `*_select_anon` com `USING (true)` e `*_insert/update/delete_authenticated` com `true`.
- Afetados: `grid.categorias_manutencao`, `grid.chamados`, `grid.fornecedores`, `grid.itens_estoque`, `grid.tarefas`.
- Impacto: leitura pública de dados e alteração/exclusão por qualquer conta autenticada. Há dados ativos nessas tabelas.
- Origem provável: `00003_grid_crud_policies.sql` permaneceu ativo ao lado de políticas restritivas.
- Correção: migration idempotente que remove políticas genéricas e valida matriz por papel; não apenas “habilitar RLS”.

### RISK-002 — Tabelas expostas sem RLS

- Severidade: **Crítica**
- Evidência: Advisor `rls_disabled_in_public`, 6 ocorrências.
- Tabelas: `connect.class_weekly_patterns`, `connect.lesson_schedules`, `public.migrations`, `public.grid_users`, `public.grid_ticket_attachments`, `public.connect_contract_attachments`.
- Impacto: o Advisor informa exposição integral aos papéis do cliente.
- Correção: decidir se cada tabela deve sair dos schemas expostos, receber RLS/policies ou ser removida em migration controlada.

### BUG-003 — Elevação de privilégio e redefinição ampla de senha

- Severidade: **Crítica**
- Evidência: Edge Function ativa `create-user-profile`, versão 25, permite `connect_secretaria`/`connect_aqv` em `canCreateUsers`, mas não restringe `tipo_usuario` de destino; o mesmo grupo pode executar `update_password` sobre qualquer perfil.
- Caminho de UI: `app/connect/usuarios.tsx` oferece `admin` entre as opções.
- Impacto: uma conta operacional pode criar administrador ou tomar outra conta.
- Correção: matriz explícita chamador→papéis gerenciáveis, proibição de alterar papéis iguais/superiores, auditoria e testes negativos.

### BUG-004 — Recuperação de senha não fecha o ciclo

- Severidade: **Alta**
- Evidência: `detectSessionInUrl: false`; ausência de processamento de deep link/código e eventos de recuperação; `resetPasswordForEmail` não informa `redirectTo`.
- Impacto: o link pode abrir a rota sem sessão autorizada, e `updateUser` falha ou opera em contexto incorreto.
- Correção: fluxo PKCE/deep link compatível com Expo e web, validação de sessão de recuperação e testes reais controlados.

### BUG-005 — Configuração ausente causa crash antes do aviso

- Severidade: **Média**
- Evidência: export sem `.env` termina em `supabaseUrl is required`; o aviso de configuração da tela não chega a renderizar.
- Impacto: onboarding e builds de CI falham de forma pouco orientativa.
- Correção: validação de bootstrap antes de construir o cliente e página de configuração segura para desenvolvimento.

### BUG-006 — Regressão de internacionalização

- Severidade: **Média**
- Evidência: `i18n:check` falha com 43 textos diretos, sobretudo Hub, chatbot e drawer.
- Impacto: experiência parcialmente não traduzível e gate de qualidade vermelho.

### RISK-007 — Vulnerabilidades no grafo de produção

- Severidade: **Alta**
- Evidência: 57 vulnerabilidades em dependências de produção: 2 críticas, 22 altas, 31 moderadas e 2 baixas.
- Pacotes diretos destacados pelo audit: `expo-router`, `xlsx` e `zod`; críticas transitivas: `shell-quote` e `tar`.
- Observação: contagem não equivale automaticamente a explorabilidade no bundle; exige triagem por caminho executável.

### RISK-008 — Drift de migrations e deploys

- Severidade: **Alta**
- Evidência: repositório contém `00001–00012`, registro remoto lista apenas `00001–00003`, mas objetos de `00009–00012` já existem. Repositório contém 7 Edge Functions; ambiente publica somente `create-user-profile` e `translate-ui`.
- Impacto: restauração, promoção e auditoria não são reproduzíveis; SQL pode ser reaplicado indevidamente.

### RISK-009 — Política de credenciais fraca

- Severidade: **Alta**
- Evidência: proteção contra senhas vazadas desativada; mínimo local de 6 caracteres; senha temporária e conta de demonstração têm defaults no código; e-mail de login é escrito no console de desenvolvimento.
- Impacto: previsibilidade de credenciais e vazamento de identificadores em logs.

### RISK-010 — Funções PostgreSQL excessivamente expostas

- Severidade: **Alta**
- Evidência: Advisor aponta 39 funções com `search_path` mutável e 11 `SECURITY DEFINER` executáveis por `anon`/`authenticated`.
- Impacto: aumento de superfície para escalada por resolução de objetos e chamadas diretas.
- Correção: inventário de chamadas, `SET search_path` seguro, revogação de `EXECUTE` e concessão mínima.

### BUG-011 — Expo Doctor reprovado

- Severidade: **Média**
- Evidência: 4/18 checks falham: peer `expo-asset`, módulos nativos duplicados, versões aquém do SDK e alerta de configuração dinâmica.
- Nota: `expo config` mostrou que `app.json` é efetivamente mesclado; esse subalerta precisa ser revalidado após alinhar versões.

### BUG-012 — Atalhos de desenvolvimento degradam a autorização

- Severidade: **Alta**
- Evidência: perfil autenticado sem registro vira `admin` em `__DEV__`; defaults de demonstração são embutidos; existe sessão guest administrativa no store, embora sem chamada localizada.
- Impacto: testes deixam de detectar perfil ausente e podem executar operações reais quando apontados ao projeto remoto.

### RISK-013 — Upload Cloudinary depende de preset público

- Severidade: **Média**
- Evidência: cliente envia diretamente com preset unsigned; função de assinatura existe no repositório, não está implantada, não é usada e não autentica o chamador.
- Impacto: abuso de quota/tipos/pastas se o preset não tiver restrições. Configuração do preset não foi verificada.

### BUG-014 — Métricas SAFE truncadas

- Severidade: **Média**
- Evidência: `listAuthorizations()` limita a 100 e `getDashboard()` calcula totais sobre essa lista.
- Impacto: quando houver mais de 100 autorizações, os indicadores deixam de representar o total.

### GAP-015 — Cobertura automatizada insuficiente

- Severidade: **Média**
- Evidência: 10 testes passam, mas cobrem apenas aliases de papel, SAFE e estado/contexto do chatbot.
- Ausências: autenticação, recuperação, CRUD, rollback, RLS, RPCs, uploads, rotas, componentes e E2E.

### GAP-016 — Paridade administrativa incompleta

- Severidade: **Média**
- Evidência: faltam no mobile recursos web como gestão global de usuários/acessos, arquivo, temas/configurações, planilhas, controle Grid, calendário Connect e detalhe/histórico SAFE.

### IMP-017 — Consultas e bundle não escalam

- Severidade: **Média**
- Evidência: serviços carregam tabelas completas e agregam no cliente; bundle web principal tem 6,57 MB, além de 932 kB de ApexCharts.
- Consequência: tempo de carga, memória e custo de rede crescem com a base.

### HYP-018 — Privacidade de geolocalização

- Severidade: **Alta até validação**
- Evidência: permissões de localização em background, coordenadas fallback e persistência de `localizacoes_alunos`; política de retenção/consentimento não está no código.
- Validação: DPIA/LGPD, retenção, consentimento, indicadores de monitoramento e testes por papel/aparelho.

### BLK-019 — Funcional autenticado não executado

- Motivo: não havia senha fornecida por canal seguro; o ambiente remoto continha dados reais e foi classificado como produção/desconhecido.
- Abrange: login/logout real, CRUD, troca de papéis, uploads, reset de senha e testes destrutivos.
