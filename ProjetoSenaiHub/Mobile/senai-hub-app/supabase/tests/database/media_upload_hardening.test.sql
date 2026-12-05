begin;

select plan(10);

select results_eq(
  $$
    select count(*)::bigint
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where (n.nspname, c.relname) in (('hub', 'arquivos'), ('grid', 'anexos_chamado'))
      and c.relrowsecurity
  $$,
  array[2::bigint],
  'RLS is enabled on both media tables'
);

select results_eq(
  $$
    select count(*)::bigint
    from information_schema.role_table_grants
    where grantee = 'anon'
      and (table_schema, table_name) in (('hub', 'arquivos'), ('grid', 'anexos_chamado'))
  $$,
  array[0::bigint],
  'Anon has no media table grants'
);

select results_eq(
  $$
    select count(*)::bigint
    from pg_policies
    where (schemaname, tablename) in (('hub', 'arquivos'), ('grid', 'anexos_chamado'))
      and roles && array['anon', 'public']::name[]
  $$,
  array[0::bigint],
  'No media policy is reachable by anon or PUBLIC'
);

select results_eq(
  $$
    select count(*)::bigint
    from pg_policies
    where (schemaname, tablename) in (('hub', 'arquivos'), ('grid', 'anexos_chamado'))
      and policyname like 'fase_b_%'
  $$,
  array[8::bigint],
  'All eight role-scoped media policies exist'
);

select results_eq(
  $$
    select count(*)::bigint
    from pg_policies
    where (schemaname, tablename) in (('hub', 'arquivos'), ('grid', 'anexos_chamado'))
      and (coalesce(qual, '') ~ '^\\s*true\\s*$' or coalesce(with_check, '') ~ '^\\s*true\\s*$')
  $$,
  array[0::bigint],
  'No media policy uses an unconditional true expression'
);

select matches(
  (select with_check from pg_policies where schemaname = 'hub' and tablename = 'arquivos' and policyname = 'fase_b_arquivos_insert_own'),
  'enviado_por.*auth\\.uid',
  'Arquivo inserts derive ownership from auth.uid()'
);

select matches(
  (select with_check from pg_policies where schemaname = 'hub' and tablename = 'arquivos' and policyname = 'fase_b_arquivos_insert_own'),
  'current_user_status',
  'Arquivo inserts require an active profile'
);

select matches(
  (select with_check from pg_policies where schemaname = 'grid' and tablename = 'anexos_chamado' and policyname = 'fase_b_anexos_chamado_insert_own'),
  'hub\\.arquivos',
  'Attachment inserts validate the referenced arquivo'
);

select matches(
  (select with_check from pg_policies where schemaname = 'grid' and tablename = 'anexos_chamado' and policyname = 'fase_b_anexos_chamado_insert_own'),
  'enviado_por.*auth\\.uid',
  'Attachment inserts require ownership of the referenced arquivo'
);

select results_eq(
  $$
    select count(*)::bigint
    from information_schema.role_table_grants
    where grantee = 'authenticated'
      and privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'DELETE')
      and (table_schema, table_name) in (('hub', 'arquivos'), ('grid', 'anexos_chamado'))
  $$,
  array[8::bigint],
  'Authenticated receives only the four required DML grants per media table'
);

select * from finish();
rollback;
