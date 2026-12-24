const ENDPOINT = 'https://catalog.shopify.com/api/ucp/mcp';
// Our own agent profile (site/agent-profile.json), which Shopify fetches itself from the live site, so it must stay
// public, https and served as JSON with public caching (see _headers). Local runs use the live copy too.
const PROFILE = 'https://adfeed.pages.dev/agent-profile.json';
const PAGE = 6; // small pages keep one search from filling the feed with one kind of product
const KEEP_DETAILS = 24 * 60 * 60 * 1000; // Shopify's limit for keeping product details.
const MAX_SLIDES = 5;
const MAX_PAGE = 50; // the catalog's own page limit; anything past it is ignored
const MAX_TEXT = 200; // seller-written titles and names longer than this are cut
const MAX_CART = 500;
// Where photos and videos may load from. A new source adds its host here, in _headers and in index.html.
// The last one is our own storage, for makers who have no site of their own to hold a picture.
export const MEDIA_HOSTS = ['cdn.shopify.com', 'www.gamerpower.com', 'mjzqwnttjydlcjwaeqjn.supabase.co'];

async function call(name, catalog) {
  const send = () => fetch(ENDPOINT, {
    method: 'POST',
    // shortcut: text/plain because the endpoint fails the preflight JSON needs, use a small proxy if this stops working.
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: { meta: { 'ucp-agent': { profile: PROFILE } }, catalog } },
    }),
  });
  // A dropped connection gets one more try. A refusal from the catalog (429, 5xx) does not: asking again makes it worse.
  const response = await send().catch(() => new Promise((resolve) => setTimeout(resolve, 800)).then(send));
  if (!response.ok) throw new Error(`Catalog answered ${response.status}`);
  const content = (await response.json()).result?.structuredContent;
  if (!content || typeof content !== 'object') throw new Error('Catalog sent no content');
  return content;
}

function productsOf(content) {
  if (!Array.isArray(content.products)) throw new Error('Catalog sent no product list');
  return content.products;
}

// One page of ads for a source ({ query, cats } or { like }) under the Shopper's filters.
export async function search(filters, source, cursor) {
  const content = await call('search_catalog', buildSearch(filters, source, cursor));
  const { has_next_page: more, cursor: next } = content.pagination ?? {};
  const options = { photos: filters.local && !source.video, delivers: filters.local };
  const cards = productsOf(content).slice(0, MAX_PAGE).map((product) => toCard(product, options)).filter(Boolean);
  return { cards, next: more ? next : null };
}

// Fresh details for saved products. An id missing from the answer is not offered to that country any more.
// Without the country the catalog assumes its own default market and calls other countries' products "not found".
export async function lookup(ids, country) {
  const content = await call('lookup_catalog', { ids, filters: { available: false, ...(country && { ships_to: { country } }) } });
  const cards = new Map();
  for (const product of productsOf(content).slice(0, MAX_PAGE)) {
    // One product can be sold by several shops. `inputs` says which listing answers which saved id.
    for (const variant of Array.isArray(product?.variants) ? product.variants : []) {
      const card = toCard({ ...product, variants: [variant] }, { photos: true, soldOut: true });
      for (const input of card && Array.isArray(variant.inputs) ? variant.inputs : []) {
        if (isId(input?.id)) cards.set(input.id, card);
      }
    }
  }
  return cards;
}

// Search sends one photo per product. This asks for the rest, for one shop's listing.
export async function photosOf(listing, country) {
  const content = await call('get_product', { id: listing, ...(country && { filters: { ships_to: { country } } }) });
  return imagesOf(content.product?.media);
}

function imagesOf(media) {
  return (Array.isArray(media) ? media : []).filter((m) => m?.type === 'image' && isMedia(m.url)).slice(0, MAX_SLIDES).map((m) => m.url);
}

// The Shopper's filters as the catalog's search arguments.
export function buildSearch(filters, source, cursor) {
  const { country, local, price, tiers, rating, proven, condition, gender, colors, sizes } = filters;
  const attributes = [
    gender && { name: 'Target gender', values: [gender] },
    colors?.length && { name: 'Color', values: colors },
    sizes?.length && { name: 'Size', values: sizes },
  ].filter(Boolean);
  const variant = { ...(rating && { min: rating }), ...(proven && { min_count: proven }) };
  return {
    ...(source.like ? { like: [{ id: source.like }] } : { query: source.query }),
    filters: {
      // Local shops rarely have video, so the local feed takes photos too, after asking for its videos (`source.video`).
      media: [{ type: local && !source.video ? 'image' : 'video' }],
      ...(country && { ships_to: { country } }),
      ...(country && local && { ships_from: [{ country }] }),
      ...(source.cats?.length && { categories: source.cats }),
      ...(price && { price: { ...(price.min && { min: Math.round(price.min * 100) }), ...(price.max !== undefined && { max: Math.round(price.max * 100) }) } }), // US dollars to cents
      ...(tiers?.length && { price_tier: tiers }),
      ...(Object.keys(variant).length && { rating: { variant } }),
      ...(condition && { condition: [condition] }),
      ...(attributes.length && { attributes }),
    },
    pagination: { limit: source.limit ?? PAGE, ...(cursor && { cursor }) },
  };
}

// Catalog text and URLs come from sellers: null for anything that cannot be shown safely.
// A malformed product is skipped on its own, so it cannot take the rest of its page down with it.
export function toCard(product, options) {
  try {
    return cardOf(product, options);
  } catch {
    return null;
  }
}

// `delivers`: keep only shops that have set up delivery to the Shopper's country. The catalog has no field for a
// shop's own country, and its "ships from" filter lets foreign shops through; a shop with real delivery options
// for the country (cash on delivery, "Within Beirut"...) is almost always local, or at least one you can order from.
function cardOf(product, { photos = false, soldOut = false, delivers = false } = {}) {
  const variant = product.variants?.[0];
  const media = Array.isArray(product.media) ? product.media : [];
  const clip = media.find((m) => m?.type === 'video');
  const source = (Array.isArray(clip?.sources) ? clip.sources : [])
    .filter((s) => s?.mime_type === 'video/mp4' && s.height >= s.width && isMedia(s.url)) // wide clips don't fill a phone
    .sort((a, b) => Math.abs(a.height - 720) - Math.abs(b.height - 720))[0];
  const images = imagesOf(media);
  const seller = text(variant?.seller?.name);
  const title = text(product.title);
  const listing = variant?.id ?? product.id;
  if (!isId(product.id) || !isId(listing) || !title || !seller || !isHttps(variant.url)) return null;
  if (!source && !(photos && images.length)) return null;
  if (delivers && !deliversTo(variant)) return null;
  const available = variant.availability?.available !== false;
  if (!available && !soldOut) return null;
  const poster = clip?.preview?.url;
  const rating = product.rating ?? variant.rating;
  const now = variant.price;
  const was = variant.list_price;
  const onSale = Number.isFinite(now?.amount) && now.amount > 0 && was?.currency === now.currency && was.amount > now.amount;
  return {
    id: product.id,
    listing, // this shop's own listing, which is what the cart keeps
    title,
    seller,
    link: variant.url,
    available,
    cost: variant.price, // for the owner's filter rules
    price: formatPrice(variant.price),
    was: onSale ? formatPrice(was) : '',
    off: onSale ? Math.round((1 - variant.price.amount / was.amount) * 100) : 0,
    rating: rating?.count > 0 && Number.isFinite(rating.value) ? { value: rating.value, count: rating.count } : null,
    features: (Array.isArray(product.metadata?.top_features) ? product.metadata.top_features : []).map(text).filter(Boolean).slice(0, 5),
    video: source?.url ?? null,
    poster: isMedia(poster) ? poster : images[0] ?? null,
    images: source ? [] : images,
  };
}

// Saved cart as a Map of id to entry. Details older than Shopify allows are dropped, the id stays so it can be looked up again.
export function freshCart(saved, now = Date.now()) {
  const cart = new Map();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return cart;
  for (const [id, item] of Object.entries(saved).slice(0, MAX_CART)) {
    if (!isId(id)) continue;
    const fresh = item?.at <= now && now - item.at < KEEP_DETAILS && text(item.title) && text(item.seller) && isHttps(item.link);
    cart.set(id, fresh
      ? { title: text(item.title), seller: text(item.seller), link: item.link, image: isMedia(item.image) ? item.image : null, at: item.at }
      : {});
  }
  return cart;
}

// The catalog lists the delivery options a shop offers for the requested country, and none when it has set up none.
function deliversTo(variant) {
  const methods = Array.isArray(variant.fulfillment?.methods) ? variant.fulfillment.methods : [];
  return methods.some((m) => m?.availability?.available !== false && Array.isArray(m.options) && m.options.length > 0);
}

const isId = (id) => typeof id === 'string' && id.length < 200 && id.startsWith('gid://shopify/');

// Seller-written text, trimmed and cut to a length a screen can show. '' for anything that is not text.
export function text(value) {
  return typeof value === 'string' ? value.trim().slice(0, MAX_TEXT) : '';
}

// A link the Shopper can be sent to: https, with no user name or password hidden in it.
export function isHttps(url) {
  try {
    const { protocol, username, password } = new URL(url);
    return protocol === 'https:' && !username && !password;
  } catch {
    return false;
  }
}

// Photos and videos load only from known hosts, so sellers cannot point the page at trackers.
// The page's Content-Security-Policy allows the same hosts.
export function isMedia(url) {
  try {
    return isHttps(url) && MEDIA_HOSTS.includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

// Shopify sends ISO 4217 minor units. Intl's own digit counts differ (LBP, IQD...), so the ISO exceptions are listed here.
const NO_DECIMALS = 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(' ');
const THREE_DECIMALS = 'BHD IQD JOD KWD LYD OMR TND'.split(' ');

export const digitsOf = (currency) => (NO_DECIMALS.includes(currency) ? 0 : THREE_DECIMALS.includes(currency) ? 3 : 2);

// 1999 cents as 19.99. NaN when there is no usable price.
export function majorUnits(price) {
  return Number.isFinite(price?.amount) ? price.amount / 10 ** digitsOf(price.currency) : NaN;
}

export function formatPrice(price, locale) {
  const value = majorUnits(price);
  if (Number.isNaN(value)) return '';
  const digits = digitsOf(price.currency);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: price.currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : digits,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return '';
  }
}
