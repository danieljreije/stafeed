-- Ads that approved shops and makers send us (ticket #83). Run this after
-- 20261224120000_channels_free_games.sql.
--
-- One shop is one row in `sources`, off until the owner switches it on. With a
-- `feed_url` the daily job reads the shop's product list and needs no code for it.

-- What we refuse from shops that send us their ads. The rest of the list is in
-- 20261114000000_catalog.sql; keep both in step with functions/_shared/prohibited.ts.
insert into categories (id, label, prohibited) values
  ('alcohol', 'Alcohol', true),
  ('medicine', 'Medicine', true),
  ('finance', 'Finance', true),
  ('crypto', 'Crypto', true)
on conflict (id) do update set prohibited = true;

alter table sources
  -- The shop's product list, in the format of Google Merchant Center. Its address
  -- can hold a private key, so the job never prints it.
  add column feed_url text check (feed_url ~ '^https://[^[:space:]]+$'),
  -- Where the shop delivers, e.g. {LB,US}. {*} is everywhere: only for downloads.
  add column ships_to text[] check (array_to_string(ships_to, ',') ~ '^(\*|[A-Z]{2}(,[A-Z]{2})*)$'),
  -- Written by the daily job: something the owner should know after a run that worked.
  add column last_note text,
  add constraint sources_feed_needs_countries check (feed_url is null or ships_to is not null);

create or replace view ads with (security_barrier = true) as
select a.id, a.source_name, a.title, a.shop, a.category, a.link, a.price_minor, a.currency, a.monetisation, a.ships_to,
  a.media, a.ends_at, a.added_at, s.channel, s.credit_url,
  -- The shop sent this ad itself, and the card says so.
  s.feed_url is not null as from_shop,
  -- The page asks for a limited number, all first ones before any second one, so one big source cannot push out the rest.
  row_number() over (partition by p.source order by a.added_at desc, a.id) as turn
from ad_status a
join offers o on o.id = a.id
join products p on p.id = o.product_id
join sources s on s.id = p.source
where a.why_hidden is null;

-- ---------- What the daily job calls ----------

-- What the job needs to read a shop's list, or null when the source has none.
-- `known` is how many ads it sent lately, so the job can tell half a list.
create function shop_feed(p_source text) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object('name', s.name, 'feedUrl', s.feed_url, 'shipsTo', s.ships_to, 'known', (
    select count(*) from products p where p.source = s.id and p.last_seen_at > now() - interval '3 days'))
  from sources s where s.id = p_source and s.feed_url is not null;
$$;

-- An ad taken down by hand (products.status) is never deleted by the job: a
-- source that drops it for a day and sends it again would bring it back.
create or replace function start_ad_run() returns setof text
language sql set search_path = public, pg_temp as $$
  delete from products where last_seen_at < now() - interval '30 days' and status = 'active';
  select id from sources where is_on order by id;
$$;

drop function finish_ad_run(text, text);
create function finish_ad_run(p_source text, p_problem text, p_note text default null) returns void
language sql set search_path = public, pg_temp as $$
  delete from products
    where p_problem is null and source = p_source and last_seen_at < now() - interval '2 hours' and status = 'active';
  update sources set last_run_at = now(), last_problem = p_problem, last_note = p_note where id = p_source;
$$;

-- ---------- Who may do what ----------

revoke all on function shop_feed(text), finish_ad_run(text, text, text) from public, anon, authenticated;
grant execute on function shop_feed(text), finish_ad_run(text, text, text) to service_role;
grant update (last_note) on sources to service_role;
