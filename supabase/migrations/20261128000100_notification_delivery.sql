-- Out-of-app delivery (e-mail via Resend, push via Expo) for marketplace notices.
-- private.market_notices stays the source of truth; delivery state lives beside it
-- so the RPCs that insert notices do not change.

alter table private.market_notices
  add column emailed_at timestamptz,
  add column pushed_at timestamptz,
  add column delivery_attempts smallint not null default 0,
  add column delivery_claimed_at timestamptz;
-- Notices that already exist are history; never mail them retroactively.
update private.market_notices set emailed_at=now(),pushed_at=now();
create index market_notices_undelivered on private.market_notices(created_at)
  where emailed_at is null or pushed_at is null;

create table private.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[^\]]{10,200}\]$'),
  user_id uuid not null references public.profiles on delete cascade,
  platform text not null check (platform in ('ios','android')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user on private.push_tokens(user_id);
alter table private.push_tokens enable row level security;
revoke all on private.push_tokens from public,anon,authenticated;

-- Channel opt-outs. A missing row means every channel is on.
create table public.notification_channels (
  user_id uuid primary key references public.profiles on delete cascade,
  email_enabled boolean not null default true,
  push_enabled boolean not null default true
);
alter table public.notification_channels enable row level security;
revoke all on public.notification_channels from public,anon;
grant select,insert,update on public.notification_channels to authenticated;
create policy notification_channels_own on public.notification_channels for all to authenticated
  using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create function public.register_push_token(p_token text,p_platform text) returns void
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists(select 1 from public.profiles where id=uid) then
    raise exception using errcode='42501',message='MARKET_AUTH';
  end if;
  if p_token is null or p_token !~ '^Expo(nent)?PushToken\[[^\]]{10,200}\]$' or p_platform not in ('ios','android')
    then raise exception 'MARKET_INVALID'; end if;
  insert into private.push_tokens(token,user_id,platform) values(p_token,uid,p_platform)
    on conflict(token) do update set user_id=excluded.user_id,platform=excluded.platform,updated_at=now();
  -- Keep the ten most recent devices per account.
  delete from private.push_tokens where user_id=uid and token in (
    select token from private.push_tokens where user_id=uid order by updated_at desc offset 10);
end;
$$;

create function public.unregister_push_token(p_token text) returns void
language sql security definer set search_path='' as $$
  delete from private.push_tokens where token=p_token and user_id=auth.uid();
$$;

revoke all on function public.register_push_token(text,text),public.unregister_push_token(text) from public,anon;
grant execute on function public.register_push_token(text,text),public.unregister_push_token(text) to authenticated;

-- Claims undelivered notices for the configured channels. A claim is held for
-- five minutes; a notice is tried at most five times and only for two days.
create function public.claim_notice_deliveries(p_events text[],p_email boolean,p_push boolean,p_limit integer default 25)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
  -- Events with no copy, and match notices for requests that are no longer open, are never sent.
  update private.market_notices set emailed_at=now(),pushed_at=now()
    where (emailed_at is null or pushed_at is null) and (not event=any(p_events) or (event='match' and exists(
      select 1 from private.market_requests r where r.id=market_notices.request_id and r.state<>'open')));
  with picked as (
    select n.id from private.market_notices n
    where n.created_at>now()-interval '2 days' and n.delivery_attempts<5
      and ((p_email and n.emailed_at is null) or (p_push and n.pushed_at is null))
      and (n.delivery_claimed_at is null or n.delivery_claimed_at<now()-interval '5 minutes')
    order by n.created_at limit greatest(1,least(coalesce(p_limit,25),50))
    for update skip locked
  ), claimed as (
    update private.market_notices n set delivery_claimed_at=now(),delivery_attempts=n.delivery_attempts+1
    from picked where n.id=picked.id returning n.*
  ), rows as (
    select c.id,c.event,c.request_id,r.title,u.email::text as email,
      coalesce(ch.email_enabled,true) as email_on,coalesce(ch.push_enabled,true) as push_on,
      c.emailed_at is null as need_email,c.pushed_at is null as need_push,
      coalesce((select jsonb_agg(t.token) from private.push_tokens t where t.user_id=c.user_id),'[]'::jsonb) as tokens
    from claimed c
    join private.market_requests r on r.id=c.request_id
    join auth.users u on u.id=c.user_id
    left join public.notification_channels ch on ch.user_id=c.user_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'event',event,'request_id',request_id,'title',title,
    'email',case when p_email and need_email and email_on then email end,
    'tokens',case when p_push and need_push and push_on then tokens else '[]'::jsonb end,
    'finish_email',p_email and (not (need_email and email_on) or email is null),
    'finish_push',p_push and (not (need_push and push_on) or jsonb_array_length(tokens)=0)
  )),'[]'::jsonb) into result from rows;
  return result;
end;
$$;

-- Records what was delivered and drops tokens Expo reported as dead.
create function public.finish_notice_deliveries(p_email uuid[],p_push uuid[],p_dead_tokens text[]) returns void
language plpgsql security definer set search_path='' as $$
begin
  update private.market_notices set emailed_at=now(),delivery_claimed_at=null where id=any(coalesce(p_email,'{}'));
  update private.market_notices set pushed_at=now(),delivery_claimed_at=null where id=any(coalesce(p_push,'{}'));
  delete from private.push_tokens where token=any(coalesce(p_dead_tokens,'{}'));
end;
$$;

revoke all on function public.claim_notice_deliveries(text[],boolean,boolean,integer),
  public.finish_notice_deliveries(uuid[],uuid[],text[]) from public,anon,authenticated;
grant execute on function public.claim_notice_deliveries(text[],boolean,boolean,integer),
  public.finish_notice_deliveries(uuid[],uuid[],text[]) to service_role;

-- Matching requests: when a public (non-direct) request is created, notify up to 25
-- published providers who serve its category and place. Patches the live definition
-- (as the entry-fee migration does) so earlier patches are kept.
do $$
declare
  source text := pg_get_functiondef('private.market_write(text,jsonb)'::regprocedure);
  updated text;
  lit text := 'values(recipient,id_arg,''direct'');';
begin
  updated := replace(source, lit, lit || ' end if; if provider_arg is null and (select count(distinct n.request_id) from private.market_notices n'
    || ' join private.market_requests q on q.id=n.request_id where n.event=''match'' and q.customer_id=uid'
    || ' and n.created_at>now()-interval ''24 hours'')<3 then'
    || ' insert into private.market_notices(user_id,request_id,event)'
    || ' select private.market_owner(m.id),id_arg,''match'' from private.market_providers m'
    || ' where m.published and not m.suspended and (p->>''category'')=any(m.categories)'
    || ' and private.market_place(m.city)=private.market_place(place_city)'
    || ' and (cardinality(m.districts)=0 or exists(select 1 from unnest(m.districts) d where private.market_place(d)=private.market_place(place_district)))'
    || ' and private.market_owner(m.id) is not null and private.market_owner(m.id)<>uid'
    || ' order by m.updated_at desc limit 25;');
  if updated = source then raise exception 'Market create notice anchor changed'; end if;
  execute updated;
end;
$$;
