-- Aggregate-only location index for public landing pages (/usta-bul/sehir/...) and the sitemap.
-- Returns city / district / category counts for published, non-suspended providers; no provider ids or contact data.
-- A district row counts providers that list the district plus providers with no district list (they serve the whole city),
-- matching how market_directory filters by district.
create function private.market_directory_locations() returns jsonb
language sql stable security definer set search_path='' as $$
  with p as (
    select private.market_place(city) as ck, city, districts, categories
    from private.market_providers where published and not suspended
  ),
  city_rows as (
    select ck, min(city) as city, null::text as district, c as category, count(*) as providers
    from p, unnest(p.categories) c group by ck, c
  ),
  dist as (
    select p.ck, private.market_place(d) as dk, min(d) as district
    from p, unnest(p.districts) d group by p.ck, private.market_place(d)
  ),
  district_rows as (
    select dist.ck, (select min(city) from p x where x.ck=dist.ck) as city, dist.district, c as category, count(*) as providers
    from dist join p on p.ck=dist.ck and (cardinality(p.districts)=0 or exists(
      select 1 from unnest(p.districts) x where private.market_place(x)=dist.dk
    )), unnest(p.categories) c
    group by dist.ck, dist.dk, dist.district, c
  ),
  city_totals as (
    select ck, min(city) as city, count(*) as providers from p group by ck
  )
  select jsonb_build_object(
    'cities',coalesce((select jsonb_agg(jsonb_build_object('city',city,'providers',providers) order by providers desc,city) from city_totals),'[]'::jsonb),
    'rows',coalesce((select jsonb_agg(to_jsonb(r) order by r.providers desc,r.city,r.district nulls first,r.category)
      from (select city,district,category,providers from city_rows union all select city,district,category,providers from district_rows) r),'[]'::jsonb),
    'categories',coalesce((select jsonb_agg(to_jsonb(c) order by c.name) from private.market_categories c
      where c.slug in (select category from city_rows)),'[]'::jsonb)
  );
$$;

create function public.market_directory_locations() returns jsonb
language sql stable security definer set search_path='' as $$ select private.market_directory_locations(); $$;
revoke all on function private.market_directory_locations(),public.market_directory_locations() from public,anon,authenticated;
grant execute on function public.market_directory_locations() to anon,authenticated;
