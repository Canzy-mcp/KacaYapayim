-- The notification cron secret lives only in Vault (generated in the database, never typed).
-- /api/notifications/dispatch asks this service_role-only function whether a bearer token matches it.
create or replace function public.verify_cron_secret(p_token text) returns boolean
language sql stable security definer set search_path='' as $$
  select coalesce((select s.decrypted_secret = p_token from vault.decrypted_secrets s where s.name = 'notify_cron_secret' limit 1), false);
$$;
revoke all on function public.verify_cron_secret(text) from public, anon, authenticated;
grant execute on function public.verify_cron_secret(text) to service_role;
