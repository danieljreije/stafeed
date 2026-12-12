// Checks every category search against the live catalog. Run: node prototype/web-ad-feed/probe.mjs [COUNTRY]
// Prints how many showable ads the first page gives, worldwide (video) and local (photos too).
import { search } from './site/catalog.js';
import { CATEGORIES } from './site/taxonomy.js';

const country = process.argv[2] ?? '';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let empty = 0;
for (const category of CATEGORIES) {
  for (const sub of category.subs) {
    for (const query of sub.queries) {
      const source = { query, cats: sub.cats ?? [category.id] };
      const world = await search({ country }, source).then((page) => page.cards.length, (error) => error.message);
      const local = country ? await search({ country, local: true }, source).then((page) => page.cards.length, (error) => error.message) : '-';
      if (world === 0) empty++;
      console.log(`${category.name} > ${sub.name} > ${query}`.padEnd(46), `world ${world}`.padEnd(10), `local ${local}`);
      await wait(250); // stay gentle: the catalog's rate limit is not published
    }
  }
}
console.log(empty ? `${empty} searches gave no worldwide ads` : 'every search gave ads');
