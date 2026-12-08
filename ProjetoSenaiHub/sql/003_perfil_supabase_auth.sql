begin;

do $preconditions$
begin
    if to_regclass('auth.users') is null
        or to_regclass('hub.usuarios') is null
        or to_regprocedure('hub.sync_usuario_from_auth()') is null
        or not exists (
            select 1
            from pg_catalog.pg_trigger
            where tgrelid = 'auth.users'::regclass
              and tgname = 'on_auth_user_created'
              and tgfoid = 'hub.sync_usuario_from_auth()'::regprocedure
              and not tgisinternal
        ) then
        raise exception 'A estrutura de autenticação do Senai Hub diverge da versão ensaiada.';
    end if;
end
$preconditions$;

create or replace function hub.sync_usuario_from_auth()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $function$
begin
    if new.email is null then
        return new;
    end if;

    insert into hub.usuarios (
        id, nome, email, email_institucional, tipo_usuario, status, email_verified_at
    )
    values (
        new.id,
        coalesce(
            nullif(btrim(new.raw_user_meta_data ->> 'nome'), ''),
            nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
            split_part(new.email, '@', 1)
        ),
        new.email::public.citext,
        new.email::public.citext,
        'unassigned'::hub.tipo_usuario,
        'pendente'::hub.status_usuario,
        new.email_confirmed_at
    )
    on conflict (id) do update
       set email = excluded.email,
           email_verified_at = excluded.email_verified_at
     where (hub.usuarios.email::text, hub.usuarios.email_verified_at)
           is distinct from (excluded.email::text, excluded.email_verified_at);

    return new;
end
$function$;

revoke execute on function hub.sync_usuario_from_auth() from public, anon, authenticated;

create or replace trigger on_auth_user_updated
after update of email, email_confirmed_at on auth.users
for each row execute function hub.sync_usuario_from_auth();

commit;
