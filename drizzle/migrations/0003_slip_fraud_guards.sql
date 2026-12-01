ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS slip_ref text, ADD COLUMN IF NOT EXISTS slip_hash text, ADD COLUMN IF NOT EXISTS slip_check jsonb;
CREATE UNIQUE INDEX IF NOT EXISTS orders_slip_ref_uniq ON public.orders (slip_ref) WHERE slip_ref IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS orders_slip_hash_uniq ON public.orders (slip_hash) WHERE slip_hash IS NOT NULL;