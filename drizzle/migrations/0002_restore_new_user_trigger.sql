DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
INSERT INTO public.profiles (id, email, display_name, avatar_url)
SELECT u.id, u.email, coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(coalesce(u.email,''),'@',1)), u.raw_user_meta_data->>'avatar_url' FROM auth.users u ON CONFLICT (id) DO NOTHING;
WITH created AS (INSERT INTO public.wallets (user_id, balance) SELECT id, 20 FROM auth.users ON CONFLICT (user_id) DO NOTHING RETURNING user_id)
INSERT INTO public.credit_ledger(user_id, delta, kind, description) SELECT user_id,20,'bonus','ของขวัญต้อนรับสมาชิกใหม่' FROM created;