-- RiseCosmeticos Supabase RLS Policies
-- Execute no SQL Editor do Supabase apos criar as tabelas.
-- Garante que a chave publica (anon) do PostgREST nao tenha acesso indevido.

-- 1. Ativar RLS em todas as tabelas do schema public
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public."user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.session ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.account ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.order_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.invoices ENABLE ROW LEVEL SECURITY;

-- 2. Catalogo publico: somente leitura (SELECT) para anon/authenticated
DROP POLICY IF EXISTS "public_read_brands" ON public.brands;
CREATE POLICY "public_read_brands"
  ON public.brands FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_categories" ON public.categories;
CREATE POLICY "public_read_categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public_read_product" ON public.product;
CREATE POLICY "public_read_product"
  ON public.product FOR SELECT
  TO anon, authenticated
  USING (true);

-- 3. Tabelas sensiveis (user, session, account, verification, orders, order_items, invoices):
-- Sem policies para anon/authenticated -> bloqueio total via PostgREST.
-- O backend Next.js acessa exclusivamente via DATABASE_URL server-side (role postgres/service).
