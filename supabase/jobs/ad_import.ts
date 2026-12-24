// The daily job (.github/workflows/refresh-ads.yml): brings in the ads of
// every source that is on and checks their links again. The database decides
// which of them are shown.

import type { Availability, Category, Media, Monetisation, Money } from '../functions/_shared/domain.ts';
import { isMedia } from '../../prototype/web-ad-feed/site/catalog.js';
import { brandFilms, type Brand } from './brand_films.ts';
import { gamerPower } from './gamerpower.ts';
import { followLink, reasonOf, type LinkResult } from './link_check.ts';
import { shopFeed, type Shop } from './shop_feed.ts';

/** One ad as a source hands it over: a Product with one Offer. */
export interface ImportedAd {
  /** Stable within the source. */
  readonly id: string;
  readonly title: string;
  readonly description?: string;
  readonly brand: string;
  /** The Merchant's name. */
  readonly shop: string;
  /** Use a banned category's id (prohibited.ts) for such Products, so they stay hidden. */
  readonly category: Category;
  readonly price: Money;
  readonly availability: Availability;
  /** ISO 3166-1 alpha-2 codes; for something sold everywhere, all of them. */
  readonly shipsTo: readonly string[];
  readonly url: string;
  readonly monetisation: Monetisation;
  /** ISO 8601, when the offer ends. */
  readonly endsAt?: string;
  readonly media: readonly Media[];
}

/** A film (#80) has no price. */
export type UnpricedAd = Omit<ImportedAd, 'price'>;

export interface SourceAdapter<Ad extends UnpricedAd = ImportedAd> {
  /** The same id as its row in the table `sources`. */
  readonly id: string;
  /** Why we may show these ads; kept with every picture and video. */
  readonly rights: string;
  /** What its ads may show, when that is not a picture or video from the page's own list. */
  readonly mayShow?: (url: string) => boolean;
  /** Everything the source offers today; what is missing gets deleted. Throw when it cannot be read. */
  fetchAds(log: (line: string) => void): Promise<readonly Ad[]>;
}

/** A new source is one adapter here plus one row in `sources`. A shop with a product list needs only the row, and so does a brand with films. */
export const adapters: readonly SourceAdapter[] = [gamerPower()];

/** Calls a function of the ad database migration. */
export type CallDatabase = (name: string, args: Record<string, unknown>) => Promise<unknown>;

const BATCH = 50;
// shortcut: links are followed one by one, about 1 second each, so a source is cut at 1000 ads or 10 minutes. Follow several at once when a source needs more.
const MAX_ADS = 1000;
const MAX_TIME = 10 * 60_000; // the whole job has an hour, and one slow shop must not use it up

/** True when every source that is on was brought in. */
export async function refreshAds(
  call: CallDatabase,
  log: (line: string) => void,
  sources: readonly SourceAdapter[] = adapters,
  follow: (link: string) => Promise<LinkResult> = followLink,
  shopSource: (id: string, shop: Shop) => SourceAdapter = shopFeed,
  filmSource: (id: string, brand: Brand, follow: (link: string) => Promise<LinkResult>) => SourceAdapter<UnpricedAd> = (id, brand) => brandFilms(id, brand, { follow }),
): Promise<boolean> {
  const on = (await call('start_ad_run', {})) as string[];
  if (!on.length) log('No source is on. Nothing to bring in.');
  let ok = true;
  for (const id of on) {
    let problem: string | null = null;
    let note: string | null = null;
    try {
      const source = sources.find((s) => s.id === id) ?? (await sourceOf(call, id, shopSource, (brand) => filmSource(id, brand, follow)));
      const mayShow = source.mayShow ?? isMedia;
      const ads = await source.fetchAds(log);
      const start = Date.now();
      if (ads.length > MAX_ADS) log(`${id}: sent ${ads.length} ads, only the first ${MAX_ADS} are used.`);
      const used = ads.slice(0, MAX_ADS);
      let skipped = 0;
      let blank = 0;
      const unknown = new Set<string>();
      const links = new Map<string, LinkResult>(); // the films of a brand mostly lead to the same page
      for (let i = 0; i < used.length; i += BATCH) {
        const checked = [];
        for (const ad of used.slice(i, i + BATCH)) {
          if (Date.now() - start > MAX_TIME) throw new Error('it took longer than 10 minutes, so it was stopped');
          const { finalHost, problem: linkProblem } = links.get(ad?.url) ?? (await follow(String(ad?.url)));
          links.set(ad?.url, { finalHost, problem: linkProblem });
          checked.push({ ...ad, ...knownMedia(ad, mayShow, unknown), rights: source.rights, finalHost, linkProblem });
          if (Array.isArray(ad?.media) && ad.media.length && !ad.media.some((m) => mayShow(m?.url))) blank++;
        }
        for (const line of (await call('save_ads', { p_source: id, p_ads: clean(checked) })) as string[]) {
          skipped++;
          log(`left out ${line}`);
        }
      }
      if (blank) {
        note = `${blank} ads are hidden: their pictures are on ${[...unknown].slice(0, 5).join(', ')}, and the page does not load pictures from there. The README says how to add a place ("Add a source").`;
        log(`${id}: ${note}`);
      }
      log(`${id}: ${used.length - skipped} ads saved, ${skipped} left out.`);
    } catch (error) {
      problem = reasonOf(error);
      ok = false;
      log(`${id}: ${problem}`);
    }
    await call('finish_ad_run', { p_source: id, p_problem: problem, ...(note && { p_note: note }) });
  }
  return ok;
}

/** A source without its own code: its row says where a shop's product list or a brand's films are. */
async function sourceOf(
  call: CallDatabase,
  id: string,
  shopSource: (id: string, shop: Shop) => SourceAdapter,
  filmSource: (brand: Brand) => SourceAdapter<UnpricedAd>,
): Promise<SourceAdapter<UnpricedAd>> {
  const shop = (await call('shop_feed', { p_source: id })) as Shop | null;
  if (shop) return shopSource(id, shop);
  const brand = (await call('brand_films', { p_source: id })) as Brand | null;
  if (!brand) throw new Error('there is no code for this source, and no feed_url in its row');
  return filmSource(brand);
}

/** Only pictures and videos the page may load. `unknown` collects where the others are. */
function knownMedia(ad: UnpricedAd, mayShow: (url: string) => boolean, unknown: Set<string>) {
  if (!Array.isArray(ad?.media)) return {}; // the database says what is wrong with it
  return {
    media: ad.media.filter((m) => {
      if (mayShow(m?.url)) return true;
      unknown.add(URL.canParse(m?.url) ? new URL(m.url).origin : 'a broken address');
      return false;
    }),
  };
}

/** Postgres refuses a whole batch over one NUL character or half an emoji, so those go. */
function clean(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value), (_, v: unknown) =>
    typeof v === 'string' ? v.replaceAll('\0', '').replace(/\p{Surrogate}/gu, '') : v,
  );
}

/** The database over Supabase's web API. The secret key goes in no other header and no message. */
export function supabaseCall(address: string, key: string, send: typeof fetch = fetch): CallDatabase {
  const base = new URL(address);
  if (base.protocol !== 'https:') throw new Error('SUPABASE_URL must start with https://');
  return async (name, args) => {
    const response = await send(new URL(`/rest/v1/rpc/${name}`, base), {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      redirect: 'error',
      signal: AbortSignal.timeout(60_000),
    });
    const body = await response.text();
    if (!response.ok) throw new Error(`the database answered ${response.status}: ${body.slice(0, 200)}`);
    return body ? JSON.parse(body) : null;
  };
}

/** The exit code of the job. */
export async function main(
  env: Record<string, string | undefined>,
  log: (line: string) => void,
  send: typeof fetch = fetch,
): Promise<0 | 1> {
  const { SUPABASE_URL: address, SUPABASE_SECRET_KEY: key } = env;
  if (!address || !key) {
    log('The ad database is not set up: SUPABASE_URL or SUPABASE_SECRET_KEY is missing. Nothing was done.');
    return 0;
  }
  const films = (id: string, brand: Brand) => brandFilms(id, brand, { key: env.YOUTUBE_API_KEY ?? '', send });
  try {
    return (await refreshAds(supabaseCall(address, key, send), log, adapters, followLink, shopFeed, films)) ? 0 : 1;
  } catch (error) {
    log(`Could not use the ad database: ${reasonOf(error)}`);
    log('If Supabase paused the project, open it on supabase.com and choose Restore.');
    return 1;
  }
}
