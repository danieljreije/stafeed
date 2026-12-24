// The daily job (.github/workflows/refresh-ads.yml): brings in the ads of
// every source that is on and checks their links again. The database decides
// which of them are shown.

import type { Availability, Category, Media, Monetisation, Money } from '../functions/_shared/domain.ts';
import { gamerPower } from './gamerpower.ts';
import { followLink, reasonOf, type LinkResult } from './link_check.ts';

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

export interface SourceAdapter {
  /** The same id as its row in the table `sources`. */
  readonly id: string;
  /** Why we may show these ads; kept with every picture and video. */
  readonly rights: string;
  /** Everything the source offers today; what is missing gets deleted. Throw when it cannot be read. */
  fetchAds(log: (line: string) => void): Promise<readonly ImportedAd[]>;
}

/** A new source is one adapter here plus one row in `sources`. */
export const adapters: readonly SourceAdapter[] = [gamerPower()];

/** Calls a function of the ad database migration. */
export type CallDatabase = (name: string, args: Record<string, unknown>) => Promise<unknown>;

const BATCH = 50;
// shortcut: links are followed one by one, about 1 second each, so a source is cut at 1000 ads. Follow several at once when a source needs more.
const MAX_ADS = 1000;

/** True when every source that is on was brought in. */
export async function refreshAds(
  call: CallDatabase,
  log: (line: string) => void,
  sources: readonly SourceAdapter[] = adapters,
  follow: (link: string) => Promise<LinkResult> = followLink,
): Promise<boolean> {
  const on = (await call('start_ad_run', {})) as string[];
  if (!on.length) log('No source is on. Nothing to bring in.');
  let ok = true;
  for (const id of on) {
    let problem: string | null = null;
    try {
      const source = sources.find((s) => s.id === id);
      if (!source) throw new Error('there is no code for this source yet');
      const ads = await source.fetchAds(log);
      if (ads.length > MAX_ADS) log(`${id}: sent ${ads.length} ads, only the first ${MAX_ADS} are used.`);
      const used = ads.slice(0, MAX_ADS);
      let skipped = 0;
      for (let i = 0; i < used.length; i += BATCH) {
        const checked = [];
        for (const ad of used.slice(i, i + BATCH)) {
          const { finalHost, problem: linkProblem } = await follow(String(ad?.url));
          checked.push({ ...ad, rights: source.rights, finalHost, linkProblem });
        }
        for (const line of (await call('save_ads', { p_source: id, p_ads: clean(checked) })) as string[]) {
          skipped++;
          log(`left out ${line}`);
        }
      }
      log(`${id}: ${used.length - skipped} ads saved, ${skipped} left out.`);
    } catch (error) {
      problem = reasonOf(error);
      ok = false;
      log(`${id}: ${problem}`);
    }
    await call('finish_ad_run', { p_source: id, p_problem: problem });
  }
  return ok;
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
  try {
    return (await refreshAds(supabaseCall(address, key, send), log)) ? 0 : 1;
  } catch (error) {
    log(`Could not use the ad database: ${reasonOf(error)}`);
    log('If Supabase paused the project, open it on supabase.com and choose Restore.');
    return 1;
  }
}
