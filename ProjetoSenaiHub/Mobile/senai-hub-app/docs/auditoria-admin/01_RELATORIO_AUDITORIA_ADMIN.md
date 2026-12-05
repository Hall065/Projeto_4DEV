# Relatório de auditoria administrativa

## Escopo e método

Foram auditados código mobile, configurações Expo, serviços, rotas, permissões, migrations, Edge Functions, testes, documentação e os contratos correspondentes do portal Laravel/React. O projeto Supabase `Senai Hub` foi consultado apenas em leitura. O ambiente remoto foi tratado como produção/ambiente desconhecido: nenhuma mutation, migration, upload, criação de usuário ou redefinição de senha foi executada.

## Estado por passagem

| Passagem | Estado | Resultado |
|---|---|---|
| 0 — baseline | Concluído | Repositório limpo, commit e ambiente registrados |
| 1 — análise estática | Concluído | Rotas, papéis, serviços, schemas e riscos mapeados |
| 2 — execução local | Concluído com reprovações | Tipos/lint/testes passam; i18n e Doctor falham |
| 3 — funcional administrativo | Bloqueado parcialmente | Login renderiza; senha administrativa não estava disponível por mecanismo seguro |
| 4 — integrações | Concluído parcialmente | Supabase verificado; Cloudinary limitado à análise estática; Milanote indisponível via automação |
| 5 — UI/UX | Concluído parcialmente | Login e console web verificados; áreas autenticadas bloqueadas |
| 6 — consolidação | Concluído | Relatórios e prompts produzidos |

## Autenticação e sessão

- Supabase Auth é a fonte de autenticação; perfil e aplicações vêm de `hub.usuarios` e `hub.usuario_aplicacoes`.
- A sessão usa `localStorage` no web e AsyncStorage no nativo.
- Não há `onAuthStateChange`, `exchangeCodeForSession`, tratamento de `PASSWORD_RECOVERY` ou processamento de deep links.
- `detectSessionInUrl` está desabilitado. Assim, a rota de redefinição não recebe automaticamente uma sessão de recuperação.
- Em desenvolvimento, perfil ausente vira um perfil temporário `admin`; isso mascara inconsistências e aumenta impacto quando combinado com políticas abertas.
- A tela mostra “Acesso rápido para demonstração” também fora do modo de desenvolvimento; em produção o botão tende apenas a falhar.

## Usuários e permissões

O bloqueio de rotas no cliente é bem estruturado por permissões, mas não constitui fronteira de segurança. A fronteira real é RLS/RPC/Edge Function. A tela Connect de usuários oferece criação de `admin` a papéis com `connect.people.manage`; a função implantada aceita essa escolha sem limitar o papel de destino. Há contas ativas `connect_secretaria` e `connect_aqv` no ambiente, portanto o cenário não é teórico.

## Módulos administrativos

### Hub

O mobile oferece hub, perfil e notificações. Não possui equivalentes completos para usuários globais, solicitações de acesso, arquivo, temas e configurações existentes na web.

### Connect

Há CRUD de alunos, professores, cursos, turmas, empresas, contratos, frequência, salários, relatórios e localização. Serviços fazem leitura ampla e hidratação no cliente, sem paginação geral. Fallbacks de schema/coluna ajudam compatibilidade, mas podem ocultar drift e retornam erros menos determinísticos.

### Grid

Há chamados, tarefas, estoque, relatórios, mapa e usuários. O código cliente aplica regras de fluxo, mas o banco ativo permite contorná-las por acesso direto ao Data API em cinco tabelas críticas.

### SAFE

O modelo por RPC é mais seguro e as RLS ativas são específicas. O dashboard conta apenas os primeiros 100 registros, podendo apresentar totais incorretos. A web tem detalhe/histórico e tela de alunos que não existem no mobile.

## UI/UX e acessibilidade

- Login com hierarquia visual clara, campos identificáveis e contraste aparente adequado.
- O conteúdo inferior exige rolagem no viewport observado; o botão de demonstração fica parcialmente fora da primeira dobra.
- Há 43 strings fora do catálogo i18n.
- Console web registra avisos de `shadow*`, `resizeMode`, `pointerEvents` e fallback de animação.
- Não foi possível validar leitor de tela, teclado completo, orientação, tablet, modo escuro autenticado ou aparelho físico.

## Veredito

O produto está funcionalmente amplo, mas a autorização de servidor não acompanha a sofisticação da interface. A prioridade não deve ser adicionar telas: deve ser restaurar isolamento de dados e privilégio mínimo, depois estabilizar configuração, dependências e testes ponta a ponta.
