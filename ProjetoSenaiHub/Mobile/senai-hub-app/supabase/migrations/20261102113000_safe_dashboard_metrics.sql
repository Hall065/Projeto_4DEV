-- Fase B / Etapa 9 — BUG-014
-- Metricas exatas sobre todas as autorizacoes visiveis pela RLS, sem o corte
-- cliente de 100 registros. Validar em staging antes de aplicar em producao.

do $migration$
begin
  if to_regclass('safe.autorizacoes') is null then
    raise exception 'Fase B SAFE metrics migration aborted: safe.autorizacoes is missing.';
  end if;
end
$migration$;

create or replace function safe.dashboard_metrics()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $function$
  with visible as materialized (
    select autorizacao.*
    from safe.autorizacoes autorizacao
  ),
  recent as (
    select autorizacao.*
    from visible autorizacao
    order by autorizacao.created_at desc
    limit 8
  )
  select jsonb_build_object(
    'total', count(*)::bigint,
    'aguardandoProfessor', count(*) filter (where visible.status::text = 'aguardando_professor')::bigint,
    'liberadoPortaria', count(*) filter (where visible.status::text = 'liberado_portaria')::bigint,
    'finalizadosHoje', count(*) filter (
      where visible.status::text = 'finalizado'
        and visible.finalizada_em >= date_trunc('day', now())
    )::bigint,
    'negados', count(*) filter (where visible.status::text = 'negado')::bigint,
    'recentes', coalesce(
      (select jsonb_agg(to_jsonb(recent) order by recent.created_at desc) from recent),
      '[]'::jsonb
    )
  )
  from visible;
$function$;

revoke all privileges on function safe.dashboard_metrics() from public, anon;
grant execute on function safe.dashboard_metrics() to authenticated, service_role;

comment on function safe.dashboard_metrics() is
  'SECURITY INVOKER: metricas exatas sobre o conjunto filtrado pelas policies RLS do caller.';
