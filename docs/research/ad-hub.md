# The ad hub: every ad, in one free app

Date: 2026-12-16. This replaces the plan in `regional-shopping-hub.md`, which went away from the core idea.

## The idea

**One app with all the ads in the world. Free. No login. Open to everyone.**

People skip ads everywhere else. Here they come to watch them. New ads, old ads, big brands, small shops, free games, trips. You swipe, you laugh, you find things to buy.

I searched for other apps like this. I found one ads-only app (Adlish), and its store page seems to be gone. I found no big one. It was a short search, so one may exist.

## How it feels: like TV, but every channel is ads

| Channel | What is in it |
|---|---|
| **For You** | A mix of everything. It learns what you like. |
| **Shops** | Products from shops all over the world |
| **Brand films** | The big, funny, famous ads |
| **Old ads** | Real ads from the 1930s to the 1950s. A small channel at first. |
| **Free stuff** | Free games and giveaways |
| **Go out** | Trips, tours, events |
| **New makers** | Small games, new apps, students, charities |
| **Near you** | Shops in your country |

## Where the ads come from

I checked more than 60 sources. These are the good ones.

| Source | How much | Can we show it? | What it needs |
|---|---|---|---|
| **Shopify** (we have it) | Products from shops all over the world | Yes, live only. No saved copy of the list. | Later: a key and a small server |
| **YouTube**, brands' own channels | We can follow about 5,000 brands a day for free | Yes, in YouTube's own player, with nothing on top of it | Nothing to start. A free key to follow many brands |
| **Channel3** | 150 million products (their number) | Yes. The clearest yes of all. | Sign-up, small server. 1,000 free searches a month, then $0.007 each. US and Europe, **not** the Middle East |
| **AliExpress** | Very big, number not confirmed | Looks like yes. Some rules are behind a login. | You apply |
| **Admitad** | Many shops, some in the UAE and Saudi Arabia | Yes in general. Each shop also decides. | You apply |
| **GamerPower** | 106 free offers today: 20 full games, 80 game extras | Yes, with a link to them | Nothing |
| **Old ads** (Prelinger, Wikimedia) | Small: maybe a few dozen good short ones to start | Yes, if each one is checked first | Nothing |
| **Viator** tours | 300,000+ tours | Yes, but we must show all the tour details | Free sign-up, small server |
| **People and shops who send us ads** | No limit | Yes, they say yes when they send it | A "Put your ad here" page |

**What we cannot use:** the ad libraries of Meta, TikTok and Pinterest. Their rules do not let another app show the ads again. For Google, LinkedIn, Snapchat and others I found no clear yes, so treat them as no. But brands often put their ads on their own YouTube channel too, and we can play those.

Apps from Apple's store were on my list, but Apple says its pictures are not for entertainment. So we ask Apple first, or let app makers send us their own ads.

## It works. I tested it.

I made a small test page on this PC. Five sources were in one feed: Shopify, YouTube, GamerPower, Wikimedia and Prelinger. Photos, old films, shop videos and YouTube videos all played, one at a time. No server and no key were needed.

Not tested yet: swiping with a finger on a YouTube video on a real phone.

## The big trick: one yes, many ads

Asking for ads one by one is slow. These bring many at once:

1. **Follow a brand's YouTube channel.** New videos go into a list by themselves. You say yes or no. (Brands also post videos that are not ads, so somebody must look.)
2. **A shop pastes one link.** Some shops already have a product list with a link, made for Google or Meta. One paste brings the whole shop, sometimes with videos.
3. **"Put your ad here."** Anyone sends their own ad, free. We check it first. The site Ads of the World works this way and lists [89,211 ads](https://www.adsoftheworld.com/).

Who sends first? People who need to be seen. [About 9,300 games](https://80.lv/articles/steam-earned-usd16b-in-2025-but-nearly-half-of-19-000-games-got-under-10-reviews) that came out on Steam in 2025 got fewer than 10 reviews. Most of them probably have a trailer ready.

## Why people come back

Many ads is not enough. Flip, a shopping video app, had [16.5 million people](https://orbit.beautyindependent.com/article/once-valued-over-1b-social-shopping-app-flip-shutters) and still closed. So we add reasons to return:

- **Ad of the week.** People vote. About [190,000 people](https://www.usatodayco.com/pr/budweiser-wins-usa-todays-38th-annual-ad-meter-competition/) signed up to rate the 2026 Super Bowl ads.
- **Worst ad of the week.** Also a vote. More fun.
- **Time machine, later.** Pick a year and watch its ads. We need many more old ads before this works.
- **Ramadan ad night.** One big night for the best ads in the region.
- **The People's Ad Awards.** Once a year. Chosen by people, not by ad companies.

## The steps

| Step | What we add | Who does what |
|---|---|---|
| **1. The mix** | Brand films, old ads and free games, next to the shop products. Channels on top. | I build it. No sign-up needed. |
| **2. The door** | The "Put your ad here" page, a report button, the weekly vote. Also a page with our rules, privacy, and an address for complaints. | I build it. You say yes or no to each ad. |
| **3. The flood** | Channel3, many more YouTube brands, Viator | You sign up. I build the small server. |
| **4. The region** | AliExpress, Admitad, shops that paste their link | You apply. I connect them. |
| **5. The sky** | The awards, Ramadan night, brands with their own page, every country, every year | After people come |

## Money

Watching is always free. Money comes from the other side:

1. **A part of the sale.** Example only: someone buys $50 shoes, the shop pays 8%, that is $4. Channel3 takes half, we get $2. One problem: Channel3 pays through Stripe, and Stripe does not list Lebanon. So we need another way to get paid, or another source.
2. **Paid ads in the feed.** A brand pays to be seen more. It says "PAID AD".
3. **The first ad of the day.** One brand can buy it. One per day.
4. **Sponsors** for Ramadan night and the awards.

In the beginning this is almost zero. Paid ads need visitors first. I also could not confirm that any of these companies pays a person in Lebanon.

## Rules that keep us alive

- **Never copy from ad libraries.**
- **Be careful with old ads of big brands.** A lawyer wrote to the web host of [Adland](https://en.wikipedia.org/wiki/Adland), an ad site, about one Bridgestone ad from 2002. The host gave the site 24 hours to leave. So we keep our own copies of checked old ads, and we can move fast.
- **Every card tells the truth:** what it is, where it is from, and if we earn money from it.
- **A report button on every ad.** If the owner says remove it, we remove it fast.
- **Not too much YouTube.** [YouTube bans apps that copy YouTube](https://developers.google.com/youtube/terms/developer-policies). Our idea: at most 1 card in 5.
- **Check old ads by hand.** My search for old TV ads also gave a speech by a US president.
- **Stay on the web for now.** Apple says no to apps made mostly of ads.

## You must decide

1. **One old rule must change.** Rule [ADR-0002](../adr/0002-every-feed-item-is-a-paid-ad.md) says two things: the main feed has only ads that earn money, and brand ads come straight from the brand with its permission. A hub with *all* the ads breaks both. Most ads will be free, and a YouTube video is there because YouTube's rules allow it, not because the brand told us yes. My advice: Adfeed shows everything with honest labels. The rule stays for the Flutter app until you choose.
2. **Who is it for first?** The world (more ads, faster) or the Middle East (fewer ads, slower). My advice: the world first, with the "Near you" channel for Lebanon.

## What I am not sure about

- If YouTube will accept this feed. Only YouTube can say.
- If Shopify is happy with our use. Their rules say a live product should not call them [without a key](https://shopify.dev/docs/agents/profiles/auth-and-rate-limiting). We do that today.
- If old US ads are also free to use in Lebanon and the UAE. Also, the rules page of archive.org (home of the Prelinger films) did not open for me. The Prelinger page did, and it says yes to reuse.
- If people will come back. Only real visitors can show that.
- What Channel3 costs with many visitors. One search gave 20 products in their example. Visitors can share results for a few hours, which keeps the cost down.

I read the exact rules of YouTube, Channel3, GamerPower and Prelinger for this plan. For the others I used notes that can have small mistakes. I am not a lawyer.

## Notes with all the links

- [Ad libraries](ad-hub/01-ad-libraries.md)
- [Videos and old ads](ad-hub/02-videos-and-old-ads.md)
- [Marketplaces and networks](ad-hub/03-marketplaces-and-networks.md)
- [Open shops and other ads](ad-hub/04-open-shops-and-other-ads.md)
- [Ad hubs before us, and how to get ads](ad-hub/05-ad-hubs-and-own-supply.md)
- [Personal ads and sign-in](ad-hub/06-personal-ads.md)
