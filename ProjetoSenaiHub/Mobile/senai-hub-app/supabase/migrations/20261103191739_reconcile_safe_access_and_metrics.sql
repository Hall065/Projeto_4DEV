-- SAFE reconciliation. Apply only after exposing schema `safe` in Supabase Data API.
-- The remote database contains SAFE objects outside migration history; this migration
-- is deliberately additive/replacing and must run in staging before production.

do $preflight$
begin
  if to_regclass('safe.autorizacoes') is null
    or to_regclass('safe.logs_autorizacao') is null
    or to_regclass('hub.usuarios') is null
    or to_regclass('hub.aplicacoes') is null
    or to_regclass('hub.usuario_aplicacoes') is null then
    raise exception 'SAFE reconciliation requires the existing SAFE and HUB schema.';
  end if;
end
$preflight$;

create or replace function safe.has_safe_role(p_roles text[])
returns boolean
language sql
stable
security definer
set search_path = hub, auth, pg_temp
as $function$
  select exists (
    select 1
    from hub.usuarios usuario
    join hub.usuario_aplicacoes usuario_aplicacao
      on usuario_aplicacao.usuario_id = usuario.id
      and usuario_aplicacao.ativo
    join hub.aplicacoes aplicacao
      on aplicacao.id = usuario_aplicacao.aplicacao_id
      and aplicacao.codigo = 'senai_safe'
      and aplicacao.ativo
      and aplicacao.is_active
    where usuario.id = (select auth.uid())
      and usuario.status::text = 'ativo'
      and usuario.tipo_usuario::text = any (p_roles)
  );
$function$;

create or replace function safe.is_aqv()
returns boolean
language sql
stable
set search_path = safe, pg_temp
as $function$
  select safe.has_safe_role(array['admin', 'direcao', 'safe_aqv']);
$function$;

create or replace function safe.is_professor()
returns boolean
language sql
stable
set search_path = safe, pg_temp
as $function$
  select safe.has_safe_role(array['professor', 'connect_professor', 'safe_professor']);
$function$;

create or replace function safe.is_portaria()
returns boolean
language sql
stable
set search_path = safe, pg_temp
as $function$
  select safe.has_safe_role(array['safe_portaria']);
$function$;

create or replace function safe.professor_responsavel_por_aluno(p_aluno_id uuid)
returns boolean
language sql
stable
security definer
set search_path = safe, connect, hub, pg_temp
as $function$
  select safe.is_professor() and exists (
    select 1
    from connect.alunos aluno
    join connect.professor_turmas professor_turma
      on professor_turma.turma_id = aluno.turma_id
      and professor_turma.ativo
    join connect.professores professor on professor.id = professor_turma.professor_id
    where aluno.id = p_aluno_id
      and professor.usuario_id = (select auth.uid())
  );
$function$;

create or replace function safe.criar_autorizacao(
  p_aluno_id uuid,
  p_tipo safe.tipo_autorizacao,
  p_motivo text,
  p_agendada_em timestamptz,
  p_quantidade_faltas smallint default null,
  p_observacoes text default null
)
returns safe.autorizacoes
language plpgsql
security definer
set search_path = safe, connect, hub, pg_temp
as $function$
declare
  v_aluno record;
  v_result safe.autorizacoes;
begin
  if not safe.is_aqv() then
    raise exception 'Sem permissao.' using errcode = '42501';
  end if;

  select aluno.id, aluno.nome, turma.nome as turma_nome
    into v_aluno
  from connect.alunos aluno
  left join connect.turmas turma on turma.id = aluno.turma_id
  where aluno.id = p_aluno_id;

  if not found then
    raise exception 'Aluno nao encontrado.' using errcode = 'P0002';
  end if;

  insert into safe.autorizacoes (
    protocolo, aluno_id, aluno_nome, turma_nome, tipo, motivo, quantidade_faltas,
    agendada_em, observacoes, status, solicitada_por
  ) values (
    'SAF' || to_char(now(), 'YYYY') || '-' || lpad(nextval('safe.protocolo_sequence')::text, 5, '0'),
    v_aluno.id, v_aluno.nome, coalesce(v_aluno.turma_nome, 'Sem turma'), p_tipo,
    trim(p_motivo), p_quantidade_faltas, p_agendada_em, nullif(trim(p_observacoes), ''),
    'aguardando_professor', (select auth.uid())
  ) returning * into v_result;

  insert into safe.logs_autorizacao (autorizacao_id, acao, usuario_id)
  values (v_result.id, 'Solicitacao criada pela AQV', (select auth.uid()));

  return v_result;
end;
$function$;

create or replace function safe.decidir_professor(p_id uuid, p_aprovar boolean)
returns safe.autorizacoes
language plpgsql
security definer
set search_path = safe, connect, hub, pg_temp
as $function$
declare
  v_autorizacao safe.autorizacoes;
begin
  select * into v_autorizacao
  from safe.autorizacoes
  where id = p_id
  for update;

  if not found then
    raise exception 'Autorizacao nao encontrada.' using errcode = 'P0002';
  end if;

  if v_autorizacao.status <> 'aguardando_professor'
    or not safe.professor_responsavel_por_aluno(v_autorizacao.aluno_id) then
    raise exception 'Sem permissao ou estado invalido.' using errcode = '42501';
  end if;

  update safe.autorizacoes
  set status = case
        when not p_aprovar then 'negado'::safe.status_autorizacao
        when v_autorizacao.tipo = 'entrada' then 'finalizado'::safe.status_autorizacao
        else 'liberado_portaria'::safe.status_autorizacao
      end,
      aprovada_por_professor = (select auth.uid()),
      aprovada_professor_em = now(),
      finalizada_em = case when p_aprovar and v_autorizacao.tipo = 'entrada' then now() else null end
  where id = p_id
  returning * into v_autorizacao;

  insert into safe.logs_autorizacao (autorizacao_id, acao, usuario_id)
  values (
    v_autorizacao.id,
    case when p_aprovar then 'Professor aprovou solicitacao' else 'Professor negou solicitacao' end,
    (select auth.uid())
  );

  return v_autorizacao;
end;
$function$;

create or replace function safe.decidir_portaria(p_id uuid, p_aprovar boolean)
returns safe.autorizacoes
language plpgsql
security definer
set search_path = safe, hub, pg_temp
as $function$
declare
  v_autorizacao safe.autorizacoes;
begin
  if not safe.is_portaria() then
    raise exception 'Sem permissao.' using errcode = '42501';
  end if;

  select * into v_autorizacao
  from safe.autorizacoes
  where id = p_id
  for update;

  if not found then
    raise exception 'Autorizacao nao encontrada.' using errcode = 'P0002';
  end if;

  if v_autorizacao.status <> 'liberado_portaria' or v_autorizacao.tipo <> 'saida' then
    raise exception 'Estado invalido.' using errcode = '22023';
  end if;

  update safe.autorizacoes
  set status = case when p_aprovar then 'finalizado'::safe.status_autorizacao else 'negado'::safe.status_autorizacao end,
      aprovada_por_portaria = (select auth.uid()),
      confirmada_portaria_em = now(),
      finalizada_em = case when p_aprovar then now() else null end
  where id = p_id
  returning * into v_autorizacao;

  insert into safe.logs_autorizacao (autorizacao_id, acao, usuario_id)
  values (
    v_autorizacao.id,
    case when p_aprovar then 'Portaria validou saida' else 'Portaria recusou saida' end,
    (select auth.uid())
  );

  return v_autorizacao;
end;
$function$;

create or replace function safe.dashboard_metrics()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  with visible as materialized (
    select autorizacao.* from safe.autorizacoes autorizacao
  ), recent as (
    select autorizacao.* from visible autorizacao order by autorizacao.created_at desc limit 8
  )
  select jsonb_build_object(
    'total', count(*)::bigint,
    'aguardandoProfessor', count(*) filter (where visible.status::text = 'aguardando_professor')::bigint,
    'liberadoPortaria', count(*) filter (where visible.status::text = 'liberado_portaria')::bigint,
    'finalizadosHoje', count(*) filter (
      where visible.status::text = 'finalizado' and visible.finalizada_em >= date_trunc('day', now())
    )::bigint,
    'negados', count(*) filter (where visible.status::text = 'negado')::bigint,
    'recentes', coalesce((select jsonb_agg(to_jsonb(recent) order by recent.created_at desc) from recent), '[]'::jsonb)
  ) from visible;
$function$;

revoke all on safe.autorizacoes, safe.logs_autorizacao from public, anon, authenticated;
grant select on safe.autorizacoes, safe.logs_autorizacao to authenticated;
revoke all on sequence safe.protocolo_sequence from public, anon, authenticated;

revoke all on function safe.has_safe_role(text[]) from public, anon;
revoke all on function safe.is_aqv() from public, anon;
revoke all on function safe.is_professor() from public, anon;
revoke all on function safe.is_portaria() from public, anon;
revoke all on function safe.professor_responsavel_por_aluno(uuid) from public, anon;
revoke all on function safe.criar_autorizacao(uuid, safe.tipo_autorizacao, text, timestamptz, smallint, text) from public, anon;
revoke all on function safe.decidir_professor(uuid, boolean) from public, anon;
revoke all on function safe.decidir_portaria(uuid, boolean) from public, anon;
revoke all on function safe.dashboard_metrics() from public, anon;

grant execute on function safe.has_safe_role(text[]) to authenticated;
grant execute on function safe.is_aqv() to authenticated;
grant execute on function safe.is_professor() to authenticated;
grant execute on function safe.is_portaria() to authenticated;
grant execute on function safe.professor_responsavel_por_aluno(uuid) to authenticated;
grant execute on function safe.criar_autorizacao(uuid, safe.tipo_autorizacao, text, timestamptz, smallint, text) to authenticated;
grant execute on function safe.decidir_professor(uuid, boolean) to authenticated;
grant execute on function safe.decidir_portaria(uuid, boolean) to authenticated;
grant execute on function safe.dashboard_metrics() to authenticated;
