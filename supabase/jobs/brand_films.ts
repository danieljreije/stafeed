// Films from the YouTube channels of the brands the owner said yes to (#80).
// It asks YouTube three things a day per brand, for 1 unit each of the 10,000 a
// day that are free: the channel, its newest uploads, and the facts of those videos.
// https://developers.google.com/youtube/v3/docs (read on 2026-12-24)

import { createHash } from 'node:crypto';

import type { Category } from '../functions/_shared/domain.ts';
import { PLAYER, filmOf } from '../../prototype/web-ad-feed/site/film.js';
import { COUNTRIES } from '../../prototype/web-ad-feed/site/zones.js';
import type { SourceAdapter, UnpricedAd } from './ad_import.ts';
import { followLink, type LinkResult } from './link_check.ts';

/** What the database function `brand_films` gives. */
export interface Brand {
  readonly name: string;
  /** The channel's id, which starts with UC. */
  readonly channel: string;
  readonly storeUrl: string;
  readonly storeHosts: readonly string[];
  /** Country codes, or `*` for everywhere. */
  readonly shipsTo: readonly string[];
}

const API = 'https://youtube.googleapis.com/youtube/v3/';
const BRAND_FILMS: Category = { id: 'brand-films', label: 'Brand films' };
const MAX_FILMS = 20; // per brand: the page shows 60 stored ads at most
const SHORTEST = 6; // seconds: the feed never leaves an ad sooner
const LONGEST = 180;
// shortcut: only English titles, add a language when a brand uses another one.
const NOT_A_FILM =
  /\b(interviews?|how[ -]to|how do (i|you)|tutorials?|guides?|tips|q ?& ?a|faqs?|podcasts?|webinars?|webcasts?|keynotes?|episodes?|ep\.? ?\d+|vlogs?|reviews?|unboxing|set-?up|assembl[ey]\w*|install\w*|troubleshoot\w*|repairs?|replac(e|ing)|explain(ed|er)|walk-?through|masterclass|behind the scenes|live ?streams?|recap|step by step)\b/i;

interface Video {
  id?: string;
  snippet?: { title?: string; description?: string; channelId?: string; liveBroadcastContent?: string };
  status?: { privacyStatus?: string; uploadStatus?: string; embeddable?: boolean; madeForKids?: boolean };
  contentDetails?: { duration?: string; regionRestriction?: { allowed?: string[]; blocked?: string[] }; contentRating?: { ytRating?: string } };
  liveStreamingDetails?: object;
}

export function brandFilms(
  id: string,
  brand: Brand,
  { key = '', send = fetch, follow = followLink }: { key?: string; send?: typeof fetch; follow?: (link: string) => Promise<LinkResult> } = {},
): SourceAdapter<UnpricedAd> {
  const isOwn = (host: string) => brand.storeHosts.some((store) => host === store || host.endsWith(`.${store}`));

  /** The product the film's text links to, if it is in the brand's own store and still there. Else the store's page. */
  async function linkOf(text = ''): Promise<string> {
    const links = (text.match(/https:\/\/[^\s<>"'()[\]]+/g) ?? []).map((link) => link.replace(/[.,;:!?]+$/, ''));
    const product = links.find((link) => URL.canParse(link) && isOwn(new URL(link).hostname) && /\/(products?|p)\/[^/]/.test(new URL(link).pathname));
    if (!product) return brand.storeUrl;
    const { finalHost, problem } = await follow(product);
    return !problem && finalHost && isOwn(finalHost) ? product : brand.storeUrl;
  }

  return {
    id,
    rights: "On the brand's own YouTube channel, shown only in YouTube's own player (developers.google.com/youtube/terms, 2026-12-24)",
    mayShow: (url) => filmOf(url) !== null,
    async fetchAds(log) {
      if (!key) throw new Error('YOUTUBE_API_KEY is missing. Add it to the secrets of the GitHub repo, or switch this brand off. The README says how ("Brand films")');
      const ask = asker(key, send);
      const [channel] = await ask('channels', { part: 'contentDetails', id: brand.channel });
      const uploads = channel?.contentDetails?.relatedPlaylists?.uploads;
      if (typeof uploads !== 'string') throw new Error('YouTube does not know this channel. Is youtube_channel right?');
      const newest = await ask('playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: '50' });
      const ids = newest.map((item) => item?.contentDetails?.videoId).filter((video) => filmOf(`${PLAYER}/embed/${video}`));
      if (!ids.length) throw new Error('the channel has no videos');
      const videos: Video[] = await ask('videos', { part: 'snippet,contentDetails,status,liveStreamingDetails', id: ids.join(',') });

      const ads: UnpricedAd[] = [];
      const leftOut = new Map<string, number>();
      for (const videoId of ids) {
        const video = videos.find((one) => one?.id === videoId);
        const places = placesOf(video, brand.shipsTo);
        const why = refusal(video, brand.channel) ?? (places.length ? null : 'blocked in every country the store delivers to');
        if (why) {
          leftOut.set(why, (leftOut.get(why) ?? 0) + 1);
          continue;
        }
        if (ads.length === MAX_FILMS) break;
        ads.push({
          // Not YouTube's own id: this stays when a film is taken down by hand, and nothing of YouTube's may.
          id: createHash('sha256').update(videoId).digest('hex').slice(0, 20),
          title: video?.snippet?.title ?? '',
          brand: brand.name,
          shop: brand.name,
          category: BRAND_FILMS,
          availability: 'in_stock',
          shipsTo: places,
          url: await linkOf(video?.snippet?.description),
          monetisation: 'none',
          media: [{ kind: 'video', url: `${PLAYER}/embed/${videoId}` }],
        });
      }
      // Only counts: the log is public for months, and YouTube's data may be kept for 30 days.
      if (leftOut.size) log(`${id}: left out ${[...leftOut].map(([why, count]) => `${count} (${why})`).join(', ')}.`);
      return ads;
    },
  };
}

/** Asks YouTube for a list. No error holds the key, the address or YouTube's own words: errors go to a public log. */
function asker(key: string, send: typeof fetch) {
  if (!/^[\w-]+$/.test(key)) throw new Error('YOUTUBE_API_KEY has a space or another sign that no key has. Copy it again');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each answer is checked where it is used
  return async (what: string, fields: Record<string, string>): Promise<any[]> => {
    const response = await send(`${API}${what}?${new URLSearchParams(fields)}`, {
      headers: { 'X-Goog-Api-Key': key },
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    }).catch(() => {
      throw new Error('YouTube could not be reached');
    });
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const reasons = [body?.error?.details?.[0]?.reason, body?.error?.errors?.[0]?.reason];
      const reason = reasons.find((word) => /^[A-Za-z_]{1,50}$/.test(String(word ?? '')));
      throw new Error(`YouTube answered ${response.status}${reason ? ` (${reason})` : ''}`);
    }
    if (!Array.isArray(body?.items)) {
      if (what === 'channels' && body?.pageInfo?.totalResults === 0) return []; // how it says that it knows no such channel
      throw new Error('YouTube sent no list');
    }
    return body.items;
  };
}

/** Why a video is not shown, or null when it may be. What YouTube does not say counts as a no. */
function refusal(video: Video | undefined, channel: string): string | null {
  const { snippet, status, contentDetails } = video ?? {};
  if (!snippet || !status || !contentDetails) return 'removed';
  if (snippet.channelId !== channel) return 'from another channel';
  if (status.privacyStatus !== 'public' || status.uploadStatus !== 'processed') return 'not public';
  if (status.embeddable !== true) return 'only on YouTube itself';
  if (snippet.liveBroadcastContent !== 'none' || video?.liveStreamingDetails) return 'live or a premiere';
  // For these YouTube asks each site to turn tracking off and to follow the laws on data of children.
  if (status.madeForKids !== false) return 'made for kids';
  if (contentDetails.contentRating?.ytRating === 'ytAgeRestricted') return 'adults only';
  const seconds = secondsOf(contentDetails.duration);
  if (!(seconds >= SHORTEST && seconds <= LONGEST)) return 'too long or too short';
  if (!snippet.title?.trim() || NOT_A_FILM.test(snippet.title)) return 'the title is not that of an ad';
  return null;
}

/** "PT1M30S" is 90. */
function secondsOf(duration = ''): number {
  const [, hours = 0, minutes = 0, seconds = 0] = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration) ?? [NaN, NaN];
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/** Where the store delivers, without the countries where the video is blocked. */
function placesOf(video: Video | undefined, shipsTo: readonly string[]): readonly string[] {
  const { allowed, blocked } = video?.contentDetails?.regionRestriction ?? {};
  return (shipsTo.includes('*') ? COUNTRIES : shipsTo).filter((code) => (!allowed || allowed.includes(code)) && !blocked?.includes(code));
}
