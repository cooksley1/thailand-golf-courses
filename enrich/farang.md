# Farang Golf Clubhouse: integration check

Checked 23 Dec 2026 by web search and public page fetch only. No sign-in, no account, nothing behind a login.

## Conclusion

Link out only. There is no legitimate way to integrate Farang Golf Clubhouse content into thailand-golf-courses.pages.dev without Farang Golf's permission. No public API, RSS or Atom feed, embed, widget or oEmbed endpoint was found on clubhouse.faranggolf.com or faranggolf.com, and no terms page granting reuse was found.

## What exists

### Clubhouse: https://clubhouse.faranggolf.com/

- A JavaScript web app (installable, with a "ME-menu" and notifications, per its home page). Meta description: "Find golfers to play with in Thailand. Join rounds, meet players, and talk golf, travel and nightlife."
- The public home page preview shows some content without login: a featured deal ("Silverlake Links Night Golf Deal", ฿3,000 at check time) and a few round post titles with member names and ages. It then shows "Loading…", so the full board is app-driven.
- Guide pages repeatedly say the current best offer per course, Harri's own rounds, and finding playing partners live in the Clubhouse, with "Join the Clubhouse" calls to action. That points to joining (an account) for the useful detail: offers, joining rounds, posting.
- No public, indexable round or offer pages were found: a `site:clubhouse.faranggolf.com` search returned no results, and no sitemap is declared for the subdomain.
- Images are served from a Supabase storage bucket. That is their internal backend, not a public API. Do not reverse-engineer it, reuse any anon key found in page code, or scrape the app's data calls. None of that is offered for third-party use.

### Main site and guide: https://faranggolf.com/

- Public marketing and guide site for a licensed Thai tour operator (home page cites TAT Nr. 14/05073; Harri and Kate, per https://faranggolf.com/about.html).
- Guide index: https://faranggolf.com/guide/ lists five course reviews at check time:
  - https://faranggolf.com/guide/laem-chabang-international-country-club-review
  - https://faranggolf.com/guide/alpine-golf-club-review
  - https://faranggolf.com/guide/katathong-golf-resort-and-spa-review
  - https://faranggolf.com/guide/royal-bang-pa-in-golf-club-review
  - https://faranggolf.com/guide/nikanti-golf-club-review
- Each review is a full original article with photos and video, and pushes current prices and partner-finding into the Clubhouse. The videos embedded in reviews are YouTube embeds. That is YouTube's embed system, not a Farang Golf embed offer.
- Sitemap: https://faranggolf.com/sitemap.xml lists 11 URLs (home, plan, packages, about, guide index, one review). It is out of date against the guide index, and lists no feed, terms or privacy page.
- Feed probes: https://faranggolf.com/feed.xml and https://faranggolf.com/rss.xml both returned 404. The clubhouse equivalent returned no readable feed content (app shell). No feed link was found on the home, guide or review pages fetched.

### Robots and terms

- https://faranggolf.com/robots.txt: Cloudflare-managed signals plus `User-agent: * / Allow: /` and the sitemap line. Signals: `search=yes, ai-train=no, use=reference`.
- https://clubhouse.faranggolf.com/robots.txt: the same Cloudflare signals and `Allow: /`, then the app shell. No sitemap line, no path restrictions.
- `Allow: /` and `search=yes` permit crawling and search indexing with hyperlinks and short excerpts. They do not grant republication, embedding, scraping into another site's database, or reuse of posts, offers, photos or reviews. `ai-train=no` is an express reservation against AI training use.
- No terms of use, privacy policy or copyright licence page was found via search, the sitemap, or the home, about, guide and review pages fetched. Absence of terms is not permission. Default copyright applies to their text, photos and member posts, and member posts also carry those members' rights and personal data.
- Iframe framing headers (X-Frame-Options, CSP frame-ancestors) cannot be read from page-text fetch, so whether an iframe would even load is unverified. It does not matter: framing their app inside another site without an offered embed or permission is not a legitimate integration route, and login, cookies and app navigation would break or confuse users anyway.

## Can it be integrated without permission?

No, beyond ordinary linking:

- Allowed without asking: plain hyperlinks to https://clubhouse.faranggolf.com/ and to individual guide reviews, with your own short factual label (for example "Harri's Alpine review on Farang Golf" or "Find playing partners in the Farang Golf Clubhouse"). Short excerpts for search-style reference sit inside their robots signals. Keep it to a title and a link, not copied paragraphs, ratings tables or photos.
- Not available: API, feed, widget, oEmbed, affiliate or partner programme. Searches for those terms against Farang Golf returned nothing from Farang Golf itself.
- Not legitimate without permission: scraping rounds or offers (public preview or app data calls), mirroring posts or prices, hotlinking their Supabase images, iframing the Clubhouse, or presenting their community activity as content of thailand-golf-courses.pages.dev. Prices and offers also move, so copied figures would go stale and could mislead.
- With permission, integration could be simple: ask Harri and Kate for a feed, embed or partner link arrangement. Public contact emails seen in their YouTube descriptions: faranggolf@gmail.com (recent videos) and farang@faranggolf.com (older videos). A small free site sending them golfers is a reasonable pitch. Until they say yes, assume no.

## Recommendation

1. Link out only. Add a clear Farang Golf panel where partner-finding and offers belong: what the Clubhouse is, that current offers and Harri's rounds are there, and a button to https://clubhouse.faranggolf.com/. On course pages that match, link the specific guide review listed above.
2. Remove the site's own "Clubhouse" board, or rename and re-scope it. The current tab already says "Inspired by Farang Golf Clubhouse. Own board, no copied content", which is honest, but it splits a small community, invites spam and moderation work, and the name trades on theirs. If the board has real users, keep it under a distinct name (for example "Community board") with no Farang branding. If it is empty or near-empty, remove it and let the link-out panel do the job. Keep any separate rounds feature that holds the site's own data.
3. Do not build a scraper, iframe or Supabase reader. If live Farang rounds or offers inside the site are wanted, email Farang Golf first and integrate only what they offer in writing.
