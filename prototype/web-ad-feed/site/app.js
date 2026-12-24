import { freshCart, lookup, photosOf, search } from './catalog.js';
import { DATABASE, FOR_YOU, SHOPS, channelsOf, cleanRules, filmFits, hides, loadAds, loadRules, narrowPrice, storedIn } from './database.js';
import { startFilm, stopFilm } from './film.js';
import { reportLink } from './report.js';
import { chance, cleanScores, learn, pick, setLiked, stance } from './taste.js';
import { ALL_KINDS, CATEGORIES, COLORS, GENDERS, KINDS, PRICES, SIZES, STORED_CATEGORIES, TIERS, kindsOf, sourcesFor } from './taxonomy.js';
import { COUNTRIES, countryOf } from './zones.js';

const LABEL = { unpaid: 'UNPAID AD', earns: 'AD' };
const LABEL_NOTE = { unpaid: 'Nobody paid us for this', earns: 'We may earn if you buy', sent: 'Nobody paid us. The shop or maker sent it' };
const RULES_AGE = 30 * 60 * 1000; // then the rules and the stored ads are asked for again
const PRICE_LIFETIME = 10 * 60 * 1000; // Shopify's limit for keeping a price.
const SLIDE = 4500;
const LOOKUP_BATCH = 25;
const MAX_ASKS = 4; // searches one load may spend looking for ads
const MIX = 6; // kinds of product the mixed feed lines up at a time
const MIX_PAGE = 3; // ads the mixed feed takes from one search before moving to another kind
const OWN_PAGE = 6; // stored ads a channel without searches adds at a time
const MIN_STAY = 6000; // an ad stays at least this long before the feed moves on by itself
const MAX_STAY = 20000; // and at most this long, however long its video is
const SKIP = 2000; // leaving sooner than this counts as "not for me"
const CALM_AFTER = 3500; // controls fade once the Shopper has just been watching this long
const VISIT = 30 * 60 * 1000; // back within this long and it is still the same visit

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const feed = $('#feed');
const template = $('#ad');
const status = $('#status');
const statusText = $('#status p');
const retry = $('#retry');
const clear = $('#clear');
const toast = $('#toast');
const modeBar = $('#mode');
const channelBar = $('#channels');
const detailsSheet = $('#details');
const filtersSheet = $('#filters');
const cartSheet = $('#cart');
const profileSheet = $('#profile');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
const compact = new Intl.NumberFormat('en', { notation: 'compact' });

const prefs = readPrefs();
const cart = freshCart({ ...readSaved('likes'), ...readSaved('cart') }); // 'likes' is the list from before the cart existed
const cards = new WeakMap(); // ad element to its card
const kinds = new WeakMap(); // ad element to its kind of product, when it has one
const judged = new WeakSet(); // ads that already taught a skip or a watch
let taste = cleanScores(readSaved('taste'), ALL_KINDS); // what the feed has learned: saved, and it fades
const stale = readSaved('picks'); // the first start sheet saved its picks for good, inside the scores: they go, once
if (stale) {
  taste = setLiked(taste, [stale].flat(), false);
  writeSaved('taste', taste);
  writeSaved('picks', null);
}
let visit = readSaved('visit'); // { at, picks }: when the Shopper was last here, and what they picked then
const recent = () => Math.abs(Date.now() - visit?.at) < VISIT;
const visiting = recent();
// Kinds picked by hand, for this visit only. They are kept apart from the scores, so they end with the visit.
const picks = new Set(visiting ? [visit.picks].flat().filter((kind) => ALL_KINDS.includes(kind)) : []);
const leaning = () => setLiked(taste, picks, true); // what the feed follows: the learned scores with the picks laid over
let channel = FOR_YOU; // for this visit only: a new one opens on the mix
let mode = null; // { search } or { like, title } replaces the category feed
let queue = [];
let cursors = new Map(); // mixed feed: where each search left off, or null when it ran out
let liked = null; // the last ad the Shopper put in the cart this visit, for "more like it"
let seen = new Set();
let viewing = null; // { ad, since, moved } for the ad on screen; `moved` when the feed left it by itself
let calmTimer = 0;
let muted = true;
let loading = false;
let active = null;
let round = 0; // bumped when the feed restarts, so a load still in flight is dropped
let slideTimer = 0;
let toastTimer = 0;

// ---------- Ad database ----------

// The last known rules stay on the device, so they still hold when the database is down.
let rules = DATABASE.key ? cleanRules(readSaved('rules')) : [];
let stored = []; // ads from the database for this country, newest first
let asked = null; // { country, at } of the last request

// The feed never waits for this, and a failure changes nothing for the Shopper. It is asked before the opening
// question, so the rules are nearly always here before the first ads are.
function askDatabase() {
  const { country } = prefs;
  if (!DATABASE.key || (asked?.country === country && Date.now() - asked.at < RULES_AGE)) return;
  if (asked?.country !== country) stored = [];
  asked = { country, at: Date.now() };
  loadAds(country).then((ads) => {
    if (country !== prefs.country) return;
    stored = ads;
    showChannels();
    if (profileSheet.open) showProfile(); // the opening question is often there first: add the kinds that just came in
  }).catch(console.warn);
  loadRules().then((fresh) => {
    rules = fresh;
    writeSaved('rules', rules);
  }).catch(console.warn);
}

askDatabase();

// What the rules can know about a live ad's category: the kind it was searched for. Shopify sends no category.
function categoriesOf({ kind = '', near = '' }) {
  const [id, sub] = (kind || near).split('/');
  return sub ? [id, CATEGORIES.find((c) => c.id === id).name, sub] : [];
}

const priceFor = (source) => narrowPrice(rules, filters().price, categoriesOf(source), prefs.country);

// True when every answer to this search would be hidden, so it is not worth asking.
function pointless(source) {
  const { min = 0, max = Infinity } = priceFor(source) ?? {};
  return min > max || hides(rules, { categories: categoriesOf(source) }, prefs.country);
}

// ---------- Feed ----------

function filters() {
  return {
    country: prefs.country,
    local: prefs.local && Boolean(prefs.country),
    price: PRICES[prefs.price],
    tiers: prefs.tiers,
    rating: prefs.rating,
    proven: prefs.proven,
    condition: prefs.condition,
    gender: prefs.gender,
    colors: prefs.colors,
    sizes: prefs.cat === 'aa' ? prefs.sizes : [],
  };
}

function activeFilters() {
  const f = filters();
  return [f.price, f.tiers.length, f.rating, f.proven, f.condition, f.gender, f.colors.length, f.sizes.length].filter(Boolean).length;
}

// For You and Shops search the shops. Any other channel has only its stored ads.
const searches = () => channel === FOR_YOU || channel === SHOPS;

// The mixed feed has no category, search or "similar" in force. It is the one that follows taste.
const mixed = () => searches() && !mode && !prefs.cat;

function restart() {
  round++;
  askDatabase();
  loading = false;
  active = null;
  viewing = null;
  clearInterval(slideTimer);
  stopFilm();
  for (const ad of $$('.ad', feed)) {
    watcher.unobserve(ad);
    // A removed video keeps downloading until it is collected, so its source is dropped first.
    const video = $('video', ad);
    video.removeAttribute('src');
    video.load();
    ad.remove();
  }
  queue = !searches() ? [] : mode?.like ? [{ like: mode.like, near: mode.near }] : (mode?.search ? [{ query: mode.search }] : sourcesFor(prefs.cat, prefs.sub)).flatMap(videoFirst);
  cursors = new Map();
  seen = new Set();
  feed.scrollTop = 0;
  showChrome();
  loadMore();
}

// Local shops with video are rare (about 1 product in 25), and a feed of photos alone is flat.
// So in the local feed every search is asked twice: first for its videos, then for its photos.
// The catalog pads the video answer with shops from elsewhere; it gives no way to tell them apart.
function videoFirst(source) {
  return filters().local ? [{ ...source, video: true, limit: MIX_PAGE }, source] : [source];
}

const cursorKey = (source) => (source.video ? 'video:' : '') + source.query;

// Lines up the next searches for the mixed feed: kinds picked by taste, one search each.
function refill() {
  const open = [...KINDS].filter(([kind, { queries }]) => !pointless({ kind }) && queries.some((query) => cursors.get(query) !== null));
  const lined = new Set(); // a favourite kind can be picked twice: give it a different search each time
  // Favourites lead each stretch, so the feed opens on something the Shopper likes and new things follow.
  const scores = leaning();
  const lineup = pick(open.map(([kind]) => kind), scores, MIX).sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0));
  for (const kind of lineup) {
    const { cats, queries } = KINDS.get(kind);
    const fresh = queries.filter((query) => cursors.get(query) !== null && !lined.has(query));
    if (!fresh.length) continue;
    const query = fresh[Math.floor(Math.random() * fresh.length)];
    lined.add(query);
    for (const source of videoFirst({ query, cats, kind, limit: MIX_PAGE })) {
      const cursor = cursors.get(cursorKey(source));
      if (cursor !== null) queue.push({ ...source, cursor }); // null: that half of the search has run out
    }
  }
  // Half the time, one slot goes to products like the last thing the Shopper put in the cart.
  if (liked && Math.random() < 0.5) queue.splice(1, 0, { like: liked.id, kind: liked.kind, limit: MIX_PAGE, once: true });
}

// Puts one stored ad in the mixed feed. Which kind, and how often, follows taste. The Shopper's filters are Shopify's
// and say nothing about stored ads, so with a filter on there are none.
function addStored(always) {
  const fits = filmFits($$('.ad', feed).map((ad) => cards.get(ad)));
  const open = mixed() && !activeFilters() ? storedIn(channel, stored, seen).filter((card) => fits || !card.film) : [];
  const scores = leaning();
  const [kind] = pick([...new Set(open.map((card) => card.kind))], scores, 1);
  if (!open.length || (!always && Math.random() >= chance(kind, [...KINDS.keys()], scores))) return 0;
  show(open.find((card) => card.kind === kind));
  return 1;
}

function show(card, source = { kind: card.kind }) {
  seen.add(card.id);
  const ad = render(card, source);
  status.before(ad);
  watcher.observe(ad); // only once it is on the page: Chrome reports a loose ad as out of view, which looked like a skip
}

async function loadMore() {
  if (loading) return;
  if (!searches()) {
    const open = storedIn(channel, stored, seen);
    const first = !$('.ad', feed);
    for (const card of open.slice(0, OWN_PAGE)) show(card);
    if (first) feed.scrollTop = 0; // the browser can stay on the message that was alone here a moment ago
    if (open.length > OWN_PAGE) status.hidden = true;
    else showStatus($('.ad', feed) ? "You've seen everything here." : 'Nothing to show here right now.');
    if (!active) settle();
    return;
  }
  if (!queue.length && mixed()) refill();
  if (!queue.length) {
    if (mixed() && !$('.ad', feed)) showStatus('Nothing to show here right now.'); // the filter rules hide every kind
    return;
  }
  const mine = round;
  loading = true;
  showStatus('Loading ads', { busy: true });
  let added = 0;
  let failed = 0;
  try {
    queue = queue.filter((source) => !pointless(source)); // the rules can be newer than the queue
    // A page can be all duplicates or unshowable, so keep going until a few ads land.
    // Capped per load: with narrow filters most pages are empty, and the catalog's rate limit is not published.
    const wanted = mixed() ? 2 * MIX_PAGE : 3; // the mixed feed draws on a few searches at once, for variety
    for (let asked = 0; added < wanted && queue.length && asked < MAX_ASKS; asked++) {
      added += addStored();
      const source = queue[0];
      let page;
      let next;
      try {
        ({ cards: page, next } = await search({ ...filters(), price: priceFor(source) }, source, source.cursor));
      } catch (error) {
        // One search failing does not sink the load: it goes to the back for one more try, and the next one runs.
        if (mine !== round) return;
        console.warn(error);
        failed++;
        queue.shift();
        if (!source.failed && !source.once) queue.push({ ...source, failed: true });
        continue;
      }
      if (mine !== round) return;
      queue.shift();
      if (source.once) { /* a "more like it" slot is one page */ }
      else if (mixed()) cursors.set(cursorKey(source), next); // the mixed feed re-picks by taste instead of cycling
      else if (next) queue.push({ ...source, cursor: next });
      if (!queue.length && mixed()) refill();
      const perSeller = new Map();
      for (const card of page) {
        const count = perSeller.get(card.seller) ?? 0;
        if (seen.has(card.id) || count >= 2) continue; // two per shop per page keeps the feed varied
        if (hides(rules, { ...card, categories: categoriesOf(source) }, prefs.country)) continue;
        perSeller.set(card.seller, count + 1);
        show(card, source);
        added++;
      }
    }
    if (!added) added += addStored(true); // the shops gave nothing: better this than an empty screen
    const ads = $$('.ad', feed);
    const canClear = activeFilters() > 0 || Boolean(mode);
    if (!added && failed) showStatus("Couldn't load the feed.", { again: 'Retry' });
    else if (!added && queue.length) showStatus('Not much matches these filters so far.', { again: 'Keep looking', canClear });
    else if (!ads.length) showStatus('Nothing matches. Try fewer filters or another category.', { canClear });
    else if (!queue.length) showStatus("You've seen everything here.", { canClear });
    else status.hidden = true;
    if (ads.length && ads.length === added) feed.scrollTop = 0; // a reload can bring back the old scroll position
    if (!active) settle(); // the observer can miss the first ad after a restart
  } catch (error) {
    if (mine !== round) return;
    console.warn(error);
    showStatus("Couldn't load the feed.", { again: 'Retry' });
  } finally {
    if (mine === round) loading = false;
  }
}

function showStatus(text, { busy = false, again = '', canClear = false } = {}) {
  status.hidden = false;
  status.classList.toggle('idle', !busy);
  statusText.textContent = text;
  retry.hidden = !again;
  retry.textContent = again;
  clear.hidden = !canClear;
}

function render(card, source) {
  const ad = template.content.firstElementChild.cloneNode(true);
  const video = $('video', ad);
  const pay = card.earns ? 'earns' : 'unpaid';
  cards.set(ad, card);
  kinds.set(ad, source.kind);
  ad.dataset.kind = source.kind ?? '';
  ad.dataset.listing = card.listing;
  ad.classList.toggle('photos', !card.video);
  ad.setAttribute('aria-label', `${LABEL[pay]}: ${card.title}`);
  $('.label', ad).textContent = LABEL[pay];
  $('.note', ad).textContent = LABEL_NOTE[card.sent && !card.earns ? 'sent' : pay];
  const why = reason(source, card); // said once, as it was when the ad was picked
  $('.why', ad).textContent = why;
  $('.title', ad).textContent = card.title;
  $('.price', ad).textContent = card.price;
  $('.was', ad).textContent = card.was;
  $('.off', ad).textContent = card.off ? `-${card.off}%` : '';
  if (!card.stored) setTimeout(() => {
    for (const part of ['.price', '.was', '.off']) $(part, ad).textContent = '';
  }, PRICE_LIFETIME);
  if (card.rating) $('.rating span', ad).textContent = `${card.rating.value.toFixed(1)} (${compact.format(card.rating.count)})`;
  else $('.rating', ad).remove();
  $('.visit span', ad).textContent = card.film ? `Go to the ${card.seller} store` : `Go to ${card.seller}`;
  $('.visit', ad).setAttribute('href', card.link);
  $('.visit', ad).onclick = () => signal(source.kind, 'visit');
  if (card.credit) {
    $('.credit span', ad).textContent = card.film ? `Film by ${card.from}, on YouTube` : `${card.category}, found on ${card.from}`;
    $('.credit', ad).setAttribute('href', card.credit);
  } else {
    $('.credit', ad).remove();
  }
  if (card.poster) {
    if (card.video) video.poster = card.poster;
    $('.backdrop', ad).src = card.poster;
  } else {
    $('.backdrop', ad).remove();
  }

  // Nothing may lie on YouTube's player, so a film has its own layout and a button to go on (style.css).
  ad.classList.toggle('film', Boolean(card.film));
  $('.player', ad).hidden = $('.next', ad).hidden = !card.film;
  $('.next', ad).onclick = () => step(1);
  // Many films lead to the same store page, so "Share" and "Report" name the film itself.
  const about = card.film ? { ...card, link: card.credit } : card;

  const save = $('.save', ad);
  save.setAttribute('aria-pressed', cart.has(card.listing));
  save.setAttribute('aria-label', 'Add to cart');
  const keep = () => {
    addToCart(card);
    signal(source.kind, 'cart');
    liked = { id: card.id, kind: source.kind };
  };
  if (card.stored) $('.more', ad).setAttribute('aria-label', 'Details and share');
  if (card.stored) save.remove(); // the cart asks Shopify for fresh prices, and Shopify does not know this ad
  save.onclick = () => {
    if (cart.has(card.listing)) removeFromCart(card.listing);
    else keep();
  };
  $('.sound', ad).onclick = () => {
    muted = !muted;
    showSound();
  };
  $('.more', ad).onclick = () => {
    signal(source.kind, 'details');
    $('h2', detailsSheet).textContent = card.title;
    $('.by', detailsSheet).textContent = card.film ? `A film by ${card.seller}` : card.free ? `Free on ${card.seller}` : `Sold by ${card.seller}`;
    $('.features', detailsSheet).replaceChildren(...card.features.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
    $('.reason', detailsSheet).textContent = why;
    $('.topic', detailsSheet).textContent = source.query ? `"${source.query}"` : 'products like one you put in your cart or picked';
    $('.who', detailsSheet).textContent = card.seller;
    $('.origin', detailsSheet).textContent = card.film ? `${card.from}'s channel on YouTube` : card.stored ? card.from : "Shopify's catalog";
    for (const part of $$('.live', detailsSheet)) part.hidden = Boolean(card.stored);
    $('.stored', detailsSheet).hidden = !card.stored;
    $('.priced', detailsSheet).hidden = Boolean(card.free);
    $('.free', detailsSheet).hidden = !card.free;
    $('.filmed', detailsSheet).hidden = !card.film;
    $('.sent', detailsSheet).hidden = !card.sent;
    $('.sender', detailsSheet).textContent = card.from;
    $('.finder', detailsSheet).textContent = card.sent ? `${card.from} offers this for free` : `${card.from} found this offer`;
    $('.unpaid', detailsSheet).hidden = Boolean(card.earns);
    $('.earns', detailsSheet).hidden = !card.earns;
    $('.similar', detailsSheet).onclick = () => {
      signal(source.kind, 'similar');
      detailsSheet.close();
      mode = { like: card.id, title: card.title, near: source.kind ?? source.near };
      restart();
    };
    $('.share', detailsSheet).onclick = () => share(about);
    $('.report', detailsSheet).href = reportLink(about);
    openSheet(detailsSheet);
  };

  // One tap plays or pauses, two taps add to the cart.
  let tap = 0;
  $('.stage', ad).onclick = () => {
    if (tap) {
      clearTimeout(tap);
      tap = 0;
      if (card.stored) return;
      if (!cart.has(card.listing)) keep();
      const burst = $('.burst', ad);
      burst.classList.remove('go');
      void burst.getBoundingClientRect(); // restart the animation
      burst.classList.add('go');
      return;
    }
    tap = setTimeout(() => {
      tap = 0;
      if (ad.classList.contains('playing')) {
        pause(ad);
        ad.classList.add('stopped');
        screenLock?.release().catch(() => {}); // paused by hand: let the phone sleep as usual
      } else {
        play(ad);
      }
    }, 230);
  };
  video.onplay = () => {
    if (ad === active) ad.classList.add('playing');
    else video.pause(); // a play request that finished after the Shopper moved on
  };
  video.onpause = () => ad.classList.remove('playing');
  video.onended = () => {
    if (moveOn(ad)) return;
    video.currentTime = 0;
    video.play().catch(() => {});
  };
  video.ontimeupdate = () => {
    if (video.duration) $('.progress i', ad).style.transform = `scaleX(${video.currentTime / video.duration})`;
    if (viewing?.ad === ad && Date.now() - viewing.since >= MAX_STAY) moveOn(ad); // long videos don't hold the feed
  };
  video.onerror = () => {
    // A video that will not load becomes a photo ad, so the feed keeps moving instead of sitting on a blank.
    video.removeAttribute('src');
    card.video = null;
    card.images = card.poster ? [card.poster] : [];
    ad.classList.add('photos');
    showPhotos(ad);
    if (ad === active) play(ad);
  };
  return ad;
}

// One true line on why an ad is here. What the Shopper asked for comes first; only the mixed feed follows taste.
const nameOf = (kind) => kind.split('/')[1];
function reason(source, card) {
  if (source.like) return mode ? 'You asked for ads like one you saw' : 'Like something in your cart';
  if (mode) return `You searched for "${mode.search}"`;
  if (prefs.cat) return `You chose ${CATEGORIES.find((c) => c.id === prefs.cat).name}`;
  if (!searches()) return `You chose ${channel}`;
  if (!source.kind) return `From ${card.from}`;
  const name = nameOf(source.kind);
  if (picks.has(source.kind)) return `Your pick: ${name}`;
  return { like: `Your taste: ${name}`, skip: `Another try: ${name}`, '': `Something new: ${name}` }[stance(taste[source.kind])];
}

const watcher = new IntersectionObserver((entries) => {
  for (const { intersectionRatio, target } of entries) {
    if (intersectionRatio >= 0.5) activate(target);
    else if (target === active) deactivate();
  }
}, { root: feed, threshold: [0.4, 0.6] });

// A stored offer can end while its ad is already in the feed. Then the ad says so and has no way to the store.
function closeEnded() {
  for (const ad of $$('.ad:not(.ended)', feed)) {
    if (!(cards.get(ad).endsAt <= Date.now())) continue; // live ads have no end
    ad.classList.add('ended');
    $('.price', ad).textContent = 'This offer has ended';
    $('.visit', ad).remove();
  }
}
setInterval(closeEnded, 30_000);

function activate(ad) {
  closeEnded();
  if (ad === active) return;
  judge();
  active = ad;
  viewing = { ad, since: Date.now() };
  const ads = $$('.ad', feed);
  const index = ads.indexOf(ad);
  ads.forEach((other, i) => {
    if (other !== ad) pause(other);
    // Only the visible ad downloads its whole video. Its neighbours get a player that fetches just the start,
    // so a swipe begins at once without a 30 MB clip competing with the one on screen (or using up mobile data).
    $('video', other).preload = other === ad ? 'auto' : 'metadata';
    loadMedia(other, Math.abs(i - index) <= 1);
  });
  ad.classList.remove('stopped');
  showSound();
  if (!document.hidden && (!reducedMotion || cards.get(ad).film)) play(ad); // a film then waits for a tap in its player
  if (index >= ads.length - 3) loadMore();
  if (!readSaved('tip') && !cards.get(ad).stored) { // a stored ad has no cart
    writeSaved('tip', true);
    say('Sit back, or swipe up for the next ad. Double-tap adds it to your cart.', 6000);
  }
}

function deactivate() {
  pause(active);
  active = null;
}

// What the ad the Shopper just left teaches: gone at once is "not for me", stayed is a small "more".
function judge() {
  if (!viewing || judged.has(viewing.ad)) return;
  const stay = Date.now() - viewing.since;
  if (stay >= SKIP && stay < MIN_STAY) return;
  judged.add(viewing.ad);
  signal(kinds.get(viewing.ad), stay < SKIP ? 'skip' : 'watched');
}

function signal(kind, name) {
  const next = learn(taste, kind, name);
  if (next === taste) return;
  taste = next;
  writeSaved('taste', taste);
}

// When an ad has played through, the feed moves to the next one by itself. True if it did.
function moveOn(ad) {
  const next = ad.nextElementSibling;
  const stayed = viewing?.ad === ad && Date.now() - viewing.since >= MIN_STAY;
  if (!prefs.auto || ad !== active || !stayed || document.hidden || $('dialog[open]') || !next?.classList.contains('ad')) return false;
  if (viewing.leaving) return true; // already on its way
  viewing.leaving = true;
  feed.scrollBy({ top: feed.clientHeight, behavior: 'smooth' }); // every ad is exactly one feed tall
  setTimeout(() => {
    settle();
    if (active !== ad) return;
    // The feed did not move after all: give this ad another turn instead of leaving it finished.
    viewing.leaving = false;
    viewing.since = Date.now();
    if (ad.classList.contains('playing') || ad.classList.contains('stopped')) return;
    if (cards.get(ad).video) $('video', ad).currentTime = 0;
    play(ad);
  }, 1500);
  return true;
}

// Starts whichever ad the feed has come to rest on. The observer usually gets there first,
// but it can lag or miss (after a restart, or a scroll the page made itself), and then nothing would play.
function settle() {
  const resting = $$('.ad', feed).find(inPlace);
  if (resting && resting !== active) activate(resting);
  else if (resting) showFilm(resting);
}

const inPlace = (ad) => Math.abs(ad.getBoundingClientRect().top - feed.getBoundingClientRect().top) < 8;

// ---------- Brand films ----------

// The player is only there while its card is in place with nothing over it, so YouTube hears nothing before that.
function showFilm(ad) {
  const { film, title } = cards.get(ad);
  const box = $('.player', ad);
  if (!film || ad !== active || document.hidden || document.fullscreenElement || $('dialog[open]') || !inPlace(ad)) return;
  // YouTube allows no smaller player, and none that is cut off.
  const fits = box.clientWidth >= 200 && box.clientHeight >= 200 && box.offsetTop + box.offsetHeight <= ad.clientHeight;
  $('p', box).textContent = fits ? 'A film from YouTube' : 'There is no room for the film here. Turn your phone, or make the window bigger.';
  if (!fits) stopFilm();
  else if (!$('iframe', box)) startFilm(box, film, { title, autoplay: !reducedMotion, onEnd: () => moveOn(ad), onBroken: () => dropFilm(ad) });
}

// A removed or blocked video goes, and the next ad takes its place. It is also gone from the list, so it cannot
// come round again until the database is asked again.
function dropFilm(ad) {
  const { id } = cards.get(ad);
  stored = stored.filter((card) => card.id !== id);
  watcher.unobserve(ad);
  active = null;
  viewing = null; // leaving it says nothing about taste
  ad.remove();
  showChannels();
  settle();
  if (!active) loadMore();
}

function loadMedia(ad, near) {
  const card = cards.get(ad);
  if (card.film) return;
  const video = $('video', ad);
  if (card.video) {
    if (near && !video.hasAttribute('src')) video.src = card.video;
    if (!near && video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    return;
  }
  if (!near) return $('.slides', ad).replaceChildren();
  if (!$('.slides', ad).childElementCount) showPhotos(ad);
  if (card.asked) return;
  card.asked = true;
  // Search sends one photo. Ask for the rest once, so the ad can play as a slideshow.
  photosOf(card.listing, prefs.country).then((images) => {
    if (images.length < 2 || !ad.isConnected) return;
    card.images = images;
    if ($('.slides', ad).childElementCount) showPhotos(ad);
    if (ad === active && ad.classList.contains('playing')) play(ad);
  }).catch(() => {}); // one photo is still an ad
}

function showPhotos(ad) {
  const { images } = cards.get(ad);
  ad.dataset.slide = 0;
  $('.slides', ad).replaceChildren(...images.map((url, i) => Object.assign(new Image(), { src: url, alt: '', referrerPolicy: 'no-referrer', decoding: 'async', className: i ? '' : 'on' })));
  $('.segments', ad).replaceChildren(...(images.length > 1 ? images.map(() => document.createElement('i')) : []));
}

// Photo ads do not keep a phone awake the way video does, so a feed that plays itself asks for the screen to stay on.
// The browser drops the lock when the page is hidden; play() asks again when it comes back.
let screenLock = null;
async function stayAwake() {
  if (screenLock || !prefs.auto || document.hidden || !navigator.wakeLock) return;
  try {
    screenLock = await navigator.wakeLock.request('screen');
    screenLock.onrelease = () => {
      screenLock = null;
    };
  } catch { /* not allowed (battery saver, insecure page): the phone sleeps as usual */ }
}

async function play(ad) {
  stayAwake();
  ad.classList.remove('stopped');
  const card = cards.get(ad);
  if (card.film) return showFilm(ad);
  if (!card.video) {
    ad.classList.add('playing');
    clearInterval(slideTimer);
    if (card.images.length > 1) showSlide(ad, Number(ad.dataset.slide) || 0);
    slideTimer = setInterval(() => {
      const index = ((Number(ad.dataset.slide) || 0) + 1) % card.images.length;
      if (index === 0 && moveOn(ad)) return; // every photo has been shown
      if (card.images.length > 1) showSlide(ad, index);
    }, SLIDE);
    return;
  }
  const video = $('video', ad);
  try {
    await video.play();
  } catch (error) {
    // Phones can refuse sound on a video the Shopper hasn't tapped.
    if (error.name !== 'NotAllowedError' || muted || ad !== active) return;
    muted = true;
    showSound();
    video.play().catch(() => {});
  }
}

function pause(ad) {
  if (cards.get(ad).film) {
    if ($('iframe', ad)) stopFilm();
  } else if (cards.get(ad).video) $('video', ad).pause();
  else clearInterval(slideTimer);
  ad.classList.remove('playing'); // not left to the pause event: unloading a video can skip it
}

function showSlide(ad, index) {
  ad.dataset.slide = index;
  $$('.slides img', ad).forEach((img, i) => img.classList.toggle('on', i === index));
  $$('.segments i', ad).forEach((bar, i) => {
    bar.className = i < index ? 'done' : '';
    if (i === index) {
      void bar.getBoundingClientRect(); // restart the fill
      bar.className = 'on';
    }
  });
}

function showSound() {
  for (const ad of $$('.ad', feed)) {
    $('video', ad).muted = muted || ad !== active;
    const sound = $('.sound', ad);
    $('use', sound).setAttribute('href', muted ? '#i-muted' : '#i-sound');
    sound.setAttribute('aria-label', muted ? 'Turn sound on' : 'Turn sound off');
  }
}

// ---------- Top bar: place and what is showing ----------

function showChrome() {
  const place = prefs.country ? regionNames.of(prefs.country) : 'Near you';
  $('#tab-local').textContent = place;
  $('#tab-local').setAttribute('aria-pressed', prefs.local && Boolean(prefs.country));
  $('#tab-world').setAttribute('aria-pressed', !(prefs.local && prefs.country));
  const count = activeFilters() + (prefs.cat ? 1 : 0);
  $('#filter-count').hidden = !count;
  $('#filter-count').textContent = count;
  showCartCount();

  // One line says what the feed is narrowed to, with the way back. The mixed feed shows nothing here.
  const category = CATEGORIES.find((c) => c.id === prefs.cat);
  const showing = mode?.like ? `Similar to ${mode.title}`
    : mode?.search ? `Results for "${mode.search}"`
      : category ? [category.name, prefs.sub].filter(Boolean).join(', ') : '';
  modeBar.hidden = !showing;
  showChannels();
  $('span', modeBar).textContent = showing;
  $('button', modeBar).textContent = mode ? 'Back to the feed' : 'Show everything';
}

// The same line has the channels when nothing is narrowed: a category or a search is about shops only.
// Where, what and which filters are questions for the shops too, so the other channels hide them.
function showChannels() {
  const names = channelsOf(stored, channel);
  channelBar.hidden = !names.length || !modeBar.hidden;
  $('.bar').classList.toggle('own', !searches());
  if ($$('button', channelBar).map((button) => button.textContent).join('\n') !== names.join('\n')) {
    channelBar.replaceChildren(...names.map((name) => Object.assign(document.createElement('button'), {
      type: 'button',
      textContent: name,
      onclick: () => {
        if (channel === name) return;
        channel = name;
        restart();
      },
    })));
  }
  for (const button of $$('button', channelBar)) button.setAttribute('aria-pressed', button.textContent === channel);
}

$('#tab-local').onclick = () => {
  if (!prefs.country) {
    openFilters();
    say('Choose where you are first.');
    return;
  }
  setLocal(true);
};
$('#tab-world').onclick = () => setLocal(false);

function setLocal(local) {
  if (prefs.local === local) return;
  prefs.local = local;
  writeSaved('prefs', prefs);
  restart();
}

$('button', modeBar).onclick = () => {
  if (mode) mode = null;
  else Object.assign(prefs, { cat: '', sub: '' });
  writeSaved('prefs', prefs);
  restart();
};

// ---------- Search and filters ----------

let draft = null;
const groups = [
  { title: 'Category', key: 'cat', options: CATEGORIES.map((c) => [c.id, c.name]) },
  { title: 'Type', key: 'sub', options: () => (CATEGORIES.find((c) => c.id === draft.cat)?.subs ?? []).map((sub) => [sub.name, sub.name]), hideIf: (options) => options.length < 2 },
  { title: 'Price', key: 'price', options: PRICES.map((p, i) => [i, p.name]) },
  { title: 'Price level', key: 'tiers', many: true, options: TIERS },
  { title: 'Rating', key: 'rating', options: [[4, '4 stars and up'], [4.5, '4.5 stars and up']] },
  { title: 'Reviews', key: 'proven', options: [[50, '50 or more'], [500, '500 or more']] },
  { title: 'Condition', key: 'condition', options: [['new', 'New'], ['secondhand', 'Secondhand']] },
  { title: 'Made for', key: 'gender', options: GENDERS },
  { title: 'Color', key: 'colors', many: true, options: COLORS.map(([name, hex]) => [name, name, hex]) },
  { title: 'Size', key: 'sizes', many: true, options: SIZES.map((s) => [s, s]), hideIf: () => draft.cat !== 'aa' },
  { title: 'Playback', key: 'auto', options: [[true, 'Move to the next ad by itself']] },
];

function showGroups() {
  $('#f-groups').replaceChildren(...groups.flatMap((group) => {
    const options = typeof group.options === 'function' ? group.options() : group.options;
    if (group.hideIf?.(options)) return [];
    const title = Object.assign(document.createElement('h3'), { textContent: group.title });
    const row = document.createElement('div');
    row.className = 'group';
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', group.title);
    for (const [value, label, hex] of options) {
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'pick';
      if (hex) pick.append(Object.assign(document.createElement('i'), { style: `background:${hex}` }));
      pick.append(label);
      const chosen = group.many ? draft[group.key].includes(value) : draft[group.key] === value;
      pick.setAttribute('aria-pressed', chosen);
      pick.onclick = () => {
        if (group.many) draft[group.key] = chosen ? draft[group.key].filter((v) => v !== value) : [...draft[group.key], value];
        else if (value === true) draft[group.key] = !chosen; // an on/off choice
        else draft[group.key] = chosen ? emptyPrefs()[group.key] : value;
        if (group.key === 'cat') draft.sub = ''; // types belong to one category
        showGroups();
      };
      row.append(pick);
    }
    return [title, row];
  }));
}

function openFilters() {
  draft = structuredClone(prefs);
  $('#f-search').value = mode?.search ?? '';
  const select = $('#f-country');
  if (!select.options.length) {
    const named = COUNTRIES.map((code) => [regionNames.of(code), code]).sort((a, b) => a[0].localeCompare(b[0]));
    select.append(new Option('Choose a country', ''), ...named.map(([name, code]) => new Option(name, code)));
  }
  select.value = prefs.country;
  showGroups();
  openSheet(filtersSheet);
}

$('#open-filters').onclick = openFilters;
$('#f-search').onkeydown = (event) => {
  if (event.key === 'Enter') $('#f-apply').click();
};
$('#f-reset').onclick = () => {
  Object.assign(draft, emptyPrefs(), kept(draft));
  $('#f-search').value = '';
  showGroups();
};
$('#f-apply').onclick = () => {
  const country = $('#f-country').value;
  const text = $('#f-search').value.trim();
  // Picking a country for the first time turns the local feed on.
  Object.assign(prefs, draft, { country, local: country ? (prefs.country ? draft.local : true) : false });
  mode = text ? { search: text } : mode?.like ? mode : null;
  writeSaved('prefs', prefs);
  filtersSheet.close();
  restart();
};
$('#f-profile').onclick = () => {
  filtersSheet.close();
  openProfile();
};
// "Clear" empties the filters, not where the Shopper is, what they browse or how the feed plays.
const kept = ({ country, local, cat, sub, auto }) => ({ country, local, cat, sub, auto });
clear.onclick = () => {
  Object.assign(prefs, emptyPrefs(), kept(prefs));
  mode = null;
  writeSaved('prefs', prefs);
  restart();
};

// ---------- Your ad profile ----------

let starting = false; // the sheet is the question that opens a visit: a few categories to tap, and the feed waits for it
let changed = false; // something was tapped while the sheet was open

function openProfile(start = false) {
  starting = start;
  changed = false;
  $('h2', profileSheet).textContent = start ? 'What are you into right now?' : 'Your ad profile';
  $('#p-note').hidden = $('#p-forget').hidden = start;
  $('#p-done').textContent = start ? 'Show me the ads' : 'Done';
  showProfile();
  openSheet(profileSheet);
}

function showProfile() {
  const shown = leaning();
  const learned = (which) => Object.keys(taste).filter((kind) => !picks.has(kind) && stance(taste[kind]) === which)
    .sort((a, b) => Math.abs(taste[b]) - Math.abs(taste[a])).map(nameOf).join(', ');
  const picked = [...picks].map(nameOf).join(', ');
  const likes = learned('like');
  const skips = learned('skip');
  $('.lead', profileSheet).textContent = starting ? 'Pick a few for this visit, or skip. The ads will find you either way.'
    : [picked && `Your picks for this visit: ${picked}.`, likes && `You like: ${likes}.`, skips && `You skip: ${skips}.`].filter(Boolean).join(' ')
      || 'Nothing yet. Watch a few ads, or tap what you like.';

  const set = (kinds, on) => {
    for (const kind of kinds) on ? picks.add(kind) : picks.delete(kind);
    if (!on && !starting) taste = setLiked(taste, kinds, false); // the profile forgets a kind; the opening question only un-picks it
    changed = true;
    savePicks();
    showProfile();
  };
  const chip = (label, pressed, tap) => {
    const pick = Object.assign(document.createElement('button'), { type: 'button', className: 'pick', textContent: label, onclick: tap });
    pick.setAttribute('aria-pressed', pressed);
    return pick;
  };
  const row = (title, chips) => {
    const group = Object.assign(document.createElement('div'), { className: 'group' });
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', title);
    group.append(...chips);
    return group;
  };
  // Kinds of stored ads come last, and only while there are such ads.
  const categories = [...CATEGORIES, ...STORED_CATEGORIES.filter((category) => stored.some((card) => kindsOf(category).includes(card.kind)))];
  const box = $('#p-groups');
  const focused = $$('.pick', box).indexOf(document.activeElement); // redrawing must not drop the keyboard's place
  box.replaceChildren(...(starting
    ? [row('What you are into', categories.map((category) => {
      const all = kindsOf(category).every((kind) => picks.has(kind));
      return chip(category.name, all, () => set(kindsOf(category), !all));
    }))]
    : categories.flatMap((category) => [
      Object.assign(document.createElement('h3'), { textContent: category.name }),
      row(category.name, kindsOf(category).map((kind) => {
        const view = stance(shown[kind]);
        const pick = chip(view === 'skip' ? `${nameOf(kind)} (you skip)` : nameOf(kind), view === 'like', () => set([kind], !view));
        pick.classList.toggle('less', view === 'skip');
        return pick;
      })),
    ])));
  $$('.pick', box)[focused]?.focus();
}

function savePicks() {
  writeSaved('taste', taste);
  saveVisit();
}

// The visit lasts until the Shopper has been away for a while: the time is set again whenever the page is left.
function saveVisit() {
  visit = { at: Date.now(), picks: [...picks] }; // kept here too, so a browser with storage off does not ask on every return
  writeSaved('visit', visit);
}

$('#p-done').onclick = () => profileSheet.close();
$('#p-forget').onclick = () => {
  taste = {};
  liked = null;
  picks.clear();
  changed = true;
  savePicks();
  showProfile();
};
$('.profile', detailsSheet).onclick = () => {
  detailsSheet.close();
  openProfile();
};
// Closing it any way (the button, the cross, Escape, a tap outside) keeps what was tapped.
profileSheet.addEventListener('close', () => {
  const first = starting;
  starting = false;
  if (first) {
    saveVisit(); // answered or skipped: this visit is not asked again
    if (picks.size && prefs.cat) { // a category kept from an earlier visit would hide what was just picked
      Object.assign(prefs, { cat: '', sub: '' });
      writeSaved('prefs', prefs);
    }
  }
  if (first || (changed && mixed())) restart(); // the mixed feed is the one that follows taste
});

// ---------- Cart ----------

function addToCart(card) {
  cart.set(card.listing, { title: card.title, seller: card.seller, link: card.link, image: card.poster, at: Date.now() });
  writeCart();
  showSaved(card.listing);
  navigator.vibrate?.(12);
  const badge = $('#cart-count');
  badge.classList.remove('pop');
  void badge.getBoundingClientRect();
  badge.classList.add('pop');
}

function removeFromCart(id) {
  cart.delete(id);
  writeCart();
  showSaved(id);
}

function showSaved(id) {
  for (const ad of $$('.ad', feed)) {
    if (ad.dataset.listing !== id) continue;
    $('.save', ad).setAttribute('aria-pressed', cart.has(id));
    $('.save', ad).setAttribute('aria-label', cart.has(id) ? 'Remove from cart' : 'Add to cart');
  }
  showCartCount();
}

function showCartCount() {
  $('#cart-count').hidden = !cart.size;
  $('#cart-count').textContent = cart.size;
  $('#open-cart').setAttribute('aria-label', `Cart, ${cart.size} ${cart.size === 1 ? 'item' : 'items'}`);
}

$('#open-cart').onclick = async () => {
  for (const [id, kept] of freshCart(Object.fromEntries(cart))) cart.set(id, kept); // drop details that passed 24 hours while the page stayed open
  showCart(new Map(), 'Checking prices and stock');
  openSheet(cartSheet);
  const ids = [...cart.keys()];
  if (!ids.length) return showCart(new Map(), '');
  try {
    const fresh = new Map();
    for (let i = 0; i < ids.length; i += LOOKUP_BATCH) {
      for (const [id, card] of await lookup(ids.slice(i, i + LOOKUP_BATCH), prefs.country)) fresh.set(id, card);
    }
    for (const [id, card] of fresh) {
      if (cart.has(id)) cart.set(id, { title: card.title, seller: card.seller, link: card.link, image: card.poster, at: Date.now() });
    }
    writeCart();
    showCart(fresh, '', true);
  } catch (error) {
    console.warn(error);
    showCart(new Map(), "Couldn't check prices and stock. Open the cart again to retry.");
  }
};

// `fresh` holds what Shopify just sent; `checked` means an id missing from it is no longer offered.
function showCart(fresh, note, checked = false) {
  $('.note', cartSheet).textContent = note;
  $('h2', cartSheet).textContent = cart.size ? `Cart (${cart.size})` : 'Cart';
  $('.empty', cartSheet).hidden = cart.size > 0;
  $('.list', cartSheet).replaceChildren(...[...cart].reverse().map(([id, kept]) => {
    const card = fresh.get(id);
    const item = card ?? kept;
    const row = document.createElement('li');
    const picture = item.image ?? card?.poster;
    const media = picture
      ? Object.assign(new Image(), { src: picture, alt: '', referrerPolicy: 'no-referrer', loading: 'lazy' })
      : Object.assign(document.createElement('span'), { className: 'blank' });
    const text = document.createElement('div');
    const title = Object.assign(document.createElement('h3'), { textContent: item.title ?? 'Saved product' });
    const seller = Object.assign(document.createElement('p'), { textContent: item.seller ? `Sold by ${item.seller}` : '' });
    const gone = checked && !card;
    const cost = Object.assign(document.createElement('p'), {
      className: 'cost',
      textContent: gone ? (prefs.country ? `Not sold to ${regionNames.of(prefs.country)} right now` : 'Not sold right now') : card && !card.available ? 'Sold out' : card ? card.price : item.title ? '' : 'Details load when the cart can reach Shopify.',
    });
    row.classList.toggle('gone', gone || (card && !card.available));
    const actions = document.createElement('div');
    actions.className = 'row';
    if (item.link) { // kept even when Shopify no longer offers it here: the Shopper saved it to visit the shop
      actions.append(Object.assign(document.createElement('a'), { href: item.link, target: '_blank', rel: 'noopener', textContent: `Go to ${item.seller}` }));
    }
    const remove = Object.assign(document.createElement('button'), { type: 'button', className: 'remove', textContent: 'Remove' });
    remove.setAttribute('aria-label', `Remove ${item.title ?? 'saved product'}`);
    remove.onclick = () => {
      removeFromCart(id);
      showCart(fresh, note, checked);
    };
    actions.append(remove);
    text.append(title, seller, cost, actions);
    row.append(media, text);
    return row;
  }));
}

function writeCart() {
  writeSaved('cart', Object.fromEntries(cart), "Couldn't keep your cart on this device.");
  try {
    localStorage.removeItem('likes');
  } catch { /* storage is off; nothing to clean */ }
}

// ---------- Small things ----------

async function share({ title, link }) {
  try {
    if (navigator.share) {
      await navigator.share({ title, url: link });
    } else {
      await navigator.clipboard.writeText(link);
      say('Link copied');
    }
  } catch (error) {
    if (error.name !== 'AbortError') say("Couldn't share the link.");
  }
}

function say(text, time = 2500) {
  clearTimeout(toastTimer);
  toast.textContent = text;
  toastTimer = setTimeout(() => {
    toast.textContent = '';
  }, time);
}

function emptyPrefs() {
  return { country: '', local: false, auto: true, cat: '', sub: '', price: null, tiers: [], rating: 0, proven: 0, condition: '', gender: '', colors: [], sizes: [] };
}

// Saved choices, with anything unknown dropped. The first visit guesses the country from the time zone.
function readPrefs() {
  const saved = readSaved('prefs');
  const clean = emptyPrefs();
  if (!saved || typeof saved !== 'object') {
    const country = countryOf(Intl.DateTimeFormat().resolvedOptions().timeZone);
    return { ...clean, country, local: Boolean(country) };
  }
  const among = (values, list) => (Array.isArray(values) ? values.filter((v) => list.includes(v)) : []);
  const category = CATEGORIES.find((c) => c.id === saved.cat);
  return {
    country: COUNTRIES.includes(saved.country) ? saved.country : '',
    local: saved.local === true,
    auto: saved.auto !== false,
    cat: category ? category.id : '',
    sub: category?.subs.some((s) => s.name === saved.sub) ? saved.sub : '',
    price: Number.isInteger(saved.price) && PRICES[saved.price] ? saved.price : null,
    tiers: among(saved.tiers, TIERS.map(([value]) => value)),
    rating: [4, 4.5].includes(saved.rating) ? saved.rating : 0,
    proven: [50, 500].includes(saved.proven) ? saved.proven : 0,
    condition: ['new', 'secondhand'].includes(saved.condition) ? saved.condition : '',
    gender: GENDERS.some(([value]) => value === saved.gender) ? saved.gender : '',
    colors: among(saved.colors, COLORS.map(([name]) => name)),
    sizes: among(saved.sizes, SIZES),
  };
}

function readSaved(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function writeSaved(key, value, failure) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    if (failure) say(failure);
  }
}

// Controls fade while the Shopper just watches, and come back on any touch or key.
function wake() {
  document.body.classList.remove('calm');
  clearTimeout(calmTimer);
  calmTimer = setTimeout(() => {
    if (!$('dialog[open]')) document.body.classList.add('calm');
  }, CALM_AFTER);
}
for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove']) addEventListener(type, wake, { passive: true });
wake();

let settleTimer = 0;
feed.addEventListener('scroll', () => {
  // On its way out a film would play under the top bar, or next to the ad that comes in.
  if (active && !inPlace(active) && !document.fullscreenElement) stopFilm();
  settleSoon();
}, { passive: true });
addEventListener('resize', settleSoon); // there can be room for a film now, or no longer
function settleSoon() {
  clearTimeout(settleTimer);
  settleTimer = setTimeout(settle, 200);
}

retry.onclick = loadMore;
function openSheet(sheet) {
  stopFilm();
  sheet.showModal();
}
for (const sheet of $$('.sheet')) {
  sheet.addEventListener('close', () => active && showFilm(active));
  $('.close', sheet).onclick = () => sheet.close();
  sheet.onclick = (event) => {
    const box = sheet.getBoundingClientRect();
    if (event.target === sheet && event.clientY < box.top) sheet.close(); // a tap on the dimmed area above the sheet
  };
}
document.addEventListener('visibilitychange', () => {
  closeEnded(); // timers stand still while a phone sleeps
  if (document.hidden && round) saveVisit(); // not while the opening question is still unanswered
  // Back after a long while in a page that stayed open: that is a new visit too, so the question comes again.
  if (!document.hidden && round && !recent() && !$('dialog[open]')) {
    picks.clear();
    channel = FOR_YOU;
    openProfile(true);
    return;
  }
  if (!active) return;
  if (document.hidden) pause(active);
  else if ((!reducedMotion || cards.get(active).film) && !active.classList.contains('stopped')) play(active);
});
const step = (count) => feed.scrollBy({ top: count * feed.clientHeight, behavior: reducedMotion ? 'auto' : 'smooth' });
addEventListener('keydown', (event) => {
  const count = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!count || $('dialog[open]')) return;
  event.preventDefault();
  step(count);
});
// Each visit opens with the question, and the feed waits for it, so the very first ads already follow the answer.
if (visiting) restart();
else {
  status.hidden = true; // nothing is loading yet
  showChrome();
  openProfile(true);
}
