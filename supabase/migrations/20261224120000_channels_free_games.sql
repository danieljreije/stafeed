-- Channels, and free games as the first source (ticket #79). Run this after
-- 20261224000000_ad_database.sql.

alter table sources
  -- The channel its ads are in. The page shows a channel under this name as
  -- soon as it has ads; 'Shops' is where the live shop ads are.
  add column channel text not null default 'Shops' check (btrim(channel) <> ''),
  -- The link back some sources ask for. Every ad of the source then shows it.
  add column credit_url text check (credit_url ~ '^https://');

create or replace view ads with (security_barrier = true) as
select a.id, a.source_name, a.title, a.shop, a.category, a.link, a.price_minor, a.currency, a.monetisation, a.ships_to,
  a.media, a.ends_at, a.added_at, s.channel, s.credit_url
from ad_status a
join offers o on o.id = a.id
join products p on p.id = o.product_id
join sources s on s.id = p.source
where a.why_hidden is null;

-- After a run that worked, what the source no longer sends is gone, so it is
-- deleted. A run takes at most 1 hour (refresh-ads.yml), so anything not seen
-- for 2 hours was not in it. After a failed run everything stays.
create or replace function finish_ad_run(p_source text, p_problem text) returns void
language sql set search_path = public, pg_temp as $$
  delete from products where p_problem is null and source = p_source and last_seen_at < now() - interval '2 hours';
  update sources set last_run_at = now(), last_problem = p_problem where id = p_source;
$$;

-- Off until the owner switches it on. Only stores belong in store_hosts:
-- with gamerpower.com in it, every link would pass the check.
insert into sources (id, name, is_on, store_hosts, channel, credit_url) values
  ('gamerpower', 'GamerPower', false, '{epicgames.com,steampowered.com,itch.io,gog.com}', 'Free stuff', 'https://www.gamerpower.com/');
