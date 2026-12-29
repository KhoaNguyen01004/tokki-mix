-- Bản sao cấu trúc đang chạy trên Supabase (dự án tokki-mix)
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null default 'Bạn mới' check (char_length(name) between 1 and 40),
  prefs jsonb not null default '{}' check (jsonb_typeof(prefs) = 'object' and pg_column_size(prefs) < 4000),
  state jsonb not null default '{}' check (jsonb_typeof(state) = 'object' and pg_column_size(state) < 60000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.mixes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  box jsonb not null check (jsonb_typeof(box) = 'array' and pg_column_size(box) < 4000),
  spice smallint not null check (spice between 0 and 4), created_at timestamptz not null default now()
);
create index mixes_user_time on public.mixes (user_id, created_at desc);
alter table public.profiles enable row level security;
alter table public.mixes enable row level security;
create policy "own profile" on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own mixes" on public.mixes for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.profiles, public.mixes from anon;
grant select, insert, update, delete on public.profiles, public.mixes to authenticated;
create function public.delete_me() returns void language sql security definer set search_path = '' as $$ delete from auth.users where id = (select auth.uid()); $$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
