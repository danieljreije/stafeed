# Stafeed

A vertical, swipeable feed made of ads, and openly proud of it. Shoppers come for the fun and for finding things to buy, and are sent to the Merchant to purchase. Stafeed never sells or takes payment.

Two products use these words: **Adfeed**, the ad hub and main product (ADR-0004), and the paused **phone app**, where For You is entirely Ads that earn money (ADR-0002). A word means the same in both unless its entry says otherwise.

## Language

### Adfeed

**Adfeed**:
The ad hub: one free web feed of ads from every Source we may use, open to everyone without a login.
_Avoid_: The prototype, the web experiment

**Source**:
Where Adfeed's ads come from: a Merchant, a Brand or a network. The owner says yes once per Source, never per ad.
_Avoid_: Provider, partner

**Channel**:
A part of Adfeed the Shopper can choose to watch: For You, Shops, or a kind of stored ads such as Free stuff. Each Source belongs to one. Shown only while it has ads.
_Avoid_: Tab, category, playlist

**Free game**:
A full game a store gives away for now. An Ad that costs nothing and earns Adfeed nothing. Game extras, keys and test versions are not Free games.
_Avoid_: Giveaway, freebie

**New makers**:
The Channel for ads that shops and makers send us themselves, for free. The owner checks the shop once. Each Ad earns Adfeed nothing and says that the shop or maker sent it.
_Avoid_: Partners, advertisers, sponsored

**Brand film**:
A video from a Brand's own YouTube channel, played in YouTube's own player with a button to the Brand's store. The owner says yes once per Brand. It earns Adfeed nothing, and there is no deal with the Brand. Not a Brand Ad, which the Brand gives us.
_Avoid_: Commercial, clip, YouTube ad

**Product list**:
The file with a shop's products that Adfeed reads every day, in the format of Google Merchant Center.
_Avoid_: Feed (that is what the Shopper swipes), catalog

### Catalog

**Product**:
A thing someone can buy, independent of who sells it (e.g. one sneaker model).
_Avoid_: Item, listing, ad

**Offer**:
One merchant's terms for a Product: price, currency, availability, ships-to countries, and destination link.
_Avoid_: Listing, deal, price

**Merchant**:
The seller the shopper is handed off to.
_Avoid_: Store, shop, vendor, brand

**Brand**:
The maker of a Product. Not the same as the Merchant selling it.

**Fixture**:
A hand-made, clearly-labelled sample Product used when no real inventory source is available. Never real commercial inventory.
_Avoid_: Mock, dummy, fake product

**Ad**:
In Adfeed: any Feed Item, whether it earns money or not. It always links to a Merchant's own store.
In the phone app: a Feed Item that earns money for Stafeed (Brand Ad, affiliate commission, or pay-per-click), labelled AD. Every Feed Item in For You is an Ad.
_Avoid_: Promotion, listing, organic result

**Brand Ad**:
An ad creative (video or images) supplied by a Brand or Merchant with permission, linked to one or more Products. Shown as supplied, never edited by Stafeed.
_Avoid_: Creative (alone), sponsored post, commercial

**Sponsored**:
An Ad the Brand or Merchant pays Stafeed for directly (per view, click or fixed fee), as opposed to earning through affiliate commission or pay-per-click. Every Brand Ad is Sponsored.
_Avoid_: Promoted, boosted

**Affiliate Ad**:
An Ad for a Product from an affiliate or pay-per-click source, where Stafeed earns on click or purchase.
_Avoid_: Organic product, catalog item

**Not an Ad**:
Phone app only. A Feed Item for a Product that earns Stafeed nothing, shown only inside a Shopping Session to fill gaps when Ads run thin, and labelled as such.
_Avoid_: Organic result, free listing

### Feed

**Feed Item**:
One full-screen card in the feed: a Brand Ad, an Affiliate Ad showing a Product with exactly one chosen Offer, or (only inside a Shopping Session) a Not an Ad item showing a Product with one Offer.
_Avoid_: Card, post, product card (in domain talk)

**For You**:
The permanent default feed, ranked by the shopper's long-term taste. Never changed by a Shopping Session.
In Adfeed: the Channel that mixes the ads of all the others.
_Avoid_: Home feed, main feed

**Shopping Session**:
A named, temporary shopping goal (e.g. "white sneakers under $150") with its own filters and its own taste signals. Many can be kept; one is active at a time.
_Avoid_: Search, query, intent feed

**Not interested**:
A shopper's rejection of a Product: it is hidden permanently, and its Brand and category are ranked lower in the feed where it happened.
_Avoid_: Dismiss, hide, skip

**Skip**:
Swiping past a Feed Item without acting on it. A weak negative signal, unlike Not interested.

### Shopper

**Shopper**:
The person using the app. Anonymous by default; no sign-up needed to browse.
_Avoid_: User, customer, buyer

**Destination Country**:
Where the Shopper wants products delivered. Offers that don't ship there are never shown.
_Avoid_: Region, location, market

**Saved Product**:
A Product the Shopper kept for later, stored with a snapshot (title, image, price, Merchant) so it shows without the feed loaded.
_Avoid_: Favorite, like, wishlist item

**Merchant Handoff**:
Sending the Shopper from a Product to its Merchant to buy. Recorded as an Outbound Click.
_Avoid_: Checkout, purchase, buy button

**Event**:
A recorded Shopper action (impression, skip, save, Not interested, Outbound Click, …) used for ranking and measuring.
_Avoid_: Log, analytics hit
