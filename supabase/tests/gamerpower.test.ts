// Free games (#79): what is taken from GamerPower's list, what stays hidden,
// and what the page can read afterwards. The records are made up, in the shape
// the API had on 2026-12-24.

import type { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';

import { COUNTRIES } from '../../prototype/web-ad-feed/site/zones.js';
import { refreshAds, type ImportedAd } from '../jobs/ad_import.ts';
import { gamerPower } from '../jobs/gamerpower.ts';
import { followLink, type Hop } from '../jobs/link_check.ts';
import { jobCall, shown } from './support/ad_job.ts';
import { migratedDb } from './support/migrated_db.ts';

let nextId = 1;
const giveaway = (extra: Record<string, unknown> = {}) => ({
  id: nextId++,
  title: 'Paper Boats (Epic Games) Giveaway',
  worth: '$6.99',
  thumbnail: 'https://www.gamerpower.com/offers/1/a.jpg',
  image: 'https://www.gamerpower.com/offers/1b/a.jpg',
  description: 'Fold a boat and sail it.',
  instructions: '1. Open the page.',
  open_giveaway_url: 'https://www.gamerpower.com/open/epic',
  published_date: '2026-12-15 18:42:05',
  type: 'Game',
  platforms: 'PC, Epic Games Store',
  end_date: 'N/A',
  users: 10,
  status: 'Active',
  gamerpower_url: 'https://www.gamerpower.com/paper-boats',
  open_giveaway: 'https://www.gamerpower.com/open/epic',
  ...extra,
});

// Where GamerPower's links forwarded to on 2026-12-24, with other names. Epic refuses scripts with a 403.
const web: Record<string, string | number> = {
  '/open/epic': 'https://store.epicgames.com/p/paper-boats',
  '/open/itch': 'https://maker.itch.io/paper-boats',
  '/open/steam': 'https://store.steampowered.com/app/1',
  '/open/key': 'https://na.alienwarearena.com/key-giveaway',
  '/open/other': 'https://freebies.indiegala.com/paper-boats',
  '/open/fake': 'https://store.epicgames.com.evil.example/p/x',
  '/open/self': 200,
  '/open/http': 'http://store.epicgames.com/p/x',
  '/open/gone': 'https://store.epicgames.com/gone',
  '/gone': 404,
  '/p/paper-boats': 403,
};
const hop: Hop = async (url) => {
  const page = web[url.pathname] ?? 200;
  return typeof page === 'string' ? { status: 301, location: page } : { status: page, location: null };
};
const open = (name: string) => ({ open_giveaway_url: `https://www.gamerpower.com/open/${name}` });

const source = (reply: () => Response) => gamerPower(async () => reply(), hop, 0);
async function take(items: unknown[]) {
  const lines: string[] = [];
  const ads = await source(() => Response.json(items)).fetchAds((line) => lines.push(line));
  return { ads, lines };
}
const titles = (ads: readonly ImportedAd[]) => ads.map((ad) => ad.title);

describe('GamerPower', () => {
  it('gives a free game that links to the store itself, for every country the page knows', async () => {
    const { ads } = await take([giveaway({ id: 7 })]);
    expect(ads).toEqual([{
      id: '7',
      title: 'Paper Boats',
      brand: 'Unknown',
      shop: 'Epic Games Store',
      category: { id: 'free-games', label: 'Free games' },
      price: { minorUnits: 0, currency: 'USD' },
      availability: 'in_stock',
      shipsTo: COUNTRIES,
      url: 'https://store.epicgames.com/p/paper-boats',
      monetisation: 'none',
      media: [{ kind: 'image', url: 'https://www.gamerpower.com/offers/1b/a.jpg' }],
    }]);
  });

  it('names the store the link ends at, not the one in the title', async () => {
    const { ads } = await take([giveaway(open('itch')), giveaway(open('steam')), giveaway(open('other'))]);
    expect(ads.map((ad) => ad.shop)).toEqual(['itch.io', 'Steam', 'freebies.indiegala.com']);
  });

  it.each([
    { type: 'DLC' },
    { type: 'Early Access' },
    { type: 'Other' },
    { type: 'game, really' },
    { status: 'Expired' },
    ...['Paper Boats (Steam) Key Giveaway', 'Paper Boats Free Steam Keys', 'Paper Boats DLC Giveaway', 'Paper Boats Playtest Giveaway',
      'Paper Boats (Beta) Giveaway', 'Paper Boats: Captain Pack (Steam) Giveaway', 'Paper Boats Early Access Giveaway',
      'Paper Boats Free Weekend', 'Paper Boats Demo'].map((title) => ({ title })),
  ])('leaves out what is not a full game: %o', async (extra) => {
    expect((await take([giveaway(extra)])).ads).toEqual([]);
  });

  it('keeps games whose names only look like that', async () => {
    const names = ['Keyboard Hero', 'Packing Day', 'Decoder', 'Monkey Island'];
    expect(titles((await take(names.map((title) => giveaway({ title })))).ads)).toEqual(names);
  });

  it('gives adult and gambling games a banned category', async () => {
    const { ads } = await take([giveaway({ description: 'An 18+ story.' }), giveaway({ title: 'Casino Nights Giveaway' })]);
    expect(ads.map((ad) => ad.category.id)).toEqual(['adult', 'gambling']);
  });

  it('reads an end date the careful way, and leaves out one it cannot read', async () => {
    const ends = async (end_date: unknown) => (await take([giveaway({ end_date })])).ads.map((ad) => ad.endsAt);
    expect(await ends('2026-12-24 23:59:00')).toEqual(['2026-12-24T09:59:00.000Z']);
    expect(await ends('2027-01-01 00:00:00')).toEqual(['2026-12-31T10:00:00.000Z']);
    for (const none of ['N/A', '', null, undefined]) expect(await ends(none)).toEqual([undefined]);
    for (const bad of ['soon', '2026-13-45 23:59:00', 5, {}, '2026-12-24']) expect(await ends(bad), String(bad)).toEqual([]);
  });

  it('leaves out a broken or hostile record on its own, and says why', async () => {
    const { ads, lines } = await take([
      null, 7, 'x', [], {},
      giveaway({ title: 5 }),
      giveaway({ id: undefined }),
      giveaway({ id: { x: 1 } }),
      giveaway({ open_giveaway_url: undefined }),
      giveaway({ open_giveaway_url: 'javascript:alert(1)' }),
      giveaway({ open_giveaway_url: 'https://store.epicgames.com/p/not-from-gamerpower' }),
      giveaway({ open_giveaway_url: 'http://www.gamerpower.com/open/epic' }),
      giveaway({ open_giveaway_url: 'https://user:pass@www.gamerpower.com/open/epic' }),
      giveaway(open('http')),
      giveaway(open('gone')),
      giveaway(),
    ]);
    expect(titles(ads)).toEqual(['Paper Boats']);
    expect(lines).toHaveLength(9);
    expect(lines.at(-1)).toMatch(/^gamerpower: left out \d+: page gone \(404\)$/);
  });

  it('knows "nothing right now" from an answer that is wrong', async () => {
    expect(await source(() => Response.json({ status: 0 }, { status: 201 })).fetchAds(() => {})).toEqual([]);
    for (const reply of [() => new Response('no', { status: 500 }), () => new Response('<html>'), () => Response.json({ status: 0 })]) {
      await expect(source(reply).fetchAds(() => {})).rejects.toThrow();
    }
  });
});

describe('free games in the ad database', () => {
  let db: PGlite;
  const run = (reply: () => Response) => refreshAds(jobCall(db), () => {}, [source(reply)], (link) => followLink(link, hop));
  const send = (...items: unknown[]) => run(() => Response.json(items));
  beforeEach(async () => {
    db = await migratedDb();
    await db.exec("update sources set is_on = true where id = 'gamerpower'");
  });

  it('start switched off, and only stores count as stores', async () => {
    const { rows } = await (await migratedDb()).query('select id, is_on, store_hosts, channel from sources where youtube_channel is null');
    expect(rows).toEqual([{ id: 'gamerpower', is_on: false, store_hosts: ['epicgames.com', 'steampowered.com', 'itch.io', 'gog.com'], channel: 'Free stuff' }]);
  });

  it('reach the page with their channel and the link back', async () => {
    await send(giveaway({ id: 7, title: '<img src=x onerror=alert(1)> Giveaway' }));
    expect(await shown(db, 'id, title, shop, category, link, channel, credit_url, price_minor, monetisation')).toEqual([{
      id: 'gamerpower:7', title: '<img src=x onerror=alert(1)>', shop: 'Epic Games Store', category: 'Free games',
      link: 'https://store.epicgames.com/p/paper-boats', channel: 'Free stuff', credit_url: 'https://www.gamerpower.com/',
      price_minor: 0, monetisation: 'none',
    }]);
  });

  it('are hidden when they do not lead to a known game store, are banned or are over', async () => {
    await send(giveaway(open('key')), giveaway(open('other')), giveaway(open('fake')), giveaway(open('self')),
      giveaway({ description: 'Hentai puzzles' }), giveaway({ end_date: '2020-12-30 00:00:00' }));
    const { rows } = await db.query<{ why_hidden: string }>('select why_hidden from ad_status order by id');
    expect(rows.map((row) => row.why_hidden).sort()).toEqual([
      'banned kind of product',
      ...['freebies.indiegala.com', 'na.alienwarearena.com', 'store.epicgames.com.evil.example', 'www.gamerpower.com']
        .map((host) => `link leads to ${host}, not to a store of this source`),
      'offer has ended',
    ]);
    expect(await shown(db)).toEqual([]);
  });

  it('are deleted once GamerPower no longer lists them, but not when it is down', async () => {
    await send(giveaway({ id: 1 }), giveaway({ id: 2 }));
    await db.exec("update products set last_seen_at = now() - interval '1 day'");
    expect(await run(() => new Response('', { status: 503 }))).toBe(false);
    expect(await shown(db)).toHaveLength(2);
    expect(await send(giveaway({ id: 2 }))).toBe(true);
    expect((await db.query('select id from offers')).rows).toEqual([{ id: 'gamerpower:2' }]);
  });

  it("leave other sources' ads alone", async () => {
    await db.exec(`insert into sources (id, name, store_hosts) values ('lamps', 'Lamps', '{lamps.example}');
      insert into brands (id, name) values ('b', 'B'); insert into categories (id, label) values ('c', 'C');
      insert into products (id, source, title, brand_id, category_id, last_seen_at) values ('lamps:1', 'lamps', 'Lamp', 'b', 'c', now() - interval '2 days')`);
    await send();
    expect((await db.query('select id from products')).rows).toEqual([{ id: 'lamps:1' }]);
  });
});
