-- Run this in Supabase Dashboard → SQL Editor.
-- This app uses only the public anon/publishable key. RLS protects every row.
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null check (char_length(category) between 1 and 60),
  amount numeric(12, 2) not null check (amount > 0),
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists expenses_user_spent_on_idx on public.expenses (user_id, spent_on desc);
alter table public.expenses enable row level security;

drop policy if exists "Users can read their own expenses" on public.expenses;
create policy "Users can read their own expenses" on public.expenses
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own expenses" on public.expenses;
create policy "Users can add their own expenses" on public.expenses
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own expenses" on public.expenses;
create policy "Users can update their own expenses" on public.expenses
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own expenses" on public.expenses;
create policy "Users can delete their own expenses" on public.expenses
  for delete to authenticated using ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.expenses to authenticated;
revoke all on public.expenses from anon;
