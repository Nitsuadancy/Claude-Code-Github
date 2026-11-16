-- Tidying from Supabase's security advisor (first run on the live project).
--
-- Pin the schema these helpers look things up in, so nothing on a caller's
-- search path can stand in for Manna's tables or functions.
alter function public.public_name(text) set search_path = public;
alter function public.add_fee_credit(timestamptz) set search_path = public;
alter function public.kitchen_open_at(public.restaurants, timestamptz) set search_path = public;
alter function public.bake_day_window(public.restaurants, timestamptz) set search_path = public;
alter function public.storage_order_id(text) set search_path = public;

-- The sign-up trigger runs on its own; nobody needs to call it directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
