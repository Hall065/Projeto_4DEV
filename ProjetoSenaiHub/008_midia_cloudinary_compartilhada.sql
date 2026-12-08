-- 008 — Mídia canônica compartilhada (Web Hub + Mobile)
-- Contrato único: Cloudinary + hub.arquivos + grid.anexos_chamado
-- Aplicar no SQL Editor do projeto nmaftnueudtwizccenrm após backup.

begin;

-- Garante colunas do contrato Mobile em hub.arquivos
alter table if exists hub.arquivos
  add column if not exists relacionamento_tipo text,
  add column if not exists relacionamento_id text;

comment on table hub.arquivos is
  'Metadados canônicos de mídia (Cloudinary). Web e Mobile leem/escrevem aqui.';

-- anexos_chamado: contrato único com arquivo_id + url
alter table if exists grid.anexos_chamado
  add column if not exists arquivo_id uuid references hub.arquivos(id) on delete set null,
  add column if not exists url text,
  add column if not exists tipo text default 'abertura';

-- fotos de perfil: foto_arquivo_id + foto_url denormalizada
alter table if exists hub.usuarios
  add column if not exists foto_arquivo_id uuid references hub.arquivos(id) on delete set null,
  add column if not exists foto_url text;

alter table if exists connect.alunos
  add column if not exists foto_arquivo_id uuid references hub.arquivos(id) on delete set null,
  add column if not exists foto_url text;

-- Backend Laravel (views/tabelas public) — colunas espelho quando existirem
do $$
begin
  if to_regclass('public.grid_ticket_attachments') is not null then
    execute 'alter table public.grid_ticket_attachments add column if not exists arquivo_id uuid';
    execute 'alter table public.grid_ticket_attachments add column if not exists public_id text';
    execute 'alter table public.grid_ticket_attachments add column if not exists public_url text';
  end if;
  if to_regclass('public.connect_contract_attachments') is not null then
    execute 'alter table public.connect_contract_attachments add column if not exists arquivo_id uuid';
    execute 'alter table public.connect_contract_attachments add column if not exists public_id text';
    execute 'alter table public.connect_contract_attachments add column if not exists public_url text';
  end if;
  if to_regclass('public.grid_inventory_items') is not null then
    execute 'alter table public.grid_inventory_items add column if not exists image_arquivo_id uuid';
    execute 'alter table public.grid_inventory_items add column if not exists image_public_id text';
  end if;
end $$;

commit;
