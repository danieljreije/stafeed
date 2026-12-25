# Can Adfeed show ads from the official ad libraries?

Date: 2026-12-16. This is research, not legal advice.

**Short answer: no. I found no ad library whose terms let a public app re-show its ads.** Meta and TikTok limit the use in words. For LinkedIn, Snapchat, Microsoft, Pinterest and Google, only general terms were found, and they lean no. For the rest I could not find terms, and no terms is not a yes. Use the libraries to find brands, or link out to them.

| Source | Allowed to show it? (with how we know) | Needs server or secret key | Volume | Has video | Reaches Lebanon/UAE | Can earn |
|---|---|---|---|---|---|---|
| Meta Ad Library (site + API) | **Not allowed.** Downloaded ads are for analysis only; scraping banned (read) | Yes, token | Large. All ads that reached the EU; only political ads elsewhere in the API (read) | Only on a snapshot page (read) | API: political ads only (read). Website: not confirmed | No (inference) |
| TikTok Commercial Content Library + API | **Not allowed** for a feed. Use is limited to supervision and research (read) | Yes, approval + client secret (read) | Large, EU only (read) | Yes, video URLs (read) | No (read) | No (inference) |
| TikTok Creative Center Top Ads | **Not allowed.** Brands license TikTok, not us; no download (read) | No official API found | Not confirmed | Watch on the site only (read) | UAE yes, Lebanon no (secondary, undated list) | No (inference) |
| Google Ads Transparency Center + BigQuery | **Unclear, leaning no.** General Google terms need the owner's permission (read). The Center's own terms would not load. A link out is likely fine (inference) | BigQuery: Google account (secondary) | Very large. Data export covers EEA and Turkey (read, forum reply quoting Google) | Export gives a link, not the ad (secondary, 2024) | Website: both listed (secondary). Export: no | No (inference) |
| LinkedIn Ad Library + API | **Unclear, leaning no.** General API terms read; they do not name the Ad Library, whose own API terms I did not find | Yes, approval (snippet) | Ads since June 2023 (read) | Not confirmed | Not confirmed | No (inference) |
| Pinterest ads repository | **Not allowed** to collect by machine without permission (read). Re-showing: no right found | No API found (secondary) | EU ads, last 12 months (read) | Not confirmed | No (read) | No (inference) |
| Snapchat Ads Gallery + API | **Unclear, leaning no.** Two sets of Snap terms ban copying or publishing (read). That they cover this API is my inference | No token needed (read) | EU ads, last 12 months (read) | Not confirmed | No, 27 country codes only (read) | No (inference) |
| X ads repository | **Unclear.** Official pages blocked me (403) | Not confirmed | EU only (snippet) | Not confirmed. Gives a CSV file (snippet) | No (snippet) | No (inference) |
| Microsoft (Bing) Ad Library + API | **Unclear, leaning no.** Microsoft's Terms of Use ban it (read). That they cover calls without a token is my inference | No key; a token only raises limits (read) | EEA ads since June 2023 (read) | Has an asset link; video not confirmed (read) | No (read) | No (inference) |
| Amazon EU Ad Library | **Unclear.** No terms found | Not confirmed | EU store ads, past year (read) | Not confirmed | No (inference) | No (inference) |
| Apple ad repository | **Unclear.** No terms found | No key (secondary, 2024) | EU App Store ads only (read) | Sometimes (secondary, 2024) | No (read) | No (inference) |
| Booking.com repository | **Unclear.** No terms found | No key (secondary, 2024) | Small data set, travel only (inference) | Not confirmed | No (inference) | No (inference) |
| Zalando repository | **Unclear.** No terms found | No key (secondary, 2024) | Not confirmed | Images and text (secondary, 2024) | No (inference) | No (inference) |
| AliExpress repository | **Unclear.** No terms found | No API (secondary, 2024) | Not confirmed | Not confirmed | No (inference) | No (inference) |
| Temu repository | **Unclear.** Must have one (snippet); I found no link | Not confirmed | Not confirmed | Not confirmed | No (inference) | No (inference) |
| Reddit | **Nothing to use.** Only a political-ads subreddit (snippet) | - | Very small | Not confirmed | Not confirmed | No (inference) |
| EU-level collection | **Nothing to use.** Only a political-ads pilot (read) | Not confirmed | Pilot, voluntary | Not confirmed | No (inference) | No (inference) |

**How to read the tags.** "read" = I opened the official page. "snippet" = a search summary only. "secondary" = someone else's page or report. "inference" = my own reasoning. My page reader is a tool that summarises, so check a quote on the live page before you rely on it in a dispute.

"Can earn" is my reasoning for every row: I saw no payment or tracked link in any library.

## Best usable route

1. **Use the libraries by hand to find brands with good ads.** Looking is fine.
2. **Best route: show the brand's own public video with the official player**, not the library copy. This route is outside the ad libraries.
   - TikTok's Embed Player is a plain iframe with the post ID. The page shows no key. TikTok may limit heavy use per website (read: [Embed Player](https://developers.tiktok.com/doc/embed-player)). The page does not say in words who may embed.
   - YouTube allows its player in other apps, with rules. You may not charge for viewing, block its ads, or play in the background. You may not sell ads on a page that has only YouTube content (read: [developer policies](https://developers.google.com/youtube/terms/developer-policies)).
   - **Risk:** TikTok's developer terms ban using its services to "compete with or replicate" TikTok (read: [terms](https://www.tiktok.com/legal/page/global/tik-tok-developer-terms-of-service/en), III.3(p)). A swipe feed full of TikTok videos is close to that. I could not confirm if those terms cover the Embed Player. So mix sources, and do not build the feed on TikTok alone.
   - These are brand posts. They are not always paid ads, so label them honestly.
   - Someone must find the post links by hand. I did not find an official bulk source.
3. **Safest of all: ask the brand.** Let brands send in their own ads with a written yes. That also covers music and actors if the form asks for it (inference).

**Official embeds of library ads:** I found none for any library. I only looked on the pages linked here.

## Notes per source

### Meta Ad Library
- The API returns all ad types only if the ad reached the EU. Other ads return only if they are political (read: [ads_archive](https://developers.facebook.com/docs/graph-api/reference/ads_archive/)).
- It gives text and a snapshot link. It has no image or video field (read: [archived-ad](https://developers.facebook.com/docs/graph-api/reference/archived-ad/)).
- Decisive phrase on downloaded ads: "it must be for analysis" (read, same page).
- Scraping needs Meta's prior permission (read: [automated data collection](https://developers.facebook.com/documentation/development/terms-and-policies/automated-data-collection)). The Platform Terms also ban selling or licensing the data (read: [terms](https://developers.facebook.com/terms)).
- It needs a Facebook account and a developer account. Political ads also need an ID check (secondary: Mozilla, 2024). The official API start page blocked me (403).
- Embed: none found. A link out to the library page looks fine (inference). I could not confirm if the snapshot link carries your private token, so do not publish snapshot links.

### TikTok
**Commercial Content Library and API**
- Open to the public and researchers, from any country, after approval. It holds EU data only (read: [product page](https://developers.tiktok.com/products/commercial-content-api)).
- It returns video and image URLs (read: [query ads](https://developers.tiktok.com/doc/commercial-content-api-query-ads)). The sample image URL has an expiry time in it, so links may die.
- The terms let you and your users use this data for "CCL Purposes". These are defined as "to facilitate supervision and research into emerging risks" (read: [developer terms](https://www.tiktok.com/legal/page/global/tik-tok-developer-terms-of-service/en), I.3 and II.5). A fun ad feed is not that (inference).
- The normal ban on commercial use is lifted only for those purposes (read, same page).

**Creative Center Top Ads**
- Brands give permission to TikTok to show the ad. The help page gives no right to others. It says ads "will not be available for download" (read: [asset authorization](https://ads.tiktok.com/help/article/asset-authorization-top-ads)).
- A reseller's country list has the UAE but not Lebanon (secondary: [SearchApi](https://www.searchapi.io/docs/parameters/tiktok-creative-center/country)).

### Google Ads Transparency Center
- Google offers API access for ads served in the EEA. Use is under the Center's own terms (read: [help page](https://support.google.com/adspolicy/answer/13733850)).
- **Those terms would not load for me.** The [terms page](https://adstransparency.google.com/terms) needs a real browser. Please open it and read it.
- Google's general terms on other people's content: "You may not use this content without that person or organization's permission" (read: [Google terms](https://policies.google.com/terms)). They add: unless the law allows it.
- The BigQuery data gives a link to the Center, not the ad (secondary: Mozilla, 2024). It covers the EEA or Turkey (read: [Google forum](https://discuss.google.dev/t/querying-public-google-ads-transparency-center-table-doesnt-show-all-the-needed-data/177804)).
- The website lists Lebanon and the UAE as regions (secondary: [SerpApi](https://serpapi.com/google-ads-transparency-center-regions)).

### LinkedIn Ad Library
- Public database. Ads since June 2023, kept one year after last view (read: [help page](https://www.linkedin.com/help/linkedin/answer/a1517918)). The page links to an Ad Library API but does not describe it.
- The general API terms ban showing content gained by "scraping, crawling, spidering". They do allow showing content inside your own app, but shut out use for advertising (read: [API terms](https://www.linkedin.com/legal/l/api-terms-of-use), 1.4, 2.4 and 3.1). They do not name the Ad Library.

### Pinterest
- Ads shown to EU users in the last 12 months (read: [help page](https://help.pinterest.com/en/article/view-the-ads-repository)). No working API was found in 2024 (secondary: Mozilla).
- The terms ban collecting content by "automated means (without our express prior permission)" (read: [terms](https://policy.pinterest.com/en/terms-of-service)).

### Snapchat
- The API is open to third parties with no token (read: [API docs](https://developers.snap.com/api/marketing-api/Ads-Gallery-Api/using-the-api)). This is the easiest one to call. But open to call is not a right to re-show.
- The API pages give no terms. Snap's general terms ban users to "copy, modify, archive, download, upload, disclose, distribute" content. There is an exception for some EU researchers (read: [terms](https://www.snap.com/terms), section 8). Snap's business terms also ban publishing data you get from its business services (read: [business terms](https://www.snap.com/terms/business-services)). Neither names the Gallery API. Ask Snap in writing if you want to use it.

### X
- Site: ads.twitter.com/ads-repository. Both official help pages returned 403. A search summary says it has a site and an API and gives a CSV file. A consumer group found the search works only now and then (secondary: vzbv, 2026).

### Microsoft (Bing)
- Public API, no sign-up, EEA ads only. It returns title, text, links and an asset link (read: [API docs](https://learn.microsoft.com/en-us/advertising/guides/ad-library-api)).
- The sign-up steps for a token point to Microsoft's Terms of Use as the developer terms. Those say services are "for your personal and non-commercial use" unless stated otherwise. They also ban copying, showing and publishing (read: [terms](https://www.microsoft.com/en-us/legal/terms-of-use)). That these bind calls made without a token is my inference.

### Amazon, Apple, Booking.com, Zalando, AliExpress, Temu
- **Amazon:** library at [amazon.de/adlibrary](https://www.amazon.de/adlibrary), EU store, past year (read: [DSA page](https://trustworthyshopping.aboutamazon.com/digital-services-act-dsa-amazon-eu-store-transparency-report)). Mozilla reported an API in 2024 (secondary). Amazon's normal Ads API is closed to big shopping and price-comparison businesses (snippet). I could not confirm if that rule covers the Ad Library.
- **Apple:** [adrepository.apple.com](https://adrepository.apple.com/), App Store ads in the EU (read: [DSA page](https://www.apple.com/legal/dsa/en)). The API was open with no sign-up (secondary: Mozilla, 2024).
- **Booking.com:** has a repository (read: [DSA page](https://www.booking.com/content/dsa.html)). Its API was open but has no media listed (secondary: Mozilla, 2024).
- **Zalando:** [site](https://www.zalando.de/ads-repository/). Open API with no formal docs (secondary: Mozilla, 2024).
- **AliExpress:** the [site](https://www.aliexpress.com/p/transparencycenter/adRepository.html) was open without barriers in June 2026 (secondary: vzbv). It had no API in 2024 (secondary: Mozilla).
- **Temu:** the EU says it must publish one (snippet). I found no link.
- For all six I found no text that allows or bans reuse. Treat that as "no" until they say yes.

### Reddit
- Only r/RedditPoliticalAds, started in 2020 (snippet). Sources disagree on whether it is still active.

### EU level
- I found no EU site or open data set that joins the ad libraries together. This rests on two searches, so one may exist. The closest was a proposed shared data format from CheckFirst (snippet).
- The EU opened a pilot repository on 12 October 2026, for political ads only (read: [Commission](https://commission.europa.eu/news-and-media/news/commission-launches-repository-transparency-information-online-political-ads-2026-10-12_en)).
- The DSA Transparency Database is a different thing. It holds content-removal decisions, not ads (snippet).

## Paid ad-spy tools

They do not solve the rights problem. SearchApi says you may use protected content only with a licence or where the law allows it, and its legal guarantee leaves out your reuse of the data (read: [terms](https://www.searchapi.io/legal/terms)). Apify's standard contract makes you responsible for other people's rights in the output (read: [contract](https://docs.apify.com/legal/standard-actor-contract)). I could not find Foreplay's main terms. I did not check MagicBrief, BigSpy, PiPiAds or AdSpy. A tool cannot give you rights it does not hold (inference).

## Who owns an ad?

- Usually the company, if its own staff made the ad. If an agency or freelancer made it, they usually own it unless a contract says otherwise (read: [WIPO](https://www.wipo.int/en/web/wipo-magazine/articles/ip-and-business-ip-in-advertising-34718)). So even the brand may not hold every right. Music and actors can be separate (inference).
- DSA Article 39 makes very large platforms publish a searchable ad repository with an API. It says nothing about a right to reuse the ads (secondary: [copy of Article 39](https://www.eu-digital-services-act.com/Digital_Services_Act_Article_39.html); the official EUR-Lex page came back empty three times).
- Lebanon has a copyright law, No. 75 of 1999. The [WIPO page](https://www.wipo.int/wipolex/en/text/128484) showed me only the title, so I did not check its exceptions.

## Not confirmed

- The Google Ads Transparency Center's own terms.
- X's terms, and any terms for Amazon, Apple, Booking.com, Zalando, AliExpress and Temu.
- LinkedIn's Ad Library API terms, and any Snapchat Gallery-only terms.
- Whether Meta's website shows normal ads for Lebanon and the UAE.
- Real ad counts. No page I read gives them.

## Secondary reports used

- Mozilla and CheckFirst, "Full Disclosure", 2024 (old, APIs may have changed): [PDF](https://assets.mofoprod.net/network/documents/Full_Disclosure_Stress_Testing_Tech_Platforms_Ad_Repositories_3FepU2u.pdf)
- vzbv, ad repository review, November 2026, in German: [PDF](https://www.vzbv.de/sites/default/files/2026-11/26-11-03_Untersuchungsbericht_Art39_DSA_Werbearchive.pdf)
