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

**To change the contact address**, change it in these three files. A test fails when they differ.

1. `CONTACT` in `site/report.js`
2. `site/rules.html`, under Contact: once in the link and once in the text. If the new address is not at Gmail, also change the sentence about Gmail under "When you write to us".
3. `site/put-your-ad-here.html`, under "Write to us yourself": once in the link and once in the text.

**The privacy text must stay true.** A test fails when the security policy allows a service that the page does not name. It cannot see a change in what we send to a service we already use, or what we save on the device. So when that changes, change the page too, and its date at the end.

## Put your ad here (#83)

`site/put-your-ad-here.html` is where a shop or maker offers us its ads. It asks a few questions and a yes to six points, and then opens a ready mail to us. The page sends nothing and saves nothing. Without scripts, or without a mail app, it says what to write and to which address. Browse, Details of such an ad, and the rules page link to it.

- **The six points are a draft. No lawyer has checked them.** Keep each mail: it is the proof that the shop said yes. If you change the points, the old mails still hold the old words.
- The words are only in the HTML file. The script takes them from there.
- The mail link must stay under 2,000 characters, or Windows does nothing with it. A test checks this with the longest answers. An answer that is too long is refused with a message, not cut.
- What we refuse is in three places: this page, `site/rules.html` and `supabase/functions/_shared/prohibited.ts`. A test compares them.

### Say yes or no to a shop

You look at a shop once. After that its ads come in by themselves.

1. **It is theirs.** Do one of these two:
   - They write to you from their shop's own address, such as `name@lamps.example` for `lamps.example`.
   - You send them a small code, such as `adfeed-4821`, and they put it on a page of their site. For a maker on Steam or itch.io: in the text of the store page.
2. **All six points say yes** in their mail. Point 5 (AI) may say no.
3. **It is a real shop.** Open it. It has a name, a way to contact it, and prices. You can put something in the basket.
4. **It sells what it shows.** Open three products from its list. Same thing, same price.
5. **It sells nothing we refuse:** adults only, weapons and dangerous goods, tobacco and drugs, gambling, alcohol, medicine, finance, crypto, fake copies. If a shop sells mostly such things, say no. If it is only a few, the computer hides those whose category or adult mark says so. It understands English category names and Google's numbers. It does not look at titles.
6. **Its list opens.** Paste the link of the product list in your browser. You should see text with products, not a shop page.
7. **Where are its pictures?** Look at a picture link (`image_link`) in the list.
   - On `cdn.shopify.com`: fine.
   - Anywhere else: **a developer must first add that place to the code, and the page must go live again.** See step 3 of "Add a source". Until then the ads stay hidden.

If one answer is no, say no. You need no reason.

Do not write the name, mail or phone of a person at the shop on GitHub or in the database. They stay in your mail.

### Add the shop

1. In Supabase open **SQL Editor**. Paste this, change the parts in quotes, and press **Run**:

   ```sql
   insert into sources (id, name, store_hosts, channel, feed_url, ships_to) values (
     'lamp-house',                          -- a short name: small letters, digits and -
     'Lamp House',                          -- the shop's name, as people will see it
     '{lamps.example}',                     -- its web address, without https:// and www
     'New makers',                          -- always this
     'https://lamps.example/products.xml',  -- the link of its product list
     '{LB,US}'                              -- the countries it delivers to
   );
   ```

   - `ships_to`: ask the shop, if you do not know. `{*}` means everywhere. Use it only for games and apps.
   - The shop is still off.
2. Open **Table Editor**, then `sources`. In its row change `is_on` to `true` and save.
3. On GitHub open **Actions**, **Refresh ads**, **Run workflow**. After that it runs by itself every day.
4. Look at its row in `sources` again:
   - `last_problem` says why its list could not be read. Empty is good.
   - `last_note` says when ads are hidden because the page does not load pictures from their place, and which place that is.
5. In `ad_status` you see each ad, and why it is hidden.

### A maker with one game or app

A maker has no product list, so you make a small one. It then works like a shop.

1. In Supabase open **Storage**. The first time, make a new bucket with the name `makers` and switch on **Public bucket**. Add no policies: then everyone can read it, and only you can change it.
2. In the bucket make a folder for the maker, such as `paper-boats`. Put the picture in it, and the video (`.mp4`) if there is one. Keep a picture under 1 MB and a video under 10 MB: the free plan has 5 GB of traffic a month. Upload only what the maker sent you.
3. Make a text file `list.csv` with these two lines, with your own links, and put it in the same folder. **Get URL** in Supabase gives the link of each file.

   ```csv
   id,title,link,image_link,video_link,price,availability
   1,"Paper Boats, a calm game",https://store.steampowered.com/app/1,https://mjzqwnttjydlcjwaeqjn.supabase.co/storage/v1/object/public/makers/paper-boats/1.jpg,,4.99 USD,in_stock
   ```

   - Put quotes around a text with a comma in it. A price is always like `4.99 USD`. `0 USD` shows as Free.
   - No video: leave its place empty, as above.
4. Add the row as for a shop. `feed_url` is the link of `list.csv`, `ships_to` is `{*}`, and `store_hosts` is only the store in the link, such as `{store.steampowered.com}`.

To add a second game of the same maker, add a line with another `id`.

### Take down an ad or a shop

- **One ad:** find it in `ad_status` and copy its `id`. In **Table Editor** open `products`, find that `id`, change `status` to `hidden` and save. It stays hidden, also after the next daily run and also when the shop sends it again. Do not delete the row: then it comes back the next day. If the shop gives the product a new number, it is a new ad. Then use a rule with a `word`.
- **A whole shop:** in `sources` change its `is_on` to `false`. All its ads are gone at once, and stay away until you switch it on again.
- A page that is already open keeps its ads until it is loaded again.
- For a maker, delete its picture and video in Storage too, if they ask for it.

### How the import works

- It reads the format of Google Merchant Center: XML (RSS or Atom), or a table with tabs or commas. Meta takes the same fields. Checked against [Google's own pages](https://support.google.com/merchants/answer/7052112) on 2026-12-24.
- **At most 100 products of a shop**, the first ones in its list. Each size or color of the same thing counts once.
- **Price:** the sale price counts only while the sale lasts. A price that is not written like `15.00 USD` is not guessed: the product is left out. A price can be a day old.
- **Not shown:** out of stock, preorder and backorder.
- **Countries:** `ships_to` in the row. If the list names countries for a product, it is shown only in those that are in both.
- **A broken list changes nothing.** That is a list that is cut off, empty, larger than 20 MB, compressed (`.gz`, `.zip`), not UTF-8 without saying so, or with fewer than half of the ads it had. The old ads stay for up to 3 days, and `last_problem` says what is wrong. If the shop really has fewer products now, the short list is taken after 3 days. A list that is cut to more than half cannot be told from a real one: those ads come back with the next good list.
- One shop gets 10 minutes at most, so a slow one does not stop the others. If one shop fails, the job on GitHub turns red, but the others are done.
- The job's log on GitHub is public. It never shows the link of a list, because that can hold a secret key. It does show product numbers.

## Brand films (#80)

Films from a brand's own YouTube channel, in the channel **Brand films** and now and then in For You. They play in YouTube's own player. The button goes to the brand's store.

**No brand is approved.** Ten are proposed in `sources`, and all are off. A proposal is not a deal with the brand, and not a yes. The brands do not know about it. While all are off, the page is as before, and the job asks YouTube nothing.

### Before the first brand: three questions for you

Read YouTube's own pages, or ask YouTube or a lawyer. We are not sure about these:

1. **Asking people first.** YouTube's [rules](https://developers.google.com/youtube/terms/developer-policies) say that people must agree to a privacy policy before they use such films. In Europe, Google also asks for a yes before data is kept on a device. Our rules page says what YouTube gets, but the page has no question to say yes to. Decide if it needs one.
2. **How we talk to the player.** YouTube writes down its own script for this. We do not load that script, because then YouTube's code would run in our page. Instead we send the player small messages, and start it without sound (`mute=1`). Both work, but YouTube does not write them down, and its rules ask for permission for such things. If YouTube says no, or changes them, a developer can load the script: only `site/film.js` and the security policy change. While the messages do not work, films are skipped after 20 seconds.
3. **Choosing by title.** Films with words like "interview" or "how to" in the title are left out. YouTube's rules do not like it when a site guesses what a video is about. We only leave out, and show no guess to anyone.

### Turn it on

1. **Add the table changes**: file 4 in "Set it up" below.
2. **Get a YouTube key.** You do this yourself, because you agree to Google's terms with it. It is free.
   1. Open [console.cloud.google.com](https://console.cloud.google.com), sign in and make a new project, for example `adfeed`. Use it only for this.
   2. Search for **YouTube Data API v3** and press **Enable**.
   3. Open **APIs & Services**, **Credentials**, **Create credentials**, **API key**.
   4. In the key's settings, under **API restrictions**, choose **Restrict key** and only **YouTube Data API v3**.
   5. On GitHub open **Settings**, **Secrets and variables**, **Actions**, and add the secret `YOUTUBE_API_KEY`. Never put the key anywhere else.
3. **Put the page live**, as in "How a change goes live". Do this before you say yes to a brand.
4. **Say yes to a brand.** Look at its channel and its store once. In Supabase open **Table Editor**, then `sources`. In its row change `is_on` to `true` and save.
5. On GitHub open **Actions**, **Refresh ads**, **Run workflow**. It should say how many ads it saved. After that it runs every day.

If the key is missing while a brand is on, the job turns red and says so. Without a brand it stays quiet.

### The proposed brands

Read on 2026-12-24. Each channel is the one the brand's own site links to. The countries are only those the brand names itself, so a brand may deliver to more. The full lists, channel ids and pages are in `supabase/migrations/20261224210000_brand_films.sql`.

| Brand | Sells | Delivers to | Read on |
|---|---|---|---|
| Bellroy | bags, wallets | everywhere | bellroy.com/customer-care/shipping-delivery |
| Gymshark | sports clothes | 43 countries, not Lebanon | support.gymshark.com, "Delivery information" |
| Nothing | phones, earbuds | 49 countries | the list in nothing.tech/pages/shipping-policy. It is from 2021. Russia is on it, and we left it out |
| Secretlab | chairs, desks | US | secretlab.co/pages/faq |
| AeroPress | coffee makers | US, Canada | aeropress.com/pages/shipping-policy |
| Keychron | keyboards | 9 countries | www.keychron.com/policies/shipping-policy |
| Fairphone | phones | 31 countries in Europe | the country list on www.fairphone.com |
| Cotopaxi | outdoor clothes | US | www.cotopaxi.com/pages/shipping |
| Satechi | computer accessories | US | satechi.com/pages/shipping-delivery |
| Ember | mugs that stay warm | US | ember.com/pages/shipping |

In Lebanon, only Bellroy would show.

### Add another brand

Find the channel's id: open the channel on YouTube, open its description, then **Share channel** and **Copy channel ID**. It starts with `UC`. Then run this in the **SQL Editor**, with your own values:

```sql
insert into sources (id, name, channel, store_hosts, store_url, youtube_channel, ships_to) values (
  'lamp-films',                 -- a short name: small letters, digits and -
  'Lamp House',                 -- the brand's name, as people will see it
  'Brand films',                -- always this
  '{lamps.example}',            -- its own store, without https:// and www
  'https://lamps.example/',     -- where the button goes when the film names no product
  'UCxxxxxxxxxxxxxxxxxxxxxx',   -- the id of its YouTube channel
  '{LB,US}'                     -- the countries it delivers to, or {*} for everywhere
);
```

It is off until you change `is_on`. Say no to brands of things we refuse, and to brands for children.

### Take down a film or a brand

- **A brand:** change its `is_on` to `false`. All its films are gone at once.
- **One film:** the same as one ad, see "Take down an ad or a shop" above. A report names the film's YouTube link. To find it by that link, look in `ad_status` for the 11 signs after `v=` in the column `media`.

### How it works

- **Three questions a day per brand** to the YouTube Data API: the channel, its 50 newest videos, and facts about those. Each costs 1 unit, and 10,000 a day are free.
- **Shown:** at most the 20 newest that are public, may play on other sites, are 6 seconds to 3 minutes long, and play in a country the store delivers to. **Not shown:** live streams and premieres, videos made for kids, videos for adults only, and titles that sound like an interview, a lesson or a review. That list has only English words.
- **The button** goes to a product when the film's text links to one in the brand's own store (`/products/...`) and that page is still there. Else it goes to `store_url`. Most films will open the store, not the exact product.
- **Private until needed.** The player loads only when its card is in place, with nothing over it. Then YouTube gets the visitor's data, not before. There is never more than one player. It goes away when the card moves, a sheet opens or the tab is hidden, and starts again at the beginning. It starts without sound. With "reduce motion" on the device it waits for a tap.
- **Nothing is on top of the player**, because YouTube does not allow it. Touches on it are YouTube's. People swipe above or below it, or use the arrow button. The player is never smaller than 200 by 200. When there is no room, the card says so.
- **For You:** at most 1 film in any 5 ads. A filter, category or search leaves films out.
- **A film that does not play** is skipped, and does not come back until the list is loaded again. A player that says nothing for 20 seconds counts as broken, so on a very slow line a good film can be skipped.
- **YouTube's 30 days.** Its data may be kept for 30 days at most. The job renews it daily and deletes it after 28 days, also when a brand is off. Of a film you took down only our own note stays, without its title or address, so it cannot come back. **This needs the daily job.** If the job stops for good, run `select start_ad_run();` in the SQL Editor, or delete the brand's row.
- `price_under` rules do not hide films, because a film has no price. To hide all films with a rule, use `category` = `Brand films`.
- The tests use made-up answers in the shape YouTube describes. **Nobody has run the job with a real key yet.**

## The ad database (#88)

Ads from sources you said yes to are stored in Supabase. A computer checks them every day. The page shows only the ads that passed. Shopify's ads are never stored: they stay live, and only your filter rules touch them.

One source is ready: GamerPower, for free games. It is switched off until you turn it on, so no stored ad is shown yet. Shops, makers and brands with films can be added too, see above. There are none yet.

### Set it up (once, in this order)

1. **Add the new tables.** On supabase.com open the project `adfeed`, then **SQL Editor**. There are four files. Do them one after the other, in this order. For each one: copy everything, paste it, press **Run**, and wait until it says it worked. Run each file only once.
   1. `supabase/migrations/20261224000000_ad_database.sql`
   2. `supabase/migrations/20261224120000_channels_free_games.sql`
   3. `supabase/migrations/20261224180000_shop_feeds.sql`
   4. `supabase/migrations/20261224210000_brand_films.sql`
   - Supabase may later warn that the views `ads` and `ad_status` are "security definer". That is on purpose: `ads` is the only door for the page.
2. **Give the daily job its key.** In Supabase open **Project Settings**, then **API Keys**, and copy a **secret** key. On GitHub open this repo, then **Settings**, **Secrets and variables**, **Actions**, and add two secrets:
   - `SUPABASE_URL` is `https://mjzqwnttjydlcjwaeqjn.supabase.co`
   - `SUPABASE_SECRET_KEY` is the secret key. Never put it anywhere else.
3. **Try the job.** On GitHub open **Actions**, **Refresh ads**, **Run workflow**. It should say "No source is on. Nothing to bring in."
4. **Put the page live**, as in "How a change goes live" above.
5. **Check it once.** Add a rule with `category` = `Fashion` (see below) and open the live page: no Fashion ads should come. Then delete the rule.
6. **Switch on the free games** when you want them. See the next part.

Until step 1 is done, with all four files, the database refuses the page. The page then works as it did before.

### Turn on free games

1. In Supabase open **Table Editor**, then the table `sources`. In the row `gamerpower`, change `is_on` to `true` and save.
2. On GitHub open **Actions**, **Refresh ads**, **Run workflow**. It should say how many ads it saved. After that it runs by itself every day.
3. Open the live page. Under the country there are now channels: **For You**, **Shops** and **Free stuff**.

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
| no picture or video | it has none, or they are in a place the page does not load from. Then `last_note` in `sources` names that place |
| status is hidden | you took this ad down |
| offer has ended, out of stock, banned kind of product | what it says |

The page also leaves out pictures and videos from a place it does not know. If a new place is in the code but not live yet, `ad_status` can say an ad is shown when it is not.

An ad that its source no longer sends is not in the list: the next daily run deletes it. An ad you took down stays in it.

In `sources`, `last_run_at` says when the job last ran, and `last_problem` says what went wrong.

### When the database is down

- The live shop ads work as always, without a wait. Stored ads are missing. The visitor sees no message.
- **Filter rules:** the page keeps the last rules on the visitor's device, so they still work. Someone who never got them sees live ads without the rules until the database answers.
- If the database is slow, the first few ads of a first visit can come before the rules.
- Supabase pauses a free project after a week without use. The daily job should prevent that. If it happens, open the project and press **Restore**.
- GitHub stops daily jobs in a repo with no activity for 60 days. The ads then hide by themselves after 3 days.
- If only GamerPower is down, the rest works. The free games we have stay until they end, for 3 days at most.
- Ads of a source that is off are deleted by the job after 30 days. Films from YouTube after 28.

### Add a source (for developers)

A brand with films needs only its row ("Add another brand" above). A shop with a product list needs its row ("Add the shop" above), and step 3 when its pictures are in a new place.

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
- **Media:** photos and videos load only from the hosts in `MEDIA_HOSTS` (today `cdn.shopify.com`, `www.gamerpower.com` and our own Supabase project, for makers), in the code and in the Content-Security-Policy, so a seller cannot point the page at a tracker.
- **Bad data is contained:** a malformed product is skipped on its own. Pages, text and the cart are capped in size.
- **Saved data** (preferences, cart, taste) is checked field by field when read, so a tampered value cannot run code or reach another host.
- **Headers** (`site/_headers`): a Content-Security-Policy that allows scripts only from the site, network calls only to `catalog.shopify.com` and the ad database, plus Cloudflare Web Analytics (`static.cloudflareinsights.com` script, `cloudflareinsights.com` beacon; cookieless visit counts), no framing; plus `nosniff`, `X-Frame-Options: DENY`, a referrer policy and a permissions policy.
- **What Shopify receives:** the searches, country and filters, some product ids, and the visitor's IP address. The ids are those in the cart when it is opened, the ad that "similar" starts from, the last thing put in the cart, and each photo ad on screen or next to it. The rules page says so.
- **The ad database:** the page has the public key, which can read the ads that passed and the rules that are on, and can change nothing. It cannot read `sources`, where the links of product lists are. Tests check this as the real database roles. The secret key is only in GitHub's secrets.
- **What GamerPower receives:** the visitor's IP address, when a picture of a free game loads. The rules page says so. The picture is asked for without the address of our page.
- **Product lists of shops (#83)** are read only by the daily job, never by the page. Their links come from strangers, so the job follows them like every ad link: https only, never to a private address, with limits on time and size. The reader is our own small one, because the job installs no packages. It takes no DOCTYPE, so no entities of its own.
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
- "Put your ad here" and ads of shops (2026-12-24), in headless Chrome at 320x568, 390x844 and 1280x800, served by `serve.py`. The shops were made up, brought in by the real job code into a test database.
  - The page: nothing filled in, one mistake, all filled in with an Arabic and Chinese name, the ready mail link, the text to copy, a change after that, and scripts off. The form saved nothing.
  - The app: the New makers channel, the card and Details of a shop's ad and of a maker's free game, hostile text in a name, and Browse.
  - Not tested: a real mail app, a real shop's list, the job on GitHub, the bucket in Supabase, a real phone.
- Not tested: a real iPhone, Firefox, Add to Home Screen, the native share menu, reduced motion, the 10-minute price expiry, screen readers, slow networks.

## Still open

- Ask Shopify whether a swipe feed fits its usage guidelines, and whether the `text/plain` route is allowed.
- Try it on a real iPhone.
