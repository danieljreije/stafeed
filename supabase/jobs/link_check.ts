/// <reference types="node" />
// Follows an ad's link to the address it ends at. Whether that is a store of
// the ad's source is decided in the database (view `ad_status`), so the owner
// can correct a source's stores without another run.
//
// Links come from outside, so this never talks to a private or local address,
// never leaves https, and gives up after a few redirects or seconds.

import { lookup } from 'node:dns';
import { request } from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';

const MAX_REDIRECTS = 8;
const MAX_LENGTH = 2000;
const TIMEOUT = 15_000; // for the whole chain

/** `problem` is null when the link ended somewhere; `finalHost` says where. */
export interface LinkResult {
  readonly finalHost: string | null;
  readonly problem: string | null;
}

export interface Answer {
  readonly status: number;
  readonly location: string | null;
}

/** One request, without following a redirect. */
export type Hop = (url: URL, signal: AbortSignal) => Promise<Answer>;

export async function followLink(link: string, hop: Hop = httpsHop): Promise<LinkResult> {
  const signal = AbortSignal.timeout(TIMEOUT);
  try {
    let url = new URL(link);
    for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
      const problem = refusal(url);
      if (problem) return { finalHost: null, problem };
      const { status, location } = await hop(url, signal);
      if (status >= 300 && status < 400 && location) {
        url = new URL(location, url);
        continue;
      }
      // A store may refuse a script (Epic answers 403), so only a clear "this page is gone" counts.
      if (status === 404 || status === 410) return { finalHost: null, problem: `page gone (${status})` };
      return { finalHost: url.hostname, problem: null };
    }
    return { finalHost: null, problem: 'too many redirects' };
  } catch (error) {
    return { finalHost: null, problem: signal.aborted ? 'too slow' : reasonOf(error) };
  }
}

function refusal(url: URL): string | null {
  if (url.href.length > MAX_LENGTH) return 'link too long';
  if (url.protocol !== 'https:') return 'not https';
  if (url.username || url.password) return 'hides a user name or password';
  if (isIP(url.hostname.replace(/^\[|\]$/g, ''))) return 'a number instead of a store address';
  return null;
}

export function reasonOf(error: unknown): string {
  return (error instanceof Error ? error.message : String(error)).slice(0, 200);
}

const privateV4 = new BlockList();
for (const range of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12', '192.0.0.0/24',
  '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16', '198.18.0.0/15', '198.51.100.0/24', '203.0.113.0/24',
  '224.0.0.0/4', '240.0.0.0/4',
]) {
  const [net, bits] = range.split('/');
  privateV4.addSubnet(net as string, Number(bits), 'ipv4');
}
const globalV6 = new BlockList();
globalV6.addSubnet('2000::', 3, 'ipv6');
const specialV6 = new BlockList(); // inside 2000::/3, but tunnels or documentation
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) {
  specialV6.addSubnet(net, bits, 'ipv6');
}

export function isPublicAddress(address: string): boolean {
  const version = isIP(address);
  if (version === 4) return !privateV4.check(address, 'ipv4');
  return version === 6 && globalV6.check(address, 'ipv6') && !specialV6.check(address, 'ipv6');
}

// The check sits in the connection's own name lookup, so the address that was
// checked is the address that is used.
const publicLookup: LookupFunction = (hostname, options, callback) => {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    const first = addresses?.[0];
    if (error || !first) return callback(error ?? new Error('address not found'), '', 4);
    if (!addresses.every(({ address }) => isPublicAddress(address))) {
      return callback(new Error('leads to a private address'), '', 4);
    }
    if (options.all) return callback(null, addresses);
    return callback(null, first.address, first.family);
  });
};

export const httpsHop: Hop = (url, signal) =>
  new Promise((resolve, reject) => {
    request(
      url,
      { lookup: publicLookup, signal, headers: { 'User-Agent': 'adfeed-link-check', Accept: 'text/html,*/*' } },
      (response) => {
        resolve({ status: response.statusCode ?? 0, location: response.headers.location ?? null });
        response.destroy(); // only the address matters, not the page
      },
    )
      .on('error', reject)
      .end();
  });
