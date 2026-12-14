create table if not exists public.ember_route_saves (
  user_id uuid not null references auth.users (id) on delete cascade,
  slot smallint not null check (slot between 1 and 3),
  data jsonb not null check (pg_column_size(data) <= 524288),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, slot)
);

alter table public.ember_route_saves enable row level security;

revoke all on table public.ember_route_saves from anon;
grant select, insert, update, delete on table public.ember_route_saves to authenticated;

drop policy if exists "ember_route_select_own" on public.ember_route_saves;
create policy "ember_route_select_own"
on public.ember_route_saves for select to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "ember_route_insert_own" on public.ember_route_saves;
create policy "ember_route_insert_own"
on public.ember_route_saves for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "ember_route_update_own" on public.ember_route_saves;
create policy "ember_route_update_own"
on public.ember_route_saves for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "ember_route_delete_own" on public.ember_route_saves;
create policy "ember_route_delete_own"
on public.ember_route_saves for delete to authenticated
using ((select auth.uid()) = user_id);
