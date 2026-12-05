-- BUG-003 / RISK-009 / BUG-012
-- Minimal, non-PII audit trail for privileged identity administration.

do $migration$
begin
  if to_regclass('hub.usuarios') is null then
    raise exception
      'Fase B identity audit migration aborted: hub.usuarios is missing. Reconcile the schema baseline first.';
  end if;
end
$migration$;

create table if not exists hub.admin_identity_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  target_id uuid,
  action text not null check (action in ('create', 'update_profile', 'update_password', 'delete', 'role_change')),
  target_role text,
  outcome text not null check (outcome in ('success', 'denied', 'failed')),
  reason_code text,
  created_at timestamptz not null default now()
);

alter table hub.admin_identity_audit enable row level security;
revoke all privileges on table hub.admin_identity_audit from public, anon, authenticated;
grant select, insert on table hub.admin_identity_audit to service_role;

create index if not exists admin_identity_audit_actor_created_idx
  on hub.admin_identity_audit (actor_id, created_at desc);
create index if not exists admin_identity_audit_target_created_idx
  on hub.admin_identity_audit (target_id, created_at desc);

create or replace function hub.audit_usuario_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.tipo_usuario is distinct from new.tipo_usuario and auth.uid() is not null then
    insert into hub.admin_identity_audit (
      actor_id,
      target_id,
      action,
      target_role,
      outcome
    ) values (
      auth.uid(),
      new.id,
      'role_change',
      new.tipo_usuario::text,
      'success'
    );
  end if;
  return new;
end
$function$;

revoke all on function hub.audit_usuario_role_change() from public, anon, authenticated;
grant execute on function hub.audit_usuario_role_change() to service_role;

drop trigger if exists audit_usuario_role_change on hub.usuarios;
create trigger audit_usuario_role_change
  after update of tipo_usuario on hub.usuarios
  for each row
  execute function hub.audit_usuario_role_change();

comment on table hub.admin_identity_audit is
  'Fase B: privileged identity actions without passwords, tokens, email, CPF, or request payloads.';
