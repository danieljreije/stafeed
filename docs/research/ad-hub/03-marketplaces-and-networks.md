| Source | Allowed to show it? (with how we know) | Needs server or secret key | Volume | Has video | Reaches Lebanon/UAE | Can earn |
|---|---|---|---|---|---|---|
| **AliExpress Affiliate API** (direct, "Portals") | Implied yes, as ads on your own site (inference from cl. 1.2, 1.11, 3.1, which we read). No copying or editing: cl. 8.2, 8.4 (read). The detailed ad rules are behind a login. Ask before launch | Yes: app key + secret (secondary) | Not confirmed | Probably: a `product_video_url` field exists (secondary) | Not confirmed for either. The API takes a ship-to country (secondary) | Yes, per sale. The rate varies by category (secondary); exact rates not confirmed. Pays above USD 15, bank fees on you (read) |
| **Admitad** (network, product feeds) | Yes in general: its help page names "affiliate stores" and price comparison as uses (read). Each shop adds its own rules (snippet) | Feed links hold your account link, so download on a server or at build time (inference) | Not published. Feeds exist per shop, e.g. AliExpress Hot Products (read) | Possible: its academy says feeds hold "images or videos" (read). Not seen in a real feed | UAE and Saudi shops: yes (read). Lebanon: not confirmed | Yes, per sale. Bank, PayPal, Payoneer, USDT (read) |
| **Datafeedr** (one search over many networks) | Yes: you may "search for and display a subset" of products (read). You must be approved by each shop | Yes: paid account (read) | 942 million+ products, 14,000+ shops, 28 networks (read, own claim) | No video field seen (read, part of the docs) | Not confirmed; depends on the shop | Yes, through your own network accounts (read) |
| **Optimise** (network that covers MENA) | Not confirmed: no usage rules on the pages read | Feed links carry your affiliate ID (snippet); server advised | Not published | No: image fields only (read) | Says it covers MENA (snippet). Lebanon not confirmed | Yes, payout rules not read |
| **Alibaba.com** (via Awin) | Not confirmed for images; programme lists data feeds and creatives as benefits (read) | Yes for the feed, as with Awin (earlier doc) | 360 million+ products (read, own claim) | Not confirmed | Lebanon and UAE are not on its excluded list (read) | Yes: 2.59% to 6.91% under USD 5,000 (read) |
| **Channel3** (AI shopping API) | Yes: "displaying it to End Customers in your applications" (read) | Yes, secret key; end users may not have it (read) | 150 million+ products, 15,000+ retailers (read, own claim) | No video in the docs index (read) | **No.** 20 countries plus an EU region, none in the Middle East (read) | Yes, but it keeps 50% and pays by Stripe (read) |
| **Affiliate.com** | Not confirmed (terms page not found) | Yes, API token (read) | 1 billion+ products, 15,000+ shops (read, own claim) | Not confirmed | Not confirmed | Through your own shop approvals (read) |
| **Banggood API** | Not confirmed | Yes: AppID + AppSecret (read) | Not confirmed | Not mentioned (read) | Not confirmed | Yes, by PayPal (secondary) |
| **Amazon.ae** | Only if the site's main purpose is advertising Amazon (read). Blocks a mixed feed (inference) | Yes (inference) | Not checked | Not checked | UAE yes (read). Lebanon not confirmed | Needs a UAE bank account in dirhams (secondary, 2024) |
| **Amazon.sa / Amazon.eg** | Terms not read; probably the same rule (inference) | Yes (inference) | Not checked | Not checked | Saudi / Egypt | Not confirmed |
| **Etsy Open API** | Blocked: new Personal Apps are closed (read) | Yes (inference) | Not checked | Endpoint exists (snippet) | Not checked | Not through the API |
| **DHgate** | Not confirmed | Not confirmed; joined through a network (secondary) | Not confirmed; Awin profile advertises a large feed (snippet) | Not confirmed | Not confirmed | Yes, USD 50 PayPal minimum (secondary) |
| **iHerb** | Not confirmed (terms page was cut off) | No API or feed found | Not confirmed | No | Has a UAE site (snippet). Lebanon not confirmed | 5% default, 1% for coupon sites (snippet) |
| **Temu** | Not confirmed (official pages gave an error) | No API or feed found | Not confirmed | Not confirmed | "80+ countries", not named (snippet) | Yes, rates conflict (secondary) |
| **Shein** | Not confirmed | No API found | Not confirmed | Not confirmed | Middle East site covers the Gulf and Jordan; Lebanon is not named (snippet) | 10% on Awin, US listing (snippet) |
| **Trendyol** | Not confirmed (page refused) | No publisher API or feed found | Not confirmed | Not confirmed | Gulf yes (secondary). Lebanon not confirmed | Creator programme, 10,000+ followers (snippet) |
| **Noon** | Not confirmed; no official affiliate page found | No feed found | Not confirmed | Not confirmed | Gulf and Egypt (secondary) | Yes, through ArabClicks (secondary) |
| **Namshi** | Only banners, videos and text approved by the manager (read) | No feed; deep links banned (read) | None for us | Creative videos only (read) | Gulf only; other traffic is not paid (read) | Yes: tracked links on ArabClicks, promo codes on Admitad (read) |
| **Ounass / 6thStreet** | Not confirmed | No feed found | Not confirmed | Not confirmed | Ounass: six Gulf countries (read) | Yes, rates conflict (secondary) |
| **ArabClicks, DCMnetwork, Boostiny, ArabyAds, Digizag, Platformance** | Not confirmed; ArabClicks sets it per campaign (read) | No product feed found for any of them | None for us | Not confirmed; ArabClicks has some clips (read) | Gulf: ArabClicks and DCMnetwork (read), others (secondary) | Links and codes: ArabClicks and DCMnetwork (read), others (secondary) |
| **Takeads, Strackr, Wildfire, Yieldkit, Brandreward, Lasso** | Not relevant: no search over many shops found (snippet) | Not checked | None for us | None found | Not confirmed | Links, coupons or reports (snippet). Lasso is Amazon only (snippet) |

# Marketplaces and networks that reach the Middle East

- Date: 2026-12-16. All pages were opened or searched on this day.
- Builds on `docs/research/ppc-shopping-networks.md` and `docs/research/paid-ads-for-the-web-feed.md`. What they settle is not repeated.
- No sign-ups, forms, scraping or API calls were made.
- Labels: **read** = the official page was opened with an automated fetch tool. **snippet** = a search summary of a page. **secondary** = not the official source. **inference** = our own reading.
- Warning: a small model pulled the quotes and facts out of the pages. They were not checked word for word. Check a quote on the page before you rely on it. "Not found" means the tool did not see it. It does not prove that no rule exists.

## Short answer

1. **AliExpress Affiliate API first.** It has a likely video field, terms that seem to cover ads on your own site, and a bank payout. This is a best guess: its volume, its delivery to Lebanon and payment to Lebanon are all not confirmed.
2. **Admitad second.** It gives real downloadable feeds, has UAE and Saudi shops, and has four ways to pay you.
3. **Datafeedr third, and only later.** It claims 942 million products, but costs USD 49 a month. It earns nothing until shops approve you. It adds no Middle East reach of its own, and its plans are built around a WordPress plugin. Optimise is the free thing to try first if Gulf reach matters more than volume.
4. **Channel3 looks perfect but fails on reach.** It has no Middle East market, and it pays through Stripe. The earlier doc found that Stripe does not list Lebanon. But its display permission is the clearest one we read, it has a free tier, and no shop has to approve you. If world volume matters more than the Middle East, it is the fastest to turn on.
5. **Noon, Namshi, Ounass and the Arab networks are link-and-code programmes.** We found no product feed for them.

**Update to the earlier doc.** It left Admitad's product feed as not confirmed, and found no product search API for the MENA networks. Admitad and Optimise both give publishers downloadable product feeds (read). That earlier file was not changed.

**Not confirmed for any source:** that a person in Lebanon will be approved and paid.

## 1. Marketplaces

### AliExpress Affiliate API

**May we show it?**
- The programme lets a member advertise "AliExpress Content" on media the member controls. That content includes what comes through the approved APIs (cl. 1.2, 1.11, 3.1, read): [Affiliate Program Service Agreement](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress202003132026_84536.html), version of 31 March 2022. We did not find a newer one, but one may exist.
- The text never says in plain words "you may display our photos". The permission is implied by the purpose of the programme (inference).
- You may not "copy, modify, alter, adapt" the content without consent (cl. 8.2, read). So link to their photos and clips, do not host copies, and do not crop, re-cut or add text to them (inference).
- Making your own promo content from it needs AliExpress's approval first (cl. 3.2, read).
- The agreement also points to "Advertising Rules and Policies" in the members' area (cl. 2.1, read). **We could not read those rules.** The [help page](https://portals.aliexpress.com/help.htm) asks for a login. Read them once you have an account.

**May we store it?**
- No cache time was found in the affiliate agreement (read).
- The developer agreement bans storing "operation data", which it describes as user data. It does not mention product data, but the list is open-ended, so product data is not ruled out: [API Use Agreement](https://terms.alicdn.com/legal-agreement/terms/suit_bu1_aliexpress/suit_bu1_aliexpress202201220006_10755.html), 25 January 2022, cl. 9.2 (read).
- Safe choice until they answer: fetch live and keep nothing for long (inference).

**What the API gives**
- Product search, hot products, product details and a hot-product download. Filters include country or ship-to country (secondary, code library: [opentaobao](https://pkg.go.dev/github.com/bububa/opentaobao/model/aecreatives)).
- Product fields include `product_video_url`, `product_small_image_urls`, `commission_rate`, `promotion_link` and `ship_to_days` (secondary, same library).
- How many products have a video is **not confirmed**.

**Joining**
- Join Portals. Then, inside it, open Promo tools, API, Apply Now. Become a developer, wait a few days, create an app, and apply for the Affiliates API (secondary, last checked by them in 2021: [Strackr guide](https://strackr.com/docs/aliexpress)).
- No country list was found for members.

**Money**
- The rate depends on the product category (secondary). One guide says 0 to 15% (secondary: [Expressfy](https://help.expressfy.com/article/63/how-to-setup-your-aliexpress-affiliate-id-and-earn-affiliate-commissions)). Official rates were not read.
- Paid monthly once the balance is above USD 15. You pay the bank fees (cl. 7.1, 7.5, read). Other sites say USD 16 (secondary).
- Whether a Lebanese bank account is accepted is **not confirmed**.
- An unofficial notice page says the buyer's delivery country must match the click country (secondary: [news feed](https://docs.google.com/document/d/e/2PACX-1vS7YuB2IMQL7j-sEllp84T8X7W6sTArJsLMr5UQATPWgZJTr8H5a8cRZEgtu79Cn2coeN5rPeXky3pT/pub)).

**Reach.** We found no official page that says AliExpress delivers to Lebanon. Test one product with a Lebanese address.

### Amazon.ae, Amazon.sa, Amazon.eg
- The UAE policy has the same block as the US one. API content may not go on a site "that does not have the principal purpose" of advertising Amazon (read: [Amazon.ae policies](https://affiliate-program.amazon.ae/help/operating/policies)).
- Photos may not be stored. Photo links and other data may be kept for 24 hours (read, same page).
- Payment goes only to a bank in the UAE, in dirhams (secondary, February 2024: [Geniuslink](https://geniuslink.com/blog/amazon-uae-amazon-turkey-affiliate-programs/)).
- The Saudi and Egyptian terms and payments were not read.

### Alibaba.com
- On Awin. 360 million+ products, data feeds, and 2.59% to 6.91% on orders below USD 5,000 (read: [Awin profile 17945](https://ui.awin.com/merchant-profile/17945)).
- Excluded places include China, India, Russia and Syria. Lebanon and the UAE are not on that list (read).
- It is mostly wholesale, so it fits a shopper feed poorly (inference).

### Banggood
- The API searches products by category and keyword. You register, apply as a partner, and get an AppID and AppSecret (read: [API page](https://ar.banggood.com/Affiliate-promo-tools-api.html)).
- The page does not mention photos, video or storage. Delivery to Lebanon is not confirmed.

### Etsy
- "Creating new Personal Apps is no longer available" (read: [developer docs](https://developer.etsy.com/documentation)). Commercial access needs an existing Personal App. Seller Apps only reach your own shop.
- A video endpoint exists (snippet). The legal page refused automated reading, so the cache rule was not checked.

### Temu, Shein, Trendyol
- **Temu:** both official pages gave an error. The FAQ speaks of 80+ countries (snippet: [FAQ](https://www.temu.com/affiliate_question.html)). No feed or API was found.
- **Shein:** on Awin, 10%, 30 days, not every site accepted (snippet: [Awin news](https://www.awin.com/ca/news-and-events/program-news/shein-affiliate-program-now-live-on-awin)). Its Middle East terms cover the Gulf and Jordan; Lebanon is not named (snippet: [terms](https://m.shein.com/ar/product/article/399)). See also the Shein note in `docs/research/regional-shopping-hub/01-market.md`.
- **Trendyol:** a creator programme for people with 10,000+ followers, run through Admitad's Takefluence (snippet: [Admitad](https://www.admitad.com/ae/blog/trendyol-launches-influencer-program-via-takefluence)). The developer API is for sellers (snippet).

### iHerb and DHgate
- **iHerb:** 5% by default, 1% for coupon sites, paid about 45 days after month end (snippet: [terms](https://www.iherb.com/lp/affiliate-terms-and-conditions)). No feed was confirmed.
- **DHgate:** its Awin profile advertises a very large feed (snippet: [Awin 90689](https://ui.awin.com/merchant-profile/90689)). Commission figures conflict a lot.

### Noon, Namshi, Ounass, 6thStreet
- **Noon:** no official affiliate page was found. Directories say you join through ArabClicks (secondary: [UpPromote](https://uppromote.com/affiliate-directory/noon/)).
- **Namshi:** pays only for Saudi Arabia, UAE, Kuwait, Bahrain and Oman. No deep links, no social media traffic, and only approved creatives (read: [ArabClicks](https://www.arabclicks.com/advertisers/namshi-affiliate-program/)). On Admitad it is promo codes only (read: [Admitad GCC list](https://www.admitad.com/en-ae/blog/eid-al-adha-2026-20-gcc-affiliate-programs/)).
- **Ounass:** six Gulf countries, 30-day cookie, personal codes (read: [ArabClicks](https://www.arabclicks.com/advertisers/ounass-affiliate-program/)).
- **6thStreet:** only directory pages were found.

### Lazada and Shopee
- Skipped. They serve Southeast Asia (inference).

## 2. Regional networks

| Network | Product feed (XML/CSV)? | Coupons | Banners | Notes |
|---|---|---|---|---|
| Admitad | **Yes** (read) | Yes (read, GCC list) | Yes (snippet) | Feeds also by API (read) |
| Optimise | **Yes** (read) | Yes, by API (read) | Not checked | Feed list by API (read) |
| ArabClicks | None found | Yes (read) | Per campaign (read) | USD 100 minimum; PayPal, bank, wire; no Payoneer (read) |
| DCMnetwork | None mentioned (read) | "unique links/codes" (read) | Not mentioned | Help site refused automated reading |
| Boostiny / ArabyAds | None found | Yes (secondary) | Not confirmed | Codes first |
| Digizag | None found | Coupon sites among its partners (snippet) | Not confirmed | Own site not read |
| Platformance | None found | Not confirmed | Not confirmed | Aimed at brands (snippet) |

### Admitad
- **Feeds:** XML, CSV or Google Merchant format. You pick the ad space, shop and feed. Updated daily (read: [product feed guide](https://admitad.useresponse.com/knowledge-base/article/product-feed-what-it-is-and-how-to-export-it-for-your-website_4)). Another help page says every 6 hours (snippet).
- **AliExpress inside Admitad:** a "Hot Products" feed you can download whole, once your ad space is joined to the programme (read: [Hot Products](https://admitad.useresponse.com/knowledge-base/article/hot-products-in-aliexpress-programs_6)). It pays in USD (read). Both the click and the delivery must be in a covered region. The region list is on the programme page after login (snippet: [Mitgo help](https://support.mitgo.com/hc/de-de/articles/360019126237)).
- **Allowed sites:** affiliate stores, price comparison sites and coupon sites are listed as normal ad spaces (read: [ad spaces](https://admitad.useresponse.com/knowledge-base/article/what-can-serve-as-an-ad-space_6)). That is a good sign for an ads-only feed, but each shop still decides (inference).
- **Gulf shops on its 2026 list:** Level Shoes, Bath & Body Works, Sharaf DG, Huawei, Samsung KSA, Mamas & Papas, Victoria's Secret and others. The list does not say which have feeds (read).
- **Storage:** no rule found in the feed guide. Its terms link now leads to a [Mitgo policy page](https://policies.mitgo.com/en/) that does not hold the publisher terms. Ask for them at sign-up.
- **Payout:** bank, PayPal, Payoneer, or USDT on Tron (read: [wallet page](https://admitad.useresponse.com/knowledge-base/article/ways-to-withdraw-money-from-mitgo-wallet_2)). Methods depend on your tax country (snippet). The minimum is about USD 20 (secondary).

### Optimise
- XML, CSV and Google Shopping feeds, plus voucher codes by API (read: [publisher tools](https://docs.optimisemedia.com/docs/publishers/tools)).
- Three image fields, no video, daily import (read: [feed fields](https://docs.optimisemedia.com/docs/advertisers/getting-started/publisher-content/advertiserproductfeeds)).
- Which Gulf shops have feeds there is not confirmed. It is a free second try after Admitad.

### Paying someone in Lebanon
- Payoneer in Lebanon: sources conflict. See `docs/research/regional-shopping-hub/02-money-rails.md`.
- No network page we read names Lebanon, for or against.

## 3. One key for many shops

### Datafeedr
- USD 49 a month for 10,000 searches, USD 79 for 40,000, USD 249 for 150,000. Unlimited websites, 30-day refund. Admitad, Awin, CJ, Impact and Rakuten are included (read: [pricing](https://datafeedr.com/pricing)).
- You need approval from each shop, or the links do not work (read: [usage policy](https://datafeedrapi.helpscoutdocs.com/article/71-data-feed-usage-policy)).
- Its policy talks about a "website". Adfeed is a website, so it fits. The Flutter app may not (inference).
- No storage limit was found. Its full terms page was not found.

### Channel3
- 1,000 free credits a month, then USD 0.007 each (read: [pricing](https://channel3.ai/docs/pricing)).
- Product details and photos may be kept from minutes to a few hours. Prices and links must be fresh (read: [caching](https://channel3.ai/docs/guides/caching.md)).
- You may not "cache, store, or redistribute a significant portion" of the catalogue (s. 7, read: [terms](https://channel3.ai/terms), 2 November 2026).
- Markets: US, Canada, UK, Australia and parts of Europe. "Coverage outside the U.S. is still growing" (read: [localization](https://channel3.ai/docs/guides/localization.md)).
- Keeps half the commission. Pays by Stripe from USD 5 (read: [commission FAQ](https://channel3.ai/docs/faq/commissions.md)).
- Use it only if Adfeed wants US and European visitors, and the owner can open Stripe.

### Affiliate.com
- The web plan costs USD 29, 79 or 499 a month plus a fee per click (read: [plans](https://affiliate.com/web-application-pricing)). The page contradicts itself on whether the API is included. API prices are by request only (read: [API pricing](https://affiliate.com/api-pricing)).
- Admitad, Awin and Amazon are supported. AliExpress, ArabClicks, DCMnetwork and Optimise are not listed (read: [networks](https://affiliate.com/networks)).

### The rest
- **Takeads:** a sister business of Admitad under Mitgo (snippet). It has shop and coupon lists (snippet: [docs](https://developers.takeads.com/knowledge-base/article/get-list-of-merchants)). That link now moves to developers.mitgo.com, which refused automated reading. No product endpoint was found.
- **Strackr:** collects your sales reports from many networks (snippet). Not a product source.
- **Wildfire:** shops, offers and coupons for cashback apps (snippet). No product feed found.
- **BuyWhere:** new AI catalogue for Southeast Asia and the US. Its own numbers conflict, from 1 million to 9 million (secondary).
- **Lasso:** gives Amazon product data on paid plans (snippet: [Lasso](https://getlasso.co/pricing/)). No data for other shops was found.
- **Yieldkit:** settled in the earlier doc. **Brandreward:** one search found nothing.
- **Made for the Gulf:** we found no AI product catalogue API for UAE or Saudi shops.

## Questions to ask before building

1. AliExpress: may a feed made only of ads join? Does the API return video? How long may product data be kept? Can you pay a bank in Lebanon?
2. Admitad: which shops that deliver to Lebanon or the UAE have product feeds? Which payout methods work for a tax resident of Lebanon?
3. Datafeedr: how many products come from shops that deliver to Lebanon or the UAE?
4. Optimise: which MENA shops have feeds, and what is the payout method for Lebanon?

## Pages we could not read

- Refused (HTTP 403): Etsy legal page, support.mitgo.com, developers.mitgo.com, support.dcmnetwork.com, Trendyol influencer page.
- Error (HTTP 400): both Temu affiliate pages.
- Cut off or empty: iHerb affiliate terms, Shein affiliate FAQ.
- Behind a login: the AliExpress Advertising Rules.
- Link leads elsewhere: the Admitad publisher terms.
- Not at the address we tried: the Affiliate.com and Datafeedr terms.
