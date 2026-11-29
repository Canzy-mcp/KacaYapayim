begin;
do $$
declare
  admin_id uuid := gen_random_uuid();
  member_id uuid := gen_random_uuid();
  owner_id uuid := gen_random_uuid();
  biz uuid;
begin
  insert into auth.users(id,email) values (admin_id,'founding-admin@example.test'),(member_id,'founding-member@example.test'),(owner_id,'founding-owner@example.test');
  insert into public.platform_admins(user_id) values (admin_id);
  insert into public.businesses(owner_id,name,onboarding_completed,onboarding_step) values (owner_id,'Kurucu Usta',true,4) returning id into biz;
  if public.effective_plan_id(biz) <> 'free' then raise exception 'Unpaid business must start without membership'; end if;

  perform set_config('role','authenticated',true);
  begin
    perform public.grant_founding_entry(admin_id,biz);
    raise exception 'Signed-in role can call grant_founding_entry';
  exception when insufficient_privilege then null; end;
  perform set_config('role','service_role',true);
  perform set_config('request.jwt.claims','{"role":"service_role"}',true);
  begin
    perform public.grant_founding_entry(member_id,biz);
    raise exception 'Non-admin granted a founding entry';
  exception when raise_exception then
    if sqlerrm <> 'Platform admin required' then raise; end if;
  end;
  if public.effective_plan_id(biz) <> 'free' then raise exception 'Denied grant changed membership'; end if;

  if not public.grant_founding_entry(admin_id,biz) then raise exception 'Admin grant not recorded'; end if;
  if public.effective_plan_id(biz) <> 'pro' then raise exception 'Entry check fails after grant'; end if;
  if not exists(select 1 from public.subscriptions where business_id=biz and provider='founding' and status='active' and plan_id='pro')
    or not exists(select 1 from public.founding_entries where business_id=biz and granted_by=admin_id)
  then raise exception 'Founding grant not stored'; end if;
  if public.grant_founding_entry(admin_id,biz) then raise exception 'Second grant was not idempotent'; end if;
  if (select count(*) from public.founding_entries where business_id=biz) <> 1 then raise exception 'Duplicate founding rows'; end if;
end;
$$;
rollback;
select 'PASS: founding entry grant (admin only, idempotent, membership active afterwards)' as result;
