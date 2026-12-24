# Adfeed, the ad hub

Live at **https://adfeed.pages.dev** (Cloudflare Pages project `adfeed`).

An "app made of ads": a plain web page with live Shopify catalog products, and room for stored ads from other sources (see "The ad database"). It began as an experiment and is the main product of this repo since 2026-12-24 (ADR-0004). The plan is issue #76. The Flutter phone app is paused.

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
   - `/rules.html` opens the rules page. Cloudflare sends it on to `/rules`, and that is fine.
5. With a custom domain, add `Strict-Transport-Security` to `_headers`, and move `PROFILE` to the new address. `*.pages.dev` already forces https. Change the contact address too, see below.
6. In the project's build settings, preview branches should be off, so `main` (the Flutter app) is never built here.

On an Android phone over USB: `adb reverse tcp:8731 tcp:8731`, then open http://localhost:8731 on the phone.

Self-check: `node prototype/web-ad-feed/catalog.test.mjs` and `node prototype/web-ad-feed/database.test.mjs`
Live check of every category search: `node prototype/web-ad-feed/probe.mjs LB` (about 220 requests)

## Rules, privacy, contact and reports (#78)

`site/rules.html` is one plain page: where the ads come from, what is not allowed, how to report or remove an ad, privacy, and contact. It works without scripts. Details and Browse link to it.

"Report this ad" in Details opens a mail that is ready to send, with the ad's name, seller and link (`site/report.js`). The page itself sends nothing.

**To change the contact address**, change it in these two files. A test fails when they differ.

1. `CONTACT` in `site/report.js`
2. `site/rules.html`, under Contact: once in the link and once in the text. If the new address is not at Gmail, also change the sentence about Gmail under "When you write to us".

**The privacy text must stay true.** A test fails when the security policy allows a service that the page does not name. It cannot see a change in what we send to a service we already use, or what we save on the device. So when that changes, change the page too, and its date at the end.

## The ad database (#88)

Ads from sources you said yes to are stored in Supabase. A computer checks them every day. The page shows only the ads that passed. Shopify's ads are never stored: they stay live, and only your filter rules touch them.

One source is ready: GamerPower, for free games. It is switched off until you turn it on, so no stored ad is shown yet.

### Set it up (once, in this order)

1. **Add the new tables.** On supabase.com open the project `adfeed`, then **SQL Editor**. There are two files. Do them one after the other, in this order. For each one: copy everything, paste it, press **Run**, and wait until it says it worked. Run each file only once.
   1. `supabase/migrations/20261224000000_ad_database.sql`
   2. `supabase/migrations/20261224120000_channels_free_games.sql`
   - Supabase may later warn that the views `ads` and `ad_status` are "security definer". That is on purpose: `ads` is the only door for the page.
2. **Give the daily job its key.** In Supabase open **Project Settings**, then **API Keys**, and copy a **secret** key. On GitHub open this repo, then **Settings**, **Secrets and variables**, **Actions**, and add two secrets:
   - `SUPABASE_URL` is `https://mjzqwnttjydlcjwaeqjn.supabase.co`
   - `SUPABASE_SECRET_KEY` is the secret key. Never put it anywhere else.
3. **Try the job.** On GitHub open **Actions**, **Refresh ads**, **Run workflow**. It should say "No source is on. Nothing to bring in."
4. **Put the page live**, as in "How a change goes live" above.
5. **Check it once.** Add a rule with `category` = `Fashion` (see below) and open the live page: no Fashion ads should come. Then delete the rule.
6. **Switch on the free games** when you want them. See the next part.

Until step 1 is done, the database refuses the page. The page then works as it did before.

### Turn on free games

1. In Supabase open **Table Editor**, then the table `sources`. In the row `gamerpower`, change `is_on` to `true` and save.
2. On GitHub open **Actions**, **Refresh ads**, **Run workflow**. It should say how many ads it saved. After that it runs by itself every day.
3. Open the live page. Under the country there are now three channels: **For You**, **Shops** and **Free stuff**.

Good to know:

- Only games on Epic, Steam, itch.io and GOG are shown. On 2026-12-24 that was about 9 of the 19 full games in the list, going by their names. 7 others were on IndieGala.
- To allow one more store, add its address to `store_hosts` in that row, such as `indiegala.com`. The card then shows the store's address as its name. **Never add `gamerpower.com`**: every link would then pass the check.
- GamerPower asks for a link back. It is in the column `credit_url`. Keep it.
- A rule with `price_under` hides free games too, because they cost 0.
- To hide one game, make a rule with a `word` from its name.

### Turn a source off

1. In Supabase open **Table Editor**, then the table `sources`.
2. Change `is_on` to `false` and save.

All its ads are hidden at once. A page that is already open keeps the ads it has until it is loaded again. To delete its ads too, delete the row.

### Hide ads with a rule

1. In **Table Editor** open the table `hide_rules` and press **Insert row**.
2. Fill in only what you need. Leave the rest empty (NULL).
3. Save. The rule works on the next visit.

| Column | What it hides | Example |
|---|---|---|
| `shop` | a shop, by its name or its address | `Lamp House` or `lamps.com` |
| `word` | ads with this whole word in the title. `gun` does not hide `guns`: add both | `gun` |
| `category` | a category or a kind, as Adfeed names it | `Fashion` or `Shoes` |
| `price_over` or `price_under`, with `currency` | ads above or below a price | `500` and `USD` |
| `country` | ads for people in this country only (2 letters) | `LB` |
| `note` | nothing. It is for you, and the page cannot read it | |

If you fill in more than one column, an ad must match **all** of them. `word` = `wine` with `country` = `SA` hides wine only for people in Saudi Arabia. **A rule with only a country hides every ad there.**

To stop a rule, set its `is_on` to `false`.

Anyone can read the rules that are on, because the page needs them. Your notes stay private.

What a rule cannot do on live Shopify ads:

- **Category:** Shopify does not say what category a product is in. The rule uses the kind Adfeed searched for. When a person types a search, category rules do not work.
- **Price:** prices are compared only in the same currency. A rule in `USD` is the best choice: when it has no `shop` and no `word`, Shopify applies it to every currency.

### See why an ad is hidden

In **Table Editor** open `ad_status`. Each row is one stored ad. `why_hidden` says why it is hidden. If it is empty, the ad is shown.

| It says | It means |
|---|---|
| source is off | you turned the source off |
| filter rule 3 | your rule with `id` 3 hides it |
| link leads to x.com, not to a store of this source | add `x.com` to `store_hosts` in `sources` if it is a right store |
| link problem | the link is broken, too slow or not safe |
| not seen for 3 days | the daily job stopped, or it could not read the source for 3 days |
| offer has ended, out of stock, no picture or video, banned kind of product | what it says |

One more check happens in the page: it leaves out pictures and videos from a place it does not know.

An ad that its source no longer sends is not in the list: the next daily run deletes it.

In `sources`, `last_run_at` says when the job last ran, and `last_problem` says what went wrong.

### When the database is down

- The live shop ads work as always, without a wait. Stored ads are missing. The visitor sees no message.
- **Filter rules:** the page keeps the last rules on the visitor's device, so they still work. Someone who never got them sees live ads without the rules until the database answers.
- If the database is slow, the first few ads of a first visit can come before the rules.
- Supabase pauses a free project after a week without use. The daily job should prevent that. If it happens, open the project and press **Restore**.
- GitHub stops daily jobs in a repo with no activity for 60 days. The ads then hide by themselves after 3 days.
- If only GamerPower is down, the rest works. The free games we have stay until they end, for 3 days at most.
- Ads of a source that is off are deleted by the job after 30 days.

### Add a source (for developers)

1. Write one adapter in `supabase/jobs/ad_import.ts` that returns its ads, and add it to `adapters`. Give banned products a banned category, so they stay hidden.
   - The job deletes what the adapter no longer returns. So it must return everything the source has today, or throw.
2. Add a row to `sources`, in a new migration, with the same `id` and:
   - `store_hosts`, such as `{epicgames.com,itch.io}`. Subdomains count. A network that sells for many shops needs all their addresses.
   - `channel`: the name people see. A new name is a new channel, and the page needs no change for it. Leave it out for shop products: they belong in `Shops`.
   - `credit_url`, if the source asks for a link back. Every card then shows it.
3. Add the host of its pictures to `MEDIA_HOSTS` in `site/catalog.js`, to `site/_headers` and to the meta tag in `site/index.html`. A test fails when these differ. Then say in the privacy part of `site/rules.html` what that host receives.
4. Taste learns per kind. If the ads are of a kind in `site/taxonomy.js`, give their category the same name, such as `Shoes`. If not, add the kind to `STORED_CATEGORIES` there. Ads of an unknown kind still show, but teach nothing.
5. The owner sets `is_on` to `true`.

How it works: the tables hold only facts. The view `ad_status` works out why an ad is hidden each time it is read, and the view `ads` gives the page the ones that passed. The address and public key are in `site/database.js`; an empty key switches the database off. The rule matching exists twice, in SQL and in `site/database.js`, and `shared/ads/hide_rule_cases.json` tests both.

## What it does (2026-12-01)

- A vertical, swipeable feed of real products from Shopify's Global Catalog. Each ad links to the seller's own site, with the link unchanged. Adfeed sells nothing.
- **Place.** The country is guessed from the time zone and can be changed. Both tabs only show products that deliver there.
  - The country tab asks for shops that ship from that country. Each search is asked twice: first for its videos, then for its photos, which play as a slideshow.
    - For Lebanon, about 4% of local products have video (10 of 240 sampled). Video first brought the tab to about 46% video (17 of 37 ads).
    - The catalog pads both answers with shops from other countries (Australia and Korea were seen) and has no field for a shop's own country.
    - So the country tab keeps only shops that have set up delivery to the country: each product lists the delivery options its shop offers there ("Cash On Delivery", "Within Beirut"...), and foreign shops usually list none.
    - For Lebanon (2026-12-13) this removed 90 of 392 ads (23%) across the first pages of every subcategory, and left every subcategory with ads. Most removed shops were clearly foreign; a few looked Lebanese (Abed Tahan), so the rule is not exact.
  - Worldwide shows videos only.
- **Channels (#79, not live yet).** For You mixes everything, Shops has the shop ads, Free stuff has free games. The line with the channels appears only when the database has ads for one. Without them the page is as before.
  - The choice is not saved. Each visit opens on For You.
  - Free stuff hides the country, the filters, the cart button on the ad and "similar", because they are about shops. The cart on top stays, so saved things can always be reached.
  - While a category, a search or "similar" is on, its line takes the place of the channels.
  - In For You, a free game may come before each search: one time in four at first, more often if the Shopper likes them, less if they skip them. "Free games" is also a pick in the opening question and in the ad profile.
- **Free games.** From GamerPower, through the ad database. Each card says Free, links to the store, and has a link back to GamerPower.
  - **Full games only.** GamerPower's own type is not enough: on 2026-12-24 a Steam key on another site was listed as a full game. So names with words like key, DLC, beta, demo or pack are left out too. A real game with such a word in its name is lost.
  - **The link** goes to the store itself, not through GamerPower. The job follows GamerPower's link once a day to find it.
  - **The end.** GamerPower does not say which time zone its dates are in, and the hour is often just 23:59. We take the earliest time it can mean (UTC+14). So a game can disappear up to about a day early, and should not stay too long. If no end is given, it stays while GamerPower lists it. The daily job then deletes it. If the job or GamerPower is down, that can take up to 3 days, so such a game can be over and still show. If an offer ends while the page is open, the card says so and loses its button.
  - **Countries.** A download goes everywhere, so free games are shown in every country. Some stores leave out a few countries. We cannot know which, so Details says it.
  - Games that sound adult or like gambling get a banned category and stay hidden.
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
- Label: UNPAID AD, in Adfeed only. A stored ad that earns money says AD and "We may earn if you buy". ADR-0002's NOT AN AD rule holds for the phone app. Tone: `docs/TONE_OF_VOICE.md`.
- Out: accounts, money or affiliate links. See `docs/research/paid-ads-for-the-web-feed.md` for what paid ads would take.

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

Everything from the catalog is written by thousands of sellers and treated as untrusted. Ads from the database get the same checks.

- **No HTML injection.** Catalog and saved text only reach the page as text (`textContent`); there is no `innerHTML`, `eval` or URL-driven code.
- **Links:** https only, with no user name or password hidden in them. They open the seller's site in a new tab with `rel=noopener`.
- **Media:** photos and videos load only from the hosts in `MEDIA_HOSTS` (today `cdn.shopify.com` and `www.gamerpower.com`), in the code and in the Content-Security-Policy, so a seller cannot point the page at a tracker.
- **Bad data is contained:** a malformed product is skipped on its own. Pages, text and the cart are capped in size.
- **Saved data** (preferences, cart, taste) is checked field by field when read, so a tampered value cannot run code or reach another host.
- **Headers** (`site/_headers`): a Content-Security-Policy that allows scripts only from the site, network calls only to `catalog.shopify.com` and the ad database, plus Cloudflare Web Analytics (`static.cloudflareinsights.com` script, `cloudflareinsights.com` beacon; cookieless visit counts), no framing; plus `nosniff`, `X-Frame-Options: DENY`, a referrer policy and a permissions policy.
- **What Shopify receives:** the searches, country and filters, some product ids, and the visitor's IP address. The ids are those in the cart when it is opened, the ad that "similar" starts from, the last thing put in the cart, and each photo ad on screen or next to it. The rules page says so.
- **The ad database:** the page has the public key, which can read the ads that passed and the rules that are on, and can change nothing. Tests check this as the real database roles. The secret key is only in GitHub's secrets.
- **What GamerPower receives:** the visitor's IP address, when a picture of a free game loads. The rules page says so. The picture is asked for without the address of our page.
- **What Supabase receives:** the visitor's country and IP address. We store nothing about visitors. Supabase keeps its own short request logs.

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
- The ad database (2026-12-24), in the desktop app's browser pane with a copy of the page and a fake database on the same PC, live Shopify ads: database off (no request), answering, refusing with 401, and not answering for 5 seconds. Hostile text shown as plain text, bad rows left out, a hidden category gone, no wait in any case. The real database, its limits and a real phone were not tested.
- Channels and free games (2026-12-24), in the desktop app's browser pane. It used a copy of the page and a fake database on the same PC, with GamerPower's real list and live Shopify ads.
  - At 320x568, 390x844 and 1280x800: switching channels, and the look of a free game card.
  - At 320x568: the end of Free stuff, picking free games in the opening question, the ad profile, a category and back, Details, a tap on the link back, an offer that ended while the page was open, hostile text, bad rows left out, and the database refusing, slow and empty.
  - At 390x844: the database off, and the cart and "similar" for a shop ad.
  - Five real links were followed: Epic (2), itch.io, IndieGala, and one key on Alienware Arena.
  - Not tested: a real Steam or GOG link, the daily job on GitHub, and a real phone.
- The rules page and reports (2026-12-24), in headless Chrome at 320x568, 390x844 and 1280x800, served by `serve.py`, with live Shopify ads and made-up free games: the report link of a live ad and of a free game, every button in Details and Browse within reach, and the rules page with scripts off. No mail was sent. Not tested: a real mail app, and a real phone.
- Not tested: a real iPhone, Firefox, Add to Home Screen, the native share menu, reduced motion, the 10-minute price expiry, screen readers, slow networks.

## Still open

- Ask Shopify whether a swipe feed fits its usage guidelines, and whether the `text/plain` route is allowed.
- Try it on a real iPhone.
