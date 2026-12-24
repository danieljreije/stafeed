-- Films from the YouTube channels of brands (ticket #80). Run this after
-- 20261224180000_shop_feeds.sql.
--
-- One brand is one row in `sources`, off until the owner switches it on. With a
-- `youtube_channel` the daily job asks YouTube for its films and needs no code for it.

alter table sources
  -- The brand's own channel: the id that starts with UC, not its @name.
  add column youtube_channel text unique check (youtube_channel ~ '^UC[A-Za-z0-9_-]{22}$'),
  -- Where the button goes when the film's own text links to no product of the brand's store.
  add column store_url text check (store_url ~ '^https://[^[:space:]]+$'),
  add constraint sources_films_need_a_store
    check (youtube_channel is null or (store_url is not null and ships_to is not null and feed_url is null));

-- A film has no price, and 0 would read as "Free".
alter table offers
  alter column price_minor drop not null,
  alter column currency drop not null,
  add constraint offers_price_has_currency check ((price_minor is null) = (currency is null));

-- ---------- What the daily job calls ----------

-- What the job needs to ask for a brand's films, or null when the source has none.
create function brand_films(p_source text) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object('name', name, 'channel', youtube_channel, 'storeUrl', store_url, 'storeHosts', store_hosts, 'shipsTo', ships_to)
  from sources where id = p_source and youtube_channel is not null;
$$;

-- YouTube's rules: what its API sends is refreshed or deleted within 30 days. The
-- job runs once a day, so it goes after 28, also when the brand is off. Of a film
-- taken down by hand only our own note stays, so it cannot come back by itself.
create or replace function start_ad_run() returns setof text
language sql set search_path = public, pg_temp as $$
  delete from products where last_seen_at < now() - interval '30 days' and status = 'active';
  delete from products p using sources s
    where s.id = p.source and s.youtube_channel is not null and p.last_seen_at < now() - interval '28 days' and p.status = 'active';
  delete from offers o using products p, sources s
    where p.id = o.product_id and s.id = p.source and s.youtube_channel is not null and p.last_seen_at < now() - interval '28 days';
  delete from media_assets m using products p, sources s
    where p.id = m.product_id and s.id = p.source and s.youtube_channel is not null and p.last_seen_at < now() - interval '28 days';
  update products p set title = 'A film taken down by hand', description = '' from sources s
    where s.id = p.source and s.youtube_channel is not null and p.last_seen_at < now() - interval '28 days';
  select id from sources where is_on order by id;
$$;

-- ---------- Who may do what ----------

revoke all on function brand_films(text) from public, anon, authenticated;
grant execute on function brand_films(text) to service_role;

-- ---------- Proposals ----------

-- Brands the owner can say yes to. They are only proposals: we have no deal with
-- any of them, none of them knows about this, and none is approved. Each fact was
-- read on 2026-12-24. The channel is the one the brand's own site links to (its id is on the
-- channel's page), and `ships_to` has only countries the brand itself names.
insert into sources (id, name, is_on, channel, store_hosts, store_url, youtube_channel, ships_to) values
  -- bellroy.com links to the channel. bellroy.com/customer-care/shipping-delivery: "we can ship to anywhere with a letterbox".
  ('bellroy', 'Bellroy', false, 'Brand films', '{bellroy.com}', 'https://bellroy.com/', 'UCy6VOdC_Wyzj4RLSlIXgP1Q', '{*}'),
  -- gymshark.com links to youtube.com/@gymshark. Countries with delivery times on support.gymshark.com/en/articles/11136898-delivery-information
  ('gymshark', 'Gymshark', false, 'Brand films', '{gymshark.com}', 'https://www.gymshark.com/', 'UCma7hhYJ3bfEhZgw3xl77ww',
    '{AU,NZ,CA,AT,BE,BG,HR,CY,CZ,DK,FI,FR,DE,GR,HU,IT,LV,LI,LT,LU,MT,NL,NO,PL,IE,RO,ES,SE,CH,CN,BR,HK,ID,IL,JP,MX,PH,SG,TW,TH,TR,GB,US}'),
  -- nothing.tech links to youtube.com/@NothingTechnology. The list of countries that nothing.tech/pages/shipping-policy links to;
  -- its address says it is from 2021, so Russia, which is on it, is left out here.
  ('nothing', 'Nothing', false, 'Brand films', '{nothing.tech}', 'https://nothing.tech/', 'UCuVQmkiETvqmLviDcBtQw4A',
    '{DE,DK,ES,BG,HR,CY,CZ,EE,FI,GR,HU,IE,LV,LT,LU,MT,PL,PT,RO,SK,SI,AT,BE,FR,CH,NO,IT,NL,GB,SE,IN,CA,US,AU,HK,CL,ID,IL,AE,SA,CO,TH,TW,VN,MX,JP,KR,MY,SG}'),
  -- secretlab.co links to youtube.com/c/Secretlabchairs. secretlab.co/pages/faq: "the 48 contiguous United States". Its shops for other countries were not read.
  ('secretlab', 'Secretlab', false, 'Brand films', '{secretlab.co}', 'https://secretlab.co/', 'UCRj9dHSuqCYis-03hsRYYXQ', '{US}'),
  -- aeropress.com links to youtube.com/c/AeroPressCoffeeMaker. aeropress.com/pages/shipping-policy names the USA and Canada, and not the UK or Australia.
  ('aeropress', 'AeroPress', false, 'Brand films', '{aeropress.com}', 'https://aeropress.com/', 'UCS7SMfx_EK5Doq-Efd8_TDA', '{US,CA}'),
  -- keychron.com links to youtube.com/@KeychronKeyboard. The countries that www.keychron.com/policies/shipping-policy explains delivery to; it refuses some others.
  ('keychron', 'Keychron', false, 'Brand films', '{keychron.com}', 'https://www.keychron.com/', 'UCEsjwwDPG5t56zp_K1lGodg', '{US,CA,ES,MX,ID,CH,CN,JP,KR}'),
  -- fairphone.com links to youtube.com/@Fairphone. The countries with an open checkout in "Set your country and language" on www.fairphone.com
  ('fairphone', 'Fairphone', false, 'Brand films', '{fairphone.com}', 'https://www.fairphone.com/', 'UCQxJsAlqmBPAbR_0syDi9mg',
    '{AT,BE,BG,CH,CZ,DE,DK,EE,ES,FI,FR,GB,GR,HR,HU,IE,IT,LI,LT,LU,LV,MC,NL,NO,PL,PT,RO,SE,SI,SK,SM}'),
  -- cotopaxi.com links to youtube.com/user/GearForGood. www.cotopaxi.com/pages/shipping is about the USA; its list of other countries could not be read.
  ('cotopaxi', 'Cotopaxi', false, 'Brand films', '{cotopaxi.com}', 'https://www.cotopaxi.com/', 'UCjGWYNy7xrGOJ72AeMBb-hA', '{US}'),
  -- satechi.com links to youtube.com/@satechi, and satechi.net leads there. satechi.com/pages/shipping-delivery names the USA; it delivers to others without a list.
  ('satechi', 'Satechi', false, 'Brand films', '{satechi.com,satechi.net}', 'https://satechi.com/', 'UCajGeviMMa-piNbYJehhFmA', '{US}'),
  -- ember.com links to youtube.com/@ember. ember.com/pages/shipping has times for the USA; Canada has its own shop.
  ('ember', 'Ember', false, 'Brand films', '{ember.com}', 'https://ember.com/', 'UCT8LjBVDDi31fBvK-I0jGMQ', '{US}');
