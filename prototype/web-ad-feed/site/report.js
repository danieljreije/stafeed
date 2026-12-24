// Ready messages to us, which people send from their own mail app. The page sends nothing.
// "Report this ad" (#78), and "Put your ad here" (#83).
// The address is also in rules.html and put-your-ad-here.html, which must work without scripts. A test fails when they differ.
import { isHttps } from './catalog.js';

export const CONTACT = 'daniel.jreije@gmail.com';

// People write the names and links, so a new line in one must not look like a line of ours. Nor may the signs that turn text around.
const clean = (value) => value.replace(/[\s\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, ' ').trim();

// Windows does nothing with a mail link of more than about 2,000 characters, so each part has `room` for its encoded form.
const fits = (value, room) => encode({ '': value }).length <= room;
function fit(value, room) {
  const letters = [...clean(value)].slice(0, room);
  while (!fits(letters.join(''), room)) letters.pop();
  return letters.join('');
}

// Not encodeURIComponent: that throws on half an emoji, which a cut title can end with. A mail link has no + for a space.
const encode = (fields) => `${new URLSearchParams(fields)}`.replaceAll('+', '%20');

const mailTo = (subject, lines) => `mailto:${CONTACT}?${encode({ subject, body: lines.join('\r\n') })}`;

// The link gets the most room: cut short, it may no longer lead to the ad.
export function reportLink({ title, seller, link }) {
  return mailTo('Report an ad on Adfeed', [`Ad: ${fit(title, 500)}`, `Seller: ${fit(seller, 250)}`, `Link: ${fit(link, 950)}`, '', 'What is wrong with this ad?', '']);
}

// ---------- Put your ad here ----------

const ROOM = { shop: 270, address: 200, email: 110, link: 480 };
export const SUBJECT = 'My ads for Adfeed';

// People type "lamps.example" for https://lamps.example.
const webAddress = (value) => (/^\w+:\/\//.test(clean(value)) ? clean(value) : `https://${clean(value)}`);
const isWeb = (value) => isHttps(webAddress(value)) && /\.[^.]{2,}$/.test(new URL(webAddress(value)).hostname);

// What is still missing, as [field, message]. Nothing is cut to make it fit: half a link is of no use, so it says so.
// `points` are the points on the page in order: { text, choice } with a choice of 'yes', 'no' or nothing; `ask` when both are fine.
export function missing({ shop = '', address = '', country = '', email = '', way = '', link = '', points = [] }) {
  const problems = [];
  const need = (field, ok, message) => {
    if (!ok) problems.push([field, message]);
  };
  need('shop', clean(shop), 'Write the name of your shop.');
  need('address', isWeb(address), 'Write the web address of your shop. It must work with https.');
  need('country', country, 'Choose a country.');
  need('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(email)), 'Write your email address.');
  need('way', way === 'list' || way === 'maker', 'Choose how we get your ads.');
  if (way) need('link', isWeb(link), way === 'list' ? 'Paste the link of your product list. It must start with https.' : 'Paste the link of your store page. It must start with https.');
  for (const [i, { choice, ask }] of points.entries()) {
    need(`point${i + 1}`, choice === 'yes' || (ask && choice === 'no'), ask ? 'Choose yes or no.' : 'We need your yes to this point.');
  }
  for (const [field, value] of Object.entries({ shop, address: webAddress(address), email, link: webAddress(link) })) {
    if (!problems.some(([name]) => name === field)) need(field, fits(clean(value), ROOM[field]), 'This is too long for a ready mail. Please write to us yourself: see "Write to us yourself" below.');
  }
  return problems;
}

// The points come first and each answer stays on its own line after them, so no answer can pass for a yes.
export function offerLines({ shop, address, country, email, way, link, points }) {
  return [
    'Please show my ads on Adfeed for free.',
    '',
    ...points.map(({ text, choice }) => `${choice === 'yes' ? 'YES' : 'NO'}: ${clean(text)}`),
    '',
    `Shop: ${clean(shop)}`,
    `Address: ${webAddress(address)}`,
    `Country: ${clean(country)}`,
    `Email: ${clean(email)}`,
    `${way === 'list' ? 'Product list' : 'Store page'}: ${webAddress(link)}`,
    ...(way === 'list' ? [] : ['A picture or a short video is with this mail.']),
  ];
}

export const offerLink = (answers) => mailTo(SUBJECT, offerLines(answers));
