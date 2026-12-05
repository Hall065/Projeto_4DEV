begin;

select plan(24);

select results_eq(
  $$
    select count(*)::bigint
    from pg_policies
    where schemaname = 'grid'
      and tablename = any (array[
        'categorias_manutencao', 'chamados', 'fornecedores', 'itens_estoque', 'tarefas'
      ])
      and policyname ~ '_(select_anon|select_authenticated|insert_authenticated|update_authenticated|delete_authenticated)$'
  $$,
  array[0::bigint],
  'Grid generic bypass policies were removed'
);

select results_eq(
  $$
    select count(*)::bigint
    from pg_policies
    where schemaname = 'grid'
      and tablename = any (array[
        'categorias_manutencao', 'chamados', 'fornecedores', 'itens_estoque', 'tarefas'
      ])
      and roles && array['anon', 'public']::name[]
  $$,
  array[0::bigint],
  'Grid policies are scoped to authenticated callers'
);

select results_eq(
  $$
    with targets(schema_name, table_name) as (
      values
        ('grid', 'categorias_manutencao'), ('grid', 'chamados'),
        ('grid', 'fornecedores'), ('grid', 'itens_estoque'), ('grid', 'tarefas'),
        ('connect', 'class_weekly_patterns'), ('connect', 'lesson_schedules'),
        ('public', 'migrations'), ('public', 'grid_users'),
        ('public', 'grid_ticket_attachments'), ('public', 'connect_contract_attachments')
    )
    select count(*)::bigint
    from targets t
    join pg_namespace n on n.nspname = t.schema_name
    join pg_class c on c.relnamespace = n.oid and c.relname = t.table_name
    where c.relrowsecurity
  $$,
  array[11::bigint],
  'RLS is enabled on all eleven affected tables'
);

select results_eq(
  $$
    select count(*)::bigint
    from information_schema.role_table_grants
    where grantee = 'anon'
      and (table_schema, table_name) in (
        ('grid', 'categorias_manutencao'), ('grid', 'chamados'),
        ('grid', 'fornecedores'), ('grid', 'itens_estoque'), ('grid', 'tarefas'),
        ('connect', 'class_weekly_patterns'), ('connect', 'lesson_schedules'),
        ('public', 'migrations'), ('public', 'grid_users'),
        ('public', 'grid_ticket_attachments'), ('public', 'connect_contract_attachments')
      )
  $$,
  array[0::bigint],
  'Anon has no table grants on internal affected tables'
);

select results_eq(
  $$
    select count(*)::bigint
    from information_schema.role_table_grants
    where grantee = 'authenticated'
      and table_schema = 'public'
      and table_name = any (array[
        'migrations', 'grid_users', 'grid_ticket_attachments', 'connect_contract_attachments'
      ])
  $$,
  array[0::bigint],
  'Authenticated has no Data API grants on backend-only public tables'
);

select results_eq(
  $$
    select count(*)::bigint
    from pg_policies
    where schemaname = 'connect'
      and tablename = any (array['class_weekly_patterns', 'lesson_schedules'])
      and policyname like 'fase_b_%'
  $$,
  array[8::bigint],
  'Connect scheduling tables have four least-privilege policies each'
);

select results_eq(
  $$
    select count(*)::bigint
    from information_schema.role_table_grants
    where grantee = 'authenticated'
      and table_schema = 'connect'
      and table_name = any (array['class_weekly_patterns', 'lesson_schedules'])
      and privilege_type = any (array['SELECT', 'INSERT', 'UPDATE', 'DELETE'])
  $$,
  array[8::bigint],
  'Authenticated receives only the four CRUD grants for Connect scheduling'
);

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';

select results_eq('select count(*) from grid.categorias_manutencao', array[0::bigint], 'No-session authenticated cannot read Grid categories');
select results_eq('select count(*) from grid.chamados', array[0::bigint], 'No-session authenticated cannot read Grid tickets');
select results_eq('select count(*) from grid.fornecedores', array[0::bigint], 'No-session authenticated cannot read Grid suppliers');
select results_eq('select count(*) from grid.itens_estoque', array[0::bigint], 'No-session authenticated cannot read Grid inventory');
select results_eq('select count(*) from grid.tarefas', array[0::bigint], 'No-session authenticated cannot read Grid tasks');
select results_eq('select count(*) from connect.class_weekly_patterns', array[0::bigint], 'No-session authenticated cannot read weekly patterns');
select results_eq('select count(*) from connect.lesson_schedules', array[0::bigint], 'No-session authenticated cannot read lesson schedules');

select results_eq('with affected as (delete from grid.chamados returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete Grid tickets');
select results_eq('with affected as (delete from grid.tarefas returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete Grid tasks');
select results_eq('with affected as (delete from grid.itens_estoque returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete Grid inventory');
select results_eq('with affected as (delete from grid.categorias_manutencao returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete Grid categories');
select results_eq('with affected as (delete from grid.fornecedores returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete Grid suppliers');
select results_eq('with affected as (delete from connect.class_weekly_patterns returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete weekly patterns');
select results_eq('with affected as (delete from connect.lesson_schedules returning 1) select count(*) from affected', array[0::bigint], 'No-session authenticated cannot delete lesson schedules');

reset role;
set local role anon;

select throws_ok('select count(*) from grid.chamados', '42501', 'permission denied for table chamados', 'Anon cannot read Grid tickets');
select throws_ok('select count(*) from connect.lesson_schedules', '42501', 'permission denied for table lesson_schedules', 'Anon cannot read Connect schedules');
select throws_ok('select count(*) from public.grid_users', '42501', 'permission denied for table grid_users', 'Anon cannot read backend Grid users');

reset role;
select * from finish();
rollback;
