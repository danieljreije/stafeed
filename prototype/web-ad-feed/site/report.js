// "Report this ad" (#78): a ready message to us, which the Shopper sends from their own mail app. The page sends nothing.
// The address is also in rules.html, which must work without scripts. A test fails when the two differ.
export const CONTACT = 'daniel.jreije@gmail.com';

// Shops write the names and links, so a new line in one must not look like a line of ours.
// Windows does nothing with a mail link of more than about 2,000 characters, so each part has `room` for its encoded form.
function fit(value, room) {
  const letters = [...value.replace(/[\s\p{Cc}]+/gu, ' ').trim()].slice(0, room);
  while (encode({ '': letters.join('') }).length > room) letters.pop();
  return letters.join('');
}

// Not encodeURIComponent: that throws on half an emoji, which a cut title can end with. A mail link has no + for a space.
const encode = (fields) => `${new URLSearchParams(fields)}`.replaceAll('+', '%20');

// The link gets the most room: cut short, it may no longer lead to the ad.
export function reportLink({ title, seller, link }) {
  const body = [`Ad: ${fit(title, 500)}`, `Seller: ${fit(seller, 250)}`, `Link: ${fit(link, 950)}`, '', 'What is wrong with this ad?', ''].join('\r\n');
  return `mailto:${CONTACT}?${encode({ subject: 'Report an ad on Adfeed', body })}`;
}
