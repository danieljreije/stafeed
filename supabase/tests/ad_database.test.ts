// The ad database (#88): who may read and change what, why an ad is hidden,
// the filter rules, and the daily job writing into the real tables. Every
// check runs as the role that will do it on Supabase, never as a superuser.

import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { PROHIBITED_CATEGORIES } from '../functions/_shared/prohibited.ts';
import ruleCases from '../../shared/ads/hide_rule_cases.json' with { type: 'json' };
import { main, refreshAds, supabaseCall, type CallDatabase, type ImportedAd, type SourceAdapter } from '../jobs/ad_import.ts';
import { migratedDb } from './support/migrated_db.ts';

type Role = 'anon' | 'authenticated' | 'service_role';

async function as<T>(db: PGlite, role: Role, run: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  try {
    return await run();
  } finally {
    await db.exec('reset role');
  }
}

/** The database functions as the job's own role, as Supabase's web API would call them. */
const jobCall = (db: PGlite): CallDatabase => async (name, args) => {
  const keys = Object.keys(args);
  const values = Object.values(args).map((v) => (v !== null && typeof v === 'object' ? JSON.stringify(v) : v));
  const { rows } = await as(db, 'service_role', () =>
    db.query<{ value: unknown }>(`select * from ${name}(${keys.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as t(value)`, values),
  );
  return name === 'start_ad_run' ? rows.map((r) => r.value) : rows[0]?.value;
};

const lamp: ImportedAd = {
  id: '1',
  title: 'Desk lamp',
  brand: 'Lumen',
  shop: 'Lamp House',
  category: { id: 'lighting', label: 'Lighting' },
  price: { minorUnits: 1999, currency: 'USD' },
  availability: 'in_stock',
  shipsTo: ['LB', 'US'],
  url: 'https://go.network.example/1',
  monetisation: 'none',
  media: [{ kind: 'image', url: 'https://cdn.shopify.com/a.jpg' }],
};

const adapter = (ads: unknown[] | Error, id = 'lamps'): SourceAdapter => ({
  id,
  rights: 'test',
  fetchAds: async () => {
    if (ads instanceof Error) throw ads;
    return ads as ImportedAd[];
  },
});

async function bringIn(db: PGlite, ads: unknown[] | Error, finalHost: string | null = 'lamps.example', problem: string | null = null) {
  const lines: string[] = [];
  const ok = await refreshAds(jobCall(db), (line) => lines.push(line), [adapter(ads)], async () => ({ finalHost, problem }));
  return { ok, lines };
}

const shown = (db: PGlite) =>
  as(db, 'anon', async () => (await db.query<{ id: string; ships_to: string[] }>('select id, ships_to from ads order by id')).rows);
const why = async (db: PGlite, id = 'lamps:1') =>
  (await db.query<{ why_hidden: string | null }>('select why_hidden from ad_status where id = $1', [id])).rows[0]?.why_hidden;

/** Back to one source that is on and nothing else: starting a new Postgres per test takes a second each. */
async function reset(db: PGlite) {
  await db.exec('truncate sources, products, offers, media_assets, brands, merchants, hide_rules restart identity');
  await db.query('delete from categories where id <> all ($1)', [[...PROHIBITED_CATEGORIES]]);
  await db.exec("insert into sources (id, name, is_on, store_hosts) values ('lamps', 'Lamps', true, '{lamps.example}')");
}

let db: PGlite;
beforeAll(async () => {
  db = await migratedDb();
});
beforeEach(() => reset(db));

describe.each([false, true])('access (new tables open by default: %s)', (openDefaults) => {
  const tables = ['ad_status', 'sources', 'products', 'offers', 'media_assets', 'merchants', 'brands', 'categories'];

  let db: PGlite;
  beforeAll(async () => {
    db = await migratedDb({ openDefaults });
    await reset(db);
    await db.exec(`
      insert into hide_rules (word, note) values ('gun', 'secret note');
      insert into hide_rules (word, is_on) values ('off', false);
    `);
    await bringIn(db, [lamp]);
  });

  it('lets the public key read the ads that passed, and the rules that are on', async () => {
    expect((await shown(db)).map((ad) => ad.id)).toEqual(['lamps:1']);
    const { rows } = await as(db, 'anon', () => db.query('select word from hide_rules'));
    expect(rows).toEqual([{ word: 'gun' }]);
  });

  it.each(tables)('keeps %s from the public key and from signed-in people', async (table) => {
    for (const role of ['anon', 'authenticated'] as const) {
      await expect(as(db, role, () => db.query(`select * from ${table}`))).rejects.toThrow(/permission denied/);
    }
  });

  it('keeps the notes on rules, and everything else, from the wrong reader', async () => {
    await expect(as(db, 'anon', () => db.query('select note from hide_rules'))).rejects.toThrow(/permission denied/);
    await expect(as(db, 'anon', () => db.query('select * from hide_rules'))).rejects.toThrow(/permission denied/);
    await expect(as(db, 'authenticated', () => db.query('select * from ads'))).rejects.toThrow(/permission denied/);
    const { fields } = await as(db, 'anon', () => db.query('select * from ads'));
    expect(fields.map((f) => f.name)).toEqual([
      'id', 'source_name', 'title', 'shop', 'category', 'link', 'price_minor', 'currency', 'monetisation', 'ships_to',
      'media', 'ends_at', 'added_at',
    ]);
  });

  it('lets the public key change nothing', async () => {
    const { rows: allowed } = await db.query(`
      select role, relname, right_name from pg_class,
        unnest(array['anon', 'authenticated']) role, unnest(array['insert', 'update', 'delete', 'truncate', 'references', 'trigger']) right_name
      where relnamespace = 'public'::regnamespace and relkind in ('r', 'v')
        and (has_table_privilege(role, oid, right_name)
          or (right_name in ('insert', 'update', 'references') and has_any_column_privilege(role, oid, right_name)))`);
    expect(allowed).toEqual([]);
    for (const sql of [
      "insert into hide_rules (word) values ('x')",
      'update hide_rules set is_on = false',
      'delete from hide_rules',
      'update sources set is_on = true',
      "update products set title = 'x'",
      'delete from offers',
      'truncate media_assets',
    ]) {
      await expect(as(db, 'anon', () => db.query(sql)), sql).rejects.toThrow(/permission denied/);
    }
    for (const sql of ['delete from ads', "update ads set title = 'x'"]) {
      await expect(as(db, 'anon', () => db.query(sql)), sql).rejects.toThrow();
    }
    for (const sql of ['select start_ad_run()', "select save_ads('lamps', '[]')", "select finish_ad_run('lamps', null)"]) {
      await expect(as(db, 'anon', () => db.query(sql)), sql).rejects.toThrow(/permission denied for function/);
    }
  });

  it('gives the job no right to switch a source on, change a rule or lift a ban', async () => {
    for (const sql of [
      'update sources set is_on = true',
      "update sources set store_hosts = '{evil.example}'",
      'update categories set prohibited = false',
      "insert into hide_rules (word) values ('x')",
      'delete from sources',
    ]) {
      await expect(as(db, 'service_role', () => db.query(sql)), sql).rejects.toThrow(/permission denied/);
    }
  });
});

describe('an ad is hidden', () => {
  beforeEach(async () => {
    await bringIn(db, [lamp]);
    expect(await why(db)).toBeNull();
    expect(await shown(db)).toHaveLength(1);
  });

  // Each change breaks one thing about an ad that was shown a moment ago.
  it.each([
    ["update sources set is_on = false", 'source is off'],
    ["update products set status = 'hidden'", 'status is hidden'],
    ["update categories set prohibited = true where id = 'lighting'", 'banned kind of product'],
    ['delete from media_assets', 'no picture or video'],
    ["update offers set availability = 'out_of_stock'", 'out of stock'],
    ["update offers set ends_at = now() - interval '1 second'", 'offer has ended'],
    ["update products set last_seen_at = now() - interval '73 hours'", 'not seen for 3 days'],
    ['update offers set last_checked_at = null', 'link not checked yet'],
    ["update offers set destination_url = 'https://elsewhere.example/'", 'link not checked yet'],
    ["update offers set link_problem = 'too slow'", 'link problem: too slow'],
    ["update sources set store_hosts = '{other.example}'", 'link leads to lamps.example, not to a store of this source'],
    ["insert into hide_rules (word) values ('lamp')", 'filter rule 1'],
    ["insert into hide_rules (country) values ('LB'), ('US')", 'filter rules in every country it ships to'],
  ])('after: %s', async (sql, reason) => {
    await db.exec(sql);
    expect(await why(db)).toBe(reason);
    expect(await shown(db)).toEqual([]);
  });

  it('and comes back when the source or the rule is switched back', async () => {
    await db.exec("update sources set is_on = false; insert into hide_rules (word) values ('lamp');");
    expect(await why(db)).toBe('source is off; filter rule 1');
    await db.exec('update sources set is_on = true; update hide_rules set is_on = false;');
    expect(await shown(db)).toHaveLength(1);
  });

  it('only in the country a rule names', async () => {
    await db.exec("insert into hide_rules (word, country) values ('lamp', 'LB')");
    expect(await shown(db)).toEqual([{ id: 'lamps:1', ships_to: ['US'] }]);
  });
});

describe('the store of a link', () => {
  it.each([
    ['epicgames.com', true],
    ['store.epicgames.com', true],
    ['evil-epicgames.com', false],
    ['epicgames.com.evil.com', false],
    ['com', false],
    ['', false],
    [null, false],
  ])('%s', async (host, passes) => {
    await db.exec("update sources set store_hosts = '{itch.io,epicgames.com}'");
    await bringIn(db, [lamp], host);
    expect((await shown(db)).length).toBe(passes ? 1 : 0);
  });

  it('is a plain address: no link, no star, no bare ending', async () => {
    for (const hosts of ['{}', '{com}', '{https://a.com}', '{*.a.com}', '{A.com}', '{a.com/x}']) {
      await expect(db.query('update sources set store_hosts = $1', [hosts]), hosts).rejects.toThrow(/store_hosts/);
    }
  });
});

describe('filter rules on stored ads', () => {
  it.each(ruleCases)('$name', async ({ rule, ad, hidden }) => {
    const { host, title, price_minor, currency } = { host: 'lamps.example', title: 'Desk lamp', price_minor: 1999, currency: 'USD', ...ad };
    await db.exec(`update sources set store_hosts = '{${host}}'`);
    await bringIn(db, [{ ...lamp, title, price: { minorUnits: price_minor, currency } }], host);
    const columns = Object.keys(rule);
    await db.query(
      `insert into hide_rules (${columns.join(', ')}) values (${columns.map((_, i) => `$${i + 1}`).join(', ')})`,
      Object.values(rule),
    );
    const inLebanon = (await shown(db)).some((row) => row.ships_to.includes('LB'));
    expect(inLebanon).toBe(!hidden);
  });

  it('refuse a rule that would hide everything or could never match', async () => {
    for (const values of ["(word) values ('')", "(word) values ('-')", "(word) values ('!!!')", "(note) values ('x')", '(price_over) values (5)', "(currency) values ('USD')",
      "(shop) values ('https://a.com')", "(country) values ('Lebanon')", "(price_over, currency) values (5, 'usd')"]) {
      await expect(db.query(`insert into hide_rules ${values}`), values).rejects.toThrow(/check constraint/);
    }
  });
});

describe('the daily job', () => {
  it('leaves out a broken or hostile ad on its own, and keeps the rest', async () => {
    const { ok, lines } = await bringIn(db, [
      null,
      7,
      { ...lamp, id: 'no-title', title: '  ' },
      { ...lamp, id: 'no-link', url: undefined },
      { ...lamp, id: 'script', url: 'javascript:alert(1)' },
      { ...lamp, id: 'price', price: { minorUnits: 'x', currency: 'USD' } },
      { ...lamp, id: 'media', media: 'x' },
      { ...lamp, id: 'odd', title: 'Lamp \0 \ud83d', category: { id: "x'; drop table ads; --", label: 'x' } },
      { ...lamp, id: 'html', title: '<img src=x onerror=alert(1)>\0' },
      lamp,
    ]);
    expect(ok).toBe(true);
    expect((await shown(db)).map((ad) => ad.id)).toEqual(['lamps:1', 'lamps:html']);
    expect(lines.filter((line) => line.startsWith('left out'))).toHaveLength(8);
    expect(lines.at(-1)).toBe('lamps: 2 ads saved, 8 left out.');
  });

  it('refreshes an ad in place, and cannot lift a ban or undo a hide by hand', async () => {
    await bringIn(db, [lamp]);
    await db.exec("update products set status = 'hidden'");
    await bringIn(db, [{ ...lamp, title: 'New lamp', media: [{ kind: 'video', url: 'https://cdn.shopify.com/a.mp4' }] },
      { ...lamp, id: '2', category: { id: 'weapons', label: 'Toys' } }]);
    const { rows } = await db.query('select title, why_hidden, media from ad_status order by id');
    expect(rows).toEqual([
      { title: 'New lamp', why_hidden: 'status is hidden', media: [{ kind: 'video', url: 'https://cdn.shopify.com/a.mp4', poster_url: null }] },
      expect.objectContaining({ why_hidden: 'banned kind of product' }),
    ]);
  });

  it('hides an ad whose link check failed', async () => {
    await bringIn(db, [lamp], null, 'leads to a private address');
    expect(await why(db)).toBe('link problem: leads to a private address');
    expect(await shown(db)).toEqual([]);
  });

  it('goes on with the next source when one fails, and says so', async () => {
    await db.exec("insert into sources (id, name, is_on, store_hosts) values ('broken', 'B', true, '{b.example}'), ('off', 'O', false, '{o.example}')");
    const asked: string[] = [];
    const sources = [adapter(new Error('source is down'), 'broken'), adapter([lamp]), adapter([], 'off')].map((s) => ({
      ...s,
      fetchAds: () => (asked.push(s.id), s.fetchAds()),
    }));
    const ok = await refreshAds(jobCall(db), () => {}, sources, async () => ({ finalHost: 'lamps.example', problem: null }));
    expect(ok).toBe(false);
    expect(asked).toEqual(['broken', 'lamps']); // never one that is off
    expect(await shown(db)).toHaveLength(1);
    const { rows } = await db.query('select id, last_problem from sources where last_run_at is not null order by id');
    expect(rows).toEqual([{ id: 'broken', last_problem: 'source is down' }, { id: 'lamps', last_problem: null }]);
  });

  it('deletes ads nobody sent for 30 days, also of a source that is off', async () => {
    await bringIn(db, [lamp]);
    await db.exec("update sources set is_on = false; update products set last_seen_at = now() - interval '31 days'");
    await bringIn(db, []);
    expect((await db.query('select id from offers union all select product_id from media_assets')).rows).toEqual([]);
  });

  it('ends quietly when the address or the key is not set', async () => {
    const send = () => Promise.reject(new Error('must not be called'));
    for (const env of [{}, { SUPABASE_URL: 'https://x.example' }, { SUPABASE_URL: '', SUPABASE_SECRET_KEY: '' }]) {
      const lines: string[] = [];
      expect(await main(env, (line) => lines.push(line), send)).toBe(0);
      expect(lines.join()).toContain('not set up');
    }
  });

  it('sends the key only in its header, only over https, and never prints it', async () => {
    const env = { SUPABASE_URL: 'https://x.example', SUPABASE_SECRET_KEY: 'top-secret' };
    const requests: Request[] = [];
    const lines: string[] = [];
    const code = await main(env, (line) => lines.push(line), async (url, init) => {
      requests.push(new Request(url as URL, init));
      return new Response('{"message":"no"}', { status: 401 });
    });
    expect(code).toBe(1);
    expect(requests.map((r) => [r.url, r.headers.get('apikey')])).toEqual([['https://x.example/rest/v1/rpc/start_ad_run', 'top-secret']]);
    expect(lines.join()).toContain('401');
    expect(lines.join()).not.toContain('top-secret');
    expect(() => supabaseCall('http://x.example', 'k')).toThrow(/https/);
  });
});
