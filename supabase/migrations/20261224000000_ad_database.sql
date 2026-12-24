-- The ad database for Adfeed (ticket #88): the list of sources, what the daily
-- job found out about each ad, and the owner's filter rules.
--
-- Whether an ad is shown is never stored. The view `ad_status` works it out
-- each time it is read, so switching a source off, adding a rule or a daily
-- job that stopped all take effect without another run.
--
-- New tables give nobody access by themselves, not even the server's own role,
-- so every right is written out at the end.

create table sources (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null check (btrim(name) <> ''),
  -- The owner's one switch per source.
  is_on boolean not null default false,
  -- The stores its ads may lead to, e.g. {epicgames.com,itch.io}. Subdomains count.
  store_hosts text[] not null
    check (array_to_string(store_hosts, ',') ~ '^([a-z0-9-]+\.)+[a-z0-9-]{2,}(,([a-z0-9-]+\.)+[a-z0-9-]{2,})*$'),
  -- Written by the daily job.
  last_run_at timestamptz,
  last_problem text,
  created_at timestamptz not null default now()
);

-- Deleting a source deletes its ads: that is how to stop storing them.
alter table products
  add constraint products_source_fkey foreign key (source) references sources (id) on delete cascade,
  add column last_seen_at timestamptz not null default now();
create index products_source_idx on products (source);

alter table offers
  add column ends_at timestamptz,
  -- What the link check found. `checked_url` is the link it followed, so a
  -- link that changed since counts as not checked.
  add column last_checked_at timestamptz,
  add column checked_url text,
  add column final_host text,
  add column link_problem text;

-- A rule hides every ad that matches all of its filled-in columns.
create table hide_rules (
  id bigint generated always as identity primary key,
  shop text check (btrim(shop) <> '' and shop !~ '://'),
  -- Needs a letter or a digit: signs alone would match any empty title.
  word text check (regexp_replace(lower(word), '[\u0001-\u002f\u003a-\u0060\u007b-\u00bf\u060c\u061b\u061f\u2000-\u206f\u3000-\u303f]+', '', 'g') <> ''),
  category text check (btrim(category) <> ''),
  price_over numeric check (price_over >= 0),
  price_under numeric check (price_under >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  -- The Shopper's country: the ad stays visible to people elsewhere.
  country text check (country ~ '^[A-Z]{2}$'),
  is_on boolean not null default true,
  note text,
  created_at timestamptz not null default now(),
  constraint hide_rules_not_empty check (num_nonnulls(shop, word, category, price_over, price_under, country) > 0),
  constraint hide_rules_price_needs_currency check (num_nonnulls(price_over, price_under) = 0 or currency is not null)
);

alter table sources enable row level security;
alter table hide_rules enable row level security;

-- For the owner: every stored ad, and why it is hidden (empty when it is shown).
-- The rule matching here is repeated for live ads in
-- prototype/web-ad-feed/site/database.js; shared/ads/hide_rule_cases.json tests both.
create view ad_status as
select
  o.id,
  p.title,
  nullif(concat_ws('; ',
    case when not s.is_on then 'source is off' end,
    case when p.status <> 'active' then 'status is ' || p.status end,
    case when c.prohibited then 'banned kind of product' end,
    case when media.list is null then 'no picture or video' end,
    case when o.availability <> 'in_stock' then 'out of stock' end,
    case when o.ends_at <= now() then 'offer has ended' end,
    case when p.last_seen_at < now() - interval '3 days' then 'not seen for 3 days' end,
    case
      when o.last_checked_at is null or o.checked_url is distinct from o.destination_url then 'link not checked yet'
      when o.link_problem is not null then 'link problem: ' || o.link_problem
      when o.final_host is null or not exists (
        select from unnest(s.store_hosts) as host
        where o.final_host = host or right(o.final_host, length(host) + 1) = '.' || host
      ) then 'link leads to ' || coalesce(o.final_host, 'nowhere') || ', not to a store of this source'
    end,
    case
      when rule.everywhere is not null then 'filter rule ' || rule.everywhere
      when cardinality(place.countries) = 0 then 'filter rules in every country it ships to'
    end
  ), '') as why_hidden,
  s.name as source_name,
  m.name as shop,
  c.label as category,
  o.destination_url as link,
  o.price_minor,
  o.currency,
  o.monetisation,
  place.countries as ships_to,
  media.list as media,
  o.ends_at,
  p.last_seen_at,
  o.last_checked_at,
  p.created_at as added_at
from offers o
join products p on p.id = o.product_id
join sources s on s.id = p.source
join categories c on c.id = p.category_id
join merchants m on m.id = o.merchant_id
cross join lateral (
  select jsonb_agg(jsonb_build_object('kind', a.kind, 'url', a.url, 'poster_url', a.poster_url) order by a.position) as list
  from media_assets a where a.product_id = p.id
) as media
cross join lateral (
  -- ISO 4217 minor units, as in site/catalog.js.
  select o.price_minor / case
    when o.currency in ('BIF','CLP','DJF','GNF','ISK','JPY','KMF','KRW','PYG','RWF','UGX','UYI','VND','VUV','XAF','XOF','XPF') then 1.0
    when o.currency in ('BHD','IQD','JOD','KWD','LYD','OMR','TND') then 1000.0
    else 100.0 end as amount
) as price
cross join lateral (
  select min(r.id) filter (where r.country is null) as everywhere,
         coalesce(array_agg(r.country) filter (where r.country is not null), '{}') as countries
  from hide_rules r
  where r.is_on
    and (r.shop is null or lower(btrim(r.shop)) in (lower(btrim(m.name)), o.final_host)
      or right(o.final_host, length(btrim(r.shop)) + 1) = '.' || lower(btrim(r.shop)))
    -- Whole words: anything that is not a letter or a digit counts as a space.
    and (r.word is null or position(
      ' ' || btrim(regexp_replace(lower(r.word), '[\u0001-\u002f\u003a-\u0060\u007b-\u00bf\u060c\u061b\u061f\u2000-\u206f\u3000-\u303f]+', ' ', 'g')) || ' '
      in ' ' || btrim(regexp_replace(lower(p.title), '[\u0001-\u002f\u003a-\u0060\u007b-\u00bf\u060c\u061b\u061f\u2000-\u206f\u3000-\u303f]+', ' ', 'g')) || ' ') > 0)
    and (r.category is null or lower(btrim(r.category)) in (c.id, lower(c.label)))
    and (r.price_over is null or (r.currency = o.currency and price.amount > r.price_over))
    and (r.price_under is null or (r.currency = o.currency and price.amount < r.price_under))
) as rule
cross join lateral (
  select array(select code from unnest(o.ships_to) as code where code <> all (rule.countries)) as countries
) as place;

-- For the page: only ads that passed, and only what a card needs. A view reads
-- its tables with its owner's rights and so skips row level security. That is
-- wanted here: the page has no rights on the tables, and this is its one door.
create view ads with (security_barrier = true) as
select id, source_name, title, shop, category, link, price_minor, currency, monetisation, ships_to, media, ends_at, added_at
from ad_status
where why_hidden is null;

-- ---------- What the daily job calls ----------

-- The sources to fetch. Also drops ads no source has sent for 30 days, on or
-- off: some rules allow no longer (YouTube), and the free plan has 500 MB.
create function start_ad_run() returns setof text
language sql set search_path = public, pg_temp as $$
  delete from products where last_seen_at < now() - interval '30 days';
  select id from sources where is_on order by id;
$$;

-- Adds or refreshes a source's ads. An ad the tables refuse is left out on its
-- own; the answer lists those with the reason.
create function save_ads(p_source text, p_ads jsonb) returns text[]
language plpgsql set search_path = public, pg_temp as $$
declare
  ad jsonb;
  key text;
  skipped text[] := '{}';
begin
  for ad in select value from jsonb_array_elements(p_ads) loop
    key := p_source || ':' || left(ad ->> 'id', 200);
    begin
      insert into brands (id, name)
        values (left(lower(btrim(ad ->> 'brand')), 200), left(btrim(ad ->> 'brand'), 200)) on conflict do nothing;
      insert into merchants (id, name)
        values (left(lower(btrim(ad ->> 'shop')), 200), left(btrim(ad ->> 'shop'), 200)) on conflict do nothing;
      -- Never changes a category that exists, so a source cannot lift a ban.
      insert into categories (id, label)
        values (left(ad -> 'category' ->> 'id', 200), left(ad -> 'category' ->> 'label', 200)) on conflict do nothing;
      insert into products (id, source, title, description, brand_id, category_id, last_seen_at)
        values (key, p_source, nullif(left(btrim(ad ->> 'title'), 300), ''), left(coalesce(ad ->> 'description', ''), 2000),
          left(lower(btrim(ad ->> 'brand')), 200), left(ad -> 'category' ->> 'id', 200), now())
        on conflict (id) do update set title = excluded.title, description = excluded.description,
          brand_id = excluded.brand_id, category_id = excluded.category_id, last_seen_at = excluded.last_seen_at;
      insert into offers (id, product_id, merchant_id, price_minor, currency, availability, ships_to, destination_url,
          monetisation, ends_at, last_checked_at, checked_url, final_host, link_problem)
        values (key, key, left(lower(btrim(ad ->> 'shop')), 200), (ad -> 'price' ->> 'minorUnits')::bigint,
          ad -> 'price' ->> 'currency', ad ->> 'availability',
          array(select jsonb_array_elements_text(ad -> 'shipsTo')), ad ->> 'url', ad ->> 'monetisation',
          (ad ->> 'endsAt')::timestamptz, now(), ad ->> 'url', ad ->> 'finalHost', ad ->> 'linkProblem')
        on conflict (id) do update set merchant_id = excluded.merchant_id, price_minor = excluded.price_minor,
          currency = excluded.currency, availability = excluded.availability, ships_to = excluded.ships_to,
          destination_url = excluded.destination_url, monetisation = excluded.monetisation, ends_at = excluded.ends_at,
          last_checked_at = excluded.last_checked_at, checked_url = excluded.checked_url,
          final_host = excluded.final_host, link_problem = excluded.link_problem;
      delete from media_assets where product_id = key;
      insert into media_assets (product_id, position, kind, url, poster_url, source, rights)
        select key, m.position - 1, m.item ->> 'kind', m.item ->> 'url', m.item ->> 'posterUrl', p_source, ad ->> 'rights'
        from jsonb_array_elements(ad -> 'media') with ordinality as m (item, position)
        where m.position <= 10;
    exception when data_exception or integrity_constraint_violation then
      skipped := skipped || (coalesce(key, 'an ad without an id') || ': ' || sqlerrm);
    end;
  end loop;
  return skipped;
end;
$$;

create function finish_ad_run(p_source text, p_problem text) returns void
language sql set search_path = public, pg_temp as $$
  update sources set last_run_at = now(), last_problem = p_problem where id = p_source;
$$;

-- ---------- Who may do what ----------

revoke all on all tables in schema public from public, anon, authenticated, service_role;
revoke all on function start_ad_run(), save_ads(text, jsonb), finish_ad_run(text, text) from public, anon, authenticated;

-- The page's public key: the ads that passed, and the rules it needs for live ads.
grant select on ads to anon;
grant select (id, shop, word, category, price_over, price_under, currency, country) on hide_rules to anon;
create policy "The page reads the rules that are on" on hide_rules for select to anon using (is_on);

-- The daily job. It cannot switch a source on, change a rule or lift a ban.
grant select, insert on brands, merchants, categories to service_role;
grant select, insert, update, delete on products, offers, media_assets to service_role;
grant select on sources to service_role;
grant update (last_run_at, last_problem) on sources to service_role;
grant execute on function start_ad_run(), save_ads(text, jsonb), finish_ad_run(text, text) to service_role;
