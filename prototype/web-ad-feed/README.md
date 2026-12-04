# Web ad feed prototype

A meme experiment beside the real app: an "app made of ads" as a plain web page with live Shopify catalog products. It lives only on the `prototype/web-ad-feed` branch. The Flutter app, backend, spec and ADRs on `main` are the long-term plan and stay unchanged; this does not replace them.

Run it (from the repo root), then open http://localhost:8731:

    python prototype/web-ad-feed/serve.py

`serve.py` is `http.server` with caching turned off, so an edit always shows up on reload. Without it, browsers kept stale script files.

On an Android phone over USB: `adb reverse tcp:8731 tcp:8731`, then open http://localhost:8731 on the phone.

Self-check: `node prototype/web-ad-feed/catalog.test.mjs`
Live check of every category search: `node prototype/web-ad-feed/probe.mjs LB` (about 220 requests)

## What it does (2026-12-01)

- A vertical, swipeable feed of real products from Shopify's Global Catalog. Each ad links to the seller's own site, with the link unchanged. Stafeed sells nothing.
- **Place.** The country is guessed from the time zone and can be changed. Both tabs only show products that deliver there.
  - The country tab asks for shops that ship from that country. Each search is asked twice: first for its videos, then for its photos, which play as a slideshow.
    - For Lebanon, about 4% of local products have video (10 of 240 sampled). Video first brought the tab to about 46% video (17 of 37 ads).
    - The price is accuracy: the catalog pads the video answer with shops from other countries (Australia and Korea were seen) and gives no field to tell them apart.
  - Worldwide shows videos only.
- **Categories.** 13 categories and 39 subcategories, each a set of searches inside a Shopify taxonomy code (`taxonomy.js`).
- **Filters.** Search text, price range, price level, rating, review count, condition, made for, color and size. These are all the catalog offers; it has no sort order.
- **Similar.** Any ad can start a feed of products like it.
- **Taste.** The mixed feed (no category, search or "similar" chosen) learns on the device (`taste.js`). Each kind of product, such as Fashion > Shoes, has a score.
  - Opening the shop, adding to the cart, asking for similar and opening details raise it. Watching an ad through raises it a little. Swiping away within 2 seconds lowers it.
  - The next searches are picked by score. One pick in four ignores it, so the feed keeps its variety. Sometimes a slot goes to products like the last thing put in the cart.
  - With one clear favourite, about 4 ads in 10 were that kind in a test. The scores are never sent anywhere, and "Forget what it learned" clears them.
- **Lean back.** When an ad has played through (at least 6 seconds, at most 20), the feed moves to the next one. It can be turned off under Playback. Controls fade after a few seconds of watching and return on any touch. While it plays, the page asks the browser to keep the screen on; pausing by hand lets it sleep again.
- **Minimal screen.** Three controls on top (browse, place, cart) and three on each ad (cart, sound, more). Categories, filters, similar and share live in sheets.
- **Cart.** Saved listings, kept on the device. Opening it asks Shopify for fresh price and stock. It is a list of links, not a checkout.
- Label: UNPAID AD, on this branch only. ADR-0002's NOT AN AD rule still holds for the real app. Tone: `docs/TONE_OF_VOICE.md`.
- Out: accounts, a backend, money or affiliate links. See `docs/research/paid-ads-for-the-web-feed.md` for what paid ads would take.

## Findings

- The catalog answers from the browser with no key and no server, if the request is sent as `text/plain`. JSON fails its preflight. Shopify does not document this, so it may stop working.
- The feed uses its own agent profile, `agent-profile.json`. It declares catalog search, lookup and Shopify's global catalog extension, and nothing else.
  - Shopify fetches the profile itself. It needs no registration, name, contact or keys, but must be public, https, served as `application/json`, without redirects and publicly cacheable. `raw.githubusercontent.com` is refused for its content type.
  - With it, every call the app makes returned the same data as with Shopify's example profile (2026-12-04).
  - Keyless access has rate limits that cannot be raised. The docs do not say whether they are counted per profile.
- Browsing needs a search word. A category code alone is refused, and a category name returns nothing without an error.
- `ships_from` is approximate. Without the video filter it returns clearly local shops; with it, the catalog pads the results with other countries.
- No request makes the catalog answer in a chosen currency: `context.currency` and `context.address_country` are ignored, and the buyer's market follows `ships_to`. The same listing costs more for Lebanon than for the US beyond the exchange rate (Kizik: $139.95 in the US, about $173 for Lebanon), so a converted price would only be an estimate. A currency picker was considered and dropped.
- Prices are ISO 4217 minor units, which differ from the digit counts browsers use (LBP, IQD). The price filter is applied in US dollars. Shops answer in their own or the buyer's currency; a requested currency is ignored.
- One product can be sold by several shops. The cart keeps the shop's own listing id, or a lookup can come back as another shop.
- `lookup_catalog` and `get_product` assume a default market. Without `ships_to` they call other countries' products "not found".
- Search returns one photo per product. `get_product` returns the rest (about 10 KB each), so each photo ad costs one extra request.
- Most pages are about 30 KB, but one seller's product carried a 400 KB description. Nothing in the request can leave descriptions out.
- About 220 requests in a row hit no rate limit. The limit is not published.
- The first load on the phone once failed with a network error that did not come back; the cause was not found. A dropped connection now gets one more try, and one failed search no longer fails the whole load.
- Photo slideshows do not keep a phone awake the way video does. The Samsung's screen turned off after about 30 seconds of the local feed.

## Tested

- Self-check, including the taste model, and the live probe: all 112 category searches return ads, worldwide and for Lebanon.
- Desktop Chromium at 375x812: feed, both tabs, categories, every filter group, search, similar, cart, double-tap, empty results, failed load and retry, keyboard, no country chosen, taste scores and the mix they produce, the playback switch.
- Auto-advance was checked there with scrolling forced to instant, because the hidden test pane draws no animation frames. Smooth auto-scroll itself has not been seen working.
- Samsung S25 Ultra in Chrome over USB, by screenshot, on the version before taste and the minimal screen: both tabs, slideshows, swiping, double-tap, similar, the top of the filter sheet, the details sheet and the cart.
- The current version on the Samsung: it loaded 12 local ads with one playing, read through Chrome's debugging port. Its look, the smooth auto-scroll and the keep-screen-on request were not seen, because the phone was locked.
- Not tested: iPhone, Add to Home Screen, the native share menu, reduced motion, the 10-minute price expiry, screen readers, slow networks.

## Before publishing

- Move the agent profile to the site's own host once it has one. It is served by jsDelivr from this repo for now, which stops working if the repo goes private.
- Ask Shopify whether a swipe feed fits its usage guidelines, and whether the `text/plain` route is allowed.
- Check GitHub Pages' rule against sites "primarily directed at" commercial transactions, or pick another host.
- Decide the name. The page still says Stafeed.
- Try it on an iPhone.
