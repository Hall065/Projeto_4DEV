-- Fase B / Etapa 9 — consentimento e retencao de geolocalizacao.
-- Nao executar em producao sem staging, revisao LGPD e autorizacao explicita.

do $migration$
begin
  if to_regclass('connect.localizacoes_alunos') is null then
    raise exception 'Location consent migration aborted: connect.localizacoes_alunos is missing.';
  end if;
  if to_regclass('connect.alunos') is null then
    raise exception 'Location consent migration aborted: connect.alunos is missing.';
  end if;
end
$migration$;

create table if not exists connect.location_consents (
  user_id uuid primary key references hub.usuarios(id) on delete cascade,
  enabled boolean not null default false,
  retention_days smallint not null default 30 check (retention_days between 1 and 30),
  granted_at timestamptz,
  revoked_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table connect.location_consents enable row level security;
revoke all privileges on table connect.location_consents from anon;
revoke all privileges on table connect.location_consents from authenticated;
grant select on table connect.location_consents to authenticated;

drop policy if exists fase_b_location_consents_read_own on connect.location_consents;
create policy fase_b_location_consents_read_own
  on connect.location_consents for select
  to authenticated
  using (user_id = auth.uid());

create or replace function connect.set_location_consent(p_enabled boolean)
returns connect.location_consents
language plpgsql
security definer
set search_path = ''
as $function$
declare
  result connect.location_consents;
  aluno_id uuid;
begin
  if auth.uid() is null
    or hub.current_user_status()::text not in ('ativo', 'active')
    or hub.current_user_role()::text not in ('aluno', 'connect_aluno') then
    raise exception 'Sem permissao.' using errcode = '42501';
  end if;

  select aluno.id
    into aluno_id
  from connect.alunos aluno
  where aluno.usuario_id = auth.uid()
  limit 1;
  if aluno_id is null then
    raise exception 'Aluno nao encontrado.' using errcode = 'P0002';
  end if;

  insert into connect.location_consents (
    user_id, enabled, granted_at, revoked_at, updated_at
  ) values (
    auth.uid(),
    p_enabled,
    case when p_enabled then now() else null end,
    case when p_enabled then null else now() end,
    now()
  )
  on conflict (user_id) do update set
    enabled = excluded.enabled,
    granted_at = case
      when excluded.enabled then coalesce(connect.location_consents.granted_at, now())
      else connect.location_consents.granted_at
    end,
    revoked_at = case when excluded.enabled then null else now() end,
    updated_at = now()
  returning * into result;

  if not p_enabled then
    delete from connect.localizacoes_alunos localizacao
    where localizacao.aluno_id = aluno_id;
  end if;

  return result;
end
$function$;

create or replace function connect.purge_expired_student_locations(p_retention_days smallint default 30)
returns bigint
language plpgsql
security definer
set search_path = ''
as $function$
declare
  deleted_count bigint;
begin
  if p_retention_days < 1 or p_retention_days > 30 then
    raise exception 'Retencao deve estar entre 1 e 30 dias.' using errcode = '22023';
  end if;

  delete from connect.localizacoes_alunos localizacao
  using connect.alunos aluno
  left join connect.location_consents consent on consent.user_id = aluno.usuario_id
  where localizacao.aluno_id = aluno.id
    and (
      coalesce(consent.enabled, false) = false
      or coalesce(localizacao.atualizado_em, localizacao.data_hora, now())
        < now() - make_interval(days => least(p_retention_days, coalesce(consent.retention_days, p_retention_days)))
    );
  get diagnostics deleted_count = row_count;
  return deleted_count;
end
$function$;

revoke all privileges on function connect.set_location_consent(boolean) from public, anon;
revoke all privileges on function connect.purge_expired_student_locations(smallint) from public, anon, authenticated;
grant execute on function connect.set_location_consent(boolean) to authenticated, service_role;
grant execute on function connect.purge_expired_student_locations(smallint) to service_role;

comment on function connect.purge_expired_student_locations(smallint) is
  'Executar diariamente via job backend/service_role apos validacao em staging; retencao maxima de 30 dias.';
