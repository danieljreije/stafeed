// Films from brands' YouTube channels (#80): which videos are taken, where their
// button goes, what the page can read, and how long YouTube's data is kept. Nobody
// asked YouTube for these answers: they are made up, in the shape its reference had
// on 2026-12-24 (developers.google.com/youtube/v3/docs).

import { readFileSync } from 'node:fs';

import type { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';

import { COUNTRIES } from '../../prototype/web-ad-feed/site/zones.js';
import { main, refreshAds, type UnpricedAd } from '../jobs/ad_import.ts';
import { brandFilms, type Brand } from '../jobs/brand_films.ts';
import { followLink, type Hop } from '../jobs/link_check.ts';
import { jobCall, shown } from './support/ad_job.ts';
import { migratedDb } from './support/migrated_db.ts';

const CHANNEL = 'UClampslampslampslamps00';
const KEY = 'made-up_Key0';
const brand: Brand = { name: 'Lamp House', channel: CHANNEL, storeUrl: 'https://lamps.example/', storeHosts: ['lamps.example'], shipsTo: ['LB', 'US', 'DE'] };

const videoId = (n: number) => `video${String(n).padStart(6, '0')}`;
type Parts = Partial<Record<'snippet' | 'status' | 'contentDetails', object>> & { id?: string; liveStreamingDetails?: object };
const video = (n: number, { snippet, status, contentDetails, ...extra }: Parts = {}) => ({
  kind: 'youtube#video',
  id: videoId(n),
  snippet: { title: `Light number ${n}`, description: 'A lamp.', channelId: CHANNEL, liveBroadcastContent: 'none', ...snippet },
  status: { privacyStatus: 'public', uploadStatus: 'processed', embeddable: true, madeForKids: false, ...status },
  contentDetails: { duration: 'PT1M', contentRating: {}, ...contentDetails },
  ...extra,
});

/** YouTube, with these videos in the channel. `asked` gets each address, and `keys` what it was asked with. */
function youtube(videos: { id?: string }[], asked: URL[] = [], keys: (string | null)[] = []): typeof fetch {
  return async (input, init) => {
    const url = new URL(String(input));
    asked.push(url);
    keys.push(new Headers(init?.headers).get('x-goog-api-key'));
    const what = url.pathname.split('/').at(-1);
    if (what === 'channels') return Response.json({ items: [{ id: CHANNEL, contentDetails: { relatedPlaylists: { uploads: 'UUlamps' } } }] });
    if (what === 'playlistItems') return Response.json({ items: videos.map(({ id }) => ({ contentDetails: { videoId: id } })) });
    const ids = url.searchParams.get('id')?.split(',') ?? [];
    return Response.json({ items: videos.filter(({ id }) => ids.includes(String(id))) });
  };
}

const hop: Hop = async (url) => {
  if (url.pathname.endsWith('/gone')) return { status: 404, location: null };
  return url.pathname.endsWith('/away') ? { status: 301, location: 'https://elsewhere.example/' } : { status: 200, location: null };
};
const follow = (link: string) => followLink(link, hop);

async function take(videos: { id?: string }[], extra: Partial<Brand> = {}) {
  const lines: string[] = [];
  const ads = await brandFilms('lamps', { ...brand, ...extra }, { key: KEY, send: youtube(videos), follow }).fetchAds((line) => lines.push(line));
  return { ads, lines };
}
const one = async (parts: Parts, extra: Partial<Brand> = {}): Promise<UnpricedAd | string> => {
  const { ads, lines } = await take([video(1, parts)], extra);
  return ads[0] ?? lines.join();
};

describe('a video', () => {
  it('becomes an ad for the brand, without a price, a copy or a thumbnail', async () => {
    const ad = await one({});
    expect(ad).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{20}$/),
      title: 'Light number 1',
      brand: 'Lamp House',
      shop: 'Lamp House',
      category: { id: 'brand-films', label: 'Brand films' },
      availability: 'in_stock',
      shipsTo: ['LB', 'US', 'DE'],
      url: 'https://lamps.example/',
      monetisation: 'none',
      media: [{ kind: 'video', url: 'https://www.youtube-nocookie.com/embed/video000001' }],
    });
  });

  it.each<[string, Parts, string]>([
    ['private', { status: { privacyStatus: 'private' } }, 'not public'],
    ['unlisted', { status: { privacyStatus: 'unlisted' } }, 'not public'],
    ['still uploading', { status: { uploadStatus: 'uploaded' } }, 'not public'],
    ['not embeddable', { status: { embeddable: false } }, 'only on YouTube itself'],
    ['made for kids', { status: { madeForKids: true } }, 'made for kids'],
    ['not known to be for grown-ups', { status: { madeForKids: undefined } }, 'made for kids'],
    ['live now', { snippet: { liveBroadcastContent: 'live' } }, 'live or a premiere'],
    ['a premiere to come', { snippet: { liveBroadcastContent: 'upcoming' }, contentDetails: { duration: undefined } }, 'live or a premiere'],
    ['a stream that is over', { liveStreamingDetails: { actualEndTime: '2026-12-01T00:00:00Z' } }, 'live or a premiere'],
    ['for adults', { contentDetails: { contentRating: { ytRating: 'ytAgeRestricted' } } }, 'adults only'],
    ['a second too long', { contentDetails: { duration: 'PT3M1S' } }, 'too long'],
    ['hours long', { contentDetails: { duration: 'PT1H0M30S' } }, 'too long'],
    ['a day long', { contentDetails: { duration: 'P1DT30S' } }, 'too long'],
    ['a blink', { contentDetails: { duration: 'PT3S' } }, 'too long or too short'],
    ['without a length', { contentDetails: { duration: 'P0D' } }, 'too long or too short'],
    ['from another channel', { snippet: { channelId: 'UCother' } }, 'from another channel'],
    ['blocked everywhere', { contentDetails: { regionRestriction: { allowed: [] } } }, 'blocked in every country'],
    ['only for a country the store does not deliver to', { contentDetails: { regionRestriction: { allowed: ['FR'] } } }, 'blocked in every country'],
    ['without a title', { snippet: { title: ' ' } }, 'the title'],
  ])('is left out when it is %s', async (_, parts, why) => {
    const line = await one(parts);
    expect(line).toContain(`left out 1 (${why}`);
    expect(line).not.toContain('Light number'); // the log is public, and is kept longer than YouTube allows
  });

  it.each(['Interview with our founder', 'How to clean your lamp', 'How-To: a new bulb', 'Lamp tutorial', 'Lamp House Podcast Ep. 12', 'Unboxing the L1', 'L1 setup guide', 'Q&A with the team', 'Assembly: Lamp L1', 'Installing the L1'])(
    'is left out with the title "%s"', async (title) => expect(await one({ snippet: { title } })).toContain('the title is not that of an ad'));

  it.each(['The L1. Light, again.', 'Live in the light', 'Show me how', 'Meet L1', 'مصباح جديد'])('stays with the title "%s"', async (title) => {
    expect(await one({ snippet: { title } })).toMatchObject({ title });
  });

  it.each([['PT6S', 1], ['PT3M', 1], ['PT5S', 0], ['PT2M59S', 1]])('of %s is taken: %i', async (duration, count) => {
    expect((await take([video(1, { contentDetails: { duration } })])).ads).toHaveLength(count);
  });

  it('is only shown where the store delivers and the video plays', async () => {
    const places = async (regionRestriction: object, shipsTo = brand.shipsTo) => ((await one({ contentDetails: { regionRestriction } }, { shipsTo })) as UnpricedAd).shipsTo;
    expect(await places({ blocked: ['US', 'FR'] })).toEqual(['LB', 'DE']);
    expect(await places({ allowed: ['US', 'FR'] })).toEqual(['US']);
    expect(await places({ blocked: ['US'] }, ['*'])).toEqual(COUNTRIES.filter((code) => code !== 'US'));
  });

  it.each([
    ['See it: https://lamps.example/products/l1.', 'https://lamps.example/products/l1'],
    ['(https://eu.lamps.example/en/products/l1?variant=2) https://lamps.example/products/l2', 'https://eu.lamps.example/en/products/l1?variant=2'],
    ['https://lamps.example/blog/news https://lamps.example/products/', 'https://lamps.example/'],
    ['https://elsewhere.example/products/l1', 'https://lamps.example/'],
    ['https://lamps.example.evil.example/products/l1', 'https://lamps.example/'],
    ['https://lamps.example@evil.example/products/l1', 'https://lamps.example/'],
    ['http://lamps.example/products/l1', 'https://lamps.example/'],
    ['https://lamps.example/products/gone', 'https://lamps.example/'],
    ['https://lamps.example/products/away', 'https://lamps.example/'],
    ['https://[bad/products/x', 'https://lamps.example/'],
  ])('with the text "%s" leads to %s', async (description, url) => {
    expect(await one({ snippet: { description } })).toMatchObject({ url });
  });
});

describe('asking YouTube', () => {
  it('takes three cheap questions, with the key only in a header', async () => {
    const asked: URL[] = [];
    const keys: (string | null)[] = [];
    const ads = await brandFilms('lamps', brand, { key: KEY, send: youtube(Array.from({ length: 50 }, (_, i) => video(i)), asked, keys), follow }).fetchAds(() => {});
    expect(asked.map((url) => url.pathname)).toEqual(['channels', 'playlistItems', 'videos'].map((what) => `/youtube/v3/${what}`));
    expect(new Set(asked.map((url) => url.origin))).toEqual(new Set(['https://youtube.googleapis.com']));
    expect(asked.join()).not.toContain(KEY);
    expect(keys).toEqual([KEY, KEY, KEY]);
    expect(ads.map((ad) => ad.title)).toEqual(Array.from({ length: 20 }, (_, i) => `Light number ${i}`)); // the newest 20
  });

  it('says what is wrong without the key, the address or the words of the answer', async () => {
    const failed = (status: number, body: unknown) => async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
    const cases: [typeof fetch, string][] = [
      [failed(400, { error: { message: `key ${KEY} not valid`, errors: [{ reason: 'badRequest' }], details: [{ reason: 'API_KEY_INVALID' }] } }), 'YouTube answered 400 (API_KEY_INVALID)'],
      [failed(403, { error: { message: 'project 123 has no quota left', errors: [{ reason: 'quotaExceeded' }] } }), 'YouTube answered 403 (quotaExceeded)'],
      [failed(403, { error: { errors: [{ reason: 'project 123\n::error::' }] } }), 'YouTube answered 403'],
      [failed(500, '<html>'), 'YouTube answered 500'],
      [failed(200, '<html>'), 'YouTube sent no list'],
      [failed(200, { items: {} }), 'YouTube sent no list'],
      [failed(200, { pageInfo: { totalResults: 0 } }), 'YouTube does not know this channel. Is youtube_channel right?'],
      [async () => { throw new Error(`no route, key ${KEY}`); }, 'YouTube could not be reached'],
      [youtube([]), 'the channel has no videos'],
    ];
    for (const [send, message] of cases) {
      await expect(brandFilms('lamps', brand, { key: KEY, send, follow }).fetchAds(() => {})).rejects.toThrow(new Error(message));
    }
    // Node's own error for such a header has the whole key in it.
    const pasted = brandFilms('lamps', brand, { key: `${KEY}\n${KEY}`, send: youtube([]), follow }).fetchAds(() => {});
    await expect(pasted).rejects.toThrow(/^YOUTUBE_API_KEY has a space or another sign that no key has/);
  });
});

describe('in the database', () => {
  let db: PGlite;
  let log: string[];
  beforeEach(async () => {
    db = await migratedDb();
    log = [];
    await db.exec(`insert into sources (id, name, is_on, store_hosts, channel, store_url, youtube_channel, ships_to)
      values ('lamps', 'Lamp House', true, '{lamps.example}', 'Brand films', 'https://lamps.example/', '${CHANNEL}', '{LB,US}')`);
  });
  const run = (videos: { id?: string }[]) => refreshAds(jobCall(db), (line) => log.push(line), [], follow, undefined,
    (id, row) => brandFilms(id, row, { key: KEY, send: youtube(videos), follow }));
  const days = (count: number) => db.exec(`update products set last_seen_at = last_seen_at - interval '${count} days'`);
  const switchOn = (on: boolean) => db.exec(`update sources set is_on = ${on} where id = 'lamps'`);
  const everything = async () => JSON.stringify([
    (await db.query('select * from products')).rows, (await db.query('select * from offers')).rows, (await db.query('select * from media_assets')).rows]);

  it('no brand is approved: all proposals are off, whole, and lead to their own store', async () => {
    const { rows } = await (await migratedDb()).query<Record<string, string | string[] | boolean>>('select * from sources where youtube_channel is not null');
    expect(rows.length).toBeGreaterThanOrEqual(8);
    for (const row of rows) {
      expect(row).toMatchObject({ is_on: false, channel: 'Brand films', feed_url: null, credit_url: null, last_run_at: null });
      const host = new URL(String(row.store_url)).hostname;
      expect((row.store_hosts as string[]).some((store) => host === store || host.endsWith(`.${store}`)), String(row.id)).toBe(true);
      for (const code of row.ships_to as string[]) expect(code === '*' || COUNTRIES.includes(code), `${row.id} ${code}`).toBe(true);
      expect(new Set(row.ships_to as string[]).size).toBe((row.ships_to as string[]).length);
    }
    const { rows: on } = await (await migratedDb()).query('select id from sources where is_on');
    expect(on).toEqual([]); // of any kind
  });

  it('the row that the README tells the owner to add works, and is off', async () => {
    const readme = readFileSync(new URL('../../prototype/web-ad-feed/README.md', import.meta.url), 'utf8');
    const sql = readme.split('### Add another brand')[1]?.split('```sql')[1]?.split('```')[0];
    await db.exec(String(sql));
    expect((await db.query("select is_on, channel from sources where id = 'lamp-films'")).rows).toEqual([{ is_on: false, channel: 'Brand films' }]);
  });

  it('a brand needs its channel by id, a store page and countries', async () => {
    for (const change of ["youtube_channel = '@lamps'", 'store_url = null', "store_url = 'http://lamps.example/'", 'ships_to = null', "feed_url = 'https://lamps.example/list'"]) {
      await expect(db.exec(`update sources set ${change} where id = 'lamps'`), change).rejects.toThrow();
    }
  });

  it('the page gets the film with its button, and no price', async () => {
    expect(await run([video(1), video(2, { snippet: { description: 'https://lamps.example/products/l2' } })])).toBe(true);
    const rows = await shown(db, 'title, shop, source_name, channel, category, link, price_minor, currency, monetisation, ships_to, media');
    expect(rows).toHaveLength(2);
    expect(rows).toContainEqual({
      title: 'Light number 2', shop: 'Lamp House', source_name: 'Lamp House', channel: 'Brand films', category: 'Brand films',
      link: 'https://lamps.example/products/l2', price_minor: null, currency: null, monetisation: 'none', ships_to: ['LB', 'US'],
      media: [{ kind: 'video', url: 'https://www.youtube-nocookie.com/embed/video000002', poster_url: null }],
    });
    // A rule on prices says nothing about something without a price. The others hold.
    await db.exec("insert into hide_rules (price_under, currency) values (5, 'USD')");
    expect(await shown(db)).toHaveLength(2);
    await db.exec("insert into hide_rules (word) values ('number 1')");
    expect(await shown(db)).toHaveLength(1);
  });

  it('switching a brand off hides all its films at once, and YouTube is not asked again', async () => {
    await run([video(1), video(2)]);
    await switchOn(false);
    expect(await shown(db)).toEqual([]);
    expect(await refreshAds(jobCall(db), () => {}, [], follow, undefined, () => { throw new Error('asked'); })).toBe(true);
  });

  it('a film whose button leads elsewhere is not shown', async () => {
    await db.exec("update sources set store_url = 'https://lamps.example/away'");
    await run([video(1)]);
    expect(await shown(db)).toEqual([]);
    const { rows } = await db.query('select why_hidden from ad_status');
    expect(rows).toEqual([{ why_hidden: 'link leads to elsewhere.example, not to a store of this source' }]);
  });

  it('asks for the same store page once, not once per film', async () => {
    const asked: string[] = [];
    const count = (link: string) => (asked.push(link), follow(link));
    await refreshAds(jobCall(db), () => {}, [], count, undefined, (id, row, use) => brandFilms(id, row, { key: KEY, send: youtube([video(1), video(2), video(3)]), follow: use }));
    expect(asked).toEqual(['https://lamps.example/']);
  });

  it('a film that is gone from YouTube goes, and one taken down by hand stays down', async () => {
    await run([video(1), video(2), video(3)]);
    await db.exec("update products set status = 'hidden' where title = 'Light number 2'");
    await db.exec("update products set last_seen_at = now() - interval '1 day'");
    await run([video(2), video(3)]);
    expect(await shown(db, 'title')).toEqual([{ title: 'Light number 3' }]);
  });

  it('keeps nothing of YouTube for more than 28 days, also when a film is taken down or the brand is off', async () => {
    await run([video(1), video(2)]);
    await db.exec("update products set status = 'removed' where title = 'Light number 2'");
    await switchOn(false);
    await days(27);
    await run([]);
    expect(await everything()).toContain('Light number 1');
    await days(2);
    await run([]);
    const left = await everything();
    for (const theirs of ['Light number', 'video00000', 'youtube']) expect(left).not.toContain(theirs);
    expect((await db.query('select title, status from products')).rows).toEqual([{ title: 'A film taken down by hand', status: 'removed' }]);
    // When the brand is on again, the one we took down is still down.
    await switchOn(true);
    await run([video(1), video(2)]);
    expect(await shown(db, 'title')).toEqual([{ title: 'Light number 1' }]);
  });

  it('a run that failed keeps the films, and says why without the key', async () => {
    await run([video(1)]);
    await days(1);
    const send = async () => Response.json({ error: { errors: [{ reason: 'quotaExceeded' }] } }, { status: 403 });
    expect(await refreshAds(jobCall(db), (line) => log.push(line), [], follow, undefined, (id, row) => brandFilms(id, row, { key: KEY, send, follow }))).toBe(false);
    expect(await shown(db)).toHaveLength(1);
    expect((await db.query("select last_problem from sources where id = 'lamps'")).rows).toEqual([{ last_problem: 'YouTube answered 403 (quotaExceeded)' }]);
  });

  it('a shop cannot send a YouTube video as its own ad', async () => {
    const [film] = (await take([video(1)])).ads;
    const other = { id: 'lamps', rights: 'x', fetchAds: async () => [{ ...(film as UnpricedAd), price: { minorUnits: 1, currency: 'USD' } }] };
    await refreshAds(jobCall(db), () => {}, [other], follow);
    expect(await shown(db)).toEqual([]);
  });

  /** The whole job, as GitHub runs it, with the database behind a made-up web address. */
  const job = async (key?: string) => {
    const lines: string[] = [];
    const hosts: string[] = [];
    const code = await main({ SUPABASE_URL: 'https://db.example', SUPABASE_SECRET_KEY: 'secret', ...(key !== undefined && { YOUTUBE_API_KEY: key }) }, (line) => lines.push(line), async (input, init) => {
      const url = new URL(String(input));
      hosts.push(url.hostname);
      if (url.hostname !== 'db.example') return Response.json({ error: { errors: [{ reason: 'badRequest' }] } }, { status: 400 });
      return Response.json((await jobCall(db)(url.pathname.split('/').at(-1) as string, JSON.parse(String(init?.body)) as Record<string, unknown>)) ?? null);
    });
    return { code, text: lines.join('\n'), hosts };
  };

  it('without a key the job is quiet while no brand is on, and says what is missing when one is', async () => {
    for (const key of [undefined, '']) {
      await switchOn(false);
      expect(await job(key)).toEqual({ code: 0, text: 'No source is on. Nothing to bring in.', hosts: ['db.example'] });
      await switchOn(true);
      const { code, text, hosts } = await job(key);
      expect(code).toBe(1);
      expect(text).toContain('lamps: YOUTUBE_API_KEY is missing. Add it to the secrets of the GitHub repo');
      expect(new Set(hosts)).toEqual(new Set(['db.example']));
    }
  });

  it('the key from the secrets goes to YouTube only, and into no log and no table', async () => {
    const { code, text, hosts } = await job(KEY);
    expect(code).toBe(1);
    expect(hosts).toContain('youtube.googleapis.com');
    expect(text).toContain('YouTube answered 400 (badRequest)');
    expect(text + JSON.stringify((await db.query('select * from sources')).rows)).not.toContain(KEY);
  });
});
