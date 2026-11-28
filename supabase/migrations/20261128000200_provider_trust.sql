-- Usta trust features: portfolio photos, admin-only verification, working hours, price band, median response time.
-- Not applied to any live database. Photos live in the existing private business-assets bucket and are served only
-- through /api/usta/foto/[id], which asks public.market_portfolio_public (service_role only) whether the profile is live.

alter table private.market_providers
  add column hours text check (hours is null or char_length(hours) <= 120),
  add column price_min numeric(12,2) check (price_min is null or price_min > 0),
  add column price_max numeric(12,2) check (price_max is null or price_max > 0),
  add constraint market_providers_price_band check (price_max is null or (price_min is not null and price_max >= price_min));

-- Needed for the response-time median. Existing offers stay null (excluded) because updated_at moves on every edit.
alter table private.market_offers add column created_at timestamptz;
alter table private.market_offers alter column created_at set default now();

-- Verification lives apart from the profile row: the owner-facing profile view returns to_jsonb(provider)
-- and the profile upsert can never touch it.
create table private.market_provider_verifications (
  provider_id uuid primary key references private.market_providers on delete cascade,
  verified_at timestamptz not null default now(),
  verified_by uuid references public.profiles on delete set null
);

-- Verification covers identity: a new name or city needs a fresh admin review.
create function private.market_unverify_on_identity_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.display_name is distinct from old.display_name or new.city is distinct from old.city then
    delete from private.market_provider_verifications where provider_id=new.id;
  end if;
  return new;
end;
$$;
revoke all on function private.market_unverify_on_identity_change() from public,anon,authenticated;
create trigger market_providers_unverify after update of display_name,city on private.market_providers
  for each row execute function private.market_unverify_on_identity_change();

create table private.market_portfolio (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references private.market_providers on delete cascade,
  storage_path text not null unique,
  caption text check (caption is null or char_length(caption) <= 120),
  pair_tag text check (pair_tag in ('before','after')),
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index market_portfolio_provider on private.market_portfolio(provider_id, position, created_at);

alter table private.market_provider_verifications enable row level security;
alter table private.market_portfolio enable row level security;
revoke all on private.market_provider_verifications, private.market_portfolio from public, anon, authenticated;

-- Directory/profile payload with the trust fields. Replaces the definition from 20261118192838_service_marketplace.sql.
create or replace function private.market_directory(p_filters jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
  with matches as (
    select p.id,p.display_name,p.bio,p.city,p.districts,p.categories,p.updated_at,
      (select round(avg(r.rating),1) from private.market_reviews r where r.provider_id=p.id and not r.hidden) as rating,
      (select count(*) from private.market_reviews r where r.provider_id=p.id and not r.hidden) as review_count,
      exists(select 1 from private.market_provider_verifications v where v.provider_id=p.id) as verified,
      p.hours,p.price_min,p.price_max,
      -- Profile mode only (id filter): list mode returns null to keep the directory cheap. Median minutes from request creation to the provider's first offer or message, last 90 days, at least 3 samples.
      -- Unanswered direct calls count as samples without a time: shown only if at least half were answered.
      case when nullif(p_filters->>'id','') is null then null else (select case when count(s.secs)>=3 and count(s.secs)*2>=count(*) then round((percentile_cont(0.5) within group (order by s.secs))/60)::integer end
        from (
          select extract(epoch from least(
            (select min(o.created_at) from private.market_offers o where o.request_id=q.id and o.provider_id=p.id),
            (select min(m.created_at) from private.market_messages m where m.request_id=q.id and m.provider_id=p.id and m.sender='provider')
          ) - q.created_at) as secs
          from (
            select q1.id,q1.created_at from private.market_requests q1 where q1.target_id=p.id and q1.created_at>now()-interval '90 days'
            union
            select q2.id,q2.created_at from private.market_offers o2 join private.market_requests q2 on q2.id=o2.request_id
              where o2.provider_id=p.id and q2.created_at>now()-interval '90 days'
          ) q
        ) s where s.secs is null or s.secs>=0) end as response_minutes,
      case when nullif(p_filters->>'id','') is null then null else (
        select jsonb_agg(jsonb_build_object('id',f.id,'caption',f.caption,'tag',f.pair_tag) order by f.position,f.created_at)
        from private.market_portfolio f where f.provider_id=p.id) end as portfolio
    from private.market_providers p
    where p.published and not p.suspended
      and (nullif(p_filters->>'id','') is null or p.id::text=lower(p_filters->>'id'))
      and (nullif(p_filters->>'city','') is null or private.market_place(p.city)=private.market_place(p_filters->>'city'))
      and (nullif(p_filters->>'category','') is null or (p_filters->>'category')=any(p.categories))
      and (nullif(p_filters->>'district','') is null or cardinality(p.districts)=0 or exists(
        select 1 from unnest(p.districts) d where private.market_place(d)=private.market_place(p_filters->>'district')
      ))
      and (nullif(p_filters->>'q','') is null or strpos(private.market_place(p.display_name),private.market_place(left(p_filters->>'q',100)))>0)
    order by rating desc nulls last,review_count desc,p.updated_at desc,p.id
    limit 21 offset (case when p_filters->>'page' ~ '^[0-9]{1,3}$'
      then least(2000,greatest(0,(p_filters->>'page')::int-1)*20) else 0 end)
  )
  select jsonb_build_object(
    'categories',(select jsonb_agg(to_jsonb(c) order by c.name) from private.market_categories c),
    'providers',coalesce((select jsonb_agg(to_jsonb(m)-'updated_at' order by rating desc nulls last,review_count desc,updated_at desc,id) from matches m),'[]'::jsonb),
    'reviews',coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
      select r.rating,r.body,r.created_at from private.market_reviews r
      join matches m on m.id=r.provider_id where not r.hidden and nullif(p_filters->>'id','') is not null
      order by r.created_at desc limit 30
    ) x),'[]'::jsonb)
  );
$$;
revoke all on function private.market_directory(jsonb) from public,anon,authenticated;

-- Owner: working hours and price band. Blank values clear the field.
create function public.market_set_trust(p_hours text, p_price_min numeric, p_price_max numeric) returns void
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  hours_value text := nullif(btrim(coalesce(p_hours,'')),'');
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  if hours_value is not null and char_length(hours_value)>120 then raise exception 'MARKET_INVALID'; end if;
  if p_price_min is not null and (p_price_min<=0 or p_price_min>=10000000000) then raise exception 'MARKET_INVALID'; end if;
  if p_price_max is not null and (p_price_min is null or p_price_max<p_price_min or p_price_max>=10000000000)
    then raise exception 'MARKET_INVALID'; end if;
  update private.market_providers p set hours=hours_value,price_min=p_price_min,price_max=p_price_max,updated_at=now()
    where p.business_id=(select b.id from public.businesses b where b.owner_id=uid and b.onboarding_completed);
  if not found then raise exception 'MARKET_ACCESS'; end if;
end;
$$;

-- Owner: register an already uploaded (sanitized) photo. Max 8 per provider.
create function public.market_portfolio_add(p_path text, p_caption text, p_tag text) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  provider uuid;
  caption_value text := nullif(btrim(coalesce(p_caption,'')),'');
  result uuid;
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  select p.id into provider from private.market_providers p join public.businesses b on b.id=p.business_id
    where b.owner_id=uid and b.onboarding_completed for update of p;
  if provider is null then raise exception 'MARKET_ACCESS'; end if;
  if p_path is null or p_path !~ ('^'||uid::text||'/portfolio/[0-9a-f-]{36}\.webp$')
    or (caption_value is not null and char_length(caption_value)>120)
    or (p_tag is not null and p_tag not in ('before','after')) then raise exception 'MARKET_INVALID'; end if;
  if not exists(select 1 from storage.objects where bucket_id='business-assets' and name=p_path) then raise exception 'MARKET_INVALID'; end if;
  if (select count(*) from private.market_portfolio where provider_id=provider)>=8 then raise exception 'MARKET_STALE'; end if;
  insert into private.market_portfolio(provider_id,storage_path,caption,pair_tag,position)
    values(provider,p_path,caption_value,p_tag,coalesce((select max(position)+1 from private.market_portfolio where provider_id=provider),0))
    returning id into result;
  return result;
end;
$$;

-- Owner: delete a photo row. Returns the storage path so the caller can remove the object.
create function public.market_portfolio_remove(p_id uuid) returns text
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  path text;
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  delete from private.market_portfolio f using private.market_providers p, public.businesses b
    where f.id=p_id and p.id=f.provider_id and b.id=p.business_id and b.owner_id=uid
    returning f.storage_path into path;
  return path;
end;
$$;

-- Owner: own photos for the editor (also visible while the profile is a draft).
create function public.market_portfolio_mine() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  return coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'caption',f.caption,'tag',f.pair_tag) order by f.position,f.created_at)
    from private.market_portfolio f join private.market_providers p on p.id=f.provider_id
    join public.businesses b on b.id=p.business_id where b.owner_id=uid),'[]'::jsonb);
end;
$$;

-- Photo route, signed-in owner: storage path of own photo regardless of publish state.
create function public.market_portfolio_own(p_id uuid) returns text
language sql stable security definer set search_path='' as $$
  select f.storage_path from private.market_portfolio f join private.market_providers p on p.id=f.provider_id
    join public.businesses b on b.id=p.business_id where f.id=p_id and b.owner_id=auth.uid();
$$;

-- Photo route (service_role only): storage path while the profile is published and not suspended, else null.
create function public.market_portfolio_public(p_id uuid) returns text
language sql stable security definer set search_path='' as $$
  select f.storage_path from private.market_portfolio f join private.market_providers p on p.id=f.provider_id
  where f.id=p_id and p.published and not p.suspended;
$$;

-- Platform admin (MFA aal2): set or clear the verified badge.
create function public.market_set_verified(p_provider uuid, p_verified boolean) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select 1 from public.platform_admins where user_id=uid)
    then raise exception 'MARKET_ACCESS'; end if;
  if not exists(select 1 from private.market_providers where id=p_provider) then raise exception 'MARKET_UNAVAILABLE'; end if;
  if coalesce(p_verified,false) then
    insert into private.market_provider_verifications(provider_id,verified_by) values(p_provider,uid)
      on conflict(provider_id) do nothing;
  else delete from private.market_provider_verifications where provider_id=p_provider;
  end if;
end;
$$;

-- Platform admin: provider list for the verification section of /admin/talepler.
create function public.market_admin_providers(p_q text default '', p_page integer default 1) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select 1 from public.platform_admins where user_id=uid)
    then raise exception 'MARKET_ACCESS'; end if;
  return coalesce((select jsonb_agg(to_jsonb(x)) from (
    select p.id,p.display_name,p.city,p.published,p.suspended,v.verified_at
    from private.market_providers p left join private.market_provider_verifications v on v.provider_id=p.id
    where p.published and (nullif(btrim(p_q),'') is null
      or strpos(private.market_place(p.display_name),private.market_place(left(btrim(p_q),100)))>0)
    order by p.display_name,p.id
    limit 21 offset greatest(0,least(coalesce(p_page,1),101)-1)*20
  ) x),'[]'::jsonb);
end;
$$;

revoke all on function public.market_set_trust(text,numeric,numeric), public.market_portfolio_add(text,text,text),
  public.market_portfolio_remove(uuid), public.market_portfolio_mine(), public.market_portfolio_public(uuid), public.market_portfolio_own(uuid),
  public.market_set_verified(uuid,boolean), public.market_admin_providers(text,integer) from public, anon, authenticated;
grant execute on function public.market_set_trust(text,numeric,numeric), public.market_portfolio_add(text,text,text),
  public.market_portfolio_remove(uuid), public.market_portfolio_mine(), public.market_portfolio_own(uuid),
  public.market_set_verified(uuid,boolean), public.market_admin_providers(text,integer) to authenticated;
grant execute on function public.market_portfolio_public(uuid) to service_role;
