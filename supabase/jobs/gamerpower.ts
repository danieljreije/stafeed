// Free games from GamerPower (ticket #79). Free to use, also commercially, with
// an active link back, and at most 10 calls a second:
// https://www.gamerpower.com/api-read

import { setTimeout as wait } from 'node:timers/promises';

import type { Category } from '../functions/_shared/domain.ts';
import { COUNTRIES } from '../../prototype/web-ad-feed/site/zones.js';
import type { ImportedAd, SourceAdapter } from './ad_import.ts';
import { followLink, httpsHop, type Hop } from './link_check.ts';

const LIST = 'https://www.gamerpower.com/api/giveaways?type=game';
const FREE_GAMES: Category = { id: 'free-games', label: 'Free games' };
const STORES = {
  'epicgames.com': 'Epic Games Store', 'steampowered.com': 'Steam', 'itch.io': 'itch.io', 'gog.com': 'GOG',
  'play.google.com': 'Google Play', 'apps.apple.com': 'App Store',
};
/** The name of a store where many makers sell. */
export const storeOf = (host: string): string | undefined =>
  Object.entries(STORES).find(([store]) => host === store || host.endsWith(`.${store}`))?.[1];

// People write the types and titles, and a key or a game extra is sometimes
// listed as a full game. A real game with such a word in its name is lost too.
const NOT_A_FULL_GAME =
  /\b(keys?|codes?|dlcs?|loot|beta|alpha|playtest|demo|trial|early access|weekend|packs?|skins?|expansions?|add-?ons?|soundtrack|bonus|extras?|in-game)\b/i;
const BANNED: readonly [string, RegExp][] = [
  ['adult', /\b(adults? only|18\+|nsfw|hentai|erotic|porn\w*|sex|sexual|sexy|nudity|nude)(?!\w)/i],
  ['gambling', /\b(casino|gambling|poker|slot machines?|betting)\b/i],
];

type Giveaway = Record<'id' | 'title' | 'description' | 'type' | 'status' | 'image' | 'end_date' | 'open_giveaway_url', unknown>;

export function gamerPower(send: typeof fetch = fetch, hop: Hop = httpsHop, pause = 200): SourceAdapter {
  return {
    id: 'gamerpower',
    rights: 'GamerPower API: free for commercial use with an active link back (gamerpower.com/api-read, 2026-12-24)',
    async fetchAds(log) {
      const response = await send(LIST, { redirect: 'error', signal: AbortSignal.timeout(30_000) });
      if (response.status === 201) return []; // its way to say "nothing right now"
      if (!response.ok) throw new Error(`GamerPower answered ${response.status}`);
      const list: unknown = await response.json();
      if (!Array.isArray(list)) throw new Error('GamerPower sent no list');

      const ads: ImportedAd[] = [];
      for (const item of list as (Giveaway | null)[]) {
        if (!item || !isFullGame(item)) continue;
        const { id, title, open_giveaway_url: link } = item;
        try {
          if (!Number.isInteger(id)) throw new Error('it has no id');
          const endsAt = endOf(item.end_date);
          if (new URL(String(link)).hostname !== 'www.gamerpower.com') throw new Error('its link is not a GamerPower link');
          // GamerPower's link only forwards. Our ad links to the store itself, and names the store the link really ends at.
          await wait(pause);
          let url = '';
          const { finalHost, problem } = await followLink(String(link), (at, signal) => {
            url = at.href;
            return hop(at, signal);
          });
          if (!finalHost) throw new Error(problem ?? 'its link leads nowhere');
          ads.push({
            id: String(id),
            title: nameOf(String(title)),
            brand: 'Unknown', // GamerPower does not say who made the game
            shop: storeOf(finalHost) ?? finalHost,
            category: categoryOf(`${title} ${item.description}`),
            price: { minorUnits: 0, currency: 'USD' },
            availability: 'in_stock',
            // A download goes everywhere. Some stores leave out a few countries, and GamerPower does not list which.
            shipsTo: COUNTRIES,
            url,
            monetisation: 'none',
            ...(endsAt && { endsAt }),
            media: [{ kind: 'image', url: String(item.image) }],
          });
        } catch (error) {
          log(`gamerpower: left out ${JSON.stringify(id)}: ${error instanceof Error ? error.message : error}`);
        }
      }
      return ads;
    },
  };
}

function isFullGame({ type, status, title }: Giveaway): boolean {
  return type === 'Game' && status === 'Active' && typeof title === 'string' && !NOT_A_FULL_GAME.test(title);
}

/** "Rulebound (itch.io) Giveaway" is the game Rulebound. */
function nameOf(title: string): string {
  return title.trim().replace(/\s+giveaway$/i, '').replace(/\s*\([^()]*\)$/, '');
}

function categoryOf(text: string): Category {
  const banned = BANNED.find(([, words]) => words.test(text));
  return banned ? { id: banned[0], label: banned[0] } : FREE_GAMES;
}

/**
 * Undefined when no end is stated. The API does not say which time zone its
 * dates are in, so this takes the one where that moment comes first (UTC+14).
 * The hour is no help either: a game "free for the next 24 hours", listed on
 * 23 December at about 16:00 UTC, had the end "2026-12-24 23:59".
 */
function endOf(date: unknown): string | undefined {
  if (date === undefined || date === null || date === '' || date === 'N/A') return undefined;
  const time = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(String(date)) ? Date.parse(`${String(date).replace(' ', 'T')}+14:00`) : NaN;
  if (Number.isNaN(time)) throw new Error('its end date is not a date');
  return new Date(time).toISOString();
}
