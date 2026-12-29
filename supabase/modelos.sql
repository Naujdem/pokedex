-- «Mis modelos» de Biotaxo dex (v8.6). Ejecutar una vez en Supabase → SQL Editor.
-- Solo crea una tabla nueva; no toca las fichas.
create table if not exists public.modelos (
  id uuid primary key,
  uid uuid not null default auth.uid() references auth.users(id) on delete cascade,
  datos jsonb not null,
  actualizado timestamptz not null default now()
);
alter table public.modelos enable row level security;
drop policy if exists "modelos propios" on public.modelos;
create policy "modelos propios" on public.modelos for all to authenticated
  using (uid = auth.uid()) with check (uid = auth.uid());
grant select, insert, update, delete on public.modelos to authenticated;
