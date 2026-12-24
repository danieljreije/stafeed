// The one adapter for every shop or maker that sends us its ads (#83). Its row
// in `sources` says where its product list is. The fields are those of Google
// Merchant Center: https://support.google.com/merchants/answer/7052112

import type { Category, Money } from '../functions/_shared/domain.ts';
import { digitsOf } from '../../prototype/web-ad-feed/site/catalog.js';
import { COUNTRIES } from '../../prototype/web-ad-feed/site/zones.js';
import type { ImportedAd, SourceAdapter } from './ad_import.ts';
import { storeOf } from './gamerpower.ts';
import { download, reasonOf, type Download } from './link_check.ts';
import { decode, readProducts, type Fields } from './product_list.ts';

/** What the database function `shop_feed` gives. */
export interface Shop {
  readonly name: string;
  readonly feedUrl: string;
  /** Country codes, or `*` for everywhere. */
  readonly shipsTo: readonly string[];
  /** How many ads it sent in the last 3 days. */
  readonly known: number;
}

const NEW_MAKERS: Category = { id: 'new-makers', label: 'New makers' };
// The page shows 60 stored ads at most, and each link costs the job about a second.
const MAX_ADS = 100;
const MAX_LINES = 20; // in the log, per shop
const DAY = 24 * 60 * 60 * 1000;

// Google's categories we refuse, by number, with everything below them. From
// https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt (version 2021-09-21, read on 2026-12-24).
const GOOGLE: Record<string, string> = {
  adult: '772 773 774 776 778 779 4060 5055 6040 6536',
  weapons: '220 221 726 727 780 781 782 1340 1783 1806 1822 2214 3092 3437 3666 3694 3833 3924 5067 5311 6109 7175 7567 499853 499854 499855 499856 499857 499953 500048 503021 503026 505762',
  alcohol: '414 417 421 1671 1926 2107 2220 2364 2605 2933 5725 5887 6761 7486 499676 502976 505761 543536 543537 543642 543643',
  tobacco: '435 600 3151 3682 3741 3916 4082 4091 6878 6879 6880 6881 6882 499963 500007 543634 543635',
  medicine: '518 5086',
  finance: '1813 7565',
  crypto: '5935',
  gambling: '8472',
  'dangerous-goods': '4914',
};
// The same in words, for each part of a category path: Google's own names, and what shops call their own categories.
// Only in English. A title is not looked at: "wine glass" and "poker face" are fine products.
const WORDS: readonly [string, RegExp][] = [
  ['weapons', /\b(weapons?|firearms?|handguns?|rifles?|pistols?|ammo|ammunition|tasers?|stun guns?)\b|^guns?$/i],
  ['adult', /\b(adults? only|18\+|nsfw|erotic\w*|sex|sexual|porn\w*|fetish)(?!\w)|^mature$/i],
  ['alcohol', /^(?!.*\b(glass(es)?|racks?|openers?|holders?|coolers?|non-alcoholic|alcohol-free)\b).*\b(alcohol\w*|beers?|wines?|liquors?|spirits|whiske?ys?|vodka|gin|rum|tequila|champagne)\b/i],
  ['tobacco', /\b(tobacco|smoking|cigars?|cigarettes?|vapes?|vaping|e-?cig\w*|hookahs?|shisha|nicotine|snus)\b/i],
  ['drugs', /\b(cannabis|marijuana|cbd|thc|kratom|steroids?)\b/i],
  ['medicine', /\b(medicines?|medications?|pharmacy|pharmaceuticals?|drugs?|painkillers?)\b/i],
  ['gambling', /\b(gambling|casinos?|poker|lotter(y|ies)|betting|slot machines?)\b/i],
  ['finance', /\b(finance|financial|insurance|loans?|credit cards?|forex|invest(ing|ments?)|bullion)\b/i],
  ['crypto', /\b(crypto\w*|bitcoins?|ethereum|nfts?|virtual currency)\b/i],
  ['dangerous-goods', /\b(fireworks?|firecrackers?|explosives?)\b/i],
];

export function shopFeed(id: string, shop: Shop, load: (link: string) => Promise<Pick<Download, 'body' | 'type'>> = download): SourceAdapter {
  return {
    id,
    rights: 'Sent to us by the shop, which said yes to the six points on put-your-ad-here.html',
    async fetchAds(log) {
      const { body, type } = await load(shop.feedUrl);
      const ads = new Map<string, ImportedAd>();
      let products = 0;
      let broken = 0;
      // To the very end, also past the last ad we take: only then is it sure that the list is whole.
      for (const fields of readProducts(decode(body, type))) {
        products++;
        try {
          const ad = toAd(fields, shop);
          const other = ads.get(ad.id); // the same thing in another size or color
          if (other ? isBetter(ad, other) : ads.size < MAX_ADS) ads.set(ad.id, ad);
        } catch (error) {
          if (++broken <= MAX_LINES) log(`${id}: left out ${JSON.stringify(fields.get('id')?.[0]?.slice(0, 100))}: ${reasonOf(error)}`);
        }
      }
      if (broken) log(`${id}: ${broken} of ${products} products cannot be used.`);
      if (!ads.size) throw new Error(products ? `none of the ${products} products in the list can be used` : 'the list has no products');
      // The ads that are not in the list get deleted, so half a list must not pass. If it stays this short, the old
      // ads count for nothing after 3 days (they are hidden by then), and the short list is taken.
      if (ads.size * 2 < shop.known) throw new Error(`the list has ${ads.size} ads and had ${shop.known}, so it may be cut off. The old ads stay for up to 3 days`);
      if (ads.size === MAX_ADS) log(`${id}: only the first ${MAX_ADS} products are used.`);
      return [...ads.values()];
    },
  };
}

// One of a kind that is refused stands for all its sizes. Then one that can be bought.
function isBetter(ad: ImportedAd, other: ImportedAd): boolean {
  if (ad.category.id !== other.category.id) return other.category.id === NEW_MAKERS.id;
  return ad.availability === 'in_stock' && other.availability !== 'in_stock';
}

function toAd(fields: Fields, shop: Shop): ImportedAd {
  const all = (name: string) => (fields.get(name) ?? []).map((value) => value.replace(/[\s\p{Cc}]+/gu, ' ').trim()).filter(Boolean);
  const first = (name: string) => all(name)[0] ?? '';

  // A shop lists each size on its own. They share one ad, and an ad taken down stays down when a size sells out.
  const id = first('item_group_id') || first('id');
  if (!id || id.length > 100) throw new Error('it has no id, or a very long one');
  const title = first('title');
  if (!title) throw new Error('it has no title');
  const url = first('link');
  if (!URL.canParse(url)) throw new Error('it has no link');
  const stock = first('availability').toLowerCase().replaceAll(' ', '_');
  if (!stock) throw new Error('it does not say if it is in stock');

  // The shop's row says where it delivers. The list can only make that smaller.
  const named = all('shipping.country').map((code) => code.toUpperCase()).filter((code) => COUNTRIES.includes(code));
  const places = shop.shipsTo.includes('*') ? COUNTRIES : shop.shipsTo;
  const shipsTo = named.length ? places.filter((code) => named.includes(code)) : places;
  if (!shipsTo.length) throw new Error('it is not delivered to any country in ships_to');

  const images = [...all('image_link').slice(0, 1), ...all('additional_image_link')];
  const video = first('video_link');
  const expires = first('expiration_date');
  return {
    id,
    title,
    brand: first('brand') || shop.name,
    shop: storeOf(new URL(url).hostname) ?? shop.name, // a maker sells in a store that is not its own
    category: categoryOf(all('google_product_category'), all('product_type'), first('adult')),
    price: priceOf(fields, first),
    // An order now for something that comes later (preorder, backorder) is not what the card promises.
    availability: stock === 'in_stock' ? 'in_stock' : 'out_of_stock',
    shipsTo,
    url,
    monetisation: 'none',
    ...(expires && { endsAt: new Date(timeOf(expires)).toISOString() }),
    media: [
      ...(video ? [{ kind: 'video' as const, url: video, ...(images[0] && { posterUrl: images[0] }) }] : []),
      ...images.map((image) => ({ kind: 'image' as const, url: image })),
    ],
  };
}

function categoryOf(google: readonly string[], own: readonly string[], adult: string): Category {
  const refused = (id: string): Category => ({ id, label: id });
  if (adult && !/^(no|false|n|0)$/i.test(adult)) return refused('adult');
  for (const [id, numbers] of Object.entries(GOOGLE)) if (google.some((value) => numbers.split(' ').includes(value))) return refused(id);
  // The name of a large group of Google's: most of what is in it is plain food.
  const parts = [...google, ...own].flatMap((path) => path.replace(/food, beverages? (&|and) tobacco/gi, 'food').split('>')).map((part) => part.trim());
  const found = WORDS.find(([, words]) => parts.some((part) => words.test(part)));
  return found ? refused(found[0]) : NEW_MAKERS;
}

function priceOf(fields: Fields, first: (name: string) => string): Money {
  const price = moneyOf(first('price'));
  // A phone for 0 with a contract is not free.
  if (!price.minorUnits && [...fields.keys()].some((name) => /^(installment|subscription_cost)\b/.test(name))) throw new Error('its price is not the whole price');
  if (!first('sale_price')) return price;
  const sale = moneyOf(first('sale_price'));
  if (sale.currency !== price.currency || !sale.minorUnits || sale.minorUnits >= price.minorUnits) return price;
  const dates = first('sale_price_effective_date');
  if (!dates) return sale;
  // We ask once a day, so a sale that ends before the next time is not shown.
  const [from = NaN, to = NaN] = dates.split('/').map(timeOf);
  return from <= Date.now() && to >= Date.now() + DAY ? sale : price;
}

/** "15.00 USD". Anything else is left out: with "1,250 USD" a guess could be wrong by a thousand. */
function moneyOf(text: string): Money {
  const [, amount, currency] = /^(\d+(?:\.\d+)?) ?([A-Z]{3})$/.exec(text) ?? [];
  if (!amount || !currency) throw new Error('its price is not written like 15.00 USD');
  return { minorUnits: Math.round(Number(amount) * 10 ** digitsOf(currency)), currency };
}

/** ISO 8601, also with a time zone like +0100. */
function timeOf(text: string): number {
  return Date.parse(text.trim().replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));
}
