# Paid ads for the web meme feed

- Date: 2026-11-26. All sources were accessed on this date unless noted.
- Scope: the static web prototype in `prototype/web-ad-feed/` (GitHub Pages, no backend, no secret keys in the page)
- Builds on: `docs/research/ppc-shopping-networks.md` (2026-11-14, for the Flutter app). That doc is not repeated here. This one covers what changes for a static web page.
- Author: research agent (read-only: no sign-ups, no forms)
- Source labels: "(search snippet)" means the claim comes from a search-engine summary of the page, not a full read. "(secondary)" means a non-official source. "(inference)" means our reading, not a stated rule. Everything else was read on the official page through an automated fetch. Short phrases in quote marks come from that fetch and were not checked word for word. Check them before quoting them anywhere.
- Terms follow `CONTEXT.md`: Ad, Affiliate Ad, Sponsored, Not an Ad, Merchant, Shopper, Merchant Handoff.

## Question

Can the web meme feed show paid ads, where advertisers or merchants pay or we earn per click or sale, instead of unpaid Shopify Global Catalog products? It must work from a static page with no server and no secret keys, for a hobby site with no traffic yet.

## Short answer

1. **Least effort: hand-placed affiliate links** (Awin, Impact, Rakuten, maybe CJ). Tracking links work in a static page, but they pay per sale, each Merchant must approve you, and feeds give images, not video.
2. **Link-wrapping script (Skimlinks or Sovrn).** One script tag, no secret, no stated traffic minimum. It earns only when a linked Merchant is in their network, and wrapping Shopify catalog links may break Shopify's rules.
3. **Sell Sponsored slots yourself** with a Stripe Payment Link, which needs no code. No approval is needed, but with no traffic there are no buyers yet. Of the 10 Middle East countries checked, Stripe lists only the UAE.
4. **More work: product feeds pulled at build time** by a GitHub Action that holds the key, or Shopify promoted placements (0.3%, invite-only, needs Dev Dashboard credentials). Every API where auth was found uses a secret, so none can run inside the page.
5. **Blocked for now:** native and video networks and AdSense (traffic minimums, or bans on ads-only pages), Amazon's API, Shopify Collabs, and eBay's API without approval. Kelkoo and Connexity (per click) still have no Middle East market.
6. **Open risks:** GitHub Pages bars sites "primarily directed at" commercial transactions. The UNPAID AD label must change on items that earn.

## Status of the facts in the brief

| Fact given in the brief | Status today |
|---|---|
| Shopify Global Catalog is keyless and unpaid | Confirmed. Keyless access is still documented ([About Catalogs](https://shopify.dev/docs/agents/catalog)). |
| Commission (from 0.3%) only through invite or waitlist promoted placements | Confirmed. It also needs a saved catalog with Dev Dashboard credentials, so it is probably not keyless. |
| Awin: 18+, a promotional space, per-advertiser approval, deposit unclear | Promotional space and manual review confirmed. Deposit conflicts (£5 vs 1 unit). 18+ not found on pages read today. |
| eBay EPN: mobile apps need written approval | Confirmed, but it does not apply to a web page. Content built from eBay's API needs approval instead. |
| AdSense ruled out | Confirmed by Google's two inventory-value policies (section 3). |
| YouTube embeds don't fit (no overlays) | Not rechecked. |

## Comparison table

| Option | Pays | Works with no server? | Entry bar | Swipe feed of ads allowed? | Video | Payout reach |
|---|---|---|---|---|---|---|
| Affiliate links by hand (Awin / Impact / CJ / Rakuten) | Per sale (CPS), set per merchant | Yes: tracking links are public | Network approval, then per-merchant approval | Not addressed; promotional space must be declared | Images in feeds; video not found | Awin: 10 currencies + Payoneer. Impact: bank / PayPal, list not obtained. CJ: USD via Payoneer (secondary) |
| Link-wrapping script (Skimlinks / Sovrn) | Per sale or per click, per Merchant | Yes: one script tag (no secret found) | Discretionary approval; Sovrn wants a few test clicks | Not addressed | None (wraps your links) | Skimlinks: no country list, US/Israeli sanctions apply; $65 minimum. Sovrn: not addressed |
| Kelkoo / Connexity (per click; earlier doc) | Per click | No: secret key; Kelkoo bars caching click links | See earlier doc | Not addressed | Images | No Middle East market |
| Feeds pulled at build time (same networks) | Per sale | Yes, if a CI job holds the key | Same as above | Same | Images | Same |
| Shopify promoted placements | 0.3% per sale (more via Shop Campaigns, US/USD) | Probably not: saved catalog uses client ID + secret | Invite / waitlist | Not addressed | Yes (merchant video) | Hyperwallet; $25 minimum; country list not obtained |
| Shopify Collabs | Per sale, set by merchant | Yes (links) | 1K-follower public social account; US/CA/UK | Not addressed | Not provided | US/CA/UK creators only |
| Amazon Associates (links) | Per sale, 0–10% by category | Links yes; API no | 3 sales in first 180 days | API content must mainly promote Amazon | Images (API only) | Bank in US/UK/EUR area; else gift card or cheque |
| Amazon Creators API | Same | No (secret) | 10 sales in 30 days (conflicting) | Same rule | Images | Same |
| eBay Partner Network | Per sale, 1–6% of price | Links yes; Browse API needs OAuth (unverified) | 18+; API-built content needs approval | API content needs approval | Images | 11 payout currencies; no US-embargoed countries |
| Sell slots yourself | Flat fee you set | Yes (Stripe Payment Link) | None, but needs buyers | Your rules | Whatever the buyer supplies | Stripe: UAE yes; Saudi, Lebanon, Egypt, Jordan not listed |
| Native / video networks (Taboola, Outbrain, MGID) | Per click / per view | Script tag, yes | Traffic minimums (MGID 3,000 daily uniques) | Outbrain bars ad-revenue-only sites; MGID caps ads at 30% | Some | Not checked |
| AdSense / Google | Per click / per view | Script tag, yes | Site review | No: ads may not outnumber publisher content | n/a | Not checked |

## What "static page, no server" changes

- **No API where auth was found can be called safely from the page.** Each one uses a credential that must stay secret:
  - Amazon Creators API: Credential ID + Secret ([register](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/onboarding/register-for-creators-api)).
  - Awin: an OAuth token in the request header (search snippet: [Awin API authentication](https://help.awin.com/apidocs/api-authentication)).
  - Impact: Account SID + Auth Token over HTTP Basic (search snippet: [Impact authentication](https://integrations.impact.com/impact-brand/reference/authentication)).
  - CJ: a personal access token (secondary: [Apify CJ actor](https://apify.com/viralanalyzer/cj-affiliate-products)).
  - Shopify saved catalogs: client ID + secret ([Dev Dashboard catalogs](https://shopify.dev/docs/apps/build/dev-dashboard/catalogs)).
- **CORS was not confirmed for any of them.** It does not matter much, because the keys could not ship anyway.
- **Two routes need no server:**
  - **Hand-curated links.** Affiliate tracking links carry a publisher ID that anyone who clicks them can see, so they are not secrets (inference). The page can hold a static list of Feed Items, each with a Merchant image and tracking link.
  - **Link-wrapping script.** Skimlinks or Sovrn code on the page turns plain Merchant links into affiliate links (see section 1b).
  - **Build-time fetch.** A scheduled GitHub Actions job keeps the key in [repository secrets](https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions), downloads the feed and commits static JSON. The page never sees the key.
- **Caching rules limit the build-time route:**
  - Shopify Catalog: metadata and images may be cached for 24 hours, price and availability for 10 minutes, and commission values not at all. Building "a standing product database" needs consent ([About Catalogs](https://shopify.dev/docs/agents/catalog)).
  - Amazon: images may not be cached, image links may be stored for 24 hours, and prices must show a dated disclaimer ([Associates policies](https://affiliate-program.amazon.com/help/operating/policies)).
- **GitHub Pages limit.** Pages may not be used to run an online business or e-commerce site, or any site "primarily directed at" commercial transactions ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)). Ads are not mentioned. Whether a page made only of paid ads falls under this is **not confirmed**. Ask GitHub, or plan another host, before turning on money.

## 1. Affiliate and CPS programs

### Shopify Catalog promoted placements

ADR-0002 treats the Shopify Global Catalog as earning nothing (Not an Ad). Shopify now pays commission on part of it, as the brief says. Details:

- **Pay:** 0.3% (30 bps) base rate on attributed purchases of eligible products. Merchants can fund more through Shop Campaigns, but only for US/USD campaigns, and only when the buyer completes the purchase in Shop. Rates are "set for Developer Preview" and may change ([promoted placements](https://shopify.dev/docs/agents/catalog/promoted-placement.md)).
- **Access:** invite-led. You join a waitlist with your organisation ID and are onboarded in batches (same page).
- **Static page:** commission is earned only on requests that carry the `catalog_id` of a saved catalog with "Earn commission" turned on. Without it, results are organic only (same page). Saved catalogs are set up in the Dev Dashboard, and agents authenticate with a client ID and secret ([Dev Dashboard catalogs](https://shopify.dev/docs/apps/build/dev-dashboard/catalogs)). Whether a call with `catalog_id` works keyless, like today's prototype call, is **not confirmed**. Assume it needs a server or a build step. The older Global Catalog REST API stopped on 2 November 2026, and saved-catalog queries moved to the MCP endpoint (search snippet: [changelog](https://shopify.dev/changelog/posts/global-catalog-rest-api-stops-serving-traffic-on-november-2-2026)).
- **Links:** send buyers through the variant `url` or `checkout_url` exactly as given. Do not reroute, mask or change parameters. Attribution is last non-direct click with a 7-day window ([promoted placements](https://shopify.dev/docs/agents/catalog/promoted-placement.md)). The prototype already links to `variant.url`, which fits.
- **Disclosure:** label promoted items so they stand apart from organic ones, say you may earn a commission, do it before the buyer acts, and not only in a footer. Shopify leaves the wording to you (same page).
- **Feed fit:** not addressed. The usage terms frame the catalog as showing products to buyers "in your own agent or application" and ban redistribution ([About Catalogs](https://shopify.dev/docs/agents/catalog)). The README's open question "ask Shopify whether a swipe feed fits" still stands.
- **Video:** yes. This is the only checked source that ships Merchant video. The prototype already uses it.
- **Catalog video with another network's link:** our reading is no. The terms allow images only with the related listing and require attribution parameters to stay intact ([About Catalogs](https://shopify.dev/docs/agents/catalog)). Pairing a catalog video with an Awin or Skimlinks link swaps the listing's link (inference). Ask Shopify before trying it.
- **Payout:** to the Shopify Partner payout method via Hyperwallet ([promoted placements](https://shopify.dev/docs/agents/catalog/promoted-placement.md)). There is a $25 minimum and payouts are twice a month ([Partner getting paid](https://help.shopify.com/en/partners/partner-program/getting-paid)). The supported-country list was **not obtained**. Shopify says payout options depend on region (search snippet: [payout methods blog](https://www.shopify.com/partners/blog/payout-methods)).
- **Verdict:** the best match for the meme (real merchant videos, paid per sale), but it is gated and the rate is tiny.

### Shopify Collabs

- **Entry:** to use the Collabs Network, creators must have finished onboarding, have a public social media account with at least 1K followers, and live in the US, Canada or the UK ([changelog](https://changelog.shopify.com/posts/collabs-network-has-launched-to-collabs-creators)). No website route is mentioned.
- **Pay:** commission per sale through tracked links or discount codes. The rate is set by the merchant (search snippet: [Collabs creator payments](https://help.shopify.com/en/manual/promoting-marketing/collabs/creators/payments)).
- **Verdict:** blocked unless the owner has a qualifying social account and lives in one of the three countries.

### Amazon Associates and the Creators API

Changed since the earlier doc: PA-API 5 is deprecated and replaced by the Creators API (search snippet: [deprecation notice](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation); the intro page links to it). A secondary source dates the shutdown to 30 April 2026, with the endpoint retired 15 May 2026 (secondary: [dev.to](https://dev.to/th3nate/amazon-pa-api-v5-is-shutting-down-april-30-2026-here-is-what-changes-at-the-auth-layer-22ek)).

- **Pay:** per sale, from 0% to 10% by category. Many categories are 3–4%, and the fallback is 4% ([commission income statement](https://affiliate-program.amazon.com/help/node/topic/GRXPHT8U84RAYDXZ)).
- **Entry:** Amazon reviews an application only after "at least three" qualified sales in the first 180 days. Personal orders do not count ([application review](https://affiliate-program.amazon.com/help/node/topic/G8TW5AE9XL2VX9VM)).
- **API minimums (sources conflict):**
  - The intro page asks for 10 qualifying sales in the past 30 days ([Creators API intro](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction)).
  - The registration page asks only for final acceptance, with no number ([register](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/onboarding/register-for-creators-api)).
  - The rates page cuts access after 30 days with no sales. It starts new credentials at 1 request per second and 8,640 requests a day for 30 days, then scales limits with shipped revenue ([API rates](https://affiliate-program.amazon.com/creatorsapi/docs/en-us/concepts/api-rates)).
  - Treat 10 sales in 30 days as the working bar.
- **Feed fit:** API content may not be used on a site that does not have "the principal purpose" of advertising an Amazon site ([policies, IP licence §2(c)](https://affiliate-program.amazon.com/help/operating/policies)). A mixed-merchant feed built from API images likely breaks this.
  - Plain text links are not covered by that clause.
  - Amazon's own widgets and Native Shopping Ads were retired (secondary: [Advanced Ads blog](https://wpadvancedads.com/amazon-challenges-affiliates/); widget retirement noted in [Associates Widgets FAQ](https://affiliate-program.amazon.com/help/node/topic/GJV3KJAYNY5BQYPH), search snippet). So outside the API we found no licensed image source (inference).
- **Links:** no cloaking. Links must be used directly from the site, and redirecting links disqualify sales ([policies](https://affiliate-program.amazon.com/help/operating/policies)).
- **Disclosure:** the exact statement is required: "As an Amazon Associate I earn from qualifying purchases." ([Operating Agreement §5](https://affiliate-program.amazon.com/help/operating/agreement)).
- **Payout:**
  - Bank transfer only to accounts in the US, UK, or EUR countries for the US/UK/DE/FR/IT/ES/CA programmes. No Middle East country is on that list. Others get a gift card or cheque ([Fx4Cash FAQ](https://affiliate-program.amazon.com/help/node/topic/G8VUMS6GTBCR9RGV)).
  - Minimums are $10 for bank or gift card and $100 for a cheque (search snippet: [payment methods](https://affiliate-program.amazon.com/gp/associates/help/t3/a2)).
  - The Fx4Cash page also lists Egypt, the UAE and Saudi Arabia Associates programmes in its country selector. Their terms were **not checked**.
- **Verdict:** hand-placed text links are possible. A visual feed from Amazon is effectively blocked.

### Awin

- **Entry:**
  - The UK page asks for a £5 deposit, refunded at the first payout. Applications are checked by hand, usually within 24 hours. Every URL or social page you will use must be listed ([application process](https://www.awin.com/gb/compliance-and-regulations/application-process-and-joining-fee)).
  - Another Awin help article says the deposit is 1 EUR/GBP/USD (search snippet: [why the sign-up fee](https://success.awin.com/articles/en_US/Knowledge/Why-do-I-have-to-pay-the-sign-up-fee)). **Conflicting.**
  - The 18+ rule from the brief was **not found** on a page read today.
  - After network approval, each advertiser approves you separately.
- **Pay:** per sale, rate set per advertiser. No traffic minimum was found.
- **Feeds:** a Publisher Product API serves JSON Lines feeds per advertiser, with an OAuth token in the header. There are limits on concurrent and duplicate downloads (search snippet: [enhanced feed API](https://developer.awin.com/apidocs/retail-publisher-productapidocumentation-1)). The feed field list was not read, so "feeds have images, no video" is an inference from product feeds generally, not a checked fact.
- **Static page:** use hand-placed links, or download feeds at build time. Do not call the API from the page.
- **Payout:**
  - 10 currencies: USD, EUR, GBP, AUD, CAD, SEK, DKK, NOK, CHF, PLN (search snippet: [international payment FAQs](https://success.awin.com/articles/en_US/Knowledge/International-Payment-Method-FAQs)).
  - Other countries are paid through Payoneer, by local transfer or SWIFT. Check Payoneer's map for your country ([Payoneer FAQ](https://success.awin.com/articles/en_US/Knowledge/Payoneer-for-Awin-Publishers-FAQs)).
  - The minimum threshold is 20 GBP/EUR/USD (search snippet: [payment thresholds](https://success.awin.com/articles/en_US/Knowledge/What-are-the-payment-thresholds)).

### Impact.com

- **Feeds:** the partner API has Catalogs and Items endpoints (search snippet: [list catalogs](https://integrations.impact.com/impact-publisher/reference/list-catalogs)). Auth is Account SID + Auth Token (search snippet, see above). Image and video fields were **not confirmed**.
- **Entry:** traffic minimums and app or feed rules were **not found**.
- **Payout:** bank transfer (EFT) to a bank in a supported country, or PayPal once bank details are verified. The minimum auto-pay threshold is $10 ([withdraw to bank](https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/finance/payments-withdrawals-and-balance/withdraw-funds-to-your-bank-account)). The country list was **not obtained**. The page mentions Egypt in its field rules but does not confirm it is supported.

### CJ (Commission Junction)

- **Sources:** only secondary sources were found. Treat everything here as **unverified**.
- **Feeds:** a GraphQL product search at `ads.api.cj.com` with a personal access token from developers.cj.com (secondary: [Apify CJ actor](https://apify.com/viralanalyzer/cj-affiliate-products); [Airbyte docs](https://docs.airbyte.com/integrations/sources/commission-junction)). The official developer portal did not render for automated reading.
- **Payout:** direct deposit, cheque or Payoneer. The minimum is $50 for deposit or Payoneer and $100 for a cheque (secondary: [Namecheap quoting CJ](https://www.namecheap.com/support/knowledgebase/article.aspx/9994/55/payment-options-and-minimum-payout-limits-for-affiliates/); [Payoneer partner page](https://pages.payoneer.com/partner/cj-affiliate/)).

### Rakuten Advertising

- **Entry:** a legal entity or an individual aged 18+. The site must give "a user-requested benefit". You may not make your own tracking links without written authorisation ([Publisher Membership Agreement §1.1, §1.2, §2.3](https://rakutenadvertising.com/legal-notices/publisher-membership-agreement/)).
- **Payout:** the advertiser is responsible for paying you, in the advertiser's currency by default. Fees apply after 12 months of inactivity. The agreement gives no country rules and no minimum (same page).
- **Feeds:** a product search API uses a bearer token (secondary: [Meltano connector](https://discovery.meltano.com/connectors/tap-rakutenadvertising)). **Unverified.**

### eBay Partner Network (EPN)

- **Pay:** 1–6% of the item's sale price, by category and eBay site. 24-hour cookie, last click ([EPN step 1](https://partnernetwork.ebay.com/solutions/step-1-understanding-cookies-commissions-and-getting-paid)).
- **Approval:**
  - Methods that need advance approval include mobile apps, software and AI tools ([special business models](https://partnernetwork.ebay.com/sbm)). A website feed is not on the list, so the app rule from the brief does not obviously apply to the web page.
  - The Network Agreement restricts "Promotional Content created by a developer's program tool or API" and requires EPN approval for it ([Network Agreement](https://epnpartnernetwork.ebay.com/page/network-agreement)). So a feed built from the Browse API still needs sign-off.
- **Links:** to be paid, send buyers to the `itemAffiliateWebUrl` the Browse API returns (search snippet: [getItemByLegacyId](https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/getItemByLegacyId)). The Browse API's OAuth app token is **unverified** here.
- **Entry:** over 18. You may not be in a US-embargoed country or on the SDN list ([Network Agreement](https://epnpartnernetwork.ebay.com/page/network-agreement)).
- **Disclosure:** suggested wording is "As an eBay Partner Network Affiliate, I earn from qualifying purchases." (same page).
- **Payout:** monthly, with a $10 minimum. Currencies: USD, GBP, EUR, AUD, CAD, NOK, ILS, SEK, SGD, DKK, HKD (same page).

## 1b. Link wrappers and the earlier per-click networks, revisited for the web

### Skimlinks and Sovrn Commerce (link wrapping)

- **How it works on a static page:**
  - Skimlinks: adding the Skimlinks code to a page or footer loads its JavaScript. The script turns existing plain Merchant links into affiliate links automatically, unless you exclude them ([Skimlinks terms, cl. 2.1, 3.3, 4.1.1](https://skimlinks.com/terms-of-service/)).
  - Sovrn: you install Commerce by copying code from its Settings page onto the site ([getting started](https://knowledge.sovrn.com/kb/getting-started-with-sovrn-commerce)).
  - Neither page says the code contains a secret. Our reading is that it is a public site ID (inference). This is the only paid route found that runs entirely inside a static page.
- **Entry at zero traffic:**
  - Skimlinks lists no traffic minimum. It approves at its discretion, and only for the sites named in the application ([terms cl. 3.1–3.2](https://skimlinks.com/terms-of-service/)).
  - Sovrn lists no number either. It wants to see "a few clicks" routed through the code, then reviews the site within 5 business days ([getting started](https://knowledge.sovrn.com/kb/getting-started-with-sovrn-commerce)).
- **Pay:**
  - Skimlinks: whatever each Merchant pays (per sale, fixed, or per click). The minimum payout is $65 / £50 / €55, paid up to 92 days after month end ([terms cl. 6.2, 7.1–7.2](https://skimlinks.com/terms-of-service/)).
  - Sovrn: per sale (CPA) or a flat rate per click (CPC), depending on the Merchant ([getting started](https://knowledge.sovrn.com/kb/getting-started-with-sovrn-commerce)). It is one of the few per-click options that a page with no server can reach.
- **Countries:** Skimlinks names no country limits. It refers only to US and Israeli sanctions and export laws (terms cl. 2.1, 22.1). Sovrn's page does not address countries.
- **Catch 1: it earns only on Merchants in their network.** Most of today's catalog Merchants are small Shopify stores. Whether many of them are in these networks is **not confirmed**. A Feed Item is only an Ad if its link actually earns.
- **Catch 2: Shopify's link rules.** Wrapping a catalog `variant.url` reroutes the Merchant Handoff. Shopify's usage terms want attribution parameters left intact ([About Catalogs](https://shopify.dev/docs/agents/catalog)). Our reading is that wrapping catalog links is a risk, and that wrapping is safer on links you placed yourself (inference).

### Kelkoo and Connexity (per click): what changes on the web

The [earlier doc](ppc-shopping-networks.md) covers both. Its app-specific unknowns mostly fall away for a web page:
- Kelkoo's click links must open in a visible browser.
- Kelkoo's `originReferer` question was about apps.
- Connexity's app-store privacy policy rule no longer applies.

What stays:
- Both use a secret key (Kelkoo JWT, Connexity API key), so a build step or server is needed.
- Kelkoo says not to cache live-search click links. That clashes with a build-time JSON file, so Kelkoo realistically needs a small server.
- Kelkoo pays against monthly invoices.
- Neither covers any Middle East market.

Nothing was re-fetched for these two today.

## 2. Selling Sponsored slots yourself

- **Shopify's programme is the reverse direction.** Merchants fund extra commission through Shop Campaigns ([promoted placements](https://shopify.dev/docs/agents/catalog/promoted-placement.md)). Merchants cannot use it to buy a slot from Stafeed directly. Stafeed only earns the commission if it is admitted.
- **Selling directly works without a server.** A Stripe Payment Link is a Stripe-hosted page made without code. It can sell a one-time product and be shared as a URL ([Stripe Payment Links](https://docs.stripe.com/payment-links)). The Brand or Merchant sends a video and link, the owner adds it to the static list, and it becomes a Brand Ad labelled "AD · Sponsored".
- **Stripe country limits.** Of the 10 Middle East countries checked, Stripe lists only the UAE. It does not list Saudi Arabia, Lebanon, Egypt, Jordan, Bahrain, Qatar, Kuwait, Oman or Israel ([Stripe global](https://stripe.com/global)).
- **Self-serve marketplaces for small publishers:** nothing primary was found. BuySellAds's traffic bar is reported at around 100,000 page views (secondary: [Playwire](https://www.playwire.com/ad-tech-ecosystem/buysellads)). Other marketplaces were not checked.
- **Spec note.** `CLAUDE.md` says Stafeed never takes payment from buyers. Taking a fee from advertisers is a different flow, but it would be the first money Stafeed itself handles. Record it in an ADR before doing it.
- **Verdict:** technically the easiest paid path, but with no traffic there are no buyers.

## 3. Native and video ad networks as feed items

- **Google (AdSense, Ad Manager):** ruled out.
  - Google does not serve ads on screens without publisher content ([policy](https://support.google.com/publisherpolicies/answer/11112688)).
  - Separately, ads or paid promotion may not outnumber publisher content (search snippet: [more ads than publisher content](https://support.google.com/publisherpolicies/answer/11169917?hl=en)).
  - A page made only of ads fails both.
- **Outbrain:** no fixed traffic minimum; it works with publishers "of any scale" ([help](https://outbrain.com/help/?p=2442)). But it removes made-for-advertising sites "primarily designed to generate ad revenue with little to no original or meaningful content" ([publisher guidelines](https://www.outbrain.com/publishers/guidelines)). The meme page is exactly that, so it is likely refused.
- **MGID:**
  - It requires 3,000 stable unique daily visitors, at least 10 original articles of 500+ words, and ads capped at 30% of page content ([requirements](https://help.mgid.com/requirements-to-publishers)).
  - Blocked on traffic and on content.
- **Taboola:** no official minimum was found. Third-party figures are 500,000 to 1 million monthly page views (secondary: [Monetizepros](https://monetizepros.com/ad-network-reviews/taboola); [Playwire](https://playwire.com/ad-tech-ecosystem/taboola)). Treat it as blocked at zero traffic.
- **Vertical video networks:** none found that accept a tiny site and allow an ads-only page. **Not confirmed** that none exist.
- **Verdict:** every network with a published rule either needs traffic or forbids a page made only of ads.

## 4. Disclosure

- **Rule of thumb.** Label each Feed Item at the item, before the click. Use a word people understand ("Ad", "Paid link"). Say how you earn. Under the US and UK guidance, a site-wide footer alone is not enough. The EU primary text was not checked.
- **US (FTC).**
  - "Affiliate link" alone may not be understood.
  - "Paid link" next to the link is adequate.
  - Example wording: "I get commissions for purchases made through links in this post."
  - "#ad", "Ad:" and "ad" at the start are "probably all equal".
  - When something is clearly a paid ad, no extra disclosure is needed, but "clear to you" may not be clear to all.
  - Source: [FTC Endorsement Guides FAQ](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking).
- **UK (CAP Code / ASA).**
  - Marketing must be "obviously identifiable" (rule 2.1) ([CAP Code section 2](https://www.asa.org.uk/type/non_broadcast/code_section/02.html)).
  - The ASA suggests "Ad" or similar. It ruled that "affiliate" alone was not recognisable.
  - A vague "may earn a commission" footer is not enough.
  - Where every item is affiliate-linked, the site as a whole must make that clear, not only in About or FAQ pages. Where only some are, label those items.
  - Source: [ASA affiliate marketing advice](https://www.asa.org.uk/advice-online/affiliate-marketing.html).
- **EU.**
  - Annex I point 11a of the Unfair Commercial Practices Directive (added by the Omnibus Directive 2019/2161, applying from 28 May 2022) bans showing search results without clearly disclosing paid placement or paid ranking (search snippet: [Directive 2019/2161 art. 3](https://www.legislation.gov.uk/eudr/2019/2161/article/3/data.htm)).
  - Point 11a covers results returned for a consumer's search query. Whether a topic-picker feed counts is **unclear**.
  - The Commission's 2021 UCPD guidance treats undisclosed affiliate content as possibly misleading (secondary: [Wiggin](https://www.wiggin.co.uk/?p=18175)).
  - The e-Commerce Directive's "clearly identifiable" rule for commercial communications could not be fetched. **Unverified here.**
- **Programme-specific wording:**
  - Amazon requires its exact sentence.
  - eBay suggests its own sentence.
  - Shopify requires a "may earn a commission" notice and a label that sets promoted items apart.
- **The three labels in the brief:**
  - **"AD" alone:** acceptable as the label word under both the FTC and ASA guidance. On an Affiliate Ad it should come with a note on how we earn. The tone doc already has one: "**AD**" plus the note "Stafeed may earn a commission" (`docs/TONE_OF_VOICE.md`, fixed lines).
  - **"AFFILIATE" alone:** not enough. The ASA ruled "affiliate" not recognisable, and the FTC says "affiliate link" may not be understood. Use it only next to "AD", never instead of it.
  - **"UNPAID AD"** (today, prototype only): true only while an item earns nothing. If paid Feed Items are added, keep it only on items that earn nothing. The real app's equivalent is "NOT AN AD · Stafeed earns nothing on this one".
- **Suggested labels by type** (using the tone doc's fixed lines where they exist):
  - **Affiliate Ad:** "**AD**" plus the note "Stafeed may earn a commission". Add Amazon's exact sentence or eBay's sentence on items from those programmes.
  - **Sold slot (Sponsored Brand Ad):** "**AD** · Sponsored". It could also name who paid; that is our suggestion, not a rule.
  - **Shopify promoted item:** the same as an Affiliate Ad. It must look different from the UNPAID AD items next to it.
  - **Mixed feed:** label every Feed Item. Do not rely on the "It's all ads" headline, because the ASA wants item labels when only some items are paid.
- **Caveat:** this is a summary of guidance, not legal advice.

## 5. Payout country limits

The owner's country is unconfirmed. Rules as documented:

| Program | Documented rule | Restrictive? |
|---|---|---|
| Amazon (US and EU programmes) | Bank transfer only to accounts in the US, UK or EUR countries; otherwise gift card or cheque | Yes for the Middle East (gift card or cheque only). Local Amazon.ae / .sa / .eg programmes not checked |
| Awin | 10 currencies; everyone else through Payoneer | Depends on Payoneer coverage |
| eBay EPN | 11 currencies; nobody in a US-embargoed country | Yes for embargoed countries |
| Impact | Bank in a "supported country", or PayPal | List not obtained |
| CJ | Payoneer for non-US (secondary) | Depends on Payoneer |
| Rakuten | Advertiser's currency; no country rules in the agreement | Unclear |
| Shopify (promoted placements) | Hyperwallet; region-dependent | List not obtained |
| Shopify Collabs | Creators in the US, Canada or UK only | Yes |
| Stripe (selling slots) | UAE listed; Saudi Arabia, Lebanon, Egypt, Jordan, Gulf states other than the UAE, and Israel not listed | Yes, outside the UAE |

The earlier doc found no PPC network for the UAE or Lebanon, and that still holds. Lebanon is the worst case: of the checked payment routes, only Payoneer-based networks might pay out there, and that was **not confirmed**.

## Open questions

1. Shopify: does a `search_catalog` call with an earning `catalog_id` need a bearer token? Does a swipe feed fit the usage terms? Which countries does Hyperwallet pay?
2. GitHub: does a page made only of paid ads count as "primarily directed at commercial transactions"?
3. Awin: is the deposit £5 or 1 unit of currency, is 18+ required, and will advertisers approve a site with no traffic?
4. Owner: country of residence. It decides Stripe, Amazon bank transfer, Collabs and possibly Payoneer.
5. Owner: is taking advertiser money acceptable under the product rules? It needs an ADR.
6. Impact and CJ: current official API auth and payout country lists. Only secondary or snippet sources were found.
7. Skimlinks / Sovrn: how many current catalog Merchants are in their networks? Does wrapping a Shopify `variant.url` break Shopify's terms?

## Sources

All accessed 2026-11-26. "(search snippet)" and "(secondary)" are marked inline above.

Shopify
- https://shopify.dev/docs/agents/catalog/promoted-placement.md
- https://shopify.dev/docs/agents/catalog
- https://shopify.dev/docs/agents/catalog/global-catalog.md
- https://shopify.dev/docs/apps/build/dev-dashboard/catalogs
- https://shopify.dev/changelog/posts/global-catalog-rest-api-stops-serving-traffic-on-november-2-2026 (search snippet)
- https://help.shopify.com/en/partners/partner-program/getting-paid
- https://www.shopify.com/partners/blog/payout-methods (search snippet)
- https://changelog.shopify.com/posts/collabs-network-has-launched-to-collabs-creators
- https://help.shopify.com/en/manual/promoting-marketing/collabs/creators/payments (search snippet)

Amazon
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/onboarding/register-for-creators-api
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/concepts/api-rates
- https://affiliate-program.amazon.com/creatorsapi/docs/en-us/paapiv5-deprecation (search snippet)
- https://affiliate-program.amazon.com/help/operating/policies
- https://affiliate-program.amazon.com/help/operating/agreement
- https://affiliate-program.amazon.com/help/node/topic/GRXPHT8U84RAYDXZ
- https://affiliate-program.amazon.com/help/node/topic/G8TW5AE9XL2VX9VM
- https://affiliate-program.amazon.com/help/node/topic/G8VUMS6GTBCR9RGV
- https://affiliate-program.amazon.com/gp/associates/help/t3/a2 (search snippet)
- https://affiliate-program.amazon.com/help/node/topic/GJV3KJAYNY5BQYPH (search snippet)
- https://dev.to/th3nate/amazon-pa-api-v5-is-shutting-down-april-30-2026-here-is-what-changes-at-the-auth-layer-22ek (secondary)
- https://wpadvancedads.com/amazon-challenges-affiliates/ (secondary)

Awin
- https://www.awin.com/gb/compliance-and-regulations/application-process-and-joining-fee
- https://success.awin.com/articles/en_US/Knowledge/Why-do-I-have-to-pay-the-sign-up-fee (search snippet)
- https://developer.awin.com/apidocs/retail-publisher-productapidocumentation-1 (search snippet)
- https://help.awin.com/apidocs/api-authentication (search snippet)
- https://success.awin.com/articles/en_US/Knowledge/International-Payment-Method-FAQs (search snippet)
- https://success.awin.com/articles/en_US/Knowledge/What-are-the-payment-thresholds (search snippet)
- https://success.awin.com/articles/en_US/Knowledge/Payoneer-for-Awin-Publishers-FAQs

Link wrappers
- https://skimlinks.com/terms-of-service/
- https://knowledge.sovrn.com/kb/getting-started-with-sovrn-commerce

Impact, CJ, Rakuten, eBay
- https://integrations.impact.com/impact-publisher/reference/list-catalogs (search snippet)
- https://integrations.impact.com/impact-brand/reference/authentication (search snippet)
- https://help.impact.com/partner/what-would-you-like-to-learn-about/platform-features/finance/payments-withdrawals-and-balance/withdraw-funds-to-your-bank-account
- https://apify.com/viralanalyzer/cj-affiliate-products (secondary)
- https://docs.airbyte.com/integrations/sources/commission-junction (secondary)
- https://www.namecheap.com/support/knowledgebase/article.aspx/9994/55/payment-options-and-minimum-payout-limits-for-affiliates/ (secondary)
- https://pages.payoneer.com/partner/cj-affiliate/ (secondary)
- https://rakutenadvertising.com/legal-notices/publisher-membership-agreement/
- https://discovery.meltano.com/connectors/tap-rakutenadvertising (secondary)
- https://partnernetwork.ebay.com/solutions/step-1-understanding-cookies-commissions-and-getting-paid
- https://partnernetwork.ebay.com/sbm
- https://epnpartnernetwork.ebay.com/page/network-agreement
- https://developer.ebay.com/api-docs/buy/browse/resources/item/methods/getItemByLegacyId (search snippet)

Ad networks and direct sales
- https://support.google.com/publisherpolicies/answer/11112688
- https://support.google.com/publisherpolicies/answer/11169917?hl=en (search snippet)
- https://outbrain.com/help/?p=2442
- https://www.outbrain.com/publishers/guidelines
- https://help.mgid.com/requirements-to-publishers
- https://monetizepros.com/ad-network-reviews/taboola (secondary)
- https://playwire.com/ad-tech-ecosystem/taboola (secondary)
- https://www.playwire.com/ad-tech-ecosystem/buysellads (secondary)
- https://docs.stripe.com/payment-links
- https://stripe.com/global

Disclosure law and hosting
- https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking
- https://www.asa.org.uk/type/non_broadcast/code_section/02.html
- https://www.asa.org.uk/advice-online/affiliate-marketing.html
- https://www.legislation.gov.uk/eudr/2019/2161/article/3/data.htm (search snippet)
- https://www.wiggin.co.uk/?p=18175 (secondary)
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://docs.github.com/en/actions/security-guides/using-secrets-in-github-actions (not fetched; standard GitHub docs)
