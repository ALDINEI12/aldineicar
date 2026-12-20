-- Limite diário de perguntas à IA (usado pela função leilao-ia).
-- Rode uma vez em: Supabase > SQL Editor.

create table if not exists public.ia_uso (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  criado_em  timestamptz not null default now()
);

create index if not exists ia_uso_user_dia_idx on public.ia_uso (user_id, criado_em desc);

alter table public.ia_uso enable row level security;

-- cada usuário só enxerga e cria os próprios registros
drop policy if exists "ia_uso: ler os proprios" on public.ia_uso;
create policy "ia_uso: ler os proprios" on public.ia_uso
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "ia_uso: criar os proprios" on public.ia_uso;
create policy "ia_uso: criar os proprios" on public.ia_uso
  for insert to authenticated with check (user_id = auth.uid());

-- (opcional) limpeza de registros com mais de 30 dias, se quiser agendar com pg_cron:
-- delete from public.ia_uso where criado_em < now() - interval '30 days';
