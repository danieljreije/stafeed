// Run: node prototype/web-ad-feed/database.test.mjs
// The page's side of the ad database (#88): off, down, hostile rows, and the filter rules on live ads.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEDIA_HOSTS, toCard } from './site/catalog.js';
import { DATABASE, cleanRules, hides, loadAds, loadRules, narrowPrice, toStoredCard } from './site/database.js';

const here = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const row = (extra = {}) => ({
  id: 'lamps:1',
  source_name: 'Lamps',
  title: 'Desk lamp',
  shop: 'Lamp House',
  link: 'https://lamps.example/1',
  price_minor: 1999,
  currency: 'USD',
  monetisation: 'none',
  media: [{ kind: 'image', url: 'https://cdn.shopify.com/a.jpg', poster_url: null }],
  ends_at: null,
  ...extra,
});

// The address: one place in the code, and the same one in both security policies. So are the media hosts.
const policies = [here('./site/_headers').match(/Content-Security-Policy: (.*)/)[1], here('./site/index.html').match(/Content-Security-Policy" content="([^"]*)"/)[1]];
for (const policy of policies) {
  const allowed = (name) => policy.match(new RegExp(`${name} ([^;]*)`))[1].split(' ');
  assert.ok(allowed('connect-src').includes(DATABASE.url), 'the page may reach the database');
  for (const host of MEDIA_HOSTS) assert.ok(allowed('img-src').includes(`https://${host}`) && allowed('media-src').includes(`https://${host}`), host);
}
assert.ok(!DATABASE.key || DATABASE.key.startsWith('sb_publishable_'), 'only ever the public key');

// Off, down, refusing: no request without a key, and every failure is a rejection the page ignores.
const database = { url: 'https://db.example', key: 'k' };
const requests = [];
const answer = (reply) => {
  globalThis.fetch = async (url, options) => {
    requests.push({ url: new URL(url), options });
    return reply();
  };
};
answer(() => assert.fail('no request when the database is off'));
assert.deepEqual(await loadAds('LB', { ...database, key: '' }), []);
assert.deepEqual(await loadRules({ ...database, key: '' }), []);
assert.equal(requests.length, 0, 'an empty key asks nothing');
for (const status of [401, 403, 404, 500, 540]) {
  answer(() => new Response('[]', { status })); // read as an empty list it would wipe the saved rules
  await assert.rejects(loadAds('LB', database));
  await assert.rejects(loadRules(database));
}
for (const body of ['<html>', '{"a":1}', 'null']) {
  answer(() => new Response(body));
  await assert.rejects(loadAds('LB', database));
}

// What it asks: only ads for this country, and never the columns it may not read.
requests.length = 0;
answer(() => Response.json([row(), null, row({ id: 'bad', link: 'javascript:alert(1)' })]));
assert.deepEqual((await loadAds('LB', database)).map((card) => card.id), ['lamps:1'], 'a bad row is left out on its own');
await loadAds('', database);
assert.equal(requests[0].url.searchParams.get('ships_to'), 'cs.{LB}');
assert.equal(requests[1].url.searchParams.has('ships_to'), false);
assert.equal(requests[0].options.headers.apikey, 'k');
assert.ok(requests[0].options.signal instanceof AbortSignal, 'a slow answer is dropped');

// Stored ads become cards by the same rules as Shopify's.
const card = toStoredCard(row());
assert.equal(card.seller, 'Lamp House');
assert.equal(card.from, 'Lamps');
assert.equal(card.earns, false);
assert.deepEqual(card.images, ['https://cdn.shopify.com/a.jpg']);
assert.equal(toStoredCard(row({ monetisation: 'affiliate' })).earns, true, 'an ad that earns says so');
assert.equal(toStoredCard(row({ title: '<img src=x onerror=alert(1)>' })).title, '<img src=x onerror=alert(1)>', 'kept as text, which is how the page shows it');
assert.equal(toStoredCard(row({ title: 'x'.repeat(5000) })).title.length, 200);
for (const bad of [null, 7, 'x', [], row({ id: 5 }), row({ id: '' }), row({ title: ' ' }), row({ shop: {} }), row({ source_name: null }), row({ link: 'http://lamps.example' }),
  row({ link: 'https://user:pass@lamps.example' }), row({ link: 'data:text/html,x' }), row({ media: null }), row({ media: [null] }), row({ media: 'x' }),
  row({ media: [{ kind: 'image', url: 'https://tracker.example/a.jpg' }] }), row({ media: [{ kind: 'script', url: 'https://cdn.shopify.com/a.js' }] }),
  row({ ends_at: '2020-01-01T00:00:00Z' }), row({ ends_at: 'soon' })]) {
  assert.equal(toStoredCard(bad), null, JSON.stringify(bad));
}
const clip = toStoredCard(row({ media: [{ kind: 'video', url: 'https://cdn.shopify.com/a.mp4', poster_url: 'https://tracker.example/p.jpg' }] }));
assert.equal(clip.video, 'https://cdn.shopify.com/a.mp4');
assert.equal(clip.poster, null, 'a poster from elsewhere is dropped');

// Filter rules on live ads: the same cases as the database (supabase/tests/ad_database.test.ts), on a real Shopify card.
const cases = JSON.parse(here('../../shared/ads/hide_rule_cases.json'));
for (const { name, rule, ad, hidden } of cases) {
  const { host, title, price_minor, currency } = { host: 'lamps.example', title: 'Desk lamp', price_minor: 1999, currency: 'USD', ...ad };
  const live = toCard({
    id: 'gid://shopify/p/1',
    title,
    media: [{ type: 'image', url: 'https://cdn.shopify.com/a.jpg' }],
    variants: [{ url: `https://${host}/p`, price: { amount: price_minor, currency }, seller: { name: 'Lamp House' } }],
  }, { photos: true });
  const rules = cleanRules([rule]);
  assert.equal(rules.length, 1, name);
  assert.equal(hides(rules, { ...live, categories: ['hg', 'Home', 'Lighting'] }, 'LB'), hidden, name);
}
assert.ok(cases.length > 20);
assert.equal(hides([], card, 'LB'), false, 'no rules, nothing hidden');
// The feed asks about a whole search before it knows any ad: only a rule about its category or country may match.
for (const rule of [{ word: 'gun' }, { word: '-' }, { shop: 'x' }, { price_under: 5, currency: 'USD' }, { price_over: 0, currency: 'USD' }, { category: 'Shoes', word: 'gun' }]) {
  assert.equal(hides(cleanRules([rule]), { categories: ['aa', 'Fashion', 'Shoes'] }, 'LB'), false, JSON.stringify(rule));
}
assert.equal(hides(cleanRules([{ category: 'Shoes' }]), { categories: ['aa', 'Fashion', 'Shoes'] }, 'LB'), true);

// A rule that is not understood hides nothing, instead of everything.
for (const bad of [null, 'x', {}, { note: 'x' }, { word: 5 }, { word: ' ' }, { word: '-' }, { word: '!!!' }, { shop: 'a', word: {} }, { price_over: 5 }, { price_over: '5', currency: 'USD' }, { currency: 'USD' }]) {
  assert.deepEqual(cleanRules([bad]), [], JSON.stringify(bad));
}
assert.deepEqual(cleanRules({}), []);
assert.deepEqual(cleanRules(cleanRules([{ word: 'gun' }])), cleanRules([{ word: 'gun' }]), 'saved rules read back the same');

// Prices: an ad without one never matches, and dollar rules go into the search, because Shopify answers in other currencies.
const under = cleanRules([{ price_under: 5, currency: 'USD' }]);
assert.equal(hides(under, { title: 'Lamp' }, 'LB'), false);
const over = (extra) => cleanRules([{ price_over: 500, currency: 'USD', ...extra }]);
assert.deepEqual(narrowPrice(over(), undefined, [], 'LB'), { max: 500 });
assert.deepEqual(narrowPrice(over(), { min: 250 }, [], 'LB'), { min: 250, max: 500 }, 'with the Shopper’s own filter');
assert.deepEqual(narrowPrice(over(), { max: 25 }, [], 'LB'), { max: 25 });
assert.deepEqual(narrowPrice(under, undefined, [], 'LB'), { min: 5 });
assert.equal(narrowPrice(over({ word: 'lamp' }), undefined, [], 'LB'), undefined, 'a rule about some ads only does not limit the search');
assert.equal(narrowPrice(over({ country: 'US' }), undefined, [], 'LB'), undefined);
assert.equal(narrowPrice(over({ currency: 'EUR' }), undefined, [], 'LB'), undefined);
assert.equal(narrowPrice(over({ category: 'Shoes' }), undefined, ['hg', 'Home', 'Lighting'], 'LB'), undefined);
assert.deepEqual(narrowPrice(over({ category: 'home' }), undefined, ['hg', 'Home', 'Lighting'], 'LB'), { max: 500 });
assert.equal(narrowPrice([], undefined, [], 'LB'), undefined, 'no rules: the search is unchanged');
console.log('ok');
