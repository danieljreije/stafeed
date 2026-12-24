// The ad database (#88): ads that passed its checks, and the owner's filter rules for the live Shopify ads.
// It is an extra. When it is off, down, slow or refuses, both loads fail and the feed runs on live ads alone.
import { formatPrice, isHttps, isMedia, majorUnits, text } from './catalog.js';
import { filmOf } from './film.js';
import { ALL_KINDS } from './taxonomy.js';

// The one place for the address and key. This is the public key: it can only read, and only what the database lets
// everyone see. An empty key switches the database off. The address is also in _headers and in index.html.
export const DATABASE = {
  url: 'https://mjzqwnttjydlcjwaeqjn.supabase.co',
  key: 'sb_publishable_zEa2-RGvaFvJTGq6-6G0Sw_xi4pFq5_',
};
const TIMEOUT = 5000;
const MAX_RULES = 500;
// The newest ones; keeps a visit small on the free plan's 5 GB a month.
// All sources share this. `turn` takes the first ad of each, then the second of each, so none can fill it alone.
const MAX_ADS = 60;

async function read(table, params, { url, key }) {
  if (!key) return []; // off: no request at all
  const response = await fetch(`${url}/rest/v1/${table}?${new URLSearchParams(params)}`, {
    headers: { apikey: key },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`Ad database answered ${response.status}`);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Ad database sent no list');
  return rows;
}

export async function loadRules(database = DATABASE) {
  return cleanRules(await read('hide_rules', { select: 'shop,word,category,price_over,price_under,currency,country', limit: MAX_RULES }, database));
}

export async function loadAds(country, database = DATABASE) {
  const rows = await read('ads', {
    select: 'id,source_name,channel,credit_url,title,shop,category,link,price_minor,currency,monetisation,media,ends_at,from_shop',
    ...(country && { ships_to: `cs.{${country}}` }),
    order: 'turn.asc,added_at.desc',
    limit: MAX_ADS,
  }, database);
  return rows.slice(0, MAX_ADS).map((row) => toStoredCard(row)).filter(Boolean);
}

// The same card as toCard makes, from a database row. Its text came from outside, so it is checked the same way:
// null for anything that cannot be shown safely.
export function toStoredCard(row, now = Date.now()) {
  const title = text(row?.title);
  const seller = text(row?.shop);
  const from = text(row?.source_name);
  const channel = text(row?.channel);
  const category = text(row?.category);
  if (typeof row?.id !== 'string' || !row.id || !title || !seller || !from || !channel || !isHttps(row.link)) return null;
  if (row.credit_url && !isHttps(row.credit_url)) return null; // its source asks for a link back: without one it may not be shown
  const media = (Array.isArray(row.media) ? row.media : []).filter((m) => isMedia(m?.url));
  const clip = media.find((m) => m.kind === 'video');
  const images = media.filter((m) => m.kind === 'image').slice(0, 5).map((m) => m.url);
  const film = (Array.isArray(row.media) ? row.media : []).map((m) => filmOf(m?.url)).find(Boolean) ?? null;
  if (!clip && !images.length && !film) return null;
  const endsAt = row.ends_at ? Date.parse(row.ends_at) : Infinity;
  if (!(endsAt > now)) return null;
  return {
    stored: true,
    asked: true, // all its photos are here already
    id: row.id,
    listing: row.id,
    title,
    seller,
    from,
    channel,
    category,
    kind: ALL_KINDS.find((kind) => kind.split('/')[1] === category),
    film, // the id of a YouTube video, which plays in YouTube's own player
    credit: film ? `https://www.youtube.com/watch?v=${film}` : row.credit_url || null,
    earns: row.monetisation !== 'none',
    sent: row.from_shop === true, // the shop or maker sent it to us itself
    endsAt,
    link: row.link,
    available: true,
    free: row.price_minor === 0,
    price: row.price_minor === 0 ? 'Free' : formatPrice({ amount: row.price_minor, currency: row.currency }),
    was: '',
    off: 0,
    rating: null,
    features: [],
    video: clip?.url ?? null,
    poster: isMedia(clip?.poster_url) ? clip.poster_url : images[0] ?? null,
    images: clip ? [] : images,
  };
}

// ---------- Channels ----------
// Each stored ad says which channel it is in (`sources.channel`), so a new channel needs no code here.
// For You mixes everything. Shops has the live shop ads, and stored ads of shops.

export const FOR_YOU = 'For You';
export const SHOPS = 'Shops';

// The channels to choose from, or none when there is nothing to choose. The one in use stays, so there is a way back.
export function channelsOf(stored, current, now = Date.now()) {
  const own = new Set(stored.filter((card) => card.endsAt > now).map((card) => card.channel));
  own.add(current).delete(FOR_YOU);
  own.delete(SHOPS);
  return own.size ? [FOR_YOU, SHOPS, ...own] : [];
}

// The stored ads this channel can still show: not seen, and not over.
export function storedIn(channel, stored, seen, now = Date.now()) {
  return stored.filter((card) => (channel === FOR_YOU || card.channel === channel) && !seen.has(card.id) && card.endsAt > now);
}

// For You has at most 1 film in 5: true when a film may come after these cards, the ones really in the feed.
export const filmFits = (before) => before.length >= 4 && !before.slice(-4).some((card) => card.film);

// ---------- Filter rules ----------
// The database applies the rules to stored ads itself (view `ad_status`). This is the same matching for live ads:
// shared/ads/hide_rule_cases.json tests both, so change them together.

// A rule that is not understood is dropped: without its conditions it would hide everything.
export function cleanRules(rows) {
  return (Array.isArray(rows) ? rows : []).slice(0, MAX_RULES).flatMap((row) => {
    const { shop = null, word = null, category = null, price_over = null, price_under = null, currency = null, country = null } = row ?? {};
    const rule = { shop, word, category, price_over, price_under, currency, country };
    const texts = [shop, word, category, currency, country].every((v) => v === null || (typeof v === 'string' && v.trim()));
    const prices = [price_over, price_under].every((v) => v === null || (Number.isFinite(v) && currency !== null));
    const some = [shop, word, category, price_over, price_under, country].some((v) => v !== null);
    const spoken = word === null || (texts && words(word).trim()); // signs alone would match every title we do not know
    return texts && prices && some && spoken ? [rule] : [];
  });
}

const plain = (value) => value.trim().toLowerCase();
// Whole words: anything that is not a letter or a digit counts as a space.
const words = (value) => ` ${value.toLowerCase().replace(/[\u0001-\u002f\u003a-\u0060\u007b-\u00bf\u060c\u061b\u061f\u2000-\u206f\u3000-\u303f]+/g, ' ').trim()} `;
const inCountry = (rule, country) => rule.country === null || rule.country === country;
const inCategory = (rule, categories) => rule.category === null || categories.some((name) => plain(name) === plain(rule.category));

// True when a rule hides this ad for a Shopper in `country`. Leave out what is not known about an ad:
// a rule that asks for it does not match.
export function hides(rules, { title = '', seller = '', link, cost, categories = [] }, country) {
  const host = link ? new URL(link).hostname : '';
  const amount = majorUnits(cost);
  return rules.some((rule) => {
    const shop = rule.shop && plain(rule.shop);
    return inCountry(rule, country)
      && inCategory(rule, categories)
      && (!shop || shop === plain(seller) || shop === host || host.endsWith(`.${shop}`))
      && (rule.word === null || words(title).includes(words(rule.word)))
      && (rule.price_over === null || (cost?.currency === rule.currency && amount > rule.price_over))
      && (rule.price_under === null || (cost?.currency === rule.currency && amount < rule.price_under));
  });
}

// Shopify answers in the Shopper's or the shop's currency, so a rule in dollars would miss most live prices.
// Its own price filter is in dollars, so dollar rules that need nothing from the ad itself go into the search.
export function narrowPrice(rules, price, categories, country) {
  let { min = 0, max = Infinity } = price ?? {};
  for (const rule of rules) {
    if (rule.currency !== 'USD' || rule.shop !== null || rule.word !== null || !inCountry(rule, country) || !inCategory(rule, categories)) continue;
    if (rule.price_over !== null && rule.price_under !== null) continue; // a band to leave out: a search cannot say that
    if (rule.price_over !== null) max = Math.min(max, rule.price_over);
    if (rule.price_under !== null) min = Math.max(min, rule.price_under);
  }
  return min || max < Infinity ? { ...(min && { min }), ...(max < Infinity && { max }) } : undefined;
}
