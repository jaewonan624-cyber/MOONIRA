-- Supabase SQL Editor에서 실행하세요.
-- Supabase Auth가 회원가입/로그인을 관리합니다.
create table if not exists public.readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic text not null check (topic in ('연애','재회','금전','직장','인간관계','종합운')),
  question text not null,
  spread text not null,
  cards jsonb not null default '[]'::jsonb,
  reading text not null,
  created_at timestamptz not null default now()
);
alter table public.readings enable row level security;
create policy "Users can view their own readings" on public.readings
  for select using (auth.uid() = user_id);
create policy "Users can insert their own readings" on public.readings
  for insert with check (auth.uid() = user_id);
create policy "Users can delete their own readings" on public.readings
  for delete using (auth.uid() = user_id);
