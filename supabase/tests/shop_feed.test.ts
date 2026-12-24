// Ads that approved shops send us (#83): from a shop's product list to what the
// page can read, and that taking an ad or a shop down holds. The shops are made up.

import { readFileSync } from 'node:fs';

import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { PROHIBITED_CATEGORIES } from '../functions/_shared/prohibited.ts';
import { COUNTRIES } from '../../prototype/web-ad-feed/site/zones.js';
import { refreshAds, type ImportedAd } from '../jobs/ad_import.ts';
import { followLink, type Hop } from '../jobs/link_check.ts';
import { shopFeed, type Shop } from '../jobs/shop_feed.ts';
import { jobCall, shown } from './support/ad_job.ts';
import { migratedDb } from './support/migrated_db.ts';

type Item = Record<string, string>;
const lamp = (extra: Item = {}): Item => ({
  id: '1',
  title: 'Desk lamp',
  link: 'https://lamps.example/1',
  image_link: 'https://cdn.shopify.com/1.jpg',
  price: '19.99 USD',
  availability: 'in_stock',
  ...extra,
});
const lamps = (count: number) => Array.from({ length: count }, (_, i) => lamp({ id: String(i + 1), link: `https://lamps.example/${i + 1}` }));
const xml = (items: Item[]) => `<rss xmlns:g="http://base.google.com/ns/1.0"><channel>${items.map((item) =>
  `<item>${Object.entries(item).map(([name, value]) => (name === 'x' ? value : `<g:${name}><![CDATA[${value}]]></g:${name}>`)).join('')}</item>`).join('')}</channel></rss>`;

const shop: Shop = { name: 'Lamp House', feedUrl: 'https://lamps.example/list.xml', shipsTo: ['LB', 'US'], known: 0 };
async function take(items: Item[] | string, extra: Partial<Shop> = {}) {
  const lines: string[] = [];
  const text = typeof items === 'string' ? items : xml(items);
  const ads = await shopFeed('lamps', { ...shop, ...extra }, async () => ({ body: Buffer.from(text), type: '' })).fetchAds((line) => lines.push(line));
  return { ads, lines };
}
/** One product, or the reason it is left out. */
async function one(extra: Item): Promise<ImportedAd | string> {
  const { ads, lines } = await take([lamp(extra), lamp({ id: 'other' })]);
  return ads.length === 2 ? (ads[0] as ImportedAd) : (lines[0] as string);
}

describe('a product of a shop', () => {
  it('becomes an unpaid ad under the name we know the shop by', async () => {
    const { ads } = await take([lamp({ brand: 'Lumen', additional_image_link: 'https://cdn.shopify.com/2.jpg', video_link: 'https://cdn.shopify.com/1.mp4', store: 'Someone else' })]);
    expect(ads).toEqual([{
      id: '1',
      title: 'Desk lamp',
      brand: 'Lumen',
      shop: 'Lamp House',
      category: { id: 'new-makers', label: 'New makers' },
      price: { minorUnits: 1999, currency: 'USD' },
      availability: 'in_stock',
      shipsTo: ['LB', 'US'],
      url: 'https://lamps.example/1',
      monetisation: 'none',
      media: [
        { kind: 'video', url: 'https://cdn.shopify.com/1.mp4', posterUrl: 'https://cdn.shopify.com/1.jpg' },
        { kind: 'image', url: 'https://cdn.shopify.com/1.jpg' },
        { kind: 'image', url: 'https://cdn.shopify.com/2.jpg' },
      ],
    }]);
  });

  it('names the store when a maker sells in one that is not its own', async () => {
    const { ads } = await take([lamp({ link: 'https://store.steampowered.com/app/1' }), lamp({ id: '2', link: 'https://steampowered.com.evil.example/' })]);
    expect(ads.map((ad) => ad.shop)).toEqual(['Steam', 'Lamp House']);
  });

  it.each([
    ['1250 JPY', 1250, 'JPY'], ['15 USD', 1500, 'USD'], ['12.345 KWD', 12345, 'KWD'], ['29.8999 USD', 2990, 'USD'], ['0 USD', 0, 'USD'],
  ])('costs %s', async (price, minorUnits, currency) => {
    expect(await one({ price })).toMatchObject({ price: { minorUnits, currency } });
  });

  it.each(['1,250 USD', '15,00 EUR', '15.00', '$15', 'USD 15.00', '-5 USD', '', '15.00 usd', 'free'])('is left out when its price is "%s"', async (price) => {
    expect(await one({ price })).toContain('its price is not written like 15.00 USD');
  });

  it('is not free when it is 0 with a contract', async () => {
    expect(await one({ price: '0 USD', x: '<g:installment><g:months>24</g:months><g:amount>30 USD</g:amount></g:installment>' })).toContain('not the whole price');
  });

  it('has its sale price only while the sale lasts, for at least one more day', async () => {
    const day = 24 * 60 * 60 * 1000;
    const at = (days: number) => new Date(Date.now() + days * day).toISOString().replace(/:\d\d\.\d+Z$/, '+0000');
    const price = async (sale: Item) => ((await one({ sale_price: '9.99 USD', ...sale })) as ImportedAd).price.minorUnits;
    expect(await price({})).toBe(999);
    expect(await price({ sale_price_effective_date: `${at(-1)} / ${at(5)}` })).toBe(999);
    for (const over of [`${at(-5)}/${at(-1)}`, `${at(1)}/${at(5)}`, `${at(-1)}/${at(0.5)}`, 'soon', '/']) expect(await price({ sale_price_effective_date: over }), over).toBe(1999);
    for (const odd of ['9.99 EUR', '0 USD', '29.99 USD']) expect(await price({ sale_price: odd }), odd).toBe(1999);
  });

  it('can only be bought now when the list says so', async () => {
    const stock = async (availability: string) => ((await one({ availability })) as ImportedAd).availability;
    for (const yes of ['in_stock', 'in stock', 'In Stock']) expect(await stock(yes), yes).toBe('in_stock');
    for (const no of ['out_of_stock', 'out of stock', 'preorder', 'backorder', 'discontinued', 'yes']) expect(await stock(no), no).toBe('out_of_stock');
    expect(await one({ availability: '' })).toContain('does not say if it is in stock');
  });

  it('goes where the shop delivers, and to fewer places when its list says so', async () => {
    const to = (...codes: string[]) => ({ x: codes.map((code) => `<g:shipping><g:country>${code}</g:country><g:price>1 USD</g:price></g:shipping>`).join('') });
    expect(await one(to('LB', 'FR'))).toMatchObject({ shipsTo: ['LB'] });
    expect(await one(to('Lebanon'))).toMatchObject({ shipsTo: ['LB', 'US'] });
    expect(await one(to('FR'))).toContain('not delivered to any country in ships_to');
    expect((await take([lamp()], { shipsTo: ['*'] })).ads[0]?.shipsTo).toEqual(COUNTRIES);
  });

  it.each([
    { id: '' }, { id: 'x'.repeat(101) }, { title: ' ' }, { link: '' }, { link: 'lamps.example/1' }, { expiration_date: 'soon' },
  ])('is left out on its own when it is broken: %o', async (extra) => {
    expect(await one(extra as Item)).toMatch(/^lamps: left out /);
  });

  it('shows each thing once, not once for each size, and prefers a size that is in stock', async () => {
    const size = (id: string, extra: Item = {}) => lamp({ id, item_group_id: 'shoe', title: `Size ${id}`, ...extra });
    const { ads } = await take([size('40', { availability: 'out_of_stock' }), size('41'), size('42'), lamp(), lamp({ title: 'Same id' })]);
    expect(ads.map(({ id, title }) => [id, title])).toEqual([['shoe', 'Size 41'], ['1', 'Desk lamp']]);
    for (const sizes of [[size('40', { availability: 'preorder' }), size('41', { adult: 'yes' }), size('42')], [size('40', { adult: 'yes', availability: 'preorder' }), size('41')]]) {
      expect((await take(sizes)).ads.map((ad) => ad.category.id)).toEqual(['adult']);
    }
  });
});

describe('what we refuse', () => {
  it.each([
    [{ adult: 'yes' }, 'adult'], [{ adult: 'TRUE' }, 'adult'], [{ google_product_category: '772' }, 'adult'], [{ google_product_category: 'Mature > Erotic > Erotic Books' }, 'adult'],
    [{ google_product_category: '781' }, 'weapons'], [{ google_product_category: 'Mature > Weapons > Guns' }, 'weapons'],
    [{ google_product_category: '421' }, 'alcohol'], [{ google_product_category: 'Food, Beverages & Tobacco > Beverages > Alcoholic Beverages > Wine' }, 'alcohol'], [{ product_type: 'Drinks > Red Wine' }, 'alcohol'],
    [{ google_product_category: '435' }, 'tobacco'], [{ product_type: 'Vapes' }, 'tobacco'], [{ product_type: 'CBD oil' }, 'drugs'],
    [{ google_product_category: '518' }, 'medicine'], [{ google_product_category: 'Health & Beauty > Health Care > Medicine & Drugs' }, 'medicine'],
    [{ google_product_category: '1813' }, 'finance'], [{ product_type: 'Loans' }, 'finance'], [{ product_type: 'Home, Bitcoin mining' }, 'crypto'],
    [{ google_product_category: '8472' }, 'gambling'], [{ product_type: 'Casino' }, 'gambling'], [{ google_product_category: '4914' }, 'dangerous-goods'],
  ])('%o is %s', async (extra, category) => {
    expect(await one(extra as unknown as Item)).toMatchObject({ category: { id: category } });
    expect(PROHIBITED_CATEGORIES).toContain(category);
  });

  it.each([
    {}, { adult: 'no' }, { adult: 'false' }, { google_product_category: '422' }, { google_product_category: 'Food, Beverages & Tobacco > Food Items > Bakery' },
    { product_type: 'Kitchen > Wine glasses' }, { product_type: 'Mature skin' }, { product_type: 'Drinks > Non-alcoholic beer' }, { title: 'Wine glass' }, { product_type: 'Trading cards' }, { google_product_category: '4082x' },
  ])('%o is not', async (extra) => {
    expect(await one(extra as Item)).toMatchObject({ category: { id: 'new-makers' } });
  });
});

describe('a whole list', () => {
  it('is refused when nothing in it can be used, or it is much shorter than before', async () => {
    await expect(take([])).rejects.toThrow('the list has no products');
    await expect(take([lamp({ price: '5' })])).rejects.toThrow('none of the 1 products in the list can be used');
    await expect(take(lamps(4), { known: 9 })).rejects.toThrow('it may be cut off');
    expect((await take(lamps(5), { known: 9 })).ads).toHaveLength(5);
  });

  it('gives at most 100 ads, and must still be whole after them', async () => {
    const { ads, lines } = await take(lamps(150));
    expect(ads).toHaveLength(100);
    expect(lines).toEqual(['lamps: only the first 100 products are used.']);
    await expect(take(xml(lamps(150)).slice(0, -20))).rejects.toThrow('cut off');
  });

  it('cannot fill the log, or write a line of its own in it', async () => {
    const { lines } = await take([lamp(), ...lamps(50).map((item) => ({ ...item, id: `x\n::error::${item.id}`, price: '' }))]);
    expect(lines).toHaveLength(21);
    expect(lines.join('')).not.toMatch(/\n/);
  });
});

describe('an approved shop', () => {
  let db: PGlite;
  let lists: Record<string, string | Error>;
  let log: string[];
  /** Store pages: /gone is gone, /away leads to another site. */
  const hop: Hop = async (url) => (url.pathname === '/gone' ? { status: 404, location: null }
    : url.pathname === '/away' ? { status: 302, location: 'https://elsewhere.example/' } : { status: 200, location: null });
  const run = () => refreshAds(jobCall(db), (line) => log.push(line), [], (link) => followLink(link, hop), (id, row) =>
    shopFeed(id, row, async (link) => {
      const list = lists[link] ?? new Error('address not found');
      if (list instanceof Error) throw list;
      return { body: Buffer.from(list), type: '' };
    }));
  const send = (items: Item[]) => {
    lists['https://lamps.example/list.xml'] = xml(items);
    return run();
  };
  const days = (count: number) => db.exec(`update products set last_seen_at = last_seen_at - interval '${count} days'`);
  const row = async (id = 'lamps') => (await db.query<Record<string, unknown>>('select * from sources where id = $1', [id])).rows[0];
  const why = async (id: string) => (await db.query<{ why_hidden: string | null }>('select why_hidden from ad_status where id = $1', [id])).rows[0]?.why_hidden;
  const ids = async () => (await shown(db)).map((ad) => ad.id);

  beforeAll(async () => {
    db = await migratedDb();
  });
  beforeEach(async () => {
    lists = {};
    log = [];
    await db.exec(`truncate sources, products, offers, media_assets, brands, merchants, hide_rules restart identity;
      insert into sources (id, name, is_on, store_hosts, channel, feed_url, ships_to)
      values ('lamps', 'Lamp House', true, '{lamps.example}', 'New makers', 'https://lamps.example/list.xml', '{LB,US}')`);
  });

  it('is none until the owner adds one', async () => {
    expect((await (await migratedDb()).query('select id from sources where feed_url is not null')).rows).toEqual([]);
  });

  it('has its ads on the page by itself, with where they come from', async () => {
    expect(await send([lamp({ title: '<img src=x onerror=alert(1)>' })])).toBe(true);
    expect(await shown(db, 'id, source_name, title, shop, category, link, channel, from_shop, monetisation, price_minor, ships_to, turn')).toEqual([{
      id: 'lamps:1', source_name: 'Lamp House', title: '<img src=x onerror=alert(1)>', shop: 'Lamp House', category: 'New makers', link: 'https://lamps.example/1',
      channel: 'New makers', from_shop: true, monetisation: 'none', price_minor: 1999, ships_to: ['LB', 'US'], turn: 1,
    }]);
    expect(await row()).toMatchObject({ last_problem: null, last_note: null });
  });

  it('shows no ad without a link to its own store, and none of a refused kind', async () => {
    await send([lamp(), lamp({ id: '2', link: '' }), lamp({ id: '3', link: 'https://lamps.example/gone' }), lamp({ id: '4', link: 'https://lamps.example/away' }),
      lamp({ id: '5', link: 'https://elsewhere.example/5' }), lamp({ id: '6', link: 'http://lamps.example/6' }), lamp({ id: '7', link: 'javascript:alert(1)' }),
      lamp({ id: '8', product_type: 'Wine' }), lamp({ id: '9', adult: 'yes' }), lamp({ id: '10', link: 'https://192.168.1.1/' })]);
    expect(await ids()).toEqual(['lamps:1']);
    expect(await why('lamps:2')).toBeUndefined(); // not even stored
    expect(await why('lamps:3')).toBe('link problem: page gone (404)');
    for (const id of ['4', '5']) expect(await why(`lamps:${id}`)).toBe('link leads to elsewhere.example, not to a store of this source');
    expect(await why('lamps:6')).toBe('link problem: not https');
    expect(await why('lamps:7')).toBeUndefined();
    for (const id of ['8', '9']) expect(await why(`lamps:${id}`)).toBe('banned kind of product');
    expect(await why('lamps:10')).toContain('a number instead of a store address');
  });

  it('shows no ad whose picture the page would not load, and says where the pictures are', async () => {
    expect(await send([lamp(), lamp({ id: '2', image_link: 'https://img.lamps.example/2.jpg' }), lamp({ id: '3', image_link: 'http://cdn.shopify.com/3.jpg' }),
      lamp({ id: '4', additional_image_link: 'https://img.lamps.example/4.jpg' })])).toBe(true);
    expect(await ids()).toEqual(['lamps:1', 'lamps:4']);
    expect(await shown(db, 'media')).not.toContain('img.lamps.example');
    expect(await why('lamps:2')).toBe('no picture or video');
    expect((await row())?.last_note).toMatch(/^2 ads are hidden: their pictures are on https:\/\/img\.lamps\.example, http:\/\/cdn\.shopify\.com, /);
    await send([lamp()]);
    expect((await row())?.last_note).toBeNull();
  });

  it('keeps one ad down with one change, also when its size sells out or the shop drops it and sends it again', async () => {
    const size = (id: string, extra: Item = {}) => lamp({ id, item_group_id: 'shoe', ...extra });
    await send([lamp(), size('40'), size('41')]);
    expect(await ids()).toEqual(['lamps:1', 'lamps:shoe']);
    await db.exec("update products set status = 'hidden' where id = 'lamps:shoe'");
    expect(await ids()).toEqual(['lamps:1']);
    await send([lamp(), size('40', { availability: 'out_of_stock' }), size('41')]);
    expect(await ids()).toEqual(['lamps:1']);
    await days(1);
    await send([lamp()]);
    await days(40);
    await send([lamp()]);
    await send([lamp(), size('41')]);
    expect(await ids()).toEqual(['lamps:1']);
    expect(await why('lamps:shoe')).toBe('status is hidden');
  });

  it('goes with one change, and stays away after the next runs', async () => {
    await send(lamps(3));
    await db.exec("update sources set is_on = false where id = 'lamps'");
    expect(await ids()).toEqual([]);
    await days(1);
    expect(await send(lamps(3))).toBe(true);
    expect(await ids()).toEqual([]);
    expect(log.at(-1)).toBe('No source is on. Nothing to bring in.');
    await days(30);
    await run();
    expect((await db.query('select id from products')).rows).toEqual([]);
  });

  it('loses the ads it no longer sends, but none to a broken, empty or half list', async () => {
    await send(lamps(10));
    await days(1);
    const whole = xml(lamps(10));
    for (const [list, problem] of [
      [new Error('the list is larger than 20 MB'), 'larger than'],
      ['', 'no products'],
      ['<!doctype html><html></html>', 'not a product list'],
      [xml([]), 'no products'],
      [whole.slice(0, -30), 'cut off'],
      [xml(lamps(4)), 'may be cut off'],
      [xml(lamps(10).map((item) => ({ ...item, price: '5' }))), 'none of the 10 products'],
    ] as const) {
      lists['https://lamps.example/list.xml'] = list;
      expect(await run(), problem).toBe(false);
      expect((await row())?.last_problem).toContain(problem);
      expect(await shown(db), problem).toHaveLength(10);
    }
    expect(await send(lamps(8))).toBe(true);
    expect(await shown(db)).toHaveLength(8);
    // A shop that really has fewer products now is not locked out for ever.
    expect(await send(lamps(2))).toBe(false);
    await days(3);
    expect(await ids()).toEqual([]);
    expect(await send(lamps(2))).toBe(true);
    expect(await ids()).toEqual(['lamps:1', 'lamps:2']);
  });

  it('does not stop or crowd out the others when it is broken, slow or big', async () => {
    await db.exec(`insert into sources (id, name, is_on, store_hosts, channel, feed_url, ships_to) values
      ('broken', 'B', true, '{b.example}', 'New makers', 'https://b.example/list', '{LB}'),
      ('a-small', 'S', true, '{lamps.example}', 'New makers', 'https://s.example/list', '{*}');
      insert into sources (id, name, is_on, store_hosts) values ('nothing', 'N', true, '{n.example}')`);
    lists['https://s.example/list'] = 'id,title,link,image_link,price,availability\n1,Paper Boats,https://lamps.example/1,https://cdn.shopify.com/1.jpg,0 USD,in_stock\n';
    expect(await send(lamps(80))).toBe(false);
    expect((await row('broken'))?.last_problem).toBe('address not found');
    expect((await row('nothing'))?.last_problem).toBe('there is no code for this source, and no feed_url in its row');
    expect(await ids()).toHaveLength(81);
    // The page asks for the first 60 in this order. The big shop's ads are newer, and the small one still gets its turn.
    const first = (await db.query<{ id: string }>('select id from ads order by turn, added_at desc limit 2')).rows.map((ad) => ad.id.split(':')[0]);
    expect(first.sort()).toEqual(['a-small', 'lamps']);
  });

  it('is stopped after 10 minutes, so the hour of the job is not used up', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      lists['https://lamps.example/list.xml'] = xml(lamps(100));
      const slow = async () => (vi.advanceTimersByTime(15_000), { finalHost: null, problem: 'too slow' });
      expect(await refreshAds(jobCall(db), () => {}, [], slow, (id, shop) => shopFeed(id, shop, async () => ({ body: Buffer.from(xml(lamps(100))), type: '' })))).toBe(false);
    } finally {
      vi.useRealTimers();
    }
    expect((await row())?.last_problem).toContain('longer than 10 minutes');
  });

  it('can be added just as the README says, off at first, and so can a maker', async () => {
    const readme = readFileSync(new URL('../../prototype/web-ad-feed/README.md', import.meta.url), 'utf8');
    const block = (kind: string) => (readme.replaceAll('\r\n', '\n').split(`\`\`\`${kind}\n`)[1]?.split('```')[0] ?? '').replace(/^ {3}/gm, '');
    await db.exec(block('sql'));
    expect(await row('lamp-house')).toMatchObject({ is_on: false, channel: 'New makers', ships_to: ['LB', 'US'] });
    await db.exec("update sources set is_on = true, feed_url = 'https://m.example/list.csv', store_hosts = '{store.steampowered.com}', ships_to = '{*}' where id = 'lamp-house'");
    lists['https://m.example/list.csv'] = block('csv');
    await send([lamp()]);
    expect(await shown(db, 'title, shop, source_name, price_minor')).toContainEqual({ title: 'Paper Boats, a calm game', shop: 'Steam', source_name: 'Lamp House', price_minor: 499 });
  });

  it('needs https and its countries', async () => {
    for (const change of ["feed_url = 'http://lamps.example/'", "feed_url = 'file:///etc/passwd'", "ships_to = '{}'", "ships_to = '{Lebanon}'", "ships_to = '{lb}'", "ships_to = '{*,LB}'", 'ships_to = null']) {
      await expect(db.exec(`update sources set ${change} where id = 'lamps'`), change).rejects.toThrow(/check constraint/);
    }
  });
});
