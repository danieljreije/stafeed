/// <reference types="node" />
// Reads a shop's product list in the format of Google Merchant Center (#83):
// XML (RSS or Atom), or a table with tabs or commas.
// https://support.google.com/merchants/answer/7052112
//
// Written by hand, because the daily job installs no packages. A list comes
// from a stranger, so both readers go through it once from start to end, and
// throw when it is cut off or broken: half a list must never look like a whole one.

/** One product: each field with its values. A part of a group is `shipping.country`. */
export type Fields = ReadonlyMap<string, readonly string[]>;

// Far more than a real list needs. Without them a hostile one could keep the job busy for hours.
const MAX_DEPTH = 50;
const MAX_COLUMNS = 500;
const CUT = 'the list is cut off, or it is not a product list in XML';

/** The list as text. Throws instead of showing broken letters. */
export function decode(bytes: Uint8Array, contentType = ''): string {
  const read = (encoding: string) => new TextDecoder(encoding, { fatal: true }).decode(bytes);
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return read('utf-16le');
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return read('utf-16be');
  try {
    return read('utf-8'); // nearly every list, also some that say they are something else
  } catch {
    const head = Buffer.from(bytes.subarray(0, 200)).toString('latin1');
    const name = /^\s*<\?xml[^>]*?\sencoding=["']([\w-]+)/.exec(head)?.[1] ?? /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
    if (!name || /^utf-?8$/i.test(name)) throw new Error('the text of the list is not UTF-8');
    return read(name);
  }
}

/** The products one by one. The list is only known to be whole when this ends without throwing. */
export function readProducts(text: string): Generator<Fields> {
  return /^\s*</.test(text) ? readXml(text.trim()) : readTable(text);
}

class Product extends Map<string, string[]> {
  add(name: string, value: string) {
    if (!value.trim()) return;
    const values = this.get(name);
    if (values) values.push(value);
    else this.set(name, [value]);
  }
}

// A quoted value stops at the next "<", which XML forbids there, so one missing quote cannot make this slow.
const TAG = /<(\/?)([^\s<>/="']+)((?:\s+[^\s<>/="']+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>/y;
const ENTITY = /&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|lt|gt|quot|apos));/gi;
const SIGNS: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

// Only the five names XML itself has. A list cannot declare its own: a DOCTYPE is refused.
const unescapeXml = (text: string) =>
  text.replace(ENTITY, (_, decimal?: string, hex?: string, name?: string) => {
    if (name) return SIGNS[name.toLowerCase()] ?? '';
    const code = decimal ? Number(decimal) : parseInt(hex ?? '', 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : '';
  });

function* readXml(text: string): Generator<Fields> {
  const after = (mark: string, from: number) => {
    const at = text.indexOf(mark, from);
    if (at < 0) throw new Error(CUT);
    return at + mark.length;
  };
  const open: string[] = [];
  let started = false;
  let google = 'g'; // the prefix of Google's own fields
  let product: Product | null = null;
  let depth = 0; // of the product
  let value = '';

  // Fields of other formats in the same list, such as media:title, are left out.
  const fieldOf = (name: string) => {
    const [prefix, own] = name.includes(':') ? name.split(':') : [google, name];
    return prefix === google && own ? own.toLowerCase() : null;
  };
  const close = (name: string) => {
    if (open.pop() !== name) throw new Error(CUT);
    if (!product) return null;
    const done = product;
    const path = [...open.slice(depth), name].map(fieldOf);
    if (open.length < depth) {
      product = null;
      return done;
    }
    if (path.length <= 2 && !path.includes(null)) done.add(path.join('.'), value);
    value = '';
    return null;
  };

  for (let at = 0; at < text.length; ) {
    if (text[at] !== '<') {
      const next = text.indexOf('<', at);
      const words = text.slice(at, next);
      if (next < 0 || (!open.length && words.trim())) throw new Error(CUT);
      if (product) value += unescapeXml(words);
      at = next;
    } else if (text.startsWith('<!--', at)) {
      at = after('-->', at + 4);
    } else if (text.startsWith('<![CDATA[', at)) {
      const end = after(']]>', at + 9);
      if (product) value += text.slice(at + 9, end - 3);
      at = end;
    } else if (text.startsWith('<?', at)) {
      at = after('?>', at + 2);
    } else {
      TAG.lastIndex = at;
      const [whole, closing, name = '', attributes = '', empty] = TAG.exec(text) ?? [];
      if (!whole) throw new Error(CUT);
      at += whole.length;
      let done: Product | null = null;
      if (closing) {
        done = close(name);
      } else {
        if (!open.length) {
          if (started) throw new Error(CUT);
          started = true;
          google = /\sxmlns:([\w.-]+)\s*=\s*["']https?:\/\/base\.google\.com\/ns\/1\.0["']/.exec(attributes)?.[1] ?? google;
        }
        if (open.push(name) > MAX_DEPTH) throw new Error('the list is not in the format of a product list');
        value = '';
        if (!product && (name === 'item' || name === 'entry')) {
          product = new Product();
          depth = open.length;
        } else if (product && name === 'link' && !/\srel\s*=\s*["'](?!alternate["'])/.test(attributes)) {
          // Atom puts the link in an attribute.
          value = unescapeXml(/\shref\s*=\s*["']([^"']*)["']/.exec(attributes)?.[1] ?? '');
        }
        if (empty) done = close(name);
      }
      if (done) yield done;
    }
  }
  if (!started || open.length) throw new Error(CUT);
}

const TAB_CELL = /([^\t\r\n]*)(\t|\r\n?|\n|$)/y; // Google allows no tab or new line inside a value
const COMMA_CELL = /(?:"([^"]*(?:""[^"]*)*)"|((?!")[^,\r\n]*))(,|\r\n?|\n|$)/y;

function* readTable(text: string): Generator<Fields> {
  const tabs = /^[^\r\n]*\t/.test(text);
  let names: string[] | undefined;
  let parts: string[] = []; // of the column "shipping(country:region:price)"
  for (let at = 0; at < text.length; ) {
    const row: string[] = [];
    let end = '';
    do {
      const cell = tabs ? TAB_CELL : COMMA_CELL;
      cell.lastIndex = at;
      const found = cell.exec(text);
      if (!found) throw new Error('the list is cut off, or a quote in it is not closed');
      at = cell.lastIndex;
      end = (tabs ? found[2] : found[3]) ?? '';
      const quoted = tabs ? /^"(.*)"$/.exec(found[1] ?? '')?.[1] : found[1];
      row.push(quoted?.replaceAll('""', '"') ?? (tabs ? found[1] : found[2]) ?? '');
    } while (end === '\t' || end === ',');

    if (!names) {
      const heads = row.map((head) => head.trim().toLowerCase().replace(/^g:/, ''));
      names = heads.map((head) => head.replace(/\(.*$/, '').trim().replaceAll(' ', '_'));
      if (heads.length > MAX_COLUMNS || !['id', 'title', 'link'].every((name) => names?.includes(name))) {
        throw new Error('it is not a product list: its first line must name id, title and link, with tabs or commas between them');
      }
      parts = /^shipping\s*\((.*)\)/.exec(heads.find((head) => /^shipping\s*\(/.test(head)) ?? '')?.[1]?.split(':') ?? ['country'];
      continue;
    }
    if (row.length === 1 && !row[0]?.trim()) continue;
    if (row.length < names.length && !end) throw new Error('the last line of the list is cut off');
    const product = new Product();
    // One cell too many means a comma or tab inside a value: then every later cell may be in the wrong column.
    if (row.slice(names.length).every((cell) => !cell.trim())) {
      for (const [i, name] of names.entries()) {
        const cell = row[i] ?? '';
        if (name === 'additional_image_link') for (const url of cell.match(/https?:\/\/[^\s",]+/g) ?? []) product.add(name, url);
        else if (name === 'shipping') for (const one of cell.replaceAll('"', '').split(',')) product.add('shipping.country', one.split(':')[parts.indexOf('country')] ?? '');
        else product.add(name, cell);
      }
    }
    yield product;
  }
}
