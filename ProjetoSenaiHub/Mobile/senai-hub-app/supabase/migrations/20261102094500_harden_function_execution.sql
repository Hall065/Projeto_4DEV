-- Fase B / Etapa 5
-- Lock down project-owned functions without changing their bodies or API signatures.
-- This migration must be exercised in staging before any production application.

do $migration$
declare
  target record;
begin
  for target in
    select format(
      '%I.%I(%s)',
      namespace.nspname,
      procedure.proname,
      pg_get_function_identity_arguments(procedure.oid)
    ) as signature
    from pg_proc procedure
    join pg_namespace namespace on namespace.oid = procedure.pronamespace
    join pg_language language on language.oid = procedure.prolang
    where namespace.nspname in ('hub', 'connect', 'grid', 'safe', 'public')
      and language.lanname in ('sql', 'plpgsql')
      and not exists (
        select 1
        from pg_depend dependency
        where dependency.classid = 'pg_proc'::regclass
          and dependency.objid = procedure.oid
          and dependency.deptype = 'e'
      )
  loop
    execute format('alter function %s set search_path = %L', target.signature, '');
  end loop;
end
$migration$;

-- These SECURITY DEFINER helpers are part of RLS or authenticated RPC flows.
-- They remain callable by authenticated/service roles, never by anon/PUBLIC.
revoke all privileges on function connect.current_aluno_id() from public, anon;
revoke all privileges on function connect.current_professor_id() from public, anon;
revoke all privileges on function hub.current_user_role() from public, anon;
revoke all privileges on function hub.current_user_status() from public, anon;
revoke all privileges on function safe.professor_responsavel_por_aluno(uuid) from public, anon;
revoke all privileges on function safe.criar_autorizacao(uuid, safe.tipo_autorizacao, text, timestamptz, smallint, text) from public, anon;
revoke all privileges on function safe.decidir_professor(uuid, boolean) from public, anon;
revoke all privileges on function safe.decidir_portaria(uuid, boolean) from public, anon;

grant execute on function connect.current_aluno_id() to authenticated, service_role;
grant execute on function connect.current_professor_id() to authenticated, service_role;
grant execute on function hub.current_user_role() to authenticated, service_role;
grant execute on function hub.current_user_status() to authenticated, service_role;
grant execute on function safe.professor_responsavel_por_aluno(uuid) to authenticated, service_role;
grant execute on function safe.criar_autorizacao(uuid, safe.tipo_autorizacao, text, timestamptz, smallint, text) to authenticated, service_role;
grant execute on function safe.decidir_professor(uuid, boolean) to authenticated, service_role;
grant execute on function safe.decidir_portaria(uuid, boolean) to authenticated, service_role;

-- Trigger functions are invoked by PostgreSQL triggers, not directly through RPC.
revoke all privileges on function hub.audit_trigger() from public, anon, authenticated;
revoke all privileges on function hub.protect_usuario_privileges() from public, anon, authenticated;
revoke all privileges on function hub.sync_usuario_aplicacoes() from public, anon, authenticated;
revoke all privileges on function hub.sync_usuario_from_auth() from public, anon, authenticated;
revoke all privileges on function public.grid_users_laravel_iud() from public, anon, authenticated;
revoke all privileges on function public.users_compat_iud() from public, anon, authenticated;
revoke all privileges on function public.users_laravel_iud() from public, anon, authenticated;

comment on function hub.current_user_role() is
  'SECURITY DEFINER RLS helper. Empty search_path; authenticated/service_role only.';
comment on function hub.current_user_status() is
  'SECURITY DEFINER RLS helper. Empty search_path; authenticated/service_role only.';
