const ENDPOINT = 'https://catalog.shopify.com/api/ucp/mcp';
// Our own agent profile (agent-profile.json), which Shopify fetches itself. It must be public, https and served as JSON:
// GitHub's raw links are refused (plain text), so jsDelivr serves it from the repo at the commit that added it.
// shortcut: breaks if the repo goes private, move the profile to the site's own host once it has one.
// To change the profile: edit the file, push, then put the new commit's hash here.
const PROFILE = 'https://cdn.jsdelivr.net/gh/danieljreije/stafeed@7348082723a3383072c44cae675f32b5d1fcd052/prototype/web-ad-feed/agent-profile.json';
const PAGE = 6; // small pages keep one search from filling the feed with one kind of product
const KEEP_DETAILS = 24 * 60 * 60 * 1000; // Shopify's limit for keeping product details.
const MAX_SLIDES = 5;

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
  const cards = productsOf(content).map((product) => toCard(product, { photos: filters.local && !source.video })).filter(Boolean);
  return { cards, next: more ? next : null };
}

// Fresh details for saved products. An id missing from the answer is not offered to that country any more.
// Without the country the catalog assumes its own default market and calls other countries' products "not found".
export async function lookup(ids, country) {
  const content = await call('lookup_catalog', { ids, filters: { available: false, ...(country && { ships_to: { country } }) } });
  const cards = new Map();
  for (const product of productsOf(content)) {
    // One product can be sold by several shops. `inputs` says which listing answers which saved id.
    for (const variant of product.variants ?? []) {
      const card = toCard({ ...product, variants: [variant] }, { photos: true, soldOut: true });
      for (const input of variant.inputs ?? []) if (card) cards.set(input.id, card);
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
  return (Array.isArray(media) ? media : []).filter((m) => m.type === 'image' && isHttps(m.url)).slice(0, MAX_SLIDES).map((m) => m.url);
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
      ...(price && { price: { ...(price.min && { min: price.min * 100 }), ...(price.max && { max: price.max * 100 }) } }), // US dollars to cents
      ...(tiers?.length && { price_tier: tiers }),
      ...(Object.keys(variant).length && { rating: { variant } }),
      ...(condition && { condition: [condition] }),
      ...(attributes.length && { attributes }),
    },
    pagination: { limit: source.limit ?? PAGE, ...(cursor && { cursor }) },
  };
}

// Catalog text and URLs come from sellers: null for anything that cannot be shown safely.
export function toCard(product, { photos = false, soldOut = false } = {}) {
  const variant = product.variants?.[0];
  const media = product.media ?? [];
  const clip = media.find((m) => m.type === 'video');
  const source = clip?.sources
    ?.filter((s) => s.mime_type === 'video/mp4' && s.height >= s.width && isHttps(s.url)) // wide clips don't fill a phone
    .sort((a, b) => Math.abs(a.height - 720) - Math.abs(b.height - 720))[0];
  const images = imagesOf(media);
  const seller = variant?.seller?.name?.trim();
  if (!product.id || !product.title || !seller || !isHttps(variant.url)) return null;
  if (!source && !(photos && images.length)) return null;
  const available = variant.availability?.available !== false;
  if (!available && !soldOut) return null;
  const poster = clip?.preview?.url;
  const rating = product.rating ?? variant.rating;
  const was = variant.list_price;
  const onSale = was?.currency === variant.price?.currency && was?.amount > variant.price?.amount;
  return {
    id: product.id,
    listing: variant.id ?? product.id, // this shop's own listing, which is what the cart keeps
    title: product.title,
    seller,
    link: variant.url,
    available,
    price: formatPrice(variant.price),
    was: onSale ? formatPrice(was) : '',
    off: onSale ? Math.round((1 - variant.price.amount / was.amount) * 100) : 0,
    rating: rating?.count > 0 && Number.isFinite(rating.value) ? { value: rating.value, count: rating.count } : null,
    features: (product.metadata?.top_features ?? []).filter((text) => typeof text === 'string').slice(0, 5),
    video: source?.url ?? null,
    poster: isHttps(poster) ? poster : images[0] ?? null,
    images: source ? [] : images,
  };
}

// Saved cart as a Map of id to entry. Details older than Shopify allows are dropped, the id stays so it can be looked up again.
export function freshCart(saved, now = Date.now()) {
  const cart = new Map();
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return cart;
  for (const [id, item] of Object.entries(saved)) {
    if (!id.startsWith('gid://shopify/')) continue;
    const fresh = now - item?.at < KEEP_DETAILS && typeof item.title === 'string' && typeof item.seller === 'string' && isHttps(item.link);
    cart.set(id, fresh
      ? { title: item.title, seller: item.seller, link: item.link, image: isHttps(item.image) ? item.image : null, at: item.at }
      : {});
  }
  return cart;
}

function isHttps(url) {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

// Shopify sends ISO 4217 minor units. Intl's own digit counts differ (LBP, IQD...), so the ISO exceptions are listed here.
const NO_DECIMALS = 'BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF'.split(' ');
const THREE_DECIMALS = 'BHD IQD JOD KWD LYD OMR TND'.split(' ');

export function formatPrice(price, locale) {
  if (!Number.isFinite(price?.amount)) return '';
  const digits = NO_DECIMALS.includes(price.currency) ? 0 : THREE_DECIMALS.includes(price.currency) ? 3 : 2;
  const value = price.amount / 10 ** digits;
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
