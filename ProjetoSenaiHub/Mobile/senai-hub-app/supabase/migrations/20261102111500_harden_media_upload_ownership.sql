-- Fase B / Etapa 7
-- Remove acesso anonimo e vincula metadados de upload ao auth.uid() calculado
-- pelo servidor. Validar em staging antes de qualquer aplicacao em producao.

do $migration$
begin
  if to_regclass('hub.arquivos') is null then
    raise exception 'Fase B media migration aborted: hub.arquivos is missing.';
  end if;
  if to_regclass('grid.anexos_chamado') is null then
    raise exception 'Fase B media migration aborted: grid.anexos_chamado is missing.';
  end if;
  if to_regprocedure('hub.current_user_status()') is null then
    raise exception 'Fase B media migration aborted: hub.current_user_status() is missing.';
  end if;
end
$migration$;

alter table hub.arquivos enable row level security;
alter table grid.anexos_chamado enable row level security;

revoke all privileges on table hub.arquivos from anon;
revoke all privileges on table grid.anexos_chamado from anon;
revoke all privileges on table hub.arquivos from authenticated;
revoke all privileges on table grid.anexos_chamado from authenticated;
grant select, insert, update, delete on table hub.arquivos to authenticated;
grant select, insert, update, delete on table grid.anexos_chamado to authenticated;

do $migration$
declare
  exposed_policy record;
begin
  for exposed_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where (schemaname, tablename) in (
      ('hub', 'arquivos'),
      ('grid', 'anexos_chamado')
    )
      and roles && array['anon', 'public']::name[]
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      exposed_policy.policyname,
      exposed_policy.schemaname,
      exposed_policy.tablename
    );
  end loop;
end
$migration$;

drop policy if exists mobile_arquivos_select on hub.arquivos;
drop policy if exists mobile_arquivos_insert on hub.arquivos;
drop policy if exists mobile_arquivos_update_own on hub.arquivos;
drop policy if exists fase_b_arquivos_read on hub.arquivos;
drop policy if exists fase_b_arquivos_insert_own on hub.arquivos;
drop policy if exists fase_b_arquivos_update_own on hub.arquivos;
drop policy if exists fase_b_arquivos_delete_own on hub.arquivos;

create policy fase_b_arquivos_read
  on hub.arquivos for select
  to authenticated
  using (
    auth.uid() is not null
    and hub.current_user_status()::text in ('ativo', 'active')
  );

create policy fase_b_arquivos_insert_own
  on hub.arquivos for insert
  to authenticated
  with check (
    enviado_por = auth.uid()
    and hub.current_user_status()::text in ('ativo', 'active')
  );

create policy fase_b_arquivos_update_own
  on hub.arquivos for update
  to authenticated
  using (
    enviado_por = auth.uid()
    and hub.current_user_status()::text in ('ativo', 'active')
  )
  with check (
    enviado_por = auth.uid()
    and hub.current_user_status()::text in ('ativo', 'active')
  );

create policy fase_b_arquivos_delete_own
  on hub.arquivos for delete
  to authenticated
  using (
    enviado_por = auth.uid()
    and hub.current_user_status()::text in ('ativo', 'active')
  );

drop policy if exists mobile_anexos_chamado_select on grid.anexos_chamado;
drop policy if exists mobile_anexos_chamado_insert on grid.anexos_chamado;
drop policy if exists mobile_anexos_chamado_update on grid.anexos_chamado;
drop policy if exists mobile_anexos_chamado_delete on grid.anexos_chamado;
drop policy if exists fase_b_anexos_chamado_read on grid.anexos_chamado;
drop policy if exists fase_b_anexos_chamado_insert_own on grid.anexos_chamado;
drop policy if exists fase_b_anexos_chamado_update_own on grid.anexos_chamado;
drop policy if exists fase_b_anexos_chamado_delete_own on grid.anexos_chamado;

create policy fase_b_anexos_chamado_read
  on grid.anexos_chamado for select
  to authenticated
  using (
    auth.uid() is not null
    and hub.current_user_status()::text in ('ativo', 'active')
  );

create policy fase_b_anexos_chamado_insert_own
  on grid.anexos_chamado for insert
  to authenticated
  with check (
    hub.current_user_status()::text in ('ativo', 'active')
    and exists (
      select 1
      from hub.arquivos arquivo
      where arquivo.id = arquivo_id
        and arquivo.enviado_por = auth.uid()
    )
  );

create policy fase_b_anexos_chamado_update_own
  on grid.anexos_chamado for update
  to authenticated
  using (
    exists (
      select 1
      from hub.arquivos arquivo
      where arquivo.id = arquivo_id
        and arquivo.enviado_por = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from hub.arquivos arquivo
      where arquivo.id = arquivo_id
        and arquivo.enviado_por = auth.uid()
    )
  );

create policy fase_b_anexos_chamado_delete_own
  on grid.anexos_chamado for delete
  to authenticated
  using (
    exists (
      select 1
      from hub.arquivos arquivo
      where arquivo.id = arquivo_id
        and arquivo.enviado_por = auth.uid()
    )
  );

comment on table hub.arquivos is
  'Metadados de midia. Ownership deriva exclusivamente do auth.uid() retornado pelo assinador.';
