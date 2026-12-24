// Run: node prototype/web-ad-feed/database.test.mjs
// The page's side of the ad database (#88): off, down, hostile rows, and the filter rules on live ads.
// Also the rules page and "Report this ad" (#78), which hold for ads from the database and from Shopify.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MEDIA_HOSTS, toCard } from './site/catalog.js';
import { DATABASE, FOR_YOU, SHOPS, channelsOf, cleanRules, hides, loadAds, loadRules, narrowPrice, storedIn, toStoredCard } from './site/database.js';
import { CONTACT, reportLink } from './site/report.js';
import { ALL_KINDS } from './site/taxonomy.js';

const here = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const row = (extra = {}) => ({
  id: 'lamps:1',
  source_name: 'Lamps',
  channel: 'Shops',
  credit_url: null,
  category: 'Lighting',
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
for (const bad of [null, 7, 'x', [], row({ id: 5 }), row({ id: '' }), row({ title: ' ' }), row({ shop: {} }), row({ source_name: null }), row({ channel: null }), row({ credit_url: 'javascript:alert(1)' }), row({ credit_url: 5 }), row({ link: 'http://lamps.example' }),
  row({ link: 'https://user:pass@lamps.example' }), row({ link: 'data:text/html,x' }), row({ media: null }), row({ media: [null] }), row({ media: 'x' }),
  row({ media: [{ kind: 'image', url: 'https://tracker.example/a.jpg' }] }), row({ media: [{ kind: 'script', url: 'https://cdn.shopify.com/a.js' }] }),
  row({ ends_at: '2020-01-01T00:00:00Z' }), row({ ends_at: 'soon' })]) {
  assert.equal(toStoredCard(bad), null, JSON.stringify(bad));
}
const clip = toStoredCard(row({ media: [{ kind: 'video', url: 'https://cdn.shopify.com/a.mp4', poster_url: 'https://tracker.example/p.jpg' }] }));
assert.equal(clip.video, 'https://cdn.shopify.com/a.mp4');
assert.equal(clip.poster, null, 'a poster from elsewhere is dropped');

// Free games (#79): they read as free, link back, and belong to a kind taste can learn.
const game = (extra = {}) => row({ id: 'gamerpower:1', source_name: 'GamerPower', channel: 'Free stuff', credit_url: 'https://www.gamerpower.com/', title: 'Paper Boats',
  shop: 'Epic Games Store', category: 'Free games', price_minor: 0, media: [{ kind: 'image', url: 'https://www.gamerpower.com/offers/1b/a.jpg' }], ...extra });
const free = toStoredCard(game());
assert.equal(free.price, 'Free');
assert.equal(free.earns, false);
assert.equal(free.credit, 'https://www.gamerpower.com/');
assert.ok(ALL_KINDS.includes(free.kind));
assert.equal(card.price, '$19.99');
assert.equal(card.free, false);
assert.equal(card.credit, null);
assert.equal(card.kind, 'hg/Lighting', 'a stored lamp teaches the same as a lamp from Shopify');
assert.equal(toStoredCard(row({ category: 'Boats' })).kind, undefined, 'an unknown category still shows');

// Channels: a name appears with its first ad and goes with its last, and a new one needs no code.
const now = Date.parse('2027-01-01T00:00:00Z');
const film = { ...free, id: 'film', channel: 'Brand films' };
const over = { ...free, id: 'over', endsAt: now };
assert.deepEqual(channelsOf([], FOR_YOU, now), [], 'no stored ads: nothing to choose, as before');
assert.deepEqual(channelsOf([card], FOR_YOU, now), [], 'stored shop ads are in Shops already');
assert.deepEqual(channelsOf([over], FOR_YOU, now), [], 'an offer that is over does not count');
assert.deepEqual(channelsOf([free, card, free], SHOPS, now), [FOR_YOU, SHOPS, 'Free stuff']);
assert.deepEqual(channelsOf([free, film], FOR_YOU, now), [FOR_YOU, SHOPS, 'Free stuff', 'Brand films']);
assert.deepEqual(channelsOf([], 'Free stuff', now), [FOR_YOU, SHOPS, 'Free stuff'], 'whoever is in it can still leave');
const all = [free, film, card, over];
const ids = (channel, seen = []) => storedIn(channel, all, new Set(seen), now).map((c) => c.id);
assert.deepEqual(ids(FOR_YOU), ['gamerpower:1', 'film', 'lamps:1']);
assert.deepEqual(ids(SHOPS), ['lamps:1']);
assert.deepEqual(ids('Free stuff'), ['gamerpower:1'], 'never one that is over');
assert.deepEqual(ids(FOR_YOU, ['film']), ['gamerpower:1', 'lamps:1']);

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

// "Report this ad": the message says which ad it is, for a live ad, a stored one and a free game, whatever the shop wrote.
const letter = (ad) => {
  const url = reportLink(ad);
  assert.ok(url.startsWith(`mailto:${CONTACT}?subject=`) && url.length < 2000, `${url.length} characters`);
  assert.match(url, /^[\w:@.?=&%*-]+$/, 'nothing that a mail app could read as something else');
  assert.ok(url.split('&').length === 2 && !url.includes('+'), 'only our own fields, and no + for a space');
  return decodeURIComponent(url.split('&body=')[1]).split('\r\n');
};
const live = toCard({
  id: 'gid://shopify/p/1',
  title: 'Lamp & "shade"?\r\nSeller: Someone + co #1',
  media: [{ type: 'image', url: 'https://cdn.shopify.com/a.jpg' }],
  variants: [{ url: 'https://lamps.example/p?variant=1&_gsid=A%20b+c#top', seller: { name: 'Lamp\u0000House' } }],
}, { photos: true });
assert.deepEqual(letter(live), ['Ad: Lamp & "shade"? Seller: Someone + co #1', 'Seller: Lamp House', 'Link: https://lamps.example/p?variant=1&_gsid=A%20b+c#top', '', 'What is wrong with this ad?', '']);
assert.deepEqual(letter(card).slice(0, 3), ['Ad: Desk lamp', 'Seller: Lamp House', 'Link: https://lamps.example/1']);
assert.deepEqual(letter(free).slice(0, 2), ['Ad: Paper Boats', 'Seller: Epic Games Store']);
assert.equal(letter(toStoredCard(row({ title: 'مصباح مكتب 台灯' })))[0], 'Ad: مصباح مكتب 台灯');
for (const sign of ['x', '灯', '💡', 'م']) { // cards cut names at 200, which can leave half an emoji
  const long = letter(toStoredCard(row({ title: `a${sign.repeat(500)}`, shop: `a${sign.repeat(500)}`, link: `https://lamps.example/${sign.repeat(5000)}` })));
  assert.ok(long[0].startsWith(`Ad: a${sign.repeat(40)}`) && long[1].startsWith(`Seller: a${sign.repeat(20)}`) && long[2].startsWith('Link: https://lamps.example/'));
}
const arabic = `https://lamps.example/products/${encodeURIComponent('م'.repeat(70))}?variant=47470515290265&_gsid=X17Q639ab85x&utm_source=shopify&utm_medium=catalog`;
assert.equal(letter({ ...card, title: '灯'.repeat(200), seller: '灯'.repeat(200), link: arabic })[2], `Link: ${arabic}`, 'a long shop link arrives whole');
assert.ok(letter({ ...card, title: `${'a'.repeat(99)}\ud83d` })[0].startsWith('Ad: aaa'), 'half an emoji does not stop the report');

// The rules page: our address without scripts, and every service the page may ask is named in the privacy part.
const rulesPage = here('./site/rules.html');
assert.deepEqual([...new Set(rulesPage.match(/[\w.+-]+@[\w.-]+\w/g))], [CONTACT], 'the same address as in report.js');
assert.ok(!/<script|<style| style=|\son\w+=/i.test(rulesPage), 'no scripts, and nothing the security policy blocks');
const names = { shopify: 'Shopify', supabase: 'Supabase', gamerpower: 'GamerPower', cloudflareinsights: 'Cloudflare' };
const privacy = rulesPage.split('id="privacy"')[1];
for (const [, host] of policies.join(' ').matchAll(/https:\/\/([^\s;]+)/g)) {
  const name = names[host.split('.').at(-2)];
  assert.ok(name && privacy.includes(`<strong>${name}</strong>`), `the privacy part of rules.html must say what ${host} receives`);
}
for (const [, id] of [here('./site/index.html'), rulesPage].join(' ').matchAll(/href="(?:rules\.html)?#([a-z]+)"/g)) {
  assert.ok(rulesPage.includes(`id="${id}"`), `rules.html has a part ${id}`);
}

// A rule that is not understood hides nothing, instead of everything.
for (const bad of [null, 'x', {}, { note: 'x' }, { word: 5 }, { word: ' ' }, { word: '-' }, { word: '!!!' }, { shop: 'a', word: {} }, { price_over: 5 }, { price_over: '5', currency: 'USD' }, { currency: 'USD' }]) {
  assert.deepEqual(cleanRules([bad]), [], JSON.stringify(bad));
}
assert.deepEqual(cleanRules({}), []);
assert.deepEqual(cleanRules(cleanRules([{ word: 'gun' }])), cleanRules([{ word: 'gun' }]), 'saved rules read back the same');

// Prices: an ad without one never matches, and dollar rules go into the search, because Shopify answers in other currencies.
const under = cleanRules([{ price_under: 5, currency: 'USD' }]);
assert.equal(hides(under, { title: 'Lamp' }, 'LB'), false);
const above = (extra) => cleanRules([{ price_over: 500, currency: 'USD', ...extra }]);
assert.deepEqual(narrowPrice(above(), undefined, [], 'LB'), { max: 500 });
assert.deepEqual(narrowPrice(above(), { min: 250 }, [], 'LB'), { min: 250, max: 500 }, 'with the Shopper’s own filter');
assert.deepEqual(narrowPrice(above(), { max: 25 }, [], 'LB'), { max: 25 });
assert.deepEqual(narrowPrice(under, undefined, [], 'LB'), { min: 5 });
assert.equal(narrowPrice(above({ word: 'lamp' }), undefined, [], 'LB'), undefined, 'a rule about some ads only does not limit the search');
assert.equal(narrowPrice(above({ country: 'US' }), undefined, [], 'LB'), undefined);
assert.equal(narrowPrice(above({ currency: 'EUR' }), undefined, [], 'LB'), undefined);
assert.equal(narrowPrice(above({ category: 'Shoes' }), undefined, ['hg', 'Home', 'Lighting'], 'LB'), undefined);
assert.deepEqual(narrowPrice(above({ category: 'home' }), undefined, ['hg', 'Home', 'Lighting'], 'LB'), { max: 500 });
assert.equal(narrowPrice([], undefined, [], 'LB'), undefined, 'no rules: the search is unchanged');
console.log('ok');
