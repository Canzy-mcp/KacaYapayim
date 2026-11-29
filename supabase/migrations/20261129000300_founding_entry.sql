-- Founding providers (kurucu usta): a platform admin grants the entry membership free of charge.
-- The grant is the same subscriptions row a paid entry creates (plan 'pro', status 'active',
-- period end 2126-01-01), with provider 'founding', so effective_plan_id and every
-- BILLING_ENTRY_REQUIRED check pass unchanged. founding_entries is the audit/list table.
create table public.founding_entries (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  granted_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.founding_entries enable row level security;
revoke all on public.founding_entries from public, anon, authenticated;

-- Returns true when the grant was recorded, false when the business already had
-- active membership (paid, grandfathered or an earlier grant); nothing is overwritten then.
create function public.grant_founding_entry(p_admin_id uuid, p_business_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if auth.role() <> 'service_role' or not exists(select 1 from public.platform_admins where user_id = p_admin_id) then
    raise exception 'Platform admin required';
  end if;
  perform 1 from public.businesses where id = p_business_id for update;
  if not found then raise exception 'Business not found'; end if;
  if public.effective_plan_id(p_business_id) <> 'free' then return false; end if;
  insert into public.subscriptions(business_id, plan_id, status, billing_interval, provider,
    provider_subscription_id, current_period_start, current_period_end, cancel_at_period_end)
  values (p_business_id, 'pro', 'active', null, 'founding', 'founding-' || p_business_id, now(),
    timestamptz '2126-01-01 00:00:00+00', false)
  on conflict (business_id) do update set plan_id = 'pro', status = 'active', billing_interval = null,
    provider = 'founding', provider_customer_id = null, provider_subscription_id = excluded.provider_subscription_id,
    current_period_start = excluded.current_period_start, current_period_end = excluded.current_period_end,
    cancel_at_period_end = false, pending_plan_id = null;
  insert into public.founding_entries(business_id, granted_by) values (p_business_id, p_admin_id)
  on conflict (business_id) do update set granted_by = excluded.granted_by, created_at = now();
  return true;
end;
$$;
revoke all on function public.grant_founding_entry(uuid, uuid) from public, anon, authenticated;
grant execute on function public.grant_founding_entry(uuid, uuid) to service_role;
