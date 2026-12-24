# Adfeed, the ad hub

Live at **https://adfeed.pages.dev** (Cloudflare Pages project `adfeed`).

An "app made of ads": a plain web page, today with live Shopify catalog products. It began as an experiment and is the main product of this repo since 2026-12-24 (ADR-0004). The plan is issue #76. The Flutter phone app is paused.

Two rules for every ad: it links to a real store where people can buy, and nobody checks ads one by one.

The public site is `site/`; everything next to it (this README, tests, probe, dev server) is never deployed.

Run it (from the repo root), then open http://localhost:8731:

    python prototype/web-ad-feed/serve.py

`serve.py` serves `site/` the way Cloudflare will: it sends the headers in `site/_headers` and hides that file. It also turns caching off, so an edit always shows up on reload.

## How a change goes live

`main` holds the work. The live site is published from the `prototype/web-ad-feed` branch, so merging to `main` changes nothing for visitors.

1. The change is merged to `main` through a pull request. CI runs the self-check on every one.
2. The owner says yes to going live.
3. Move the live branch forward to `main`, never with force:

       git fetch origin
       git push origin origin/main:prototype/web-ad-feed

4. Check the live site (see step 4 below).

To undo, revert the change on `main` through a pull request and do step 3 again. **Never delete the `prototype/web-ad-feed` branch**, and never open a pull request from it: GitHub deletes the branch of a merged pull request in this repo.

## Deploy on Cloudflare Pages

No build step: Cloudflare serves the `site/` folder as it is.

1. Create a free Cloudflare account. In Workers & Pages, create a Pages project and connect it to GitHub (this repo).
2. Settings:
   - Production branch: `prototype/web-ad-feed`
   - Framework preset: None. Build command: leave empty.
   - Build output directory: `prototype/web-ad-feed/site`
3. Every push to the branch redeploys. The project is `adfeed`, so the site is `https://adfeed.pages.dev`.
4. After a deploy, check:
   - The page's response has the `Content-Security-Policy` header, and an unknown path such as `/_headers` shows the not-found page.
   - `/agent-profile.json` is served as `application/json` with `Cache-Control: public, max-age=3600`. `PROFILE` in `site/catalog.js` points there, so if it breaks, the feed stops loading ads.
5. With a custom domain, add `Strict-Transport-Security` to `_headers`, and move `PROFILE` to the new address. `*.pages.dev` already forces https.
6. In the project's build settings, preview branches should be off, so `main` (the Flutter app) is never built here.

On an Android phone over USB: `adb reverse tcp:8731 tcp:8731`, then open http://localhost:8731 on the phone.

Self-check: `node prototype/web-ad-feed/catalog.test.mjs`
Live check of every category search: `node prototype/web-ad-feed/probe.mjs LB` (about 220 requests)

## What it does (2026-12-01)

- A vertical, swipeable feed of real products from Shopify's Global Catalog. Each ad links to the seller's own site, with the link unchanged. Adfeed sells nothing.
- **Place.** The country is guessed from the time zone and can be changed. Both tabs only show products that deliver there.
  - The country tab asks for shops that ship from that country. Each search is asked twice: first for its videos, then for its photos, which play as a slideshow.
    - For Lebanon, about 4% of local products have video (10 of 240 sampled). Video first brought the tab to about 46% video (17 of 37 ads).
    - The catalog pads both answers with shops from other countries (Australia and Korea were seen) and has no field for a shop's own country.
    - So the country tab keeps only shops that have set up delivery to the country: each product lists the delivery options its shop offers there ("Cash On Delivery", "Within Beirut"...), and foreign shops usually list none.
    - For Lebanon (2026-12-13) this removed 90 of 392 ads (23%) across the first pages of every subcategory, and left every subcategory with ads. Most removed shops were clearly foreign; a few looked Lebanese (Abed Tahan), so the rule is not exact.
  - Worldwide shows videos only.
- **Categories.** 13 categories and 39 subcategories, each a set of searches inside a Shopify taxonomy code (`taxonomy.js`).
- **Filters.** Search text, price range, price level, rating, review count, condition, made for, color and size. These are all the catalog offers; it has no sort order.
- **Similar.** Any ad can start a feed of products like it.
- **Taste.** The mixed feed (no category, search or "similar" chosen) learns on the device (`taste.js`). Each kind of product, such as Fashion > Shoes, has a score.
  - Opening the shop, adding to the cart, asking for similar and opening details raise it. Watching an ad through raises it a little. Swiping away within 2 seconds lowers it.
  - The next searches are picked by score. One pick in four ignores it, so the feed keeps its variety. Sometimes a slot goes to products like the last thing put in the cart.
  - With one clear favourite, about 4 ads in 10 were that kind in a test. The scores are never sent anywhere.
- **Personal feed (built 2026-12-19, live since 2026-12-23).** Three things on top of taste, all on the device:
  - **Start.** Each visit asks "What are you into right now?" with the 13 categories, and can be skipped. The feed waits for it, so no search is sent before it closes. A picked category gives each of its kinds a score of 9 for that visit.
    - A visit ends after 30 minutes away. The page notes the time whenever it is left, and asks again with nothing picked on the next load, or on coming back to a page that stayed open. Picking something also clears a category kept from an earlier visit, which would hide the picks.
    - Changed on 2026-12-24. Before that the question came once and its picks were kept for good.
    - Measured over 20,000 picks: a category with one kind (Baby) gets 26% of the picks, one with five kinds (Fashion) 59%, two of those 72%, three 79%, five categories 88%. One pick in four stays random, so it never reaches 100%.
    - Each stretch of the mixed feed now starts with the highest-scoring kinds. In the test, the first seven ads after the start were all picked kinds.
    - Picks are kept apart from the learned scores and laid over them when ads are chosen. So they hold for the whole visit and leave nothing behind. Saved into the scores they would fade: a simulated lean-back session took one picked category from 51% of the ads to 15% within 150 ads. Picks saved by the first version are dropped on the next load.
  - **Why this ad.** Each ad has one line: "Your pick: Cameras" (picked for this visit), "Your taste: Shoes", "Something new: Decor", "Another try: Tools" (a kind the Shopper skips), "You chose Fashion", "You searched for ...", or that it is like something they asked for or put in the cart. The Details sheet repeats it.
  - **Your ad profile.** A sheet, opened from Browse or Details, that shows what the feed thinks: "Your picks for this visit", "You like", "You skip", and every kind as a chip. A tap picks a kind for this visit, or forgets it. "Forget everything" wipes it. A kind counts as liked from a score of 2 (asking for similar ones, a cart add or a shop visit; opening Details alone is not enough), and as skipped after two quick swipes.
- **Lean back.** When an ad has played through (at least 6 seconds, at most 20), the feed moves to the next one. It can be turned off under Playback. Controls fade after a few seconds of watching and return on any touch. While it plays, the page asks the browser to keep the screen on; pausing by hand lets it sleep again.
- **Minimal screen.** Three controls on top (browse, place, cart) and three on each ad (cart, sound, more). Categories, filters, similar and share live in sheets.
- **Cart.** Saved listings, kept on the device. Opening it asks Shopify for fresh price and stock. It is a list of links, not a checkout.
- Label: UNPAID AD, in Adfeed only. ADR-0002's NOT AN AD rule holds for the phone app. Tone: `docs/TONE_OF_VOICE.md`.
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
- About 220 requests in a row hit no rate limit. The limit is not published. On 2026-12-14, after several hundred test requests from one PC, one request got a 429; the feed still loaded, and a minute later requests passed again. Keyless access has rate limits that cannot be raised.
- The first load on the phone once failed with a network error that did not come back; the cause was not found. A dropped connection now gets one more try, and one failed search no longer fails the whole load.
- Photo slideshows do not keep a phone awake the way video does. The Samsung's screen turned off after about 30 seconds of the local feed.

## Security (reviewed 2026-12-12)

Everything from the catalog is written by thousands of sellers and treated as untrusted.

- **No HTML injection.** Catalog and saved text only reach the page as text (`textContent`); there is no `innerHTML`, `eval` or URL-driven code.
- **Links:** https only, with no user name or password hidden in them. They open the seller's site in a new tab with `rel=noopener`.
- **Media:** photos and videos load only from `cdn.shopify.com`, in the code and in the Content-Security-Policy, so a seller cannot point the page at a tracker.
- **Bad data is contained:** a malformed product is skipped on its own. Pages, text and the cart are capped in size.
- **Saved data** (preferences, cart, taste) is checked field by field when read, so a tampered value cannot run code or reach another host.
- **Headers** (`site/_headers`): a Content-Security-Policy that allows scripts only from the site, network calls only to `catalog.shopify.com`, plus Cloudflare Web Analytics (`static.cloudflareinsights.com` script, `cloudflareinsights.com` beacon; cookieless visit counts), no framing; plus `nosniff`, `X-Frame-Options: DENY`, a referrer policy and a permissions policy.
- **What Shopify receives:** the searches, country and filters, the ids in the cart when it is opened, and the visitor's IP address. The Details sheet says so.

## Tested

- Self-check, including the taste model and hostile catalog data, and the live probe: all 112 category searches return ads, worldwide and for Lebanon (2026-12-12).
- Automated run with Playwright (2026-12-13), served by `serve.py` with the deploy headers: installed Chrome 121 and Edge 159 as a Pixel 7, and WebKit 27.2 (Safari's engine) as an iPhone 14. All pass: headers, country guess, local and worldwide feeds, one ad playing, swiping, double-tap to cart, cart price check, category filter, video playback, state after reload, no console errors or CSP violations.
- Layout in Chrome and WebKit at 320x568, 768x1024 and 1280x800: no sideways overflow, top bar fits, side buttons clear of the shop button, every button at least 40 px.
- Firefox was not tested: Windows on the test PC refused to run the downloaded Firefox.
- Desktop Chromium at 375x812: feed, both tabs, categories, every filter group, search, similar, cart, double-tap, empty results, failed load and retry, keyboard, no country chosen, taste scores and the mix they produce, the playback switch.
- Auto-advance was checked there with scrolling forced to instant, because the hidden test pane draws no animation frames. Smooth auto-scroll itself has not been seen working.
- Samsung S25 Ultra in Chrome over USB, by screenshot, on the version before taste and the minimal screen: both tabs, slideshows, swiping, double-tap, similar, the top of the filter sheet, the details sheet and the cart.
- The current version on the Samsung: it loaded 12 local ads with one playing, read through Chrome's debugging port. Its look, the smooth auto-scroll and the keep-screen-on request were not seen, because the phone was locked.
- The personal feed (2026-12-19), in the desktop app's browser pane at 375x812 and 320x568, served by `serve.py`: no catalog request before the start sheet closes, picks saved, first ads from the picked kinds, the line on the ad in every mode except the cart slot, the profile sheet (like, forget, skipped kinds, wipe, keyboard focus kept), picks holding at 9 after a signal, opening Details not counting as a like, tampered saved scores dropped, skipping the start with Escape, no sideways overflow, no CSP errors. Not seen on a real phone.
- The per-visit question (2026-12-24), same pane and server: picks saved by the first version dropped and their scores removed, the question shown with nothing pressed and no catalog request, picks kept out of the saved scores (also after a signal), a reload inside the visit not asking again, the time noted when the page is left, 31 minutes away asking again (after a reload, and in a page that stayed open, with hiding simulated), a short break not asking, skipping with Escape giving the general feed, a saved category cleared once something is picked, the profile sheet (picks listed apart, pick, forget), the sheet fitting 320x568, no console errors. Not seen on a real phone.
- Not tested: a real iPhone, Firefox, Add to Home Screen, the native share menu, reduced motion, the 10-minute price expiry, screen readers, slow networks.

## Still open

- Ask Shopify whether a swipe feed fits its usage guidelines, and whether the `text/plain` route is allowed.
- Try it on a real iPhone.
