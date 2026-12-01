// Run: node prototype/web-ad-feed/catalog.test.mjs
import assert from 'node:assert/strict';
import { buildSearch, formatPrice, freshCart, toCard } from './catalog.js';
import { cleanScores, learn, pick, weight } from './taste.js';
import { CATEGORIES, KINDS, sourcesFor } from './taxonomy.js';
import { COUNTRIES, countryOf } from './zones.js';

const mp4 = (height) => ({ url: `https://cdn.example/${height}.mp4`, mime_type: 'video/mp4', height, width: height });
const image = (name) => ({ type: 'image', url: `https://cdn.example/${name}.jpg` });
const product = (variant = {}, media = {}, extra = {}) => ({
  id: 'gid://shopify/p/1',
  title: 'Lamp',
  media: [
    image('a'),
    {
      type: 'video',
      preview: { url: 'https://cdn.example/p.jpg' },
      sources: [mp4(1080), mp4(720), mp4(480)],
      ...media,
    },
  ],
  variants: [
    {
      url: 'https://shop.example/p?variant=1&_gsid=A%20b',
      price: { amount: 1999, currency: 'USD' },
      seller: { name: 'Shop' },
      availability: { available: true },
      ...variant,
    },
  ],
  ...extra,
});

// Cards
const card = toCard(product());
assert.equal(card.link, 'https://shop.example/p?variant=1&_gsid=A%20b', 'the vendor link is untouched');
assert.equal(card.video, 'https://cdn.example/720.mp4');
assert.equal(card.seller, 'Shop');
assert.deepEqual(card.images, [], 'a card with a video has no slideshow');
assert.equal(toCard(product({ url: 'javascript:alert(1)' })), null);
assert.equal(toCard(product({ seller: undefined })), null);
assert.equal(toCard(product({ availability: { available: false } })), null);
assert.equal(toCard(product({ availability: { available: false } }), { soldOut: true }).available, false, 'the cart can show sold-out items');
assert.equal(toCard(product({}, { sources: [{ ...mp4(720), url: 'http://cdn.example/a.mp4' }] })), null);
assert.equal(toCard(product({}, { preview: { url: 'data:image/png,x' } })).poster, 'https://cdn.example/a.jpg', 'an unsafe poster falls back to a photo');
assert.equal(toCard(product({}, { sources: [{ ...mp4(720), width: 1280 }] })), null, 'wide clips are left out');
assert.equal(toCard({ id: 'p1', title: 'No variants' }), null);

// Photo cards, for the local feed
const wide = { sources: [{ ...mp4(720), width: 1280 }] };
const photo = toCard(product({}, wide), { photos: true });
assert.equal(photo.video, null);
assert.deepEqual(photo.images, ['https://cdn.example/a.jpg']);
assert.equal(toCard({ ...product(), media: [] }, { photos: true }), null, 'no media, no card');
const many = { ...product(), media: [...'abcdefg'].map(image).concat({ type: 'image', url: 'http://cdn.example/x.jpg' }) };
assert.equal(toCard(many, { photos: true }).images.length, 5, 'slideshows are capped');

// Sale and rating come only from real data
const sale = toCard(product({ list_price: { amount: 3998, currency: 'USD' } }, {}, { rating: { value: 4.8, count: 430 } }));
assert.equal(sale.was, '$39.98');
assert.equal(sale.off, 50);
assert.deepEqual(sale.rating, { value: 4.8, count: 430 });
assert.equal(toCard(product({ list_price: { amount: 1999, currency: 'USD' } })).off, 0, 'same price is not a sale');
assert.equal(toCard(product({ list_price: { amount: 3998, currency: 'EUR' } })).was, '', 'other currency is not compared');
assert.equal(toCard(product({}, {}, { rating: { value: 5, count: 0 } })).rating, null);

// Prices: ISO 4217 minor units
const plain = (text) => text.replace(/\s/g, ' '); // Intl puts a non-breaking space after the code
assert.equal(formatPrice({ amount: 1999, currency: 'USD' }, 'en-US'), '$19.99');
assert.equal(formatPrice({ amount: 3400, currency: 'USD' }, 'en-US'), '$34');
assert.equal(formatPrice({ amount: 1999, currency: 'JPY' }, 'en-US'), '¥1,999');
assert.equal(plain(formatPrice({ amount: 1548400000, currency: 'LBP' }, 'en-US')), 'LBP 15,484,000', 'LBP has two ISO decimals');
assert.equal(plain(formatPrice({ amount: 12345, currency: 'KWD' }, 'en-US')), 'KWD 12.345', 'three-decimal currency');
assert.equal(formatPrice({ amount: 1999, currency: 'nope' }), '');
assert.equal(formatPrice(undefined), '');

// Search arguments
const none = buildSearch({}, { query: 'lamp', cats: ['hg'] });
assert.deepEqual(none, { query: 'lamp', filters: { media: [{ type: 'video' }], categories: ['hg'] }, pagination: { limit: 6 } });
const full = buildSearch({
  country: 'LB', local: true, price: { min: 25, max: 50 }, tiers: ['low'], rating: 4.5, proven: 50,
  condition: 'new', gender: 'Female', colors: ['Red', 'Pink'], sizes: ['M'],
}, { query: 'dress', cats: ['aa'] }, 'CURSOR');
assert.deepEqual(full.filters, {
  media: [{ type: 'image' }],
  ships_to: { country: 'LB' },
  ships_from: [{ country: 'LB' }],
  categories: ['aa'],
  price: { min: 2500, max: 5000 },
  price_tier: ['low'],
  rating: { variant: { min: 4.5, min_count: 50 } },
  condition: ['new'],
  attributes: [{ name: 'Target gender', values: ['Female'] }, { name: 'Color', values: ['Red', 'Pink'] }, { name: 'Size', values: ['M'] }],
});
assert.deepEqual(full.pagination, { limit: 6, cursor: 'CURSOR' });
assert.equal(buildSearch({ country: 'LB' }, { query: 'x' }).filters.ships_from, undefined, 'worldwide still ships to the Shopper');
assert.deepEqual(buildSearch({ price: { min: 250 } }, { query: 'x' }).filters.price, { min: 25000 });
assert.equal(buildSearch({}, { query: 'x', limit: 3 }).pagination.limit, 3, 'a source can ask for a shorter page');
const localVideo = buildSearch({ country: 'LB', local: true }, { query: 'x', video: true }).filters;
assert.deepEqual(localVideo.media, [{ type: 'video' }], 'the local feed can ask for videos only');
assert.deepEqual(localVideo.ships_from, [{ country: 'LB' }], 'and still only from local shops');
const similar = buildSearch({}, { like: 'gid://shopify/p/1' });
assert.deepEqual(similar.like, [{ id: 'gid://shopify/p/1' }]);
assert.equal('query' in similar, false);

// Cart
const hour = 60 * 60 * 1000;
const saved = (at, link = 'https://shop.example/p') => ({ title: 'Lamp', seller: 'Shop', link, image: 'https://cdn.example/a.jpg', at });
const cart = freshCart({
  'gid://shopify/p/new': saved(0),
  'gid://shopify/p/old': saved(-25 * hour),
  'gid://shopify/p/bad': saved(0, 'javascript:alert(1)'),
  'not-an-id': saved(0),
}, 23 * hour);
assert.deepEqual([...cart.keys()], ['gid://shopify/p/new', 'gid://shopify/p/old', 'gid://shopify/p/bad'], 'ids are kept so they can be looked up');
assert.equal(cart.get('gid://shopify/p/new').title, 'Lamp');
assert.deepEqual(cart.get('gid://shopify/p/old'), {}, 'details older than 24 hours are dropped');
assert.deepEqual(cart.get('gid://shopify/p/bad'), {}, 'unsafe links are dropped');
assert.equal(freshCart(['p1']).size, 0);
assert.equal(freshCart(null).size, 0);

// Categories
const ids = CATEGORIES.map((c) => c.id);
assert.equal(new Set(ids).size, ids.length, 'category codes are unique');
assert.ok(sourcesFor('aa', 'Shoes').every((s) => s.cats[0] === 'aa') && sourcesFor('aa', 'Shoes').length === 4);
assert.deepEqual(sourcesFor('hg', 'Furniture')[0].cats, ['fr'], 'a subcategory can use its own code');
assert.equal(sourcesFor('aa').length, CATEGORIES[0].subs.flatMap((s) => s.queries).length);
assert.equal(sourcesFor('aa', 'Shoes')[0].kind, 'aa/Shoes', 'each search knows its kind, for taste');
assert.equal(KINDS.size, CATEGORIES.flatMap((c) => c.subs).length);

// Taste
const kinds = [...KINDS.keys()];
let scores = learn({}, 'aa/Shoes', 'cart');
assert.deepEqual(scores, { 'aa/Shoes': 3 });
scores = learn(scores, 'ap/Cats', 'skip');
assert.ok(scores['aa/Shoes'] < 3 && scores['aa/Shoes'] > 2.9, 'older taste fades a little');
assert.equal(scores['ap/Cats'], -1);
assert.equal(learn(scores, undefined, 'cart'), scores, 'ads without a kind teach nothing');
assert.equal(learn(scores, 'aa/Shoes', 'nope'), scores);
let high = {};
for (let i = 0; i < 20; i++) high = learn(high, 'aa/Shoes', 'visit');
assert.equal(high['aa/Shoes'], 12, 'scores are capped');
let low = {};
for (let i = 0; i < 20; i++) low = learn(low, 'ap/Cats', 'skip');
assert.equal(low['ap/Cats'], -3);
assert.ok(weight(-3) > 0, 'a disliked kind can still come back');
assert.equal(weight(), 1);
assert.ok(weight(3) > 2.5 && weight(3) < 3, 'one cart add makes a kind nearly three times as likely');
assert.equal(pick(kinds, high, 6).length, 6);
assert.deepEqual(pick([], high, 6), []);
// Over many picks a favourite fills a large share of the feed, and everything else still shows up.
const counts = Object.fromEntries(kinds.map((kind) => [kind, 0]));
for (const kind of pick(kinds, high, 4000)) counts[kind]++;
const others = kinds.filter((kind) => kind !== 'aa/Shoes').map((kind) => counts[kind]);
assert.ok(counts['aa/Shoes'] > 1200 && counts['aa/Shoes'] < 2400, `favourite picked ${counts['aa/Shoes']} times of 4000`);
assert.ok(Math.min(...others) > 0, 'every kind still appears');
const always = (value) => () => value;
assert.equal(pick(['a', 'b', 'c'], { c: 12 }, 1, always(0.999))[0], 'c', 'the top of the roll stays in range');
assert.deepEqual(cleanScores({ 'aa/Shoes': 99, 'zz/Nope': 3, 'ap/Cats': 'x' }, kinds), { 'aa/Shoes': 12 });
assert.deepEqual(cleanScores(null, kinds), {});

// Countries
assert.equal(countryOf('Asia/Beirut'), 'LB');
assert.equal(countryOf('America/Argentina/Salta'), 'AR');
assert.equal(countryOf('UTC'), '');
const unmapped = Intl.supportedValuesOf('timeZone').filter((zone) => !countryOf(zone) && !zone.startsWith('Antarctica/'));
assert.deepEqual(unmapped, [], 'every time zone outside Antarctica has a country');
assert.ok(COUNTRIES.includes('LB') && COUNTRIES.every((code) => /^[A-Z]{2}$/.test(code)));
console.log('ok');
