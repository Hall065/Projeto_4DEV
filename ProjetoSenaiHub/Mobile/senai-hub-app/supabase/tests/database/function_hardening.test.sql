begin;

select plan(4);

select results_eq(
  $$
    select count(*)::bigint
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
      and not coalesce(procedure.proconfig, array[]::text[]) @> array['search_path=""']::text[]
  $$,
  array[0::bigint],
  'Every project-owned SQL/PLpgSQL function has an empty search_path'
);

select results_eq(
  $$
    with targets(signature) as (
      values
        ('connect.current_aluno_id()'),
        ('connect.current_professor_id()'),
        ('hub.audit_trigger()'),
        ('hub.current_user_role()'),
        ('hub.current_user_status()'),
        ('hub.protect_usuario_privileges()'),
        ('hub.sync_usuario_aplicacoes()'),
        ('hub.sync_usuario_from_auth()'),
        ('public.grid_users_laravel_iud()'),
        ('public.users_compat_iud()'),
        ('public.users_laravel_iud()'),
        ('safe.professor_responsavel_por_aluno(uuid)')
    )
    select count(*)::bigint
    from targets
    where has_function_privilege('anon', signature, 'EXECUTE')
  $$,
  array[0::bigint],
  'Anonymous callers cannot execute SECURITY DEFINER helpers or triggers'
);

select results_eq(
  $$
    with targets(signature) as (
      values
        ('connect.current_aluno_id()'),
        ('connect.current_professor_id()'),
        ('hub.current_user_role()'),
        ('hub.current_user_status()'),
        ('safe.professor_responsavel_por_aluno(uuid)'),
        ('safe.criar_autorizacao(uuid,safe.tipo_autorizacao,text,timestamp with time zone,smallint,text)'),
        ('safe.decidir_professor(uuid,boolean)'),
        ('safe.decidir_portaria(uuid,boolean)')
    )
    select count(*)::bigint
    from targets
    where not has_function_privilege('authenticated', signature, 'EXECUTE')
  $$,
  array[0::bigint],
  'Authenticated callers retain required RLS helpers and SAFE RPCs'
);

select results_eq(
  $$
    with targets(signature) as (
      values
        ('hub.audit_trigger()'),
        ('hub.protect_usuario_privileges()'),
        ('hub.sync_usuario_aplicacoes()'),
        ('hub.sync_usuario_from_auth()'),
        ('public.grid_users_laravel_iud()'),
        ('public.users_compat_iud()'),
        ('public.users_laravel_iud()')
    )
    select count(*)::bigint
    from targets
    where has_function_privilege('authenticated', signature, 'EXECUTE')
  $$,
  array[0::bigint],
  'Authenticated callers cannot invoke trigger-only functions directly'
);

select * from finish();
rollback;
