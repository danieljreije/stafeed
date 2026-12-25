# Open shop catalogs beyond Shopify, and other kinds of ads

| Source | Allowed to show it? (with how we know) | Needs server or secret key | Volume | Has video | Reaches Lebanon/UAE | Can earn |
|---|---|---|---|---|---|---|
| **PART A: SHOPS** | | | | | | |
| Product feed link pasted by the shop (Google or Meta format) | Yes, if the shop gives it to us and says yes (inference) | Server to fetch and store. No key unless the shop put a password on it (read) | Whole shop, one shop at a time | Yes. Google `video_link`, Meta up to 20 videos (read) | Yes, any shop that has a link | Only what we agree with the shop |
| WooCommerce Store API | Technically open (read). Ask the shop first (inference) | No key (read). Server likely (browser use not tested) | 850,000 live shops (secondary). Lebanon 1,292 (earlier note) | No video field (read) | Yes | Only what we agree with the shop |
| Wix shops (UCP profile and Site MCP) | Unclear. Open to visitors' AI agents (snippet). No terms about a feed found | No key (snippet). Server likely | About 120,000 profiles in December (secondary, and the numbers clash) | UCP format allows video (read). Wix use of it unknown | Any Wix shop there. No count for UCP | No programme found |
| BigCommerce shops (Storefront MCP) | Only if the owner turns it on (read) | No login (read). Server likely | About 15,000 live shops (secondary) | Images yes, video not mentioned (read) | Not found | No programme found |
| Other UCP shops (Tiendanube, Cafe24, Magento) | Unclear, shop by shop | Server likely | Numbers on the same site clash | Format allows it (read) | Mostly other regions (inference) | No |
| UCP Checker directory | No bulk copying (read) | Higher use may need a key (read) | About 970,000 valid profiles, mostly Shopify (secondary) | No | Not stated | No |
| Etsy, Walmart, Target, Wayfair by UCP | No public catalog found (secondary) | n/a | n/a | n/a | Not found | Not checked |
| Etsy Open API | Hard to get. New Personal Apps are closed (snippet) | Key and manual review (snippet) | Not checked | Not checked | Not checked | Not checked |
| OpenAI / ACP product feed | It is a format, not a source. Useful if a shop sends us the same file | Server | One shop at a time | Not confirmed | Upload targets the US (read) | No |
| Google Merchant API | No way to search other shops' products is described (read) | Key and sign-in (read) | Only accounts you manage (inference) | n/a | n/a | No |
| Common Crawl / Web Data Commons | No for live ads: research only and two years old (read) | Server, 243 GB for products (read) | 279.7 million pages, 3.3 million sites (read) | Not checked | Not checked | No |
| **PART B: OTHER ADS** | | | | | | |
| Apple apps, books, podcasts (Search API and RSS) | Conditional. Yes to promote that item next to an Apple store badge, on a page that promotes it (read). A mixed ad feed and screenshots are not mentioned | No key (read and tested). Browser use not tested | Charts of 10, 25 or 50 per country (read), plus search | No video in our app test. Up to 8 screenshots | **Lebanon tested and works.** UAE not tested | Apps: not on the paid list (read). Books, films: 7%, but few partners let in |
| Free games from Epic and others (GamerPower) | Yes, also commercial, with a link back (read) | No key (read). Browser may be blocked, so server likely | 5 Epic games on the test day | No, images only (tested) | Online. Country limits not checked | No |
| Steam store widget (official embed) | Leaning yes. The page speaks to game owners, not to other sites (read) | No key, no server: it is an iframe | Any game with a buy option (read) | Not mentioned (read) | Not checked | No programme found |
| Steam Web API | Personal use by end users. Nothing on store-page ads (read) | Secret key (read) | 100,000 calls a day (read) | Not checked | Not checked | No |
| Epic Games Store direct | No official API found. The known address is undocumented (snippet) | n/a | n/a | n/a | n/a | Not checked |
| itch.io widget | Leaning yes. Every page offers an embed link (read) | No key mentioned | Not stated | Not mentioned | Not checked | No programme found |
| RAWG games database | Yes, free for small commercial projects, with links (read) | Key on every request (read) | 500,000+ games (read) | Business plan only (read) | Worldwide data (inference) | No |
| IGDB games database | Not for commercial use without a deal (read) | Key and secret. Browsers are blocked (read) | Not checked | Has a video endpoint (read) | Worldwide data (inference) | No |
| TMDB films and series | Not for commercial use without a licence (read) | Key (read) | Not checked | Video keys, example is YouTube (read) | Worldwide data (inference) | No |
| YouTube trailers (official player) | Yes, with player rules (read) | Player needs no user sign-in (read). Key need not confirmed | Very large | **Yes** | Not checked | No |
| Ticketmaster Discovery API | Display is the purpose, but a clause bars earning from the API (read) | Free key. Server advised | 230,000+ events (read) | Not mentioned | **UAE yes, Lebanon no** (read, from the sister Discovery Feed list) | Yes, through a separate affiliate programme (read) |
| Platinumlist | Yes by affiliate link. Content use not described (read) | Application. No official feed page found | Not stated | Not stated | UAE yes. Sells tickets in Lebanon too (snippet) | Up to 10% (read) |
| Virgin Megastore / ihjoz | No official feed found. Ask them | n/a | n/a | n/a | Lebanon | Not found |
| Eventbrite | Public event search was closed (snippet) | Key | n/a | n/a | n/a | Not checked |
| Viator tours | Yes, to promote tours and link to Viator (read) | Free key at sign-up, no approval (read). Must be kept secure (read), so use a server (inference) | 300,000+ (read) | No. Main image only on the basic level (read) | Beirut 200+ (snippet). Dubai not counted | Yes. Rate shown in the account |
| GetYourGuide tours | Links and widgets yes (snippet) | API needs 100,000 visits a month (snippet) | Not checked | Not checked | Not checked | 8% (snippet) |
| Booking.com Demand API | Only with a signed contract (read) | Contract and key (read) | n/a | n/a | Not checked | By contract |
| Skyscanner widget | **No for a mixed feed** (read) | No key mentioned | n/a | No | Not checked | Separate affiliate programme (read) |
| Skyscanner Travel API | Case by case, large sites (snippet) | Application and key (snippet) | n/a | n/a | Not checked | By contract |
| Travelpayouts (flights and more) | Yes after joining. Each brand has its own rules (snippet) | Account token (snippet) | Not checked | No (inference) | Not confirmed | Yes |
| Jobs: Careerjet | Yes after joining (read). Display terms not read | Key (read) | Not stated | No | Not confirmed | Not confirmed |
| Flyers, coupons, cars, property | No official feed open to us found | n/a | n/a | n/a | n/a | n/a |

## How to read this

Checked on 2026-12-16. This is research, not legal advice.

How we know each fact:
- **read**: we opened the official page. Wording came through a page-reading tool, so check a quote before you rely on it in a contract. The Viator terms were read as raw text.
- **snippet**: seen only in a search result. The page was not opened.
- **secondary**: from a site that is not the owner of the service.
- **inference**: our own reading.

"Needs server" matters because Adfeed is a static page today. Its security rule (CSP) only allows Shopify addresses, so every new source also needs a small change there.

None of these sources is a paid ad. Keep the honest "unpaid" label on them.

## Part A notes: shops

### 1. Paste an existing product feed link (best route)

Google and Meta already read a shop's products from a file at a web address. A shop can give us the same address.

**What Google's format gives us** (read, [product data specification](https://support.google.com/merchants/answer/7052112?hl=en)):
- `image_link`: main image.
- `additional_image_link`: up to 10 more images.
- `video_link`: "Additional link to show a video of your product." 6 to 240 seconds, at least 720p, up to 500 MB. Shapes allowed: 9:16, 16:9 and 1:1. **9:16 is our full-screen shape.** It can be a direct file or a YouTube link.
- Also `link`, `price`, `sale_price`, `availability`, `brand`, `gtin`.

**What Meta's format gives us** (read, [catalog fields](https://developers.facebook.com/docs/commerce-platform/catalog/fields)):
- `image_link`, and up to 50 more images in `additional_image_link`.
- `video[0].url` to `video[19].url`. "Each URL must be a direct link to download the video file". So no YouTube links.
- File types: CSV, TSV, RSS XML, Atom XML.

**How Google fetches it** (read, [scheduled fetch](https://support.google.com/merchants/answer/1219255?hl=en)): the shop types a web address. A login is optional. So many of these links open without a password (inference).

**Which shops have a link to paste?** This is the weak point.

| Shop uses | Has a link? | How we know |
|---|---|---|
| WooCommerce with Product Feed PRO | Yes, the owner can "copy the URL" | read, [plugin page](https://wordpress.org/plugins/woo-product-feed-pro/) |
| WooCommerce with Google for WooCommerce | No. It syncs by API | read, [plugin page](https://wordpress.org/plugins/google-listings-and-ads/) |
| Wix Stores | Yes, "Get Data Feed" in the dashboard | snippet, [Wix help](https://support.wix.com/en/article/wix-stores-adding-a-product-feed-to-your-google-merchant-center-catalog) |
| Shopify with the Google & YouTube app | None found. It syncs by itself | snippet, [Shopify help](https://help.shopify.com/en/manual/online-sales-channels/marketplaces/google/getting-setup/connect) |
| Shopify with a separate feed app | Yes, some apps give one | snippet, [example app](https://apps.shopify.com/feed-google-shopping) |
| OpenCart | Yes, a Google Base feed | snippet, [OpenCart docs](https://docs.opencart.com/extension/feed) |

Limits:
- Nobody publishes how many Lebanese or UAE shops have a working link.
- Video is optional in both formats. Expect few shops to fill it (inference).
- We need a server to fetch, check and store the file. It is not a switch on a static page.
- Get a clear yes in writing: "you may show these products, images and videos".
- The shop must prove the shop is theirs. Anyone could paste a rival's link (inference).

### 2. WooCommerce Store API
- Public by design: "This is an unauthenticated API." (read, [Store API](https://developer.woocommerce.com/docs/apis/store-api/))
- WooCommerce says it "allows unauthenticated access to store data, for example, products" (read, [2022 post](https://developer.woocommerce.com/2022/03/25/store-api-is-now-considered-stable/)).
- On by default? The docs do not say it in one sentence. A feature request asks for a way to block it, and says it stays open even in "coming soon" mode (snippet, [request](https://woocommerce.com/feature-request/option-to-block-store-api-when-enacting-coming-soon-mode/)). So: almost surely on (inference).
- Gives images, price, sale price, currency, link and stock. No video field (read, [products endpoint](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/)).
- Rate limiting is off by default and covers only POST requests (read, [rate limiting](https://developer.woocommerce.com/docs/apis/store-api/rate-limiting/)). Be gentle anyway. A shop can sit on weak hosting.
- The stated purpose is the shop's own pages: "customer-facing cart, checkout, and product functionality" (read, same Store API page). It is not a licence for other sites.

**Showing a shop's products without asking:**
- Open does not mean permitted (inference).
- Photos are the main risk. UAE law protects "photographic and similar works" (snippet, [Law 38 of 2021](https://uaelegislation.gov.ae/en/legislations/1534/download)). Lebanon's Law 75/1999 covers photographs too (earlier note, `regional-shopping-hub/06-catalog-terms-and-ai.md`).
- In the EU, a site's own terms can forbid copying its data (same earlier note, Ryanair case).
- Names, prices and links carry less risk than photos and text (inference).
- Permission can be simple: a form where the owner enters the shop address, ticks a yes, and proves ownership with a small code on the site (inference).

### 3. UCP beyond Shopify
Numbers come from one private site, [UCP Checker](https://ucpchecker.com/platforms) (secondary). No official directory was found.

- December 2026: about 970,000 of 3.6 million live shops publish a valid profile ([home page](https://ucpchecker.com/)). Shopify is most of them.
- **Wix:** about 120,000 shops, 31.1% of Wix shops. The same site said 99.5% of 400,000 in [November](https://ucpchecker.com/blog/state-of-agentic-commerce-november-2026). We found no reason for the drop. Treat both with care.
- **BigCommerce:** 96.4% of about 15,000. But its profiles do not offer catalog search (November report).
- **WooCommerce:** about 100 of 850,000. **Magento:** about 200. **Squarespace:** about 5.
- **Tiendanube and Cafe24:** one page says almost all, another page on the same site says almost none (snippet). Not usable as a fact.
- **Etsy and Wayfair:** sell inside Google's AI pages in the US. In February no public profile was found for either (secondary, UCP Checker). **Walmart and Target:** no proof of a public catalog found.
- **Google:** it is a user of UCP, not a public catalog for us (inference).

What the rules say (read, [UCP catalog spec](https://ucp.dev/2026-08-25/specification/shopping/catalog/)):
- It "allows platforms to search and browse business product catalogs." Browsing by category is a listed use.
- Media can be image, video, external video or 3D model.
- Answers "SHOULD NOT be reused across sessions without re-validation." So ask live and do not store.
- One shop at a time. There is no search across all shops. We would need our own list of shops.
- UCP Checker's list cannot fill that gap. It is "not openly licensed for bulk extraction, redistribution, or resale" (read, [terms](https://ucpchecker.com/terms)).
- One old list is open: a CSV from April 2026 under CC-BY 4.0. It is no longer updated (read, same terms).
- Their own MCP server can "find verified stores and search their catalogues" (read, home page). Using their data in a product needs their permission.

**Wix Site MCP** (snippet only, because Wix pages would not open):
- Every Wix site has one at `<site>/_api/mcp`, with no login ([Wix docs](https://dev.wix.com/docs/overview/ai-the-wix-platform/about-the-wix-site-mcp)).
- It is on by default on every Wix site ([Wix help](https://support.wix.com/en/article/ai-tools-connecting-wix-sites-to-ai-platforms)).
- It is made for a visitor's AI helper. A feed that shows many shops is a different use. Ask Wix or the shop first (inference).

**BigCommerce Storefront MCP:** "The store owner turns on Storefront MCP and accepts the terms of service." (read, [overview](https://docs.bigcommerce.com/developer/api-reference/mcp/overview)). Good for shops that say yes.

### 4. OpenAI / Agentic Commerce Protocol feed
- A file format a shop sends to OpenAI. Standard uploads target the US (read, [feed schema](https://developers.openai.com/commerce/specs/file-upload/products)).
- It has a main image and extra images. Video was not confirmed.
- It gives us no products by itself. We could accept the same file later. Google's format is more useful because more tools already write it (inference).

### 5. Google Merchant / Shopping API
- It manages products in your own linked accounts. The overview describes no way to search other shops' products (read, [overview](https://developers.google.com/merchant/api/overview)).
- The API's own terms page mostly points to the general Google API terms, which we did not read ([terms](https://developers.google.com/merchant/api/guides/terms)).
- Verdict: not a source of ads.

### 6. Common Crawl and Web Data Commons
- Newest product data found: the October 2024 crawl, published January 2025 (read, [WDC](https://webdatacommons.org/structureddata/)). Prices and stock are two years old.
- Size: 279,715,051 pages from 3,309,209 sites, 243 GB (read, [subsets](https://webdatacommons.org/structureddata/2024-12/stats/schema_org_subsets.html)).
- "We publish the corpora for research purposes only." (read, WDC page)
- Common Crawl tells users to respect the rights of others in the crawled pages (read, [terms](https://commoncrawl.org/terms-of-use)).
- Verdict: not usable for live ads.

### 7. Etsy Open API
- New Personal Apps can no longer be created, and commercial access needs one (snippet, [Etsy docs](https://developers.etsy.com/documentation/)).
- The terms page refused our reader, so it was not read ([terms](https://www.etsy.com/legal/api/)).

## Part B notes: other ads

### Apps, books, podcasts: Apple
- Purpose is promotion: use content "only to promote store content and not for entertainment purposes" (read, [Search API terms](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/index.html)).
- Rules on the same page:
  - Show it only on a page that promotes that item.
  - Put an approved Apple store badge next to it, linked to the store.
  - Do not use it "to promote any other goods or services".
  - Song and music video previews may only stream, with the credit "provided courtesy of iTunes".
- **Open question:** Adfeed shows many ads in one page. One full screen per app looks fine, but Apple does not mention feeds (inference). Screenshots are not named in the terms.
- Limit: about 20 calls a minute, and Apple suggests caching for large sites (read, [Search API](https://performance-partners.apple.com/search-api)).
- Charts: music, podcasts, apps, books and audiobooks; 10, 25 or 50 items. No terms are printed on the page (read, [RSS builder](https://rss.marketingtools.apple.com/)).
- Our two test calls: search in the Lebanon store gave 2 of 2 apps with icons and 7 to 8 screenshots, and no video field. The Lebanon top free chart gave 10 of 10 apps.
- Earning: Apple Books and TV & Movies pay 7%. Apps are not on the list (read, [commissions](https://performance-partners.apple.com/commissions-payments)). The programme takes a limited number of partners (snippet, [overview](https://performance-partners.apple.com/program-overview)).

### Apps: Google Play
- No official public catalog API found. The Play Developer API is for your own apps: it bars access to "information about apps other than your products" (read, [terms](https://developers.google.com/android-publisher/terms)).
- Tools that copy the Play Store are not official. Skip.

### Games
- **GamerPower:** "the GamerPower API is free for both personal and commercial use." It needs an active link back and at most 10 calls a second. Do not sell the data or claim it as yours (read, [API page](https://www.gamerpower.com/api-read)). Our one test call gave 5 Epic giveaways with images, links and end dates. Links go through GamerPower. It is a third party, so it may not own the game pictures (inference).
- **Steam widget:** shows product information, price and a buy or wishlist button (read, [Steamworks](https://partner.steamgames.com/doc/marketing/widget)). The page talks to game makers. It does not say if a stranger's site may embed it. The size is fixed by Steam, so it may look poor full screen (inference).
- **Steam Web API:** "distribute Steam Data to end users for their personal use via your Application" (read, [terms](https://steamcommunity.com/dev/apiterms)).
- **Epic:** only an undocumented address was found, through third parties (snippet). Do not build on it.
- **itch.io:** offers an embed for any of its pages (read, [widget docs](https://itch.io/docs/creators/widget)). Small indie games.
- **RAWG:** free commercial use up to 100,000 users or 500,000 page views a month, with a link on every page (read, [API page](https://rawg.io/apidocs)). The page also calls the free plan "personal", so it contradicts itself. Ask first.
- **IGDB:** "free for non-commercial usage". Commercial needs a partnership (read, [docs](https://api-docs.igdb.com/)).
- **CheapShark (PC game deals):** others say it has no key and allows commercial use through its own links (secondary). The official page came back empty, so this is not confirmed ([docs](https://apidocs.cheapshark.com/)).

### Films and series
- **TMDB:** "free to use for non-commercial purposes as long as you attribute TMDB". Commercial means the main aim is to make money for the owner (read, [FAQ](https://developer.themoviedb.org/docs/faq)). Adfeed earns nothing today, but it is meant to. Ask sales@themoviedb.org before use (inference).
- Trailers are only a site name and a key, with YouTube as the example (read, [videos endpoint](https://developer.themoviedb.org/reference/movie-videos)).
- **YouTube player** is the cleanest official way to show trailers (inference). Rules (read, [player rules](https://developers.google.com/youtube/terms/required-minimum-functionality)): at least 200 by 200 pixels, nothing placed on top of the player, only one playing by itself at a time. Do not sell ads on the player, and have enough other content on the page if you sell ads there (read, [policies](https://developers.google.com/youtube/terms/developer-policies)). Our buttons could not sit over the video. Use only the film's or game's official channel (inference).

### Events
- **Ticketmaster:**
  - 230,000+ events, free key, 5,000 calls a day, images included (read, [Discovery API](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/)).
  - The country list of its sister feed includes AE and not LB (read, [Discovery Feed](https://developer.ticketmaster.com/products-and-docs/apis/discovery-feed)).
  - You may not "derive revenues from the" use of the API, "except as set forth below". No exception follows on the page (read, [terms](https://developer.ticketmaster.com/support/terms-of-use/), dated June 27, 2023). So ask before selling ads around it.
  - Remove an event within 24 hours if the owner asks (same terms).
  - The affiliate programme pays on real sales in 25 markets, needs an Impact account and an application (read, [FAQ](https://developer.ticketmaster.com/support/faq/)).
- **Platinumlist:** "up to 10% commission on every ticket sale you refer" (read, [affiliate page](https://platinumlist.net/for-organisers/affiliate-program)). Other sites list a file feed and much lower rates, 0.7% for events and 7% for attractions (secondary, [Indoleads](https://indoleads.com/?p=28225)). It also sells tickets for organisers in Lebanon (snippet, [Lebanon page](https://platinumlist.net/for-organisers/lebanon/)). Best local fit. Ask for a feed and for written permission to use event pictures.
- **Virgin Megastore and ihjoz:** nothing official for partners was found in one search. Write to them.
- **Eventbrite:** public search was shut down in December 2019, and fully in February 2020 (snippet, [notice](https://groups.google.com/g/eventbrite-api/c/FT2MsDswdrA)).

### Travel
- **Viator (best):**
  - "Basic access does not require pre-authorization – start your implementation right away." (read, [access levels](https://partnerresources.viator.com/travel-commerce/levels-of-access/))
  - Licence is "for the sole purpose of promoting the Travel Products to End Users" (read, [terms PDF](https://partners.viator.com/static/docs/Viator-Partner-Program-Terms-en_EN.pdf), B-1.1).
  - Individuals can join: the terms name "registering for or using a Service as an individual" (same PDF).
  - You must show **all** the tour information Viator gives for each tour (3.2). A short swipe card may not be enough, so plan a "more" panel or ask them.
  - You must keep tours out of search engines (3.2), not change their text (3.2), keep the key safe (B-1.3), show a takedown contact on your site (3.9), and show tours only on the site you registered (B-1.5).
  - It pays on bookings within 30 days. The affiliate rate is shown in the account. The 8% in the PDF is for travel agents, not affiliates.
  - Over 300,000 tours in 2,500 places (read, [affiliate page](https://partnerresources.viator.com/travel-commerce/affiliate/)). Beirut shows "200+ results" (snippet, [Beirut](https://www.viator.com/Beirut/d4215-ttd)).
- **GetYourGuide:** 8% base commission, with links and widgets. The API needs 100,000 visits a month or 50,000 downloads (snippet, [API requirements](https://partner.getyourguide.support/hc/en-us/articles/13981133907613-API-integration-and-requirements)). The pages refused our reader.
- **Booking.com:** you must be a "Managed Affiliate Partner" with a signed contract (read, [prerequisites](https://developers.booking.com/demand/docs/getting-started/prerequisites)).
- **Skyscanner widget:** you may not "combine or bundle the Service" with other data, information or content (read, [widget terms](https://www.partners.skyscanner.net/affiliates/travel-widgets-terms-and-conditions)). That rules out a mixed feed (inference).
- **Travelpayouts:** flight price data needs only an account token. Live flight search needs 50,000 monthly users (snippet, [requirements](https://support.travelpayouts.com/hc/en-us/articles/203956083-Requirements-for-Aviasales-data-API-access)). The help pages refused our reader. Whether people in Lebanon can join and be paid is not confirmed.

### Music, books, podcasts
- Apple is the only clear promotion route we checked. See above.

### Jobs, flyers, coupons, cars, property
- **Jobs:** Careerjet has a partner API with a key for each website (read, [partner page](https://www.careerjet.im/partners/api)). It needs the visitor's IP address, which is a privacy cost. Lebanon, UAE and pay were not confirmed. Adzuna limits commercial use to a 14-day trial, then by agreement (snippet, [terms](https://developer.adzuna.com/docs/terms_of_service)).
- **Flyers:** ClicFlyer covers the UAE, and D4D the Middle East. No public feed found for either (one search).
- **Property and cars:** Bayut, dubizzle and Property Finder take feeds in from agencies. No feed out to other apps found (one search).
- **Coupons:** not searched. They come from affiliate networks, which other notes cover.

## What can be switched on now?

**Part A: nothing.** Every shop route needs the shop's yes first.

**Part B:** four sources need no approval. Only GamerPower has clear written permission that fits us.

| Source | Key needed | Do the terms allow it? | Works from a static page? |
|---|---|---|---|
| GamerPower free games | No | Yes, with a link back. It is a third party, not Epic | Their page hints that browsers can be blocked. A daily build step or a small Cloudflare function would avoid that |
| Apple apps | No | Conditional: badge needed, and a mixed feed is not mentioned | Not tested. Same fix |
| Steam widget | No | Not clear for other people's sites | Should work, as an iframe (not tested) |
| YouTube trailers | Not confirmed | Yes, with player rules | Should work, as an iframe (not tested) |

Viator is next: a free sign-up gives a key at once, but it needs a server.
Ticketmaster needs a free sign-up. Platinumlist needs an application.

## Not confirmed
- Wix's official pages (connection dropped), and Etsy, GetYourGuide help and Travelpayouts help (they refused our reader).
- Why UCP Checker's Wix number fell from 99.5% to 31.1% in one month.
- How many Lebanese or UAE shops have a feed link.
- Whether Apple accepts a mixed ad feed, and whether screenshots are covered.
- Whether Apple and GamerPower can be called straight from a browser.
- Ticketmaster's missing exception on earning money.
- Whether Viator, Travelpayouts and Platinumlist pay people in Lebanon.
- Any official feed from Virgin Megastore, ihjoz or Platinumlist.
- CheapShark's official terms.
