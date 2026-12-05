-- BUG-001 / RISK-002
--
-- Contain the permissive Grid policies created by 00003 and close tables that
-- were exposed by the Data API without RLS. This migration is intentionally
-- safe to run more than once. It must be validated in staging before any
-- production rollout.

do $migration$
declare
  missing_table text;
begin
  select format('%I.%I', expected.schema_name, expected.table_name)
    into missing_table
  from (
    values
      ('grid', 'categorias_manutencao'),
      ('grid', 'chamados'),
      ('grid', 'fornecedores'),
      ('grid', 'itens_estoque'),
      ('grid', 'tarefas'),
      ('connect', 'class_weekly_patterns'),
      ('connect', 'lesson_schedules'),
      ('public', 'migrations'),
      ('public', 'grid_users'),
      ('public', 'grid_ticket_attachments'),
      ('public', 'connect_contract_attachments')
  ) as expected(schema_name, table_name)
  where to_regclass(format('%I.%I', expected.schema_name, expected.table_name)) is null
  limit 1;

  if missing_table is not null then
    raise exception
      'Fase B security migration aborted: expected table % is missing. Reconcile the schema baseline before applying.',
      missing_table;
  end if;
end
$migration$;

-- Remove only the 25 generic policies introduced by 00003. The role-aware
-- policies already present in the database remain the source of row access.
do $migration$
declare
  target_table text;
  action_name text;
  remaining_policy record;
begin
  foreach target_table in array array[
    'categorias_manutencao',
    'chamados',
    'fornecedores',
    'itens_estoque',
    'tarefas'
  ]
  loop
    execute format('alter table grid.%I enable row level security', target_table);

    foreach action_name in array array[
      'select_anon',
      'select_authenticated',
      'insert_authenticated',
      'update_authenticated',
      'delete_authenticated'
    ]
    loop
      execute format(
        'drop policy if exists %I on grid.%I',
        target_table || '_' || action_name,
        target_table
      );
    end loop;

    -- Internal Grid data is never anonymous. Restrict all remaining policies
    -- on these five tables to authenticated callers so a future table grant
    -- cannot accidentally make a PUBLIC policy reachable by anon.
    for remaining_policy in
      select policyname
      from pg_policies
      where schemaname = 'grid'
        and tablename = target_table
        and 'public'::name = any (roles)
    loop
      execute format(
        'alter policy %I on grid.%I to authenticated',
        remaining_policy.policyname,
        target_table
      );
    end loop;

    if not exists (
      select 1
      from pg_policies
      where schemaname = 'grid'
        and tablename = target_table
    ) then
      raise exception
        'Fase B security migration aborted: grid.% has no role-aware policy after generic policies were removed.',
        target_table;
    end if;

    execute format('revoke all privileges on table grid.%I from anon', target_table);
    execute format(
      'grant select, insert, update, delete on table grid.%I to authenticated',
      target_table
    );
  end loop;
end
$migration$;

-- The two Connect scheduling tables are legitimate client resources. Reading
-- requires an active Connect role; writes require a Connect administrator.
do $migration$
declare
  target_table text;
begin
  foreach target_table in array array[
    'class_weekly_patterns',
    'lesson_schedules'
  ]
  loop
    execute format('alter table connect.%I enable row level security', target_table);
    execute format('revoke all privileges on table connect.%I from anon', target_table);
    execute format('revoke all privileges on table connect.%I from authenticated', target_table);
    execute format(
      'grant select, insert, update, delete on table connect.%I to authenticated',
      target_table
    );

    execute format('drop policy if exists %I on connect.%I', 'fase_b_' || target_table || '_read', target_table);
    execute format('drop policy if exists %I on connect.%I', 'fase_b_' || target_table || '_insert', target_table);
    execute format('drop policy if exists %I on connect.%I', 'fase_b_' || target_table || '_update', target_table);
    execute format('drop policy if exists %I on connect.%I', 'fase_b_' || target_table || '_delete', target_table);

    execute format(
      'create policy %I on connect.%I for select to authenticated using (hub.can_access_connect())',
      'fase_b_' || target_table || '_read',
      target_table
    );
    execute format(
      'create policy %I on connect.%I for insert to authenticated with check (hub.is_connect_admin())',
      'fase_b_' || target_table || '_insert',
      target_table
    );
    execute format(
      'create policy %I on connect.%I for update to authenticated using (hub.is_connect_admin()) with check (hub.is_connect_admin())',
      'fase_b_' || target_table || '_update',
      target_table
    );
    execute format(
      'create policy %I on connect.%I for delete to authenticated using (hub.is_connect_admin())',
      'fase_b_' || target_table || '_delete',
      target_table
    );
  end loop;
end
$migration$;

-- These public tables belong to Laravel compatibility/migration internals and
-- have no mobile client usage. Keep service/backend access intact while
-- removing them completely from anon/authenticated Data API access.
do $migration$
declare
  target_table text;
begin
  foreach target_table in array array[
    'migrations',
    'grid_users',
    'grid_ticket_attachments',
    'connect_contract_attachments'
  ]
  loop
    execute format('alter table public.%I enable row level security', target_table);
    execute format('revoke all privileges on table public.%I from anon, authenticated', target_table);
  end loop;

  if to_regclass('public.migrations_id_seq') is not null then
    revoke all privileges on sequence public.migrations_id_seq from anon, authenticated;
  end if;
end
$migration$;

comment on table connect.class_weekly_patterns is
  'Fase B: RLS; active Connect users read, Connect administrators write.';
comment on table connect.lesson_schedules is
  'Fase B: RLS; active Connect users read, Connect administrators write.';
