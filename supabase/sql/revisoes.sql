-- Aba Revisões. Rode UMA vez em Supabase > SQL Editor.
create table if not exists public.revisoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  placa text not null,
  carro text,
  cliente text,
  telefone text,
  servico text not null,
  data date not null,
  km integer,
  prox_km integer,
  prox_data date,
  created_at timestamptz not null default now()
);
create index if not exists revisoes_dono on public.revisoes (user_id, data desc);

alter table public.revisoes enable row level security;

drop policy if exists "revisoes: so o dono" on public.revisoes;
create policy "revisoes: so o dono" on public.revisoes
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.revisoes from anon;
grant select, insert, update, delete on public.revisoes to authenticated;
