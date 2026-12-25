# Personal ads: what a Google or Meta sign-in can and cannot do

Checked 2026-12-18. I read the official pages as plain text. Not legal advice.

## Short answer

- **Sign-in works**, but it gives us almost nothing: a name, an email and a picture.
- **We cannot get "the ads Google or Meta would show this person".** No tool gives that. What they know about a person stays inside Google and Meta.
- **A personal feed is still possible.** We build it from what the person does and picks in our own app. Facebook page likes can help, if Meta approves us.

## Google

| Question | Answer | Where it says so |
|---|---|---|
| What does "Sign in with Google" give? | Email, name, picture | [Scopes list](https://developers.google.com/identity/protocols/oauth2/scopes): "See your primary Google Account email address", "See your personal info" |
| Can we use deeper Google data to pick ads? | **No.** Banned in plain words | [User data policy](https://developers.google.com/terms/api-services-user-data-policy), Limited Use: no "using user data for serving ads, including retargeting, personalized or interest-based advertising" |
| Can a person hand us a copy of their YouTube, Search, Shopping or Ad Center history? | Only in Europe, and only for approved apps | [Data Portability API](https://developers.google.com/data-portability/user-guide/overview), [its scopes](https://developers.google.com/data-portability/user-guide/scopes) |
| Which countries? | 29: the EU countries, Switzerland and the UK. **Not Lebanon, not the UAE.** | [Google help](https://support.google.com/accounts/answer/14452558?hl=en) |
| What does that route need? | Google's approval, a demo video, a privacy page, a yearly re-check. For the big items (YouTube, Search, Shopping history) also a paid security check. Users must be 18+. | Same overview page |

The ban on ads sits in Google's general policy for sensitive data. The Data Portability policy has its own "Limited Use" part and tells us not to use data for "prohibited uses". My reading: the ad ban covers it too. Our whole feed is ads, so this route is closed for us.

## Meta

| Question | Answer | Where it says so |
|---|---|---|
| What does Facebook Login give? | Name, picture, email | [Permissions list](https://developers.facebook.com/docs/permissions): `public_profile`, `email` |
| Can we read the Pages a person liked? | **Yes, if Meta approves it.** This use is named as allowed. | Same page, `user_likes`: "Provide a personalized experience by correlating or surfacing content within your app related to the person's likes" |
| Gender? | Allowed for shopping and fashion apps, after approval | Same page, `user_gender` |
| Can we build a profile of the person? | Only with their clear yes. Never sell the data. | [Platform Terms](https://developers.facebook.com/terms/) 3.a.iv and 3.a.v |
| Can we get the ads Meta targets at them, or their ad interests? | I found no permission for this | Permissions list |

Not checked: how hard Meta's approval is, and if it needs a registered company. Not checked: who a person follows on Instagram (I saw no permission for it).

A weak point: many people stopped liking Pages years ago. The list can be old or empty.

## What we can build

1. **Learn from what they do.** Adfeed already does this on the phone, with no login (`prototype/web-ad-feed/site/taste.js`). Watching, skipping, opening the shop and saving all teach it.
2. **A 30-second start.** "Tap the brands and things you like." The feed is personal from the first swipe.
3. **"Your ad profile" page.** It shows what we think you like. You can change it or wipe it. Google and Meta hide this. We show it.
4. **"Why this ad?" on every card.** One line: "Because you liked running shoes."
5. **Follow a brand.** Its new ads come to you first.
6. **Sign-in, only to keep your taste** on your phone and your PC. Never needed to watch.
7. **"Connect Facebook", later.** Reads liked Pages and shows those brands' ads. Needs Meta's approval.

**Built on 2026-12-19, live on https://adfeed.pages.dev since 2026-12-23:** points 2, 3 and 4, in `prototype/web-ad-feed/site/`. How personal it gets depends on how much the person picks: about 1 ad in 4 for one small group (Baby), 6 in 10 for one big group (Fashion), 7 in 10 for two big groups, close to 9 in 10 for five. One pick in four stays random, so the feed keeps finding new things. It never reaches 100%.

**Changed on 2026-12-24 (live the same day):** the question is now "What are you into right now?" and it comes at the start of every visit. Picks last for that visit only. A visit ends after 30 minutes away. What the feed learns from watching still stays on the device.

## What sign-in costs us

- A small server and a place to keep accounts.
- A privacy page. For visitors from Europe, a clear yes before we personalise with their data.
- Trust. "Sign in so we can target you" scares people. "Your taste stays on your phone" is a better line.

So: keep the app open with no login. Make sign-in a choice.

## Building on top of their ad systems (added 2026-12-18)

### How an ad gets personal

1. The platform watches what you do in its own house: searches, videos, likes. Google also sees you on other sites and apps that carry its ad boxes. It says it uses cookies and other identifiers, and knows you by name when you are signed in ([How Google uses cookies](https://policies.google.com/technologies/ads?hl=en)).
2. It keeps a hidden file about you: age, place, what you like, what you may buy soon.
3. A shop tells the platform: "Show my ad to people like this, and I pay this much."
4. Each time a screen has room for an ad, the platform picks the ad that fits you and pays best. This takes less than a second.
5. You see the ad. The shop never gets your file. Nobody outside the platform does.

So the "personal" part happens inside the platform. That is why no sign-in can hand it to us.

### The one way to stand on top of it: rent them a space

We leave an empty box in our feed. Google fills it with an ad it picks for that person, and pays us. Most free apps and sites earn this way. The person does not sign in to us: Google knows the browser or the phone.

| Rule | What it says | Where |
|---|---|---|
| Our own content must be there | No Google ads "on screens without publisher-content or with low-value content" | [Google policy](https://support.google.com/publisherpolicies/answer/11112688?hl=en) |
| Not more ads than content | Paid ads "should not exceed publisher-content" | [Google policy](https://support.google.com/publisherpolicies/answer/11169917?hl=en) |
| Full-screen ad cards exist in apps | "Full-screen native" is offered, and each ad must say "Ad", "Advertisement" or "Sponsored" | [AdMob help](https://support.google.com/admob/answer/6329638?hl=en) |
| Meta's boxes | The docs list Android and iOS only. So: phone apps, not websites (my reading). | [Audience Network](https://developers.facebook.com/docs/audience-network/) |

### What this means for Adfeed

- A feed of **only** Google boxes is not allowed.
- A mix could fit: our collected ads are the content (nobody pays us for them), and every sixth card or so is a Google box. Whether Google agrees that collected ads are "content" is **not confirmed**. Google also has a rule against pages made of content copied from others. Only Google can decide.
- We cannot choose, see, save or vote on the ads in a Google box. They are Google's, not part of our collection.
- Visitors from Europe must say yes to personal ads first.
- Money per view is small. It needs many visitors.

Not checked: what it pays in Lebanon.

## Adding the Google boxes: where it stands (2026-12-24)

**Not built.** Google must accept the site first, under Daniel's own AdSense account. Only he can open it. Nothing was signed up or sent.

### What Google's pages say

Read on 2026-12-24 as plain text, except where marked.

| Point | What it says | Where |
|---|---|---|
| Can `adfeed.pages.dev` be sent in? | **Maybe.** Google's page says AdSense takes "Subdomains on platforms that are already part of the public suffix list", and `pages.dev` is on that list. But people on forums report that shared addresses (Vercel, Netlify, GitHub Pages) were refused before any content check. We may need our own domain, about $10 a year. | [Site management change](https://support.google.com/adsense/answer/12170421?hl=en), [the list](https://publicsuffix.org/list/public_suffix_list.dat) |
| Proving the site is ours | Three ways: the ad code, a line in `ads.txt`, or a meta tag. The last two load no Google script. | [Site management](https://support.google.com/adsense/answer/12131223?hl=en) (search summary, not read in full) |
| Content | "Your content must be high-quality, original, and attract an audience." | [Eligibility](https://support.google.com/adsense/answer/9724?hl=en) |
| The label | "Publishers may only label Google ads with either "Advertisements" or "Sponsored Links"." | [Ad placement policies](https://support.google.com/adsense/answer/1346295?hl=en) |
| No refresh by itself | "Publishers are not permitted to refresh a page or an element of a page without the user requesting a refresh." | Same page |
| No made-up views | "Any method that artificially generates clicks or impressions on your Google ads is strictly prohibited." | [Program policies](https://support.google.com/adsense/answer/48182?hl=en) |
| The security rule (CSP) | "we only support strict CSP": a new random code on every page load. Adfeed uses a fixed list of allowed hosts. | [CSP guide](https://support.google.com/adsense/answer/16283098?hl=en) |
| Europe | Personal ads in the EEA, the UK and Switzerland need a consent tool that Google has certified. Google offers its own. | [Consent requirements](https://support.google.com/adsense/answer/13554116?hl=en) (search summary) |

### What this means for the build

- **The feed moves by itself and keeps the screen on.** A Google box must not get views that way. My reading of the two rules above: the feed has to stop at a Google box and wait for a swipe, and a box is asked for once, not again on every restart.
- **A box that fills the whole screen is a risk.** It may count as a screen "without publisher-content". Safer: the box shares the screen with one of our own ads. Only Google can say.
- **The security rule has to change.** It lives in `site/_headers` and in the meta tag of `index.html` (`serve.py` reads `_headers`). Two ways: a small Cloudflare function that adds a random code to each page, or dropping the script part of the rule. This is a real loss of protection, so it is Daniel's call.
- **Labels and privacy text.** Our ads keep UNPAID AD. A Google box says "Advertisements". The Details sheet says visits are counted "without cookies or anything that identifies you". With Google boxes that stops being true and must be rewritten.
- **In the code:** every part of the feed that lists `.ad` elements expects a catalog card. A Google box must be its own element, and `restart()`, `moveOn()` and `settle()` must know about it.
- **Google may still say no.** The older check (`docs/research/paid-ads-for-the-web-feed.md`, 2026-11-26) ruled AdSense out for a page made only of ads. A mix is a new question. The content comes from a catalog, and our cards look like ads next to Google's ads.

### The steps, in order

1. Daniel opens an AdSense account with his own name, address and payment details.
2. He adds `adfeed.pages.dev` as a site and gets a publisher ID (`ca-pub-...`). The ID is not a secret.
3. We put the `ads.txt` line or the meta tag on the site and publish. No Google script yet, so nothing else changes.
4. Google reviews the site.
5. If Google says yes: build the box, change the security rule, add the label, the privacy text and the consent message for Europe.

Not checked: if and how AdSense pays in Lebanon, how long the review takes, and if the `noindex` tag on the page hurts the review.
