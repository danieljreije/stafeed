# Real video ads: official embeds and old-ad archives

Checked 2026-12-16. Not legal advice.

| Source | Allowed to show it? (with how we know) | Needs server or secret key | Volume | Has video | Reaches Lebanon/UAE | Can earn |
|---|---|---|---|---|---|---|
| YouTube embeds | Yes, with strict layout rules (read). A feed of only YouTube videos is risky (read rule, inference) | Player: no key. Data API: free key, keep it on a server or build job | Very large. About 5,000 channels a day on the free quota | Yes | Yes in Lebanon (3.82m ad reach, our own market note). UAE not checked. Each video can block countries | Not from the video. Ads elsewhere only if our other content justifies them (read) |
| TikTok embed player | Works with no key, but commercial use needs permission (read) | None mentioned | Very large, no official way found to list brand ads | Yes | Lebanon yes (our market note). UAE not checked | No, unless TikTok agrees (read) |
| Instagram / Facebook embeds | Yes for plain display of public posts (read). Rights in the post are still the poster's (secondary) | No token since 15 June 2026 (read), but another Meta page still says app review (read) | Very large, but no search: we must have each link | Yes. No Instagram autoplay setting found | Lebanon yes (our market note). UAE not checked | Unclear. No clear yes found |
| X embeds | Yes through the official embed (read). Not to build a substitute for X (read) | Embed: no. API: paid plans | Large, finding ads needs the API | Yes | Not checked | Unclear. Ads on our site make it "commercial use" (read) |
| Snapchat embeds | Weak. Personal licence, and no competing with Snapchat (read) | No key mentioned | Unknown | Yes | Not checked | No clear right (read) |
| Pinterest widgets | Pin embeds exist (snippet). No covering, storing or copying the Pinterest look (read) | Widget: a script. API: needs an app | Large | Not confirmed for video Pins | Not checked | Unclear |
| Vimeo embeds | Yes, the terms let you embed the player (read). The owner can switch embedding off | Player: no. API: key | Small for brand ads (inference) | Yes | Not checked | No ads before, during or after the video (read) |
| Dailymotion embeds | Not for commercial use without written approval (read) | Seems to need an account for a player ID (inference) | Small for brand ads (inference) | Yes | Not checked | No, not without approval (read) |
| Prelinger Archives (on archive.org) | Best old-ad source. Reuse is openly encouraged (read). No guarantee on rights (read) | No | 10,589 items. 102 tagged as ads or commercials, 97 of those marked public domain (read, API) | Yes | No country block known. Local law not confirmed | Yes by its own page (read), after checking each film |
| archive.org "Classic TV Commercials" | Not as a whole. Users upload these (read) | No | 8,452 items, 422 marked public domain by the uploader (read, API) | Yes | Same | Only for ads we prove are free |
| Duke AdViews | No. Research and private study; copyright not with Duke (snippet) | No | 8,788 on archive.org (read, API) | Yes | Same | No |
| Duke Ad*Access | No. Ask the copyright holder first (snippet) | No | Not confirmed | No, print ads | Same | No |
| Library of Congress, Coca-Cola ads | No. Shown by permission for study (snippet of old copies; live page blocked) | No | Over 20,000 donated; only a sample was online (snippet) | Yes | Same | No |
| Wikimedia Commons | Yes, file by file, following each licence (read) | No | About 59 TV-ad videos, 25 tagged US public domain (read, API). Posters: up to 70,601, loose count | A few | Not blocked as far as I know. Local law not confirmed | Yes if that file's licence allows it. Trademarks still apply (read) |
| Europeana | Yes for items marked "open" (snippet) | Free key (read) | Ads not counted | Some | Not checked | Yes for "open" items (inference) |
| British Pathé | Only with a paid licence (snippet; its terms page blocked us) | n/a | 85,000 films on YouTube (snippet), ads not counted | Yes | Not checked | Only with a licence |
| Ads of the World / Clio | No. No commercial use or public display (read) | No API mentioned | Not checked | Yes | Not checked | No |
| AdForum | No right found. Shown for information and research (snippet) | Has APIs; terms not read | 250,000+ works (snippet) | Yes | Not checked | Ask them |
| iSpot | No. Internal research only, no redistribution, no use outside the US (read) | Paid account | Not checked | Yes | No | No |
| Culture Pub | Not confirmed | Not confirmed | Not checked | Yes | Not checked | Ask them |
| Adland | Not confirmed. An old post says its Super Bowl ads can be embedded (snippet) | Not confirmed | 60,000 ads (snippet) | Yes | Not checked | Ask them |

How we know each thing:
- **read** = I opened the official page through a fetch tool. The tool sums pages up, so some lines here are its wording. Only text in quote marks is the page's own.
- **snippet** = seen in search results only.
- **secondary** = another site says so.
- **inference** = my own conclusion.

## Verdict

- **Best for modern video ads: YouTube embeds of hand-picked brand channels.** Of the terms read here, YouTube's are the only ones that clearly allow an app that carries ads. TikTok, Snapchat and Dailymotion all limit commercial or competing use.
- **Best for old ads: Prelinger Archives**, with Wikimedia Commons second. Both give real files, so there are no player rules.
- The old note "YouTube embeds don't fit (no overlays)" is **half right**. We cannot put anything on the video. We can put our label and button beside it.
- Old ads start as a small pile. My narrow tag searches found about 120 video items (97 Prelinger, 25 Commons) before any checking. That is a floor, not the full size.

## Part A. Official embeds

### YouTube

**Is it allowed?**
- YouTube's developer rules cover every embed, even without an API key: they "apply to all access and use of the YouTube embedded player" — [YouTube Help](https://support.google.com/youtube/answer/171780?hl=en), read.
- Allowed: "Developing ad-enabled API Clients, such as an ad-enabled blog or website" — [Developer Policies III.G.2.c](https://developers.google.com/youtube/terms/developer-policies), read.
- **The main risk** is rule III.I.1: apps "must not mimic or replicate YouTube's core user experiences" unless they add significant value of their own. A swipe feed of only YouTube videos looks a lot like Shorts (inference). — same page, read.
- The main YouTube terms also allow showing videos through the embed player. I got that page in Arabic, so this is my translation — [YouTube Terms](https://www.youtube.com/static?template=terms), read.
- The same terms also pull the other way. They say viewing is for personal, non-commercial use. They ban selling ads in or through the service or its videos. The developer rules above are what give an ad-carrying app its specific yes, so follow them closely.

**Hard limits** (read; [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality) unless another link is given)
- Player at least 200 x 200 px. For 16:9, 480 x 270 is recommended. Controls must fit.
- Nothing on top: no "overlays, frames, or other visual elements in front of any part" of the player. The [policy guide](https://developers.google.com/youtube/terms/developer-policies-guide) accepts overlays for consent or playback controls if they do not clash with the player. A shop button is neither.
- Do not use touches on the player to trigger our own actions.
- Autoplay only when more than half the player is visible. Only one autoplaying player per page or screen.
- I found no YouTube rule that says autoplay must be muted. Browsers can block autoplay, and the player has an event for that ([IFrame API](https://developers.google.com/youtube/iframe_api_reference), read). So start muted (inference).
- The site must send a Referer header. Without it the viewer sees error 153.
- Autoplayed embeds do not add to the video's view count ([Help](https://support.google.com/youtube/answer/171780?hl=en)).
- YouTube may show its own ads in the embed. Only YouTube and the video owner earn from them ([Help](https://support.google.com/youtube/answer/132596?hl=en)).
- We may not sell ads on or in the player without written approval. We may not sell ads on a page or screen with YouTube data unless our other content has enough value alone (Developer Policies III.G.1.c and d).
- No downloading or keeping copies of videos (III.E.1). Stored API data such as titles must be deleted or refreshed within 30 days (III.E.4).
- We must link YouTube's Terms, show a privacy policy that names YouTube API Services, and link Google's privacy policy (III.A).
- Age-restricted videos mostly will not play on other sites ([Help](https://support.google.com/youtube/answer/171780?hl=en)).

**Finding ads**
- Search changed on 1 June 2026. `search.list` now has its own bucket: 100 calls a day. Everything else shares 10,000 units a day — [quota page](https://developers.google.com/youtube/v3/determine_quota_cost) and [revision history](https://developers.google.com/youtube/v3/revision_history), read.
- `playlistItems.list` and `videos.list` cost 1 unit each, up to 50 videos per call — [quota](https://developers.google.com/youtube/v3/determine_quota_cost), [playlistItems](https://developers.google.com/youtube/v3/docs/playlistItems/list), [videos](https://developers.google.com/youtube/v3/docs/videos/list), read.
- Every channel has an "uploads" playlist. Listing it is the cheap way to follow a brand. Finding its ID is a one-time lookup (`channels.list`, 1 unit per call).
- `regionCode` in search means videos as seen from that country, not ads made for it — [search.list](https://developers.google.com/youtube/v3/docs/search/list), read.
- `videos.list` tells us which countries a video is blocked in, and whether it can be embedded — [video fields](https://developers.google.com/youtube/v3/docs/videos), read.
- For Lebanon and the UAE, the better filter is a hand-made list of local brand channels (inference).
- YouTube can also push new uploads to a server we run. The page mentions no quota cost — [push notifications](https://developers.google.com/youtube/v3/guides/push_notifications), read.
- More quota needs a compliance audit. Using several projects to get more is banned — [audits](https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits), [guide](https://developers.google.com/youtube/terms/developer-policies-guide), read.
- No API field I saw says "this is an ad". Ads a brand keeps unlisted will not show in its uploads (inference).

**Worked estimate on the free quota**

| Step | Cost |
|---|---|
| Newest 50 uploads of one channel | 1 unit |
| Check those 50 videos (can embed? blocked where? length?) | 1 unit |
| Total per channel | 2 units |
| **10,000 units / 2** | **5,000 channels a day** |

- Thrifty way: check only new videos and pool them. At 3 new videos per channel that is about 1.06 units, so about 9,400 channels a day.
- 200 brands would use 400 units, or 4% of the quota.
- The 30-day refresh is cheap: 100,000 stored videos need 2,000 units a month.

**Public "top ads" lists**
- Google posts ad leaderboards as articles, not as a data feed. Example: [Germany 2025](https://business.google.com/de/think/future-of-marketing/youtube-ads-leaderboard-2025/) names three winners and mentions a monthly list (read).
- A UK Christmas 2025 list and a Super Bowl 2026 list exist (snippet).
- The newest Middle East list I found is from [2023](https://blog.google/intl/en-mena/product-updates/connect-communicate/youtube-ads-leaderboard/) (snippet).
- [youtube.com/trends/ads-leaderboard](https://www.youtube.com/trends/ads-leaderboard) showed no list to my tool.

### TikTok
- Player address: `www.tiktok.com/player/v1/{id}`. It has autoplay, loop, mute and hide-controls options. No key or review is mentioned. Busy sites may be limited for a while — [Embed Player](https://developers.tiktok.com/doc/embed-player), read.
- The older oEmbed method "will be deprecated soon" — [Embed Videos](https://developers.tiktok.com/doc/embed-videos), read.
- The user terms ban using TikTok content for commercial purposes without permission, and ban scraping — [Terms](https://www.tiktok.com/legal/page/row/terms-of-service/en), published 15 Dec 2026, in force 14 Jan 2027, read.
- The developer terms ban commercial use without consent, and use "to compete with or replicate any TikTok Services" — [Developer Terms](https://www.tiktok.com/legal/page/global/tik-tok-developer-terms-of-service/en), read. They do not name embeds, so it is unclear how far they reach the player.
- Verdict: easy to build, but ask TikTok in writing before the app earns.

### Instagram and Facebook
- Since 15 June 2026: "the Meta oEmbed APIs can be called without an access token" — [Meta blog](https://developers.facebook.com/blog/post/2026/06/15/tokenless-access-to-meta-oembed-apis/), read.
- Conflict: the [feature page](https://developers.facebook.com/docs/features-reference/meta-oembed-read) still asks for app review and business verification (read). They may not really clash: the blog says the reviewed route stays for higher limits, and the Instagram oEmbed page names no token (inference). Test it first.
- Instagram embeds are "only meant to be used for embedding Instagram content in websites and apps". We may not store or analyse the data. Limit: 1,000 requests an hour. Private and age-restricted accounts do not work, and accounts can turn embeds off — [Instagram oEmbed](https://developers.facebook.com/docs/instagram-platform/oembed), read.
- Facebook video: at least 220 px wide. Autoplay is muted and does nothing on phones — [video player](https://developers.facebook.com/docs/plugins/embedded-video-player), read. That hurts a swipe feed.
- In 2020 Instagram said an embed does not give a copyright licence — [Engadget](https://www.engadget.com/instagram-embed-feature-statement-202123688.html), secondary.
- US courts disagree on embeds — [DWT](https://www.dwt.com/insights/2023/08/server-test-instagram-case-ninth-circuit), secondary. This point touches every platform here.

### X, Snapchat, Pinterest, Vimeo, Dailymotion
- **X:** recommends its own embeds — [display rules](https://docs.x.com/developer-terms/display-requirements), read. We must tell users about X's data collection and get consent where the law asks — [policy](https://docs.x.com/developer-terms/policy), read. We may not use X content to "create a substitute or similar service" — [agreement](https://docs.x.com/developer-terms/agreement), read. The same page has an iframe rule that my tool cut short. Read it in full before using X.
- **Snapchat:** Do not use embeds "to replicate or compete with the Snapchat application." Public content may not go in an ad product either — [terms](https://snap.com/policies/pcd), read. The sample embed is 416 px wide, 326 px at least — [docs](https://developers.snap.com/api/snapchat-for-web/social-plugins/embedding-web-content), read.
- **Pinterest:** no covering Pins, no storing data, link back, do not copy the Pinterest look — [guidelines](https://policy.pinterest.com/en/developer-guidelines), read. [Widgets](https://developers.pinterest.com/docs/web-features/widgets/) exist (snippet).
- **Vimeo:** you may "Embed our embeddable video player on third-party websites" — [terms](https://vimeo.com/terms), read. Do not cover or change the player, and no ads around playback inside it — [developer addendum](https://vimeo.com/legal/service-terms/api), read.
- **Dailymotion:** bans "any commercial use unless You obtain Dailymotion's prior written approval" — [terms](https://legal.dailymotion.com/en/terms-of-use/), read.

### A layout that obeys the YouTube rules

```
+--------------------------+
| "Ad by Brand"  (strip)   |  our label, outside the player
+--------------------------+
|                          |
|      YouTube player      |  nothing on top, YouTube logo visible
|                          |
+--------------------------+
| Visit brand   Next  (strip) |  our buttons, outside the player
+--------------------------+
```

- On a 390 x 844 px screen, a full-width 9:16 player is 390 x 693. That leaves 151 px for the two strips. On shorter screens, shrink the player, not the rules.
- A 16:9 ad is 390 x 219 at full width. That passes the 200 px minimum but is under the recommended size. On phones narrower than about 356 px it drops below 200 px, so keep the player box at least 200 px tall.
- Play one video at a time. Start it muted when over half is visible. Stop the one before it.
- No clear layer over the video to catch swipes. Swipes that start on the video go to YouTube's player. Let people swipe on the strips and add a Next button. Test on a real phone (inference).
- Mix YouTube slides with other sources. Add our own value, such as brand facts, country and taste filters. This lowers the "copy of YouTube" risk but does not remove it (inference).
- Keep paid ads and commission links off YouTube slides (inference, the safe reading).
- Our live site blocks this today. The security header in `prototype/web-ad-feed/site/_headers` allows no outside iframes, and video only from Shopify. It must allow YouTube's frame, its player script and its thumbnails. Old ads on other hosting need their own entry too. The Referrer-Policy there already sends what YouTube needs.

## Part B. Old ads

### "On archive.org" does not mean free to use
- The Archive does "not make guarantees as to the copyright status of items" — [rights help](https://help.archive.org/help/rights/), read.
- Licence tags come from the uploader. Two examples from the TV commercials collection: a reel of 2004 Japanese TV ads tagged Creative Commons, and a 1988 commercial break tagged public domain. An uploader normally cannot free a brand's ad (inference).
- Its terms are reported to allow access for "scholarship and research purposes only" ([forum thread](http://archive.org/post/1101677/terms-of-use-scholarship-and-research-purposes-only), snippet). The terms page would not load for me.

### Prelinger Archives
- "You are warmly encouraged to download, use and reproduce these films", whole or in part. You may sell works you make from them. Credit is welcome, not required. This follows the licence shown on each film's page, so use the 97 tagged films and skip the 5 with no tag — [Prelinger help](https://help.archive.org/help/prelinger-archive/), read.
- The film descriptions are copyrighted. Write our own text (read).
- Getty sells written licences and better copies (read).
- Many items are sponsored films of several minutes, not 30-second spots. They need trimming (inference).
- Search is open and needs no key: `archive.org/advancedsearch.php`. The embed player and lasting file links are described in [video help](https://archive.org/help/video.php), read.
- Better plan: copy the checked films to our own hosting, so the feed does not lean on the Archive's servers (inference).

### Wikimedia Commons
- Files may be reused under each file's licence. Direct linking is possible "but is not recommended" — [reuse page](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia), read. So copy files to our own hosting.
- Good example: a 59-second [Kool-Aid ad from 1954](https://commons.wikimedia.org/wiki/File:1954_Kool-Aid_Commercial._Debut_of_Pitcher_Man.webm), tagged US public domain with a trademark warning (read).
- Weak point: that [tag](https://commons.wikimedia.org/wiki/Template:PD-US-no_notice_advertisement) is written for ads printed in magazines. Using it for TV ads is less certain (inference).
- The poster count of 70,601 includes war posters and other non-brand posters. Treat it as a ceiling.

### Others
- **Duke AdViews:** item pages say research, scholarship and private study only, with copyright not passed to Duke — [AdViews](https://repository.duke.edu/dc/adviews?view=list), snippet. Duke's site blocked my tool.
- **Duke Ad*Access:** reproductions need permission from the copyright holder — [About](https://repository.duke.edu/dc/adaccess/about), snippet.
- **Library of Congress, Coca-Cola:** shown with Coca-Cola's permission for private study and research — [old copy](https://webarchive.library.unt.edu/eot2008/20090114020422/http:/memory.loc.gov/ammem/ccmphtml/colares.html), snippet. [Donation news](https://www.loc.gov/item/prn-00-184/the-coca-cola-company-donates-50-years-of-television-commercials-reflecting-world-culture-to-the-library-of-congress/2000-11-29), snippet.
- **Europeana:** needs a free key — [API page](https://api.europeana.eu/), read. `reusability=open` returns public domain, CC0, CC BY and CC BY-SA items — [docs](https://europeana.atlassian.net/wiki/spaces/EF/pages/2385739812/Search+API+Documentation), snippet.
- **British Pathé:** paid licences — [directory entry](https://museumsandheritage.com/advisor/directory/british-pathe-ltd), snippet. Its YouTube videos would fall under the YouTube rules above.

### US public-domain cutoff
From [Cornell's chart](https://guides.library.cornell.edu/copyright/publicdomain), dated 1 Jan 2026, read:
- Published before 1931: free in the US now.
- Published in 1931: free from 1 Jan 2027 — [Public Domain Review](https://publicdomainreview.org/features/entering-the-public-domain/2027/), snippet.
- 1931 to 1977 with no copyright notice: free.
- 1931 to 1963 with a notice but never renewed: free.
- 1978 to 1 March 1989 with no notice: free only if not registered within 5 years.
- 1964 to 1977 with a notice: protected for 95 years. Many classic TV ads sit here.
- Anything else: treat as protected until checked.

These are US rules. A Commons summary gives Lebanon 50 years from publication for films and video ([copy](https://blogs.ashmolean.org/commons.wikimedia.org/wiki/Commons_Copyright_rules_by_territory/Lebanon.html), snippet). I did not confirm it in the law itself. I found no clear UAE answer for foreign works. Music, actors' image rights and trademarks can still apply.

## Part C. Ad showcases
- **Ads of the World / Clio:** no use for "any commercial purpose, or for any public display" — [Clio terms](https://clios.com/terms-use), read. No API or embed is mentioned.
- **AdForum:** works are shown for information, research and review. Downloads are for subscribers — [terms](https://de.adforum.com/page/terms-of-use), [library](https://www.adforum.com/info/creative-library), snippet.
- **iSpot:** "for internal research purposes", no redistribution, not outside the US — [terms](https://ispot.tv/terms-of-service), read.
- **Culture Pub:** no embed or partner terms found — [about](https://www.culturepub.fr/a-propos/), snippet.
- **Adland:** an old post says its Super Bowl archive is [all embeddable](https://adland.tv/worlds-largest-super-bowl-commercial-archive-38-years-now-all-embeddable/) (snippet). That is not a licence from the brands.
- None gives us a ready route. Use them to learn which ads exist, then look for the brand's own YouTube upload.

## Not confirmed
- Full terms of archive.org, Duke, Library of Congress, AdForum, British Pathé, Culture Pub and Adland (blocked, empty, missing or not opened).
- Any official YouTube page about embedding Shorts. Guides say the normal player works (secondary).
- A current Middle East or UAE list of top YouTube ads.
- Whether Google AdSense accepts ads beside YouTube embeds.
- Whether video Pins play in Pinterest widgets.
- How swipes behave on top of a YouTube player on phones.
- Copyright terms for old US ads in Lebanon and the UAE.
- Whether showing an ad on TV counts as "published" under the US no-notice rule.
- Whether TikTok, Meta, X or Snapchat put their own ads inside embeds. The pages I read did not say.
- Whether YouTube would see this feed as a copy of Shorts. Only YouTube can answer that.

Test calls made: 8 small ones to archive.org (6 searches, 2 collection records) and 5 to Wikimedia Commons. I made the archive.org calls without having been able to read its terms.
