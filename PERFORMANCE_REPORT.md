# Lighthouse fixes: zyzvennaturals.com theme

Branch `main`, 8 commits on top of `origin/main` (98a6c0a). Nothing is pushed yet.

**Baseline (PageSpeed Insights, mobile):** Performance 28 · Accessibility 92 · Best Practices 92 · SEO 92 · Agentic 3/4.
FCP 2.1 s · LCP 11.9 s · TBT 1,010 ms · CLS 0.267 · SI 10.2 s · 10.7 MB.

**`shopify theme check`:** 159 offences before, 48 after. No new errors were introduced. The remaining 48 were already there:

- 41 RemoteAsset warnings (hardcoded `cdn.shopify.com/s/files` URLs)
- 6 UnusedAssign warnings
- 1 `pagefly-animation.css` missing-asset error
- 1 `footer.liquid` HTML nesting error

> **Not measured yet.** These changes have not been run through PageSpeed. A theme can't be previewed outside Shopify, so the figures below come from the cause of each audit, not from a new test. Use the checklist at the end to measure.

> **Important: the local repo was 26 commits behind the live theme.** I rebased onto `origin/main` before making the later changes. `origin/main` is connected to the live theme, so **pushing `main` deploys to the live site**. Test on an unpublished copy first (see the checklist).

## Commits

| # | Commit | Area |
|---|---|---|
| 1 | `6ca16a2` | LCP hero image, responsive images, image dimensions (CLS) |
| 2 | `4642c65` | Self-hosted Golos Text and Swiper, render-blocking CSS, preconnects |
| 3 | `b106188` | Main-thread work: badge marquee, duplicate analytics, forced reflow |
| 4 | `26cfe5d` | Accessibility |
| 5 | `047e04f` | SEO |
| 6 | `92e8a7b` | Best Practices |
| 7 | `d968dae` | Agentic browsing (WebMCP) |
| 8 | (this file) | Report |

## All 33 items

| # | Audit | Root cause | Fix | Files changed | Status |
|---|---|---|---|---|---|
| A | LCP 11.9 s | The hero texture was a CSS `background-image` (found only after the CSS loaded; 62% of LCP was load delay). A 3.6 MB 1080p video loaded with `preload="auto"`. | Texture is a real `<img>` with `fetchpriority="high"` and a preload header. Video loads after the `load` event, uses ≤720p on mobile, and fades in. | `sections/Hero.liquid` | Fixed |
| A | TBT 1,010 ms | Swiper autoplay every 300 ms (10.7 s of main-thread time in our trace), Swiper loaded everywhere, plus app scripts | See 11–13 | — | Partially fixed (theme part done; apps remain) |
| A | CLS 0.267 | Hero product image had no dimensions (pushed the text down on mobile). Images had `width="100%"`. Google Fonts swap reflowed text. | See 2 and 14 | — | Fixed (theme part) |
| A | Speed Index / FCP | Render-blocking chains, video, master-size images | See 1, 4, 6, 8 | — | Fixed (theme part) |
| 1 | Render-blocking requests | Swiper CSS from jsdelivr, Google Fonts CSS → gstatic chain, localization CSS preloaded as blocking, footer/promo/cart-drawer CSS | Swiper and Golos self-hosted and non-blocking. Localization, cart totals/discounts, footer and BIB-promo CSS load with `media="print" onload`. **Convert Experiences (800 ms) is an app and can't be changed from the theme** (see to-dos). | `layout/theme.liquid`, `sections/footer.liquid`, `sections/bib-homepage-promo.liquid` | Partially fixed |
| 2 | Layout shift culprits | Hero product image without width/height; `width="100%"`/`width="auto"` attributes; font swap; slider init | Real width/height on every `<img>`. A zero-specificity rule keeps the natural aspect ratio. Metric-matched `Golos Text Fallback` font. Swiper core CSS inlined; home-slider pre-sized before Swiper loads. The chat bubble is an app widget, fixed-position, so it doesn't push content. | `Hero`, `assets/base.css`, `layout/theme.liquid`, `home-slider` + 30 files | Fixed (theme part) |
| 3 | Forced reflow | `animations.js` zoom effect interleaved reads and writes; sticky header read `offsetHeight` during upgrade; Swiper init during parse | Reads batched before writes in `requestAnimationFrame`. Header measured in rAF. Swiper initialised only near the viewport. Shopify's `wpm` pixel script reflow is platform code. | `assets/animations.js`, `sections/header.liquid` | Fixed (theme part) |
| 4 | LCP request discovery | Hero image not in the initial HTML | `<img>` in the HTML, `loading="eager"`, `fetchpriority="high"`, and `image_tag preload: true`. The last one sends a `Link: rel=preload` HTTP header on the homepage only, which is discovered even earlier than a `<link>` in `<head>`. | `sections/Hero.liquid` | Fixed |
| 5 | 3rd parties: Error! | Hoppy Currency calls `…myshopify.com/apps/currency-convertor/analytics-track` from `zyzvennaturals.com` and the browser blocks it (CORS). That's the app's bug. | Not fixable in the theme. Report it to Hoppy (see to-dos). Full third-party list below. | — | Needs manual action |
| 6 | Network dependency tree / >4 preconnects | Preconnects to jsdelivr, fonts.shopifycdn.com (unused: fonts are on your own `/cdn/fonts`), googleapis and gstatic, plus duplicates in 6 sections | All theme preconnects removed; nothing needs them now. Font preloaded with `preload_tag`. Any remaining preconnects come from Shopify's `content_for_header`. | `layout/theme.liquid`, 6 sections | Fixed |
| 7 | Efficient cache lifetimes (35 KiB) | jsdelivr Swiper (7-day cache) and app files | Swiper is now a theme asset (long cache). The remaining files are third-party: Facebook `fbevents.js`, Shopify `shop.app`/`wpm` loaders, Convert, EcomSend logo, GoAffPro loader, Ahrefs, Clarity, flagcdn.com, `tabs-by-station.js`. | `assets/swiper-bundle.min.*` | Partially fixed (rest platform/third-party) |
| 8 | Improve image delivery (2,078 KiB) | `img_url: 'master'` (full original) in home-slider (21 cards), home-image, home-image-text, badges, footer, product page | `image_url` + `image_tag` with responsive `widths` and `sizes`; lazy below the fold. Large uploads to re-compress are listed below. | `home-slider`, `home-image`, `home-image-text`, `badge-slider`, `footer`, `main-product`, `cw-homepage-banner`, `customcollections` | Fixed |
| 9 | Legacy JavaScript (19 KiB) | All flagged files are third-party: Klaviyo `sharedUtils`, Facebook `fbevents`, Shopify `wpm`, Forms, Convert | Theme JS is already modern. Nothing to change in the theme. | — | Platform/third-party |
| 10 | LCP breakdown | Load delay (CSS-discovered background) and render delay (blocking CSS/fonts) | Both removed by 1 and 4. Check the breakdown after deploy. | — | Fixed (verify) |
| 11 | Reduce JS execution time (3.4 s) | Badge-slider Swiper autoplay; Swiper parsed on every page; apps | Badge slider is now a CSS transform marquee (no JS). Swiper loads on demand only on pages with sliders. Duplicate GA and Ahrefs removed. | `badge-slider`, `layout/theme.liquid`, `home-slider`, `main-product`, `page-list` | Partially fixed (apps remain) |
| 12 | Minimize main-thread work (8.4 s) | Same as 11, plus apps (Smartlynks 2.8 s, Clarity Brand Agents, Google tags) | Same as 11 | — | Partially fixed |
| 13 | Long main-thread tasks (4) | Same | Same | — | Partially fixed |
| 14 | Images without width/height | 58 `<img>` tags with no or invalid dimensions | Every `<img>` in `sections/`, `snippets/` and `blocks/` now has width/height; theme check `ImgWidthAndHeight` dropped from 58 to 0 | 35 files | Fixed |
| 15 | Minify JavaScript (8 KiB) | Hoppy Currency `script.js` and `instantCovertor.js` (app files) | Theme assets aren't flagged. Nothing to change in the theme. | — | Third-party |
| 16 | Reduce unused CSS (37 KiB) | Swiper CSS on every page; footer/promo/cart CSS blocking | Swiper CSS now loads only where needed; others are non-blocking. `base.css` is shared by all templates and wasn't pruned (risk of breaking other pages). | as in 1 | Partially fixed |
| 17 | Reduce unused JS (501 KiB) | Swiper everywhere; apps (Forms 219 KB, 4× Google tags, Clarity agent, EcomSend runtime) | Swiper on demand. App scripts are injected by Shopify app embeds and can't be deferred from the theme without breaking them (see to-dos). | as in 11 | Partially fixed |
| 18 | Enormous payloads (10.7 MB) | 3.6 MB video, master-size images | Video after load, 720p on mobile; responsive images. Expected under 2.5 MB at first load excluding the video. | as in A, 8 | Fixed (verify) |
| 19 | Non-composited animations | Badge Swiper (filter); announcement text `background-position-x`; Clarity agent avatar | Badge strip is now `transform`-only. The announcement animation doesn't come from any theme file (searched all CSS); it's injected by an app. The avatar is Microsoft Clarity's Brand Agents widget. | `badge-slider` | Partially fixed (rest are apps) |
| 20 | User Timing marks | All are Shopify's own `wpm:*` web-pixel marks, not debug code | No change | — | Informational |
| 21 | Image `[alt]` | Wholesale CTA image had empty alt; `alt` missing on banner, protocol, assessment and Alki images | Alt fallbacks (image alt → heading/product title). Decorative images use `alt=""`. The duplicate marquee set is `aria-hidden`. | `wholesale-cta`, `image-banner`, `protocol-dynamic`, `assessment-template`, `alkisection`, `badge-slider`, `primary-focus` | Fixed |
| 22 | Contrast | See the colour table below | Option A applied (approved) | `templates/index.json`, `sections/footer-group.json`, `Hero`, `zn-newsletter`, `home-slider`, `apps` | Fixed |
| 23 | Identical links | Logo link and an app-injected "Zyzven Naturals" link had the same name but different URLs | Logo link: `aria-label="Zyzven Naturals – home"` | `sections/header.liquid` | Fixed |
| 24 | Incorrect aspect ratio | `width="100%" height="100%"` was read as a 100×100 box (bg.png, Manufacturing, payment icons) | Real dimensions (see 14) | as in 14 | Fixed |
| 25 | Console errors | Hoppy CORS (app); theme bugs: `page-list` called `new Swiper` before it loaded; `alkisection` had `</img>` | Theme bugs fixed; Hoppy needs the vendor | `page-list`, `alkisection` | Partially fixed |
| 26 | JS libraries | Swiper 12 (jsdelivr, floating version); core-js 2.6.12 / 3.32–3.37 bundled by apps | Swiper pinned to 12.2.0 and self-hosted. No jQuery or duplicate library in theme code. The core-js copies come from apps. | `assets/swiper-bundle.min.*` | Fixed (theme part) |
| 27 | CSP, HSTS, COOP, Trusted Types | HTTP response headers | Not faked with meta tags (that could break apps and checkout) | — | Platform-controlled |
| 28 | Baseline features | Theme uses `:has()` (BIB page CSS), `inert` (hero slides), `requestIdleCallback` (feature-detected), CSS nesting (inside Swiper CSS), `size-adjust` (fallback font; ignored where unsupported) | All degrade gracefully | — | Informational |
| — | Third-party cookies / issues panel | Clarity `CLID`, Facebook `fr`, Shop Pay session | App settings | — | Third-party |
| 29 | SEO image alt | Same as 21 | — | — | Fixed |
| 30 | SEO checks | Product pages had 2 H1s (size-chart popup used `<h1>`); Alki template had 2 (image banner); BreadcrumbList printed "Translation missing: …" as the Home name; Organization `url` used `page.url` (empty outside pages); `og:image` used `http:` | Popup heading → h2; image-banner is h1 only as the first section; Home label fixed; root URL; https. Product JSON-LD already comes from `product \| structured_data` (offers and availability included), so no duplicate was added. | `main-product`, `image-banner`, `snippets/structured-data-breadcrumbs.liquid`, `sections/header.liquid`, `snippets/meta-tags.liquid` | Fixed |
| 31 | Agentic: CLS | Same as 2 | — | — | Fixed (theme part) |
| 32 | WebMCP form coverage (6 forms) | The 6 homepage forms had no annotations: header search, search modal, newsletter, mobile country form, mobile language form, cart drawer | `toolname`/`tooldescription` on every storefront form, plus `toolparamdescription` on inputs. Also covers the search page, footer newsletter, header/footer/announcement selectors, warehouse flags, cart page, add-to-cart and contact. Names are unique per page. No `toolautosubmit`, so the user confirms every submission. | 16 files | Fixed |
| 33 | WebMCP tools registered | None | `assets/webmcp.js`: `find_products`, `get_cart`, `add_variant_to_cart`, using the existing `/search/suggest.json`, `/cart.js` and `/cart/add.js`. Only downloaded when `navigator.modelContext` exists; errors swallowed. Low risk: no checkout or account actions. | `assets/webmcp.js`, `layout/theme.liquid` | Fixed |

### Colour changes (item 22)

| Element | Before | After | Ratio |
|---|---|---|---|
| Hero "Shop the System" button text | `#ffffff` on `#d1b08e` | `#1c1c1c` on `#d1b08e` | 2.0 → 8.4 |
| Newsletter "Subscribe" text | `#ffffff` on `#c5b19c` | `#1c1c1c` on `#c5b19c` | 2.1 → 8.2 |
| "Shop by Goal" card titles | Smartlynks link in UA blue `#0000ee` on `#31853c` | Inherits white | 2.0 → 4.6 |
| Judge.me reviews carousel | Black text rendered at 1% opacity (theme reveal-on-scroll on the apps section) | Reveal animation removed from the apps section | — |

Both button colours are theme-editor settings and remain editable. **Visible change:** the reviews block no longer slides in when scrolled into view.

## Third-party scripts and how each was handled

| Script | Loaded by | Main cost | Handling |
|---|---|---|---|
| Google tag `G-QYL8F3V434` (hardcoded) | `theme.liquid` | ~200 KB, duplicate pageviews | **Removed.** The Google & YouTube app already sends to this ID. |
| Google & YouTube (`G-BCEWXF0PQM`, `AW-18553163675`, `GT-MK9452Z`) | App pixel | ~700 KB of gtag | Kept (it's your tracking) |
| Ahrefs analytics | `theme.liquid` (twice) | small | **Deduplicated**, loaded after page load |
| Swiper | `theme.liquid` (jsdelivr) | 10.7 s main thread (autoplay), 155 KB | **Self-hosted, on demand**; badge strip no longer uses it |
| Golos Text (Google Fonts) | `theme.liquid` + 6 sections | 2 origins, blocking CSS | **Self-hosted** |
| Convert Experiences | App embed | **800 ms render-blocking** | Manual: disable if no A/B test is running |
| Smartlynks (SEO internal linking) | App embed | **2.8 s scripting**; injects links that caused contrast/identical-link issues | Manual: consider disabling on the homepage or removing |
| Microsoft Clarity + Brand Agents chat | App embeds (added upstream) | ~470 KB, 2.3 s scripting, animated avatar | Manual: keep Clarity; reconsider Brand Agents |
| Shopify Inbox chat | App embed | chat.js | Kept |
| Judge.me | App embed + block | ~360 KB (incl. Poppins/Marcellus Google Fonts) | Kept; fonts can be switched to "inherit" in Judge.me |
| Klaviyo | App embed | 178 KB, legacy JS | Kept |
| EcomSend / "cwillsendwill" popup | App embed | 94 KB runtime + 88 KB logo PNG | Manual: compress logo |
| Shopify Forms | App embed | 234 KB, 219 KB unused | Manual: disable if not used on the homepage |
| Hoppy Currency | App embed | CORS console error, unminified JS | Manual: report to the vendor |
| GoAffPro | App embed (pixel) | small | Kept |
| Facebook, TikTok, Bing, Clarity pixels | Customer events (sandboxed) | ~320 KB | Kept |
| flagcdn.com | `country-flag` section | tiny, short cache | Kept (could be self-hosted later) |

## Manual to-dos

1. **Before uploading:** this branch is ahead of `origin/main`. Don't push `main` until the unpublished-theme test passes; the live theme is connected to it. If anyone edits the live theme in the admin first, run `git pull --rebase` before pushing.
2. **Convert Experiences:** if no experiment is running, disable its app embed (Online Store → Themes → Customize → App embeds). This is the biggest remaining render-blocking item (≈0.8 s).
3. **Smartlynks:** exclude the homepage, or disable it (2.8 s of JS). It also wraps text inside product cards in links.
4. **Microsoft Clarity "Brand Agents"** embed: disable unless you use it; keep the `clarity_js` embed.
5. **Shopify Forms** embed: disable if no Shopify Form is on the page (234 KB).
6. **Hoppy Currency:** report the CORS error on `/apps/currency-convertor/analytics-track` to the developer.
7. **Judge.me:** set the widget font to "inherit theme font" to stop it loading Poppins and Marcellus from Google.
8. **Re-upload compressed** (keep the same filenames, target under 200 KB). These were the heaviest homepage files:
   - `organic-herbal-tea-for-women-caffeine-free-loose-leaf-1.jpg` (307 KB transferred)
   - `digest_health_wellness_bundle_…png` (236 KB)
   - `hair_growth_alopecia_bundle.png` (195 KB)
   - `98695299-AFE3-49DE-91C2-EBF492869C8A_1_…png` (163 KB)
   - EcomSend popup logo `Rn7QbZSPNu5w02u4VdcxiZsceyYdUHyUA37rMevL.png` (88 KB, shown far smaller)
9. **Hero video:** the uploaded video is 1080p. A shorter or lighter 720p/1080p encode (under 2 MB) would cut desktop data further.
10. **Google Search Console:** after deploy, request re-indexing and check that the Product, BreadcrumbList and Organization rich results validate.

## Test checklist

1. `shopify theme push --unpublished --theme "Perf test"` from this folder, or upload a ZIP: Online Store → Themes → Add theme → Upload. Then **Customize** it once and check that the homepage looks the same.
2. Click through on mobile and desktop:
   - Hero (texture shows at once, video fades in after load)
   - Announcement bar
   - Badge strip scrolls
   - Both "Shop Our Best Sellers" / "Shop by Goal" sliders swipe and the arrows work
   - Add to Cart from the slider opens or updates the cart drawer
   - Currency/country flags switch
   - Newsletter submits
   - Chat opens
   - Judge.me reviews show
   - Footer
   - Product page: gallery, variant picker, add to cart, recommended slider, size-chart popup
   - Collection page filters
   - Cart, then checkout
3. Open the preview link (`?preview_theme_id=…`) in Chrome DevTools: Console has no new errors; Network shows no `jsdelivr` or `fonts.googleapis` requests; Swiper loads only on pages with sliders.
4. Run [PageSpeed Insights](https://pagespeed.web.dev/) on the **preview URL** for the homepage, a product page (e.g. `/products/alki-detox-moringa-herbal-tea`) and a collection page, on **mobile and desktop**. Note LCP, CLS, TBT and the LCP breakdown.
5. Run Lighthouse again on the same three pages to confirm Accessibility, Best Practices, SEO and Agentic Browsing.
6. If everything passes: publish the test theme, or push `main` so the GitHub-connected live theme updates.

## Follow-up: mobile performance (Dec 2026)

| Change | Commit |
|---|---|
| Image alt on decorative home-image art, search button label + 24px target, Judge.me link contrast (#5e5e5e) | 16adbf0 |
| Hero video on phones starts on first touch/tap/key (desktop unchanged) | b6a9380, fc61426 |
| Hero product image: `fetchpriority="high"` + preload | 94a35ca |
| Announcement bar on phones starts rotating on first interaction (desktop and editor settings unchanged) | b33f57c |
| Microsoft Clarity Brand Agents ("Shop with AI" chat) app embed switched off, approved by owner; Clarity analytics stays on | ede55a4 |
| Convert Experiences app embed switched off, approved by owner (re-enable in App embeds before running an A/B test) | eeaacf7 |

Owner actions outside the theme:
- EcomSend "Subscribe & Save" popup: delay to 15–20 s, scroll or exit intent (main cause of mobile Speed Index).
- Two GA4 properties (G-QYL8F3V434, G-BCEWXF0PQM) plus GT-MK9452Z and AW-18553163675 all load gtag.js; consolidating in Google & YouTube / Customer events cuts mobile blocking time.
- Hoppy Currency: ask support to send analytics to the primary domain (CORS console error, Best Practices).
