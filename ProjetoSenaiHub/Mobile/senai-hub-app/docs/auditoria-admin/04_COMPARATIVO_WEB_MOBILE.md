# Comparativo web × mobile

As duas aplicações têm backends diferentes. A web usa Laravel/Sanctum; o mobile usa Supabase diretamente. Paridade visual não implica contrato ou segurança equivalentes.

| Capacidade | Web | Mobile | Avaliação |
|---|---|---|---|
| Login/recuperação/perfil | Sim | Sim, recuperação incompleta | Lacuna crítica de fluxo |
| Hub de aplicações | Sim | Sim | Paridade suficiente |
| Usuários globais | `/hub/usuarios` | Somente telas por módulo | Parcial |
| Solicitação de acesso | Sim | Não | Ausente |
| Arquivo administrativo | Sim | Não | Ausente |
| Temas/configurações | Sim | Preferências limitadas | Parcial |
| Connect pessoas | Sim | Usuários/alunos/professores separados | Parcial |
| Alunos/professores/turmas/cursos | Sim | Sim | Funcionalidade ampla |
| Calendário Connect | Sim | Não | Ausente |
| Frequência | Sim | Sim | Paridade funcional a testar |
| Contratos/salários | Sim | Sim | Contratos distintos; validar regras |
| Planilhas Connect | Sim | Não | Web recomendado |
| Localização/mapa | Sim | Sim | Mobile agrega background location; risco maior |
| Grid chamados | Lista + controle | Lista/fluxo na mesma experiência | Parcial |
| Grid tarefas/estoque/mapa/relatórios | Sim | Sim | Amplo; segurança do banco bloqueia release |
| Planilhas Grid | Sim | Não | Web recomendado |
| SAFE dashboard | Sim | Sim | Mobile pode truncar métricas |
| SAFE alunos | Sim | Consulta embutida na autorização | Parcial |
| SAFE autorizações | Lista + detalhe/histórico | Lista e ações | Falta detalhe/histórico |
| SAFE aprovações/portaria | Sim | Sim | Paridade suficiente a testar |
| Busca global | Sim | Busca local por tela | Parcial |
| Notificações | Sim | Sim | Contratos independentes |
| Relatórios avançados | Sim | Builder mobile | Validar escala/necessidade |
| Chatbot contextual | Não equivalente | Sim | Diferencial mobile |

## Paridade recomendada

Não copiar planilhas e telas densas apenas para alcançar igualdade numérica. O mobile deve cobrir ações rápidas e contexto de campo. Para administração global, oferecer deep links seguros para a web até existir uma jornada mobile clara, auditável e testada.

## Diferenças de regra que exigem decisão

- Web e mobile usam catálogos de papéis diferentes e aliases incompletos.
- SAFE web usa endpoints Laravel; SAFE mobile usa RPCs Supabase.
- Contratos, anexos e usuários têm tabelas legadas/compatibilidade no schema `public`.
- O portal aplica autorização no backend; o mobile depende integralmente de RLS/RPC/Edge Functions.
