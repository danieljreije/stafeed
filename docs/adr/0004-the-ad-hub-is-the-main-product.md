# The ad hub is the main product

On 2026-12-24 the owner chose Adfeed, the ad hub, over the paid-ads phone app. Adfeed is one free web app, open to everyone without a login, that collects ads from every source whose rules allow it. It began as a side experiment and is live at https://adfeed.pages.dev; its plan is spec #76. The phone app (Flutter, spec #1) is paused, not deleted, because the owner may return to it.

A hub with all ads breaks ADR-0002, which lets For You show only ads that earn money. So ADR-0002 now covers the phone app only. In Adfeed an ad may earn nothing, and its label says so.

Two rules from the owner shape every Adfeed source. Every ad links to a real store where people can go and buy: no store link, no ad. And the owner never checks single ads: they say yes once to a source (a shop, a brand or a network), then automatic checks and filters decide what is shown. That needs a database of ads, on Supabase as in ADR-0001. Shopify's catalog is the exception: its terms forbid building a standing product database without consent, so those ads are fetched live and only the filters apply to them.

What this costs: some bad ads will get through without a person looking, so every ad needs a report link and a whole source must be easy to switch off. Sources whose ads each need a check by hand, such as old films, do not fit.
