// The reader of a shop's product list (#83): the shapes Google Merchant Center
// allows, and what a broken or hostile list does. The products are made up.

import { describe, expect, it } from 'vitest';

import { decode, readProducts } from '../jobs/product_list.ts';

const read = (text: string) => [...readProducts(text)].map((fields) => Object.fromEntries(fields));
const rss = (items: string, root = 'xmlns:g="http://base.google.com/ns/1.0"') =>
  `<?xml version="1.0"?>\n<rss version="2.0" ${root}>\n<channel><title>Shop</title><link>https://lamps.example</link>\n${items}\n</channel>\n</rss>\n`;

describe('XML', () => {
  it('reads RSS with its groups and repeated fields', () => {
    expect(read(rss(`<item>
      <g:id>1</g:id><title>Desk lamp</title><link>https://lamps.example/1</link>
      <g:additional_image_link>https://a.example/w_1,h_2/a.jpg</g:additional_image_link><g:additional_image_link>https://a.example/b.jpg</g:additional_image_link>
      <g:shipping><g:country>LB</g:country><g:price>5 USD</g:price></g:shipping><g:shipping><g:country>US</g:country></g:shipping>
      <media:title>Not this</media:title><g:brand></g:brand><g:sale_price/>
    </item><item><g:id>2</g:id></item>`))).toEqual([
      {
        id: ['1'], title: ['Desk lamp'], link: ['https://lamps.example/1'],
        additional_image_link: ['https://a.example/w_1,h_2/a.jpg', 'https://a.example/b.jpg'],
        'shipping.country': ['LB', 'US'], 'shipping.price': ['5 USD'],
      },
      { id: ['2'] },
    ]);
  });

  it('reads Atom, whose link is an attribute, and any prefix that stands for Google', () => {
    expect(read(`<feed xmlns="http://www.w3.org/2005/Atom" xmlns:shop="http://base.google.com/ns/1.0"><title>x</title><link href="https://lamps.example"/>
      <entry><title>Lamp</title><link rel="self" href="https://lamps.example/api/1"/><link href="https://lamps.example/1?a=1&amp;b=2" /><shop:id>1</shop:id><g:id>9</g:id></entry></feed>`))
      .toEqual([{ title: ['Lamp'], link: ['https://lamps.example/1?a=1&b=2'], id: ['1'] }]);
  });

  it('reads signs and CDATA once, and never as tags', () => {
    const title = (text: string) => read(rss(`<item><title>${text}</title></item>`))[0]?.title?.[0];
    expect(title('A &amp; B &lt;b&gt; &#8364;&#x1F4A1; &quot;&apos;')).toBe('A & B <b> €💡 "\'');
    expect(title('&amp;lt;script&amp;gt;')).toBe('&lt;script&gt;');
    expect(title('<![CDATA[<script>alert(1)</script> &amp; </title>]]> end')).toBe('<script>alert(1)</script> &amp; </title> end');
    expect(title('x<!-- </item> -->y')).toBe('xy');
    expect(title('a&nbsp;b &unknown; &#0; &#x110000; &')).toBe('a&nbsp;b &unknown; \0  &');
  });

  it('never takes half a list for a whole one, wherever it is cut', () => {
    const whole = rss('<item><g:id>1</g:id><title><![CDATA[A]]></title><!-- x --><link>https://a.example</link></item><item><g:id>2</g:id></item>').trim();
    expect(read(whole)).toHaveLength(2);
    for (let end = 1; end < whole.length; end++) expect(() => read(whole.slice(0, end)), whole.slice(0, end)).toThrow();
  });

  it.each([
    ['a web page', '<!doctype html><html><body>Not found</body></html>'],
    ['entities of its own', '<!DOCTYPE x [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;">]><rss><channel><item><title>&b;</title></item></channel></rss>'],
    ['a file from the server', '<!DOCTYPE x [<!ENTITY f SYSTEM "file:///etc/passwd">]><rss><item><title>&f;</title></item></rss>'],
    ['tags in the wrong order', rss('<item><g:id>1</item></g:id>')],
    ['two roots', `${rss('')}<rss></rss>`],
    ['no end to its depth', '<a>'.repeat(100_000)],
  ])('refuses %s', (_, text) => {
    expect(() => read(text)).toThrow(/product list/);
  });

  it('stays quick with a list made to be slow', () => {
    const big = 1_000_000;
    for (const text of [`<rss ${' '.repeat(big)}`, `<rss a="${'x'.repeat(big)}`, `<rss>${'<!--'.repeat(big / 4)}`, `<rss ${'a="" '.repeat(big / 5)}`, '<'.repeat(big), `<${'a'.repeat(big)}`]) {
      expect(() => read(text)).toThrow();
    }
    expect(read(rss(`<item>${'<a>x</a>'.repeat(big / 8)}</item>`))[0]?.a).toHaveLength(big / 8);
    expect(read(rss('<item/>'.repeat(100_000)))).toHaveLength(100_000);
    expect(() => read(`${'id\t'.repeat(big / 3)}\n${'x\n'.repeat(big / 2)}`)).toThrow(/product list/);
    expect(() => read(`id,title,link\n"${'""'.repeat(big / 2)}`)).toThrow(/quote/);
  });
});

describe('a table', () => {
  it('reads tabs, with several values in one cell', () => {
    expect(read('id\ttitle\tlink\tadditional image link\tshipping(country:region:price)\r\n'
      + '1\t"Lamp, ""big"""\thttps://a.example/1\t"https://a.example/1.jpg","https://a.example/2.jpg"\tLB::5.00 USD,US:CA:6 USD\r\n'
      + '2\t5" pipe\thttps://a.example/2\r\n\r\n')).toEqual([
      { id: ['1'], title: ['Lamp, "big"'], link: ['https://a.example/1'], additional_image_link: ['https://a.example/1.jpg', 'https://a.example/2.jpg'], 'shipping.country': ['LB', 'US'] },
      { id: ['2'], title: ['5" pipe'], link: ['https://a.example/2'] },
    ]);
  });

  it('reads commas, with quotes around a cell', () => {
    expect(read('g:id,title,link,shipping\n1,"Lamp, ""big""\nand blue",https://a.example/1,US:::1 USD\n2,Vase,https://a.example/2,')).toEqual([
      { id: ['1'], title: ['Lamp, "big"\nand blue'], link: ['https://a.example/1'], 'shipping.country': ['US'] },
      { id: ['2'], title: ['Vase'], link: ['https://a.example/2'] },
    ]);
  });

  it('finds the country in the order its first line gives, next to other shipping columns', () => {
    expect(read('id\ttitle\tlink\tshipping_weight\tshipping(price:country)\n1\tA\tx\t3 kg\t5 USD:LB\n')[0]?.['shipping.country']).toEqual(['LB']);
  });

  it('gives nothing for a line with a cell too many, because its cells may be in the wrong place', () => {
    expect(read('id,title,link,price\n1,Lamp, blue,https://a.example,5 USD\n2,Vase,https://a.example,5 USD\n')).toEqual([
      {}, { id: ['2'], title: ['Vase'], link: ['https://a.example'], price: ['5 USD'] },
    ]);
  });

  it('refuses one that is cut off, or is something else', () => {
    expect(() => read('id\ttitle\tlink\tprice\n1\tLamp\thttps://a.exa')).toThrow('cut off');
    expect(() => read('id,title,link\n1,"Lamp')).toThrow('cut off');
    for (const text of ['', ' ', 'Not found', 'a,b\n1,2', 'id;title;link\n1;2;3', '{"id":1}']) expect(() => [...readProducts(text)].length || (() => { throw new Error('product list'); })(), text).toThrow(/product list/);
  });
});

describe('the letters of a list', () => {
  it('are read in the encoding it has', () => {
    const bytes = (text: string, encoding: BufferEncoding) => Buffer.from(text, encoding);
    expect(decode(bytes('\ufeffمصباح 台灯 é', 'utf8'))).toBe('مصباح 台灯 é');
    expect(decode(bytes('\ufeffمصباح 台灯', 'utf16le'))).toBe('مصباح 台灯');
    expect(decode(bytes('\ufeffمصباح', 'utf16le').swap16())).toBe('مصباح');
    expect(decode(bytes('<?xml version="1.0" encoding="ISO-8859-1"?><a>é</a>', 'latin1'))).toContain('é');
    expect(decode(bytes('é', 'latin1'), 'text/csv; charset=windows-1252')).toBe('é');
  });

  it('or it is refused, instead of showing broken letters', () => {
    expect(() => decode(Buffer.from('Caf\xe9', 'latin1'))).toThrow('not UTF-8');
    expect(() => decode(Buffer.from('مصباح').subarray(0, 3))).toThrow('not UTF-8'); // cut in the middle of a letter
    expect(() => decode(Buffer.from('é', 'latin1'), 'text/csv; charset=nonsense')).toThrow();
    expect(() => decode(Buffer.from([0x1f, 0x8b, 8, 0, 0xff]))).toThrow('not UTF-8'); // a .gz file
  });
});
