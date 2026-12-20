-- DIAGNÓSTICO de segurança (só leitura, não altera nada).
-- Rode no Supabase > SQL Editor e olhe o resultado de cada bloco.

-- 1) Tabelas do schema public: rowsecurity = false significa SEM RLS (qualquer pessoa
--    com a chave publicável consegue ler/gravar, conforme os privilégios do Postgres).
select tablename, rowsecurity as rls_ligado
from pg_tables where schemaname = 'public'
order by rowsecurity, tablename;

-- 2) Todas as políticas existentes
select tablename, policyname, cmd, roles, qual as using_, with_check
from pg_policies where schemaname = 'public'
order by tablename, cmd;

-- 3) Políticas "abertas" (condição sempre verdadeira) — normalmente é o que NÃO se quer
--    em tabelas com dados de clientes (user_data, produtos_loja...).
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and (trim(qual) = 'true' or trim(with_check) = 'true');

-- 4) Buckets do Storage e se são públicos (o app usa o bucket "orcamentos" com link público)
select id, name, public from storage.buckets order by name;

-- 5) Políticas do Storage (quem pode listar/gravar/apagar arquivos)
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
order by policyname;

-- Como ler o resultado:
--  * user_data / produtos_loja com RLS ligado e políticas do tipo  user_id = auth.uid()  = ok.
--  * Se a vitrine pública (cliente sem login) lê dados da oficina, isso deve passar pelas
--    Edge Functions (vitrine-publica, vitrine-agendar), NÃO por SELECT direto na tabela.
--  * Bucket público: qualquer pessoa com o link abre o arquivo. Confira que NÃO existe
--    política de listagem para "anon" no bucket.
