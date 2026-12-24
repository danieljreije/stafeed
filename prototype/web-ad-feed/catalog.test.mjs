// Run: node prototype/web-ad-feed/catalog.test.mjs
import assert from 'node:assert/strict';
import { buildSearch, formatPrice, freshCart, toCard } from './site/catalog.js';
import { chance, cleanScores, learn, pick, setLiked, stance, weight } from './site/taste.js';
import { ALL_KINDS, CATEGORIES, KINDS, sourcesFor } from './site/taxonomy.js';
import { COUNTRIES, countryOf } from './site/zones.js';

const mp4 = (height) => ({ url: `https://cdn.shopify.com/${height}.mp4`, mime_type: 'video/mp4', height, width: height });
const image = (name) => ({ type: 'image', url: `https://cdn.shopify.com/${name}.jpg` });
const product = (variant = {}, media = {}, extra = {}) => ({
  id: 'gid://shopify/p/1',
  title: 'Lamp',
  media: [
    image('a'),
    {
      type: 'video',
      preview: { url: 'https://cdn.shopify.com/p.jpg' },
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
assert.equal(card.video, 'https://cdn.shopify.com/720.mp4');
assert.equal(card.seller, 'Shop');
assert.deepEqual(card.images, [], 'a card with a video has no slideshow');
assert.equal(toCard(product({ url: 'javascript:alert(1)' })), null);
assert.equal(toCard(product({ seller: undefined })), null);
assert.equal(toCard(product({ availability: { available: false } })), null);
assert.equal(toCard(product({ availability: { available: false } }), { soldOut: true }).available, false, 'the cart can show sold-out items');
assert.equal(toCard(product({}, { sources: [{ ...mp4(720), url: 'http://cdn.shopify.com/a.mp4' }] })), null);
assert.equal(toCard(product({}, { preview: { url: 'data:image/png,x' } })).poster, 'https://cdn.shopify.com/a.jpg', 'an unsafe poster falls back to a photo');
assert.equal(toCard(product({}, { sources: [{ ...mp4(720), width: 1280 }] })), null, 'wide clips are left out');
assert.equal(toCard({ id: 'p1', title: 'No variants' }), null);

// Hostile or malformed catalog data: skipped one product at a time, never thrown
for (const bad of [null, 7, { ...product(), media: [null] }, { ...product(), media: {} }, product({}, { sources: {} }), product({}, { sources: [null] }),
  product({ seller: { name: 5 } }), { ...product(), metadata: { top_features: {} } }, { ...product(), variants: 'x' }, { ...product(), id: { x: 1 } }]) {
  assert.doesNotThrow(() => toCard(bad));
}
assert.deepEqual(toCard({ ...product(), metadata: { top_features: {} } }).features, [], 'odd features are ignored, not fatal');
assert.equal(toCard({ ...product(), id: { x: 1 } }), null, 'ids must be Shopify ids');
assert.equal(toCard(product({ seller: { name: 5 } })), null);
assert.equal(toCard({ ...product(), title: 'x'.repeat(5000) }).title.length, 200, 'long seller text is cut');
assert.equal(toCard(product({ url: 'https://user:pass@evil.example/' })), null, 'links hiding a user name are refused');
assert.equal(toCard(product({}, { sources: [{ ...mp4(720), url: 'https://tracker.example/a.mp4' }] })), null, 'video only from Shopify');
assert.deepEqual(toCard({ ...product(), media: [image('a'), { type: 'image', url: 'https://tracker.example/b.jpg' }] }, { photos: true }).images, ['https://cdn.shopify.com/a.jpg'], 'photos only from Shopify');
assert.equal(toCard(product({ list_price: { amount: 3998, currency: 'USD' }, price: { amount: -5, currency: 'USD' } })).off, 0, 'no nonsense discounts');

// Local feed: only shops that have set up delivery to the Shopper's country
const delivery = (options, available = true) => ({ fulfillment: { methods: [{ type: 'shipping', availability: { available }, options }] } });
const cod = [{ id: 'x', title: 'Cash On Delivery', total: { amount: 300, currency: 'USD' } }];
assert.ok(toCard(product(delivery(cod)), { delivers: true }), 'a shop with delivery options stays');
assert.equal(toCard(product({ fulfillment: {} }), { delivers: true }), null, 'no delivery set up: left out');
assert.equal(toCard(product(), { delivers: true }), null, 'no delivery field: left out');
assert.equal(toCard(product(delivery([])), { delivers: true }), null, 'a method with no options: left out');
assert.equal(toCard(product(delivery(cod, false)), { delivers: true }), null, 'delivery switched off: left out');
assert.equal(toCard(product({ fulfillment: { methods: 'x' } }), { delivers: true }), null);
assert.ok(toCard(product({ fulfillment: {} })), 'the worldwide feed does not ask');

// Photo cards, for the local feed
const wide = { sources: [{ ...mp4(720), width: 1280 }] };
const photo = toCard(product({}, wide), { photos: true });
assert.equal(photo.video, null);
assert.deepEqual(photo.images, ['https://cdn.shopify.com/a.jpg']);
assert.equal(toCard({ ...product(), media: [] }, { photos: true }), null, 'no media, no card');
const many = { ...product(), media: [...'abcdefg'].map(image).concat({ type: 'image', url: 'http://cdn.shopify.com/x.jpg' }) };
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
const saved = (at, link = 'https://shop.example/p') => ({ title: 'Lamp', seller: 'Shop', link, image: 'https://cdn.shopify.com/a.jpg', at });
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
assert.deepEqual(freshCart({ 'gid://shopify/p/x': saved(1e300) }, 0).get('gid://shopify/p/x'), {}, 'a date in the future does not keep details forever');
assert.equal(freshCart({ 'gid://shopify/p/x': { ...saved(0), image: 'https://tracker.example/a.jpg' } }, 0).get('gid://shopify/p/x').image, null);
assert.equal(freshCart(Object.fromEntries(Array.from({ length: 900 }, (_, i) => [`gid://shopify/p/${i}`, {}]))).size, 500, 'the cart is capped');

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
// The profile: what the Shopper picks by hand, and what it says back.
assert.equal(stance(), '');
assert.equal(stance(learn({}, 'aa/Shoes', 'watched')['aa/Shoes']), '', 'one watched ad is not a taste yet');
assert.equal(stance(learn({}, 'aa/Shoes', 'details')['aa/Shoes']), '', 'asking why an ad is here is not liking it');
assert.equal(stance(learn({}, 'aa/Shoes', 'similar')['aa/Shoes']), 'like');
assert.equal(stance(learn({}, 'ap/Cats', 'skip')['ap/Cats']), '', 'one quick swipe is not a verdict');
assert.equal(stance(learn(learn({}, 'ap/Cats', 'skip'), 'ap/Cats', 'skip')['ap/Cats']), 'skip');
const fashion = kinds.filter((kind) => kind.startsWith('aa/'));
const picked = setLiked({ 'ap/Cats': -2 }, fashion, true);
assert.ok(fashion.every((kind) => stance(picked[kind]) === 'like') && picked['ap/Cats'] === -2);
assert.deepEqual(cleanScores(picked, kinds), picked, 'a hand-picked score is one the saved scores accept');
assert.equal(setLiked(high, ['aa/Shoes'], true)['aa/Shoes'], 12, 'picking never lowers a score');
assert.deepEqual(setLiked(picked, [...fashion, 'ap/Cats'], false), {}, 'un-picking a kind forgets it');
const share = pick(kinds, picked, 4000).filter((kind) => fashion.includes(kind)).length / 4000;
assert.ok(share > 0.5 && share < 0.75, `one picked category fills ${Math.round(share * 100)}% of the picks`);
// Picks are laid over the learned scores, never saved into them: there they would fade away, and outlive the visit.
let learned = { 'ap/Cats': -2 };
let faded = picked;
for (let i = 0; i < 150; i++) {
  learned = learn(learned, 'ap/Dogs', 'watched');
  faded = learn(faded, 'ap/Dogs', 'watched');
}
const laid = setLiked(learned, fashion, true);
assert.ok(fashion.every((kind) => laid[kind] === 9 && stance(faded[kind]) === ''), 'a pick holds only while it is laid over');
assert.ok(fashion.every((kind) => !(kind in learned)), 'laying picks over leaves the learned scores as they were');

// Stored ads in the mixed feed: now and then, more for who likes them, less for who skips them or picked something else.
const FREE = 'free/Free games';
const often = (saved) => chance(FREE, kinds, saved);
assert.equal(often({}), 0.25);
assert.ok(often(learn({}, FREE, 'visit')) > 0.5);
assert.ok(often(setLiked({}, [FREE], true)) > 0.8);
assert.ok(often({ [FREE]: -3 }) > 0 && often({ [FREE]: -3 }) < 0.12, 'skipped ones get rare but can come back');
assert.ok(often(setLiked({}, fashion, true)) < 0.1);
assert.ok(ALL_KINDS.includes(FREE) && !KINDS.has(FREE), 'taste knows free games, Shopify is never searched for them');
assert.equal(new Set(ALL_KINDS.map((kind) => kind.split('/')[1])).size, ALL_KINDS.length, 'kinds have different names, so a stored ad finds its own');
assert.deepEqual(cleanScores({ [FREE]: 4 }, ALL_KINDS), { [FREE]: 4 });

// Countries
assert.equal(countryOf('Asia/Beirut'), 'LB');
assert.equal(countryOf('America/Argentina/Salta'), 'AR');
assert.equal(countryOf('UTC'), '');
const unmapped = Intl.supportedValuesOf('timeZone').filter((zone) => !countryOf(zone) && !zone.startsWith('Antarctica/'));
assert.deepEqual(unmapped, [], 'every time zone outside Antarctica has a country');
assert.ok(COUNTRIES.includes('LB') && COUNTRIES.every((code) => /^[A-Z]{2}$/.test(code)));
console.log('ok');
