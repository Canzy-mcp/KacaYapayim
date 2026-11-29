-- Job request photos: the customer attaches up to 5 sanitized photos to a request.
-- Files live in the private business-assets bucket under <customer id>/request/<uuid>.webp, so the existing
-- folder-per-user storage policies already limit upload and delete to the owner. Nobody else reads the bucket directly:
-- providers see a photo only through /api/talep-foto/[id], which asks public.market_request_photo_path whether the
-- caller may see the request (the same rule as market_read('detail')) before the server downloads the file.
create table private.market_request_photos (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references private.market_requests on delete cascade,
  storage_path text not null unique,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create index market_request_photos_request on private.market_request_photos(request_id, position, created_at);
alter table private.market_request_photos enable row level security;
revoke all on private.market_request_photos from public, anon, authenticated;

-- Same visibility rule as market_read('detail'): the customer, or a provider that is targeted, selected, has an offer,
-- or matches an open public request.
create function private.market_request_visible(p_request uuid, p_uid uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare
  req private.market_requests;
  provider private.market_providers;
begin
  if p_uid is null then return false; end if;
  select * into req from private.market_requests where id=p_request;
  if req.id is null then return false; end if;
  if req.customer_id=p_uid then return true; end if;
  select p.* into provider from private.market_providers p join public.businesses b on b.id=p.business_id
    where b.owner_id=p_uid and b.onboarding_completed;
  return coalesce(provider.id is not null and (
    req.target_id=provider.id or req.winner_id=provider.id
    or exists(select 1 from private.market_offers o where o.request_id=req.id and o.provider_id=provider.id)
    or (req.state='open' and not req.is_direct and private.market_match(provider,req))
  ),false);
end;
$$;

-- Owner: register an already uploaded (sanitized) photo. Max 5 per request, not on closed requests.
create function public.market_request_photo_add(p_request uuid, p_path text) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  req private.market_requests;
  result uuid;
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  select * into req from private.market_requests where id=p_request and customer_id=uid for update;
  if req.id is null then raise exception 'MARKET_ACCESS'; end if;
  if p_path is null or p_path !~ ('^'||uid::text||'/request/[0-9a-f-]{36}\.webp$') then raise exception 'MARKET_INVALID'; end if;
  if not exists(select 1 from storage.objects where bucket_id='business-assets' and name=p_path) then raise exception 'MARKET_INVALID'; end if;
  if req.state in ('completed','cancelled') or (select count(*) from private.market_request_photos where request_id=req.id)>=5
    then raise exception 'MARKET_STALE'; end if;
  insert into private.market_request_photos(request_id,storage_path,position)
    values(req.id,p_path,coalesce((select max(position)+1 from private.market_request_photos where request_id=req.id),0))
    returning id into result;
  return result;
end;
$$;

-- Owner: delete a photo row. Returns the storage path so the caller can remove the object.
create function public.market_request_photo_remove(p_id uuid) returns text
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  path text;
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  delete from private.market_request_photos f using private.market_requests r
    where f.id=p_id and r.id=f.request_id and r.customer_id=uid
    returning f.storage_path into path;
  return path;
end;
$$;

-- Photo ids of a request, empty unless the caller may see the request.
create function public.market_request_photos(p_request uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  if not private.market_request_visible(p_request,uid) then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(f.id order by f.position,f.created_at) from private.market_request_photos f where f.request_id=p_request),'[]'::jsonb);
end;
$$;

-- Photo route: storage path of one photo, null unless the caller may see its request.
create function public.market_request_photo_path(p_id uuid) returns text
language plpgsql stable security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception using errcode='42501',message='MARKET_AUTH'; end if;
  perform private.require_mfa();
  return (select f.storage_path from private.market_request_photos f
    where f.id=p_id and private.market_request_visible(f.request_id,uid));
end;
$$;

revoke all on function private.market_request_visible(uuid,uuid), public.market_request_photo_add(uuid,text),
  public.market_request_photo_remove(uuid), public.market_request_photos(uuid), public.market_request_photo_path(uuid)
  from public, anon, authenticated;
grant execute on function public.market_request_photo_add(uuid,text), public.market_request_photo_remove(uuid),
  public.market_request_photos(uuid), public.market_request_photo_path(uuid) to authenticated;
