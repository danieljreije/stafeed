// The link check follows redirects by hand and stays on the public, https web.
// Whether the last address is a known store is tested in ad_database.test.ts.

import { expect, it } from 'vitest';

import { followLink, httpsHop, isPublicAddress, type Answer, type Hop } from '../jobs/link_check.ts';

/** Answers from a map of address to redirect target or status. */
const web = (pages: Record<string, string | number>, seen: string[] = []): Hop => async (url): Promise<Answer> => {
  seen.push(url.href);
  const page = pages[url.href];
  if (page === undefined) throw new Error('address not found');
  return typeof page === 'string' ? { status: 302, location: page } : { status: page, location: null };
};

it('reports where the redirects end, not where the link starts', async () => {
  const hop = web({ 'https://go.example/1': 'https://a.example/x', 'https://a.example/x': '/y', 'https://a.example/y': 200 });
  expect(await followLink('https://go.example/1', hop)).toEqual({ finalHost: 'a.example', problem: null });
});

it('accepts a store that refuses scripts, but not a page that is gone', async () => {
  expect(await followLink('https://a.example/', web({ 'https://a.example/': 403 }))).toEqual({ finalHost: 'a.example', problem: null });
  expect(await followLink('https://a.example/', web({ 'https://a.example/': 404 }))).toEqual({ finalHost: null, problem: 'page gone (404)' });
});

it.each([
  ['http://a.example/', 'not https'],
  ['javascript:alert(1)', 'not https'],
  ['https://user:pass@a.example/', 'hides a user name or password'],
  ['https://127.0.0.1/', 'a number instead of a store address'],
  ['https://2130706433/', 'a number instead of a store address'],
  ['https://[::1]/', 'a number instead of a store address'],
  [`https://a.example/${'x'.repeat(2000)}`, 'link too long'],
])('refuses %s, at the start and after a redirect', async (bad, problem) => {
  const seen: string[] = [];
  expect(await followLink(bad, web({}, seen))).toEqual({ finalHost: null, problem });
  expect(seen).toEqual([]);
  expect(await followLink('https://go.example/', web({ 'https://go.example/': bad }, seen))).toEqual({ finalHost: null, problem });
  expect(seen).toEqual(['https://go.example/']);
});

it('gives up on endless redirects, no answer and nonsense', async () => {
  expect((await followLink('https://a.example/', web({ 'https://a.example/': 'https://a.example/' }))).problem).toBe('too many redirects');
  expect((await followLink('https://a.example/', web({}))).problem).toBe('address not found');
  expect((await followLink('undefined', web({}))).finalHost).toBeNull();
});

it('knows private and local addresses', () => {
  for (const address of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1',
    '255.255.255.255', '::1', '::', 'fe80::1', 'fd00::1', '::ffff:10.0.0.1', '64:ff9b::a00:1', '2002:a00:1::', 'x', '']) {
    expect(isPublicAddress(address), address).toBe(false);
  }
  for (const address of ['1.1.1.1', '172.15.0.1', '172.32.0.1', '2606:4700::1111']) expect(isPublicAddress(address), address).toBe(true);
});

it('never connects to a name that points at this machine', async () => {
  await expect(httpsHop(new URL('https://localhost:1/'), AbortSignal.timeout(5000))).rejects.toThrow('leads to a private address');
});
