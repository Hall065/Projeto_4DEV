begin;

set local search_path = pg_catalog, public;

-- Remove políticas permissivas antigas que ignoram o perfil, autor e responsável.
drop policy if exists chamados_select_anon on grid.chamados;
drop policy if exists chamados_select_authenticated on grid.chamados;
drop policy if exists chamados_insert_authenticated on grid.chamados;
drop policy if exists chamados_update_authenticated on grid.chamados;
drop policy if exists chamados_delete_authenticated on grid.chamados;
drop policy if exists tarefas_select_anon on grid.tarefas;
drop policy if exists tarefas_select_authenticated on grid.tarefas;
drop policy if exists tarefas_insert_authenticated on grid.tarefas;
drop policy if exists tarefas_update_authenticated on grid.tarefas;
drop policy if exists tarefas_delete_authenticated on grid.tarefas;

revoke all privileges on grid.chamados, grid.tarefas, public.grid_tickets, public.grid_tasks from public, anon;

-- A lista é derivada dos IDs do catálogo de salas versionado nos dois clientes.
create or replace function grid.grid_room_id_from_text(p_room text)
returns varchar(32)
language sql
immutable
strict
set search_path = pg_catalog
as $function$
    select case when p_room = any (array[
        'A-0-11', 'A-0-12', 'A-0-13', 'A-0-14', 'A-0-15', 'A-0-16', 'A-0-17', 'A-0-18',
        'A-0-19', 'A-0-20', 'A-0-21', 'A-0-22', 'A-0-23', 'A-0-24', 'A-0-25', 'A-0-26',
        'A-0-27', 'A-0-28', 'A-0-29', 'A-0-30', 'A-0-31', 'A-0-32', 'A-0-33', 'A-0-34',
        'A-0-35', 'A-0-36', 'A-0-37', 'A-0-38', 'A-0-39', 'A-0-40', 'A-2-11', 'A-2-12',
        'A-2-13', 'A-2-15', 'A-2-16', 'A-2-17', 'A-2-18', 'A-2-19', 'A-2-20', 'A-2-21',
        'A-2-22', 'A-2-23', 'A-2-24', 'A-2-25', 'A-2-26', 'A-2-27', 'A-2-29', 'A-2-30',
        'A-2-31', 'A-2-32', 'A-2-33', 'B-0-11', 'B-0-12', 'B-0-13', 'B-0-14', 'B-0-15',
        'B-0-16', 'B-0-17', 'B-0-18', 'B-0-19', 'B-0-20', 'B-0-21', 'B-0-23', 'B-0-24',
        'B-0-25', 'B-0-26', 'B-0-27', 'B-0-28', 'C-0-11', 'C-0-12', 'C-0-13', 'C-0-14',
        'C-0-15', 'C-0-16', 'C-0-17', 'C-0-18', 'C-0-19', 'C-0-21', 'C-0-22', 'C-0-23',
        'C-0-24', 'C-0-25', 'C-0-26', 'C-0-27', 'C-0-28', 'C-0-30', 'C-0-31', 'C-2-11',
        'C-2-12', 'C-2-13', 'C-2-14', 'C-2-15', 'C-2-16', 'C-2-17', 'C-2-18', 'C-2-19',
        'C-2-20', 'C-2-21', 'C-2-23', 'C-2-24', 'C-2-25', 'C-2-26', 'C-2-27', 'C-2-28',
        'C-2-29', 'C-2-30', 'C-2-31', 'C-2-32', 'C-2-33', 'D-0-11', 'D-0-12', 'D-0-13',
        'D-0-14', 'D-0-15', 'D-0-16', 'D-0-18', 'D-0-19', 'D-0-20', 'D-0-22', 'D-0-23',
        'D-0-24', 'D-0-25', 'D-0-26', 'D-0-27', 'D-0-28', 'D-0-29', 'D-0-30', 'D-0-31',
        'D-0-32', 'D-0-34', 'D-0-35', 'D-0-36', 'D-0-37', 'D-0-38', 'D-0-39', 'D-0-40',
        'D-0-42', 'D-0-43', 'D-0-44', 'D-0-45', 'D-0-46', 'D-0-47', 'D-0-48', 'D-0-49',
        'D-0-50', 'D-2-11', 'D-2-12', 'D-2-13', 'D-2-14', 'D-2-15', 'D-2-16', 'D-2-17',
        'D-2-18', 'D-2-19', 'D-2-20', 'D-2-22', 'D-2-23', 'D-2-24', 'D-2-25', 'D-2-28'
    ]::text[]) then p_room::varchar(32) end;
$function$;

revoke execute on function grid.grid_room_id_from_text(text) from public, anon, authenticated;

create or replace function grid.sync_campus_room_from_legacy()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $function$
declare
    recognized_room varchar(32) := grid.grid_room_id_from_text(new.sala_texto);
begin
    if tg_op = 'INSERT' then
        new.campus_room_id := coalesce(new.campus_room_id, recognized_room);
    elsif new.campus_room_id is not distinct from old.campus_room_id
        and new.sala_texto is distinct from old.sala_texto
        and (recognized_room is not null or new.sala_texto is null) then
        new.campus_room_id := recognized_room;
    end if;
    return new;
end
$function$;

revoke execute on function grid.sync_campus_room_from_legacy() from public, anon, authenticated;


-- As tabelas canônicas do Grid guardam a mesma identificação de sala dos dois clientes.

alter table grid.chamados add column if not exists campus_room_id varchar(32);

create or replace trigger chamados_sync_campus_room_from_legacy
before insert or update of sala_texto, campus_room_id on grid.chamados
for each row execute function grid.sync_campus_room_from_legacy();

update grid.chamados set campus_room_id = grid.grid_room_id_from_text(sala_texto)
where campus_room_id is null and grid.grid_room_id_from_text(sala_texto) is not null;

create or replace view public.grid_tickets with (security_invoker = true) as
SELECT id,
    codigo AS code,
    solicitante_nome AS requester,
    titulo AS title,
    resumo AS summary,
    sala_texto AS room,
    bloco_texto AS block,
    (prioridade)::text AS priority,
    senai_hub_ticket_status((status)::text) AS status,
    responsavel_nome AS assignee,
    COALESCE(data_abertura, criado_em) AS opened_at,
    iniciado_em AS started_at,
    concluido_em AS completed_at,
    resumo_resolucao AS resolution_summary,
    descricao_corrigida AS fixed_description,
    consideracoes AS considerations,
    avaliacao_nota AS evaluation_rating,
    avaliacao_observacao AS evaluation_notes,
    avaliado_por AS evaluated_by,
    avaliado_em AS evaluated_at,
    aprovado_por AS approved_by,
    aprovado_em AS approved_at,
    observacoes_aprovacao AS approval_notes,
    created_at,
    updated_at,
    solicitante_id AS requester_user_id,
    responsavel_id AS assignee_user_id,
    campus_room_id
   FROM grid.chamados;

CREATE OR REPLACE FUNCTION public.grid_tickets_compat_iud()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
declare
  v_id uuid;
begin
  if tg_op = 'DELETE' then
    delete from grid.chamados where id = old.id;
    return old;
  end if;

  if tg_op = 'INSERT' then
    insert into grid.chamados (
      id, codigo, solicitante_id, aberto_por, solicitante_nome, titulo, descricao, resumo, sala_texto, bloco_texto, campus_room_id,
      prioridade, status, responsavel_id, responsavel_nome, data_abertura, iniciado_em, concluido_em,
      resumo_resolucao, descricao_corrigida, consideracoes, avaliacao_nota, avaliacao_observacao,
      avaliado_por, avaliado_em, aprovado_por, aprovado_em, observacoes_aprovacao, created_at, updated_at
    )
    values (
      coalesce(new.id, gen_random_uuid()),
      coalesce(new.code, hub.generate_code('CH')), new.requester_user_id, new.requester_user_id, new.requester,
      new.title, coalesce(new.summary, ''), new.summary, new.room, new.block, new.campus_room_id,
      coalesce(new.priority, 'media')::grid.prioridade_chamado, coalesce(new.status, 'aberto')::grid.status_chamado,
      new.assignee_user_id, new.assignee, coalesce(new.opened_at, now()), new.started_at, new.completed_at,
      new.resolution_summary, new.fixed_description, new.considerations, new.evaluation_rating,
      new.evaluation_notes, new.evaluated_by, new.evaluated_at, new.approved_by, new.approved_at,
      new.approval_notes, coalesce(new.created_at, now()), coalesce(new.updated_at, now())
    )
    returning id into v_id;
  else
    update grid.chamados
       set codigo = new.code,
           solicitante_id = new.requester_user_id,
           aberto_por = new.requester_user_id,
           solicitante_nome = new.requester,
           titulo = new.title,
           descricao = coalesce(new.summary, ''),
           resumo = new.summary,
           sala_texto = new.room,
           bloco_texto = new.block,
           campus_room_id = new.campus_room_id,
           prioridade = coalesce(new.priority, 'media')::grid.prioridade_chamado,
           status = coalesce(new.status, 'aberto')::grid.status_chamado,
           responsavel_id = new.assignee_user_id,
           responsavel_nome = new.assignee,
           data_abertura = new.opened_at,
           iniciado_em = new.started_at,
           concluido_em = new.completed_at,
           resumo_resolucao = new.resolution_summary,
           descricao_corrigida = new.fixed_description,
           consideracoes = new.considerations,
           avaliacao_nota = new.evaluation_rating,
           avaliacao_observacao = new.evaluation_notes,
           avaliado_por = new.evaluated_by,
           avaliado_em = new.evaluated_at,
           aprovado_por = new.approved_by,
           aprovado_em = new.approved_at,
           observacoes_aprovacao = new.approval_notes,
           updated_at = now(),
           atualizado_em = now()
     where id = old.id
     returning id into v_id;
  end if;

  new.id := v_id;
  return new;
end;
$function$;

alter table grid.tarefas add column if not exists campus_room_id varchar(32);

create or replace trigger tarefas_sync_campus_room_from_legacy
before insert or update of sala_texto, campus_room_id on grid.tarefas
for each row execute function grid.sync_campus_room_from_legacy();

update grid.tarefas set campus_room_id = grid.grid_room_id_from_text(sala_texto)
where campus_room_id is null and grid.grid_room_id_from_text(sala_texto) is not null;

create or replace view public.grid_tasks with (security_invoker = true) as
SELECT id,
    chamado_id AS grid_ticket_id,
    codigo AS code,
    aberto_por AS opened_by,
    titulo AS title,
    descricao AS description,
    sala_texto AS room,
    bloco_texto AS block,
    aberto_em AS opened_at,
    COALESCE(responsavel_nome, (responsavel_id)::text) AS assignee,
    items,
    inventory_items,
    (prioridade)::text AS priority,
    coluna AS "column",
    status_label,
    concluido_em AS completed_at,
    created_at,
    updated_at,
    aberto_por_id AS opened_by_user_id,
    responsavel_id AS assignee_user_id,
    campus_room_id
   FROM grid.tarefas;

CREATE OR REPLACE FUNCTION public.grid_tasks_compat_iud()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
declare
  v_id uuid;
begin
  if tg_op = 'DELETE' then
    delete from grid.tarefas where id = old.id;
    return old;
  end if;

  if tg_op = 'INSERT' then
    insert into grid.tarefas (
      id, chamado_id, codigo, aberto_por, aberto_por_id, titulo, descricao, sala_texto, bloco_texto, campus_room_id, aberto_em,
      responsavel_id, responsavel_nome, items, inventory_items, prioridade, coluna, status, status_label,
      concluido_em, created_at, updated_at
    )
    values (
      coalesce(new.id, gen_random_uuid()),
      new.grid_ticket_id, coalesce(new.code, hub.generate_code('TK')), new.opened_by, new.opened_by_user_id,
      new.title, new.description, new.room, new.block, new.campus_room_id, coalesce(new.opened_at, now()), new.assignee_user_id,
      new.assignee, new.items, new.inventory_items, coalesce(new.priority, 'media')::grid.prioridade_chamado,
      coalesce(new.column, 'a_fazer'), coalesce(new.column, 'a_fazer')::grid.status_tarefa,
      new.status_label, new.completed_at, coalesce(new.created_at, now()), coalesce(new.updated_at, now())
    )
    returning id into v_id;
  else
    update grid.tarefas
       set chamado_id = new.grid_ticket_id,
           codigo = new.code,
           aberto_por = new.opened_by,
           aberto_por_id = new.opened_by_user_id,
           titulo = new.title,
           descricao = new.description,
           sala_texto = new.room,
           bloco_texto = new.block,
           campus_room_id = new.campus_room_id,
           aberto_em = new.opened_at,
           responsavel_id = new.assignee_user_id,
           responsavel_nome = new.assignee,
           items = new.items,
           inventory_items = new.inventory_items,
           prioridade = coalesce(new.priority, 'media')::grid.prioridade_chamado,
           coluna = coalesce(new.column, 'a_fazer'),
           status = coalesce(new.column, 'a_fazer')::grid.status_tarefa,
           status_label = new.status_label,
           concluido_em = new.completed_at,
           updated_at = now(),
           atualizado_em = now()
     where id = old.id
     returning id into v_id;
  end if;

  new.id := v_id;
  return new;
end;
$function$;

notify pgrst, 'reload schema';

commit;
