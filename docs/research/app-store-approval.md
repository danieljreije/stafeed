# Could the web ad feed get into the App Store or Google Play?

- Date: 2026-12-10. Sources were read on this date by a research agent through an automated fetch.
- Scope: the web feed in `prototype/web-ad-feed/` (a swipe feed of live Shopify catalog products, labelled UNPAID AD, each linking to the seller's site; no payments, no accounts, no affiliate links). Question: could it be approved as a Google Play app (Trusted Web Activity wrapper) or an iOS app (WebView wrapper or native)?
- Not legal advice. Store review is partly a reviewer's judgment, which no rule text settles.
- Source labels: "(summary)" means the agent got a model summary of that part of the page, not its exact text. Everything else was read as page text. Short quotes are under 15 words and were not checked word for word.

## Short answer

1. **Google Play: possible, with real risk.** A Trusted Web Activity on our own domain is allowed. The risks are the minimum-functionality and repetitive-content rules (all content comes from others), and the rules on using third-party photos, videos and brands.
2. **App Store: likely rejected as designed.** Two rules describe this app almost word for word: apps "designed predominantly for the display of ads" (3.2.2(iii)) and apps that are "advertisements, web clippings, content aggregators, or a collection of links" (4.2.2). A native rebuild does not fix that if the core is still a feed of ads.
3. **The joke framing works against both.** "It's all ads" is the hook on the web and the exact thing Apple's rules reject.
4. **What helps either store:** permission to use the content (Shopify's answer), our own domain, a privacy policy, and presenting it as a shopping catalog, not as ads.

## Google Play

Pages: [Developer Program Policy](https://play.google/developer-content-policy/), [Functionality, Content, and User Experience](https://support.google.com/googleplay/android-developer/answer/9898783), [Spam](https://support.google.com/googleplay/android-developer/answer/9899034), [Ads](https://support.google.com/googleplay/android-developer/answer/9857753), [Intellectual Property](https://support.google.com/googleplay/android-developer/answer/9888072), [Impersonation](https://support.google.com/googleplay/android-developer/answer/9888374), [User Data](https://support.google.com/googleplay/android-developer/answer/10144311), [Testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465), [Registration fee](https://support.google.com/googleplay/android-developer/answer/6112435), [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity/).

| Rule | What it says | Fit for this app |
|---|---|---|
| Webviews and affiliate spam (Spam) | No apps whose primary purpose is to "drive affiliate traffic" or show "a webview of a website without permission" | **Passes** if the wrapper shows our own site and seller sites open in the browser, not inside the app. We have no affiliate links. |
| Minimum functionality | "We do not allow apps that only have limited functionality and content." | **Risk.** The feed is a real interface, but every item comes from others. |
| Repetitive content (Spam) | No "copying content from other apps without adding any original content or value" | **Risk**, for the same reason. Taste learning, filters and the cart are our added value. |
| Ads | Ads in an app must follow all other policies; "It must be clear to the user which app is serving each ad." | **Unclear.** The page does not say whether product listings count as ads. The UNPAID AD label does not settle it. |
| Intellectual property | Content must be "your own original work" or used with "the necessary licenses and/or permissions"; Google suggests contacting them in advance | **Risk.** Product photos, videos and brand names belong to sellers. Whether Shopify's public catalog counts as permission is not stated. |
| Impersonation | "Don't imply that your app is related to or authorized by someone that it isn't." | **Manageable.** The Details sheet already says Stafeed is not affiliated with sellers. |
| Privacy | Apps that touch no personal data "must still submit a privacy policy"; every app completes the Data safety form | **Needed.** We have no privacy policy page yet. |
| Closed testing | New personal accounts (after 2023-11-13) need "a minimum of 12 testers" opted in for 14 days in a row before production | **Needed** if the account is personal. |
| Fee and account | US$25 once, card only (no prepaid), 18+, verify an Android device | One-time setup. |
| Trusted Web Activity | The app and the site it opens must come from the same developer, checked with Digital Asset Links | **Needs our own domain.** jsDelivr or github.io paths alone will not do. |

Not read: Google's 2026-10-29 policy update page (the policy hub links to it), the Data safety help page (whether on-device likes and cart must be declared), and the Digital Asset Links setup docs.

## App Store

Pages: [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) (sections 5.1 and 5.2 were read as a summary), [Apple Developer Program](https://developer.apple.com/programs/).

| Guideline | What it says | Fit for this app |
|---|---|---|
| 4.2 Minimum functionality | Apps need features that "elevate it beyond a repackaged website" | **High risk** for a WebView wrapper of the web feed. |
| 4.2.2 | "Other than catalogs," apps shouldn't primarily be "advertisements, web clippings, content aggregators, or a collection of links" | **High risk.** The only way in is to count as a catalog, which is the reviewer's call. |
| 3.2.2(iii) | Unacceptable: apps "designed predominantly for the display of ads" | **Direct match** for an app pitched as made of ads. |
| 2.5.18 Ads | Ads must let users see why they were targeted and report inappropriate ads | **Unclear** whether product cards count as ads. If they do, both are missing. |
| 5.2.1 / 5.2.2 Third-party content (summary) | No protected third-party material without permission; authorization "must be provided upon request" | **High risk** without written permission covering the product media. |
| 3.1 Purchases | In-app purchase rules cover digital content | **Probably fine.** We sell nothing and take no payments; the pages do not say outright that plain links to buy physical goods are allowed. |
| 5.1.1 Privacy (summary) | "All apps must include a link to their privacy policy." | **Needed.** |
| 2.3.1 Review notes | Notes must explain non-obvious behaviour | We would need to explain the external links and the framing. |
| Fee | US$99 a year | Yearly cost. Whether a Mac is required is not stated on the pages read. |

## What this means for the plan

- **Stay on the web for now.** Both phones can add the site to the home screen without a store.
- **Google Play is the realistic store**, after we have: our own domain, a privacy policy, Shopify's answer on using the catalog this way, and (for a personal account) 12 testers for 14 days.
- **The App Store needs a different product**, presented as a shopping catalog rather than ads, probably the Flutter app, with clear permission for the content.
- **Shopify's answer matters more now.** Both stores ask for permission to use third-party content, and Shopify's catalog terms are the only basis we would have.
