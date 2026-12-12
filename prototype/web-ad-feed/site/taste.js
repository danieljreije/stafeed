// What the feed learns: a score per kind of product ("aa/Shoes"), from what the Shopper does.
// It lives on the device only. The catalog cannot rank by taste, so taste decides which searches come next.
const SIGNALS = { visit: 4, cart: 3, similar: 2, details: 1, watched: 0.25, skip: -1 };
const LOWEST = -3;
const HIGHEST = 12;
const FADE = 0.98; // every signal fades the others a little, so old taste gives way to new
const EXPLORE = 0.25; // one pick in four ignores taste, so the feed never narrows to one thing

// Scores after one more signal. Returns a new object.
export function learn(scores, kind, signal) {
  if (!kind || !(signal in SIGNALS)) return scores;
  const next = {};
  for (const [key, score] of Object.entries(scores)) {
    if (Math.abs(score * FADE) >= 0.05) next[key] = score * FADE;
  }
  next[kind] = Math.min(HIGHEST, Math.max(LOWEST, (next[kind] ?? 0) + SIGNALS[signal]));
  return next;
}

// How likely a kind is to be picked, next to a kind the Shopper has not touched (1).
// It grows fast on purpose: one cart add makes a kind about three times as likely, a clear favourite about fifty.
export function weight(score = 0) {
  return Math.exp(score / 3);
}

// `count` kinds for the next stretch of feed, leaning toward the Shopper's taste. A favourite can come up twice.
export function pick(kinds, scores, count, random = Math.random) {
  const total = kinds.reduce((sum, kind) => sum + weight(scores[kind]), 0);
  const picked = [];
  while (kinds.length && picked.length < count) {
    let index = Math.floor(random() * kinds.length);
    if (random() >= EXPLORE) {
      let roll = random() * total;
      index = kinds.findIndex((kind) => (roll -= weight(scores[kind])) < 0);
      if (index < 0) index = kinds.length - 1; // rounding at the very top of the roll
    }
    picked.push(kinds[index]);
  }
  return picked;
}

// Saved scores, with anything unknown or out of range dropped.
export function cleanScores(saved, kinds) {
  const scores = {};
  if (!saved || typeof saved !== 'object') return scores;
  for (const kind of kinds) {
    if (Number.isFinite(saved[kind])) scores[kind] = Math.min(HIGHEST, Math.max(LOWEST, saved[kind]));
  }
  return scores;
}
