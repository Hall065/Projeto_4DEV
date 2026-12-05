begin;

select plan(9);

select has_function('safe', 'has_safe_role', array['text[]'], 'SAFE access helper exists');
select is(
  (select prosecdef from pg_proc where oid = 'safe.has_safe_role(text[])'::regprocedure),
  true,
  'SAFE access helper can safely read HUB entitlements'
);
select is(
  (select prosecdef from pg_proc where oid = 'safe.dashboard_metrics()'::regprocedure),
  false,
  'Dashboard preserves caller RLS'
);
select ok(
  not has_sequence_privilege('authenticated', 'safe.protocolo_sequence', 'USAGE'),
  'Authenticated cannot consume protocol sequence directly'
);
select ok(
  has_table_privilege('authenticated', 'safe.autorizacoes', 'SELECT')
  and not has_table_privilege('authenticated', 'safe.autorizacoes', 'INSERT, UPDATE, DELETE'),
  'Authenticated has read-only SAFE table access'
);
select ok(not has_function_privilege('anon', 'safe.criar_autorizacao(uuid, safe.tipo_autorizacao, text, timestamptz, smallint, text)', 'EXECUTE'), 'Anon cannot create');
select ok(not has_function_privilege('anon', 'safe.decidir_professor(uuid, boolean)', 'EXECUTE'), 'Anon cannot decide as professor');
select ok(not has_function_privilege('anon', 'safe.decidir_portaria(uuid, boolean)', 'EXECUTE'), 'Anon cannot decide as portaria');
select ok(has_function_privilege('authenticated', 'safe.dashboard_metrics()', 'EXECUTE'), 'Authenticated can load dashboard through RLS');

select * from finish();
rollback;
