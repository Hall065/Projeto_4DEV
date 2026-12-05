begin;

select plan(5);

select has_function(
  'safe',
  'dashboard_metrics',
  array[]::text[],
  'SAFE dashboard metrics RPC exists'
);

select is(
  (select prosecdef from pg_proc where oid = 'safe.dashboard_metrics()'::regprocedure),
  false,
  'Dashboard metrics runs as invoker so RLS remains authoritative'
);

select matches(
  (select array_to_string(proconfig, ',') from pg_proc where oid = 'safe.dashboard_metrics()'::regprocedure),
  'search_path=',
  'Dashboard metrics has an empty search_path'
);

select ok(
  not has_function_privilege('anon', 'safe.dashboard_metrics()', 'EXECUTE')
    and not exists (
      select 1
      from pg_proc procedure
      cross join lateral aclexplode(procedure.proacl) acl
      where procedure.oid = 'safe.dashboard_metrics()'::regprocedure
        and acl.grantee = 0
        and acl.privilege_type = 'EXECUTE'
    ),
  'Anon and PUBLIC cannot execute dashboard metrics'
);

select ok(
  has_function_privilege('authenticated', 'safe.dashboard_metrics()', 'EXECUTE'),
  'Authenticated callers can execute dashboard metrics through RLS'
);

select * from finish();
rollback;
