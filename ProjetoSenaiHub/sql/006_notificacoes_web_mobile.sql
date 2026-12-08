begin;

create or replace view hub.notificacoes_web
with (security_invoker = true) as
select id, usuario_id as user_id, module, type, titulo as title, mensagem as message,
       action_url, entity_type, entity_id, actor_user_id, severity,
       lida as is_read, lida_em as read_at, dados as metadata, created_at, updated_at
from hub.notificacoes;

revoke all privileges on hub.notificacoes_web from public, anon, authenticated, service_role;

commit;
