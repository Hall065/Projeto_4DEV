begin;

select plan(8);

select has_table('connect', 'location_consents', 'Location consent table exists');
select is(
  (select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'connect' and c.relname = 'location_consents'),
  true,
  'Location consent table has RLS'
);

select results_eq(
  $$select count(*)::bigint from information_schema.role_table_grants
    where grantee = 'anon' and table_schema = 'connect' and table_name = 'location_consents'$$,
  array[0::bigint],
  'Anon has no consent table grants'
);

select matches(
  (select qual from pg_policies where schemaname = 'connect' and tablename = 'location_consents' and policyname = 'fase_b_location_consents_read_own'),
  'user_id.*auth\\.uid',
  'Caller reads only own consent'
);

select ok(
  has_function_privilege('authenticated', 'connect.set_location_consent(boolean)', 'EXECUTE'),
  'Authenticated student can call consent RPC'
);

select ok(
  not has_function_privilege('anon', 'connect.set_location_consent(boolean)', 'EXECUTE'),
  'Anon cannot call consent RPC'
);

select ok(
  not has_function_privilege('authenticated', 'connect.purge_expired_student_locations(smallint)', 'EXECUTE'),
  'Client cannot run retention purge'
);

select matches(
  (select pg_get_functiondef('connect.set_location_consent(boolean)'::regprocedure)),
  'delete from connect\\.localizacoes_alunos',
  'Revoking consent removes stored student locations'
);

select * from finish();
rollback;
