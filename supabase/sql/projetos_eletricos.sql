-- Aba Projeto. Cole TODO este conteúdo no SQL Editor do Supabase e clique em Run.
create table if not exists public.projetos_eletricos (
  id text not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text,
  dados jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (id)
);
alter table public.projetos_eletricos enable row level security;
drop policy if exists "projetos: so o dono" on public.projetos_eletricos;
create policy "projetos: so o dono" on public.projetos_eletricos
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.projetos_eletricos from anon;
grant select, insert, update, delete on public.projetos_eletricos to authenticated;
notify pgrst, 'reload schema';
