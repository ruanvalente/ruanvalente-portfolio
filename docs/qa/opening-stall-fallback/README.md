# #137 — Home fallback after a pre-frame ribbon stall

Base: `34bf5fc`. The opening already handles HTTP/media errors and keeps a 4.2 s last-resort timeout. On the base, a pending media response can emit the browser’s [stalled event](https://html.spec.whatwg.org/multipage/media.html#event-media-stalled) without a decoded frame or a fatal error. Chromium reproduced that case. Both clips already have MP4 metadata before the payload and run for 2.625 s.

The candidate uses that signal only before the first decoded frame or playback and only if the visitor is not reading the quote. Once the ribbon can play, a stall does not end it early. Media errors also respect the reading hold, keeping Escape and Skip available. The assets, media URLs, autoplay, 950 ms SSR cover deadline, 4.2 s fallback and 250 ms exit delay are unchanged. Browser support for the timing of `stalled` varies; the timeout still protects the case where no event arrives.

## Local comparison

Chromium headless 158.0.8127.0 on Linux, Next.js 16.5.1 production builds, warm HTTP application servers, cold browser contexts, sequential loads and alternating order within pairs. Desktop EN: 1440×900; mobile-sized PT-BR: 390×844. This is viewport QA, **not an iPhone, Android device, Safari or field measurement**.

Normal requests had no added delay; the recoverable media fixture added 750 ms to the request; the stalled fixture held the response for 9 s; missing media returned 404. The reduced-motion and delayed-script controls did not request video; the latter held JavaScript chunks for 1.25 s. No timing probe changed application timers. Two animation frames and a hit test estimate the first visible cover, available Skip and uncovered Home; the native video-frame callback captures the first ribbon frame. These are not Lighthouse LCP or a physical filmstrip measurement.

All [40 samples](samples.csv) are retained in order. No page errors or late re-cover were observed. Times below are ms from navigation: median (range), with one-sample ranges shown. Playback counts after a startup fallback are intentionally not treated as media comparisons.

| Profile | Condition | Mounted panels (A → B) | First ribbon frames (A → B) | Home A | Home B |
| --- | --- | --- | --- | ---: | ---: |
| desktop | normal | 2/2 → 2/2 | 2/2 → 2/2 | 3873 (3736–4011) | 4546 (4341–4750) |
| desktop | slow | 2/2 → 2/2 | 2/2 → 2/2 | 4915 (4713–5117) | 4623 (4257–4990) |
| desktop | stall | 3/3 → 3/3 | 0/3 → 0/3 | 5332 (5145–5343) | 3846 (3794–3882) |
| desktop | missing | 1/1 → 1/1 | 0/1 → 0/1 | 1406 (1406–1406) | 1480 (1480–1480) |
| desktop | reduced | 0/1 → 0/1 | 0/1 → 0/1 | 541 (541–541) | 375 (375–375) |
| desktop | late-js | 0/1 → 0/1 | 0/1 → 0/1 | 1210 (1210–1210) | 1339 (1339–1339) |
| mobile | normal | 2/2 → 2/2 | 2/2 → 2/2 | 4338 (4057–4619) | 4225 (4115–4335) |
| mobile | slow | 1/2 → 2/2 | 1/2 → 2/2 | 3460 (1904–5016) | 5166 (5118–5215) |
| mobile | stall | 1/3 → 3/3 | 0/3 → 0/3 | 1528 (1460–5428) | 4612 (4502–4845) |
| mobile | missing | 1/1 → 1/1 | 0/1 → 0/1 | 977 (977–977) | 1266 (1266–1266) |
| mobile | reduced | 0/1 → 0/1 | 0/1 → 0/1 | 658 (658–658) | 928 (928–928) |
| mobile | late-js | 0/1 → 0/1 | 0/1 → 0/1 | 1219 (1219–1219) | 1300 (1300–1300) |

### What the evidence supports

- **Desktop, no frame after native `stalled` (three paired events):** signal → uncovered Home **1,043 ms (1,029–1,056) → 37 ms (30–42)**. The page got out of the way after the stall instead of waiting for the whole fallback.
- **Mobile-sized PT-BR:** the only pair with a native stall in both arms measured **1,008 ms → 34 ms** from signal to Home. The other two base samples never mounted a panel because the existing first-paint fallback had already exposed the Home; those are retained above and do not demonstrate a mobile speedup. All three candidate stall exits took 34–37 ms after the signal.
- When playback started in the normal or recoverable fixture, it completed in both versions. The healthy time-to-Home varied with startup; this is **not a general speedup claim**. The candidate keeps the very early 404 fallback, reduced motion and no-late-cover behavior.
- Initial Home JavaScript budget: **243,663 B gzip** (14 scripts) in both routes and builds, below 250,000 B. The lazy panel chunk is about 128 B larger compressed. The opening, quotation, language content and SEO HTML are otherwise unchanged.

## QA

- Opening unit suite: 15/15. Lint, formatting, type check and production build passed.
- First candidate Playwright run: 19/23 (opening, Home, and Home motion). Isolated rerun of the four failures: baseline 3/4, candidate 1/4. The before-hydration cover case failed on both; scroll and missing-media assertions failed again on the candidate in this rerun. No MP4 request was present in the original four failed candidate traces. The admission/timing-sensitive failures are unresolved; do not treat this run as passing browser CI or as proof of a candidate regression.
- Additional independent Chromium smoke passed in both languages: Home/metadata without JS, a cold experience anchor, opening on navigation and reload, Skip and Escape with focus restored, and no additional document request. This is desktop Chromium with desktop and mobile viewports, not physical-device or Safari QA.
