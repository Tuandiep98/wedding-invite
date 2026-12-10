# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A static Vietnamese wedding invitation website for "Tuấn Điệp & Thu Thảo". No build system — pure HTML/CSS/JS served directly in the browser.

One `index.html` renders **3 invitation variants** plus **per-guest personalization**, both driven by the URL:

| Variant (`eventId`)     | Date                 | Notes                                                                         |
| ----------------------- | -------------------- | ----------------------------------------------------------------------------- |
| `nha-gai` (Lễ Vu Quy)   | Sun 11/10/2026 11:00 | bride's name + family shown first, Hero = `save-the-date-poster.jpg`          |
| `nha-trai` (Lễ Tân Hôn) | Tue 13/10/2026 10:30 | Hero = `save-the-date-1310.jpg` (text centered, `heroPosition: "center 30%"`) |
| `bao-hi` (Lễ Thành Hôn) | Sun 20/12/2026 17:00 | default variant; Nhà hàng Vườn Cau (HCM). Rendered by its **own page `bao-hi.html`** (see below), not by `index.html` |

## Development

No build step required. Serve with any static file server:

```bash
npx serve .
# or
python -m http.server 8080
```

Plain static servers only understand the query form of links (`/?e=nha-gai&k=phu`). Opening `index.html` via `file://` also works with the query form.

## URLs and routing

- **Site:** `https://tuandiepthuthao.date/` (GitHub Pages + custom domain, domain registered at Cloudflare). `WEDDING_SITE_URL` in `js/events.js`; `links.html` always builds links on it.
- **Short form (sent to guests):** `?{guestCode}`, e.g. `/?phu`. The event is inferred from the guest (`event` or the list's `defaultEvent`), which is why `js/guests/*.js` load synchronously in `<head>` **before** `events.js`. Extra params appended by Zalo/Facebook (`fbclid=…`) are ignored.
- **Pretty form:** `/{eventId}/{guestCode}`, e.g. `/nha-trai/phu`. Needs a host rewrite to `index.html`: `_redirects` (Netlify/Cloudflare Pages) and `vercel.json` are included.
- **Query form:** `?e={eventId}&k={guestCode}`. Works on any host; `links.html` uses it only when a guest gets a variant other than their default. On GitHub Pages, `404.html` converts pretty links (`/nha-trai/phu` → `?e=nha-trai&k=phu`, `/phu` → `?phu`) with JS, but that response is HTTP 404 with no `og:*`, so Zalo/Messenger show no preview. Always send the short or query form.
- `js/events.js` resolves the route into `window.WEDDING_ROUTE` (`{ eventId, code }`). An unknown event falls back to `WEDDING_DEFAULT_EVENT` (`bao-hi`). An unknown or missing code shows the generic "Quý khách" invite.
- When the resolved event is `bao-hi`, an inline script in `index.html` right after `events.js` does `location.replace("bao-hi.html?e=bao-hi&k=<code>…")` (keeps `n`/`x`/`m` params and the hash). So the bare root URL also lands on `bao-hi.html`. Link previews still come from `index.html`'s `og:*` (crawlers do not run JS).
- An inline script at the top of `<head>` injects `<base href>` when the path contains an event segment, so relative `css/`/`js/`/`assets/` URLs still resolve. `main.js` `fixHashLinksUnderBase()` re-points `#section` anchors to the current path.
- The Hero `<img id="hero-photo">` has no `src` in HTML. An inline script right after it sets `src` from the event config during parse, so the default photo is never downloaded for poster variants. `<noscript>` provides the fallback. On landscape screens (`min-aspect-ratio: 1/1`) the portrait photo is shown whole in the center (`heroPosition` ignored) and `.hero::before` fills the sides with the same image blurred and wine-tinted, via `--hero-bg` set by that inline script (absolute URL, since `url()` in a custom property resolves against `css/`).

## Architecture

- `index.html`: all content and structure. Sections: Ring intro gate, Hero, Invite card (guest line, families, countdown, ceremony, time card, calendar, venue), Rings, Gallery, Gift + RSVP, Footer.
  - Values that change per variant or per guest are marked with `data-bind="…"` or stable ids (`invite-time-card`, `calendar-body`, `venue-name`, `rsvp-form`…). Their HTML text is only a default. JS overwrites it.
- `js/events.js`: `window.WEDDING_EVENTS` config per variant + route resolution. Loaded **synchronously** in `<head>` (the Hero inline script needs it).
- `js/lunar.js`: `window.solarToLunar(d, m, y)` (Hồ Ngọc Đức algorithm, UTC+7). `applyEvent()` uses it for the "Tức ngày … năm Bính Ngọ" line under the time card (`data-bind="lunar"`). Loaded with `defer` before `main.js`.
- `js/guests/nha-trai.js`, `js/guests/nha-gai.js`: guest lists pushed into `window.WEDDING_GUESTS`. Loaded **synchronously** in `<head>` before `events.js` (short links need them to pick the event).
- `js/main.js`: Vanilla JS IIFE. `applyEvent()` and `applyGuest()` run first, then the existing modules:
  - Countdown targeting `EVENT.iso` (skipped when `iso` is null).
  - Ring intro gate (native `<dialog>`, box opens → ring flies to hand → proposal photos → Hero). Shown once per session **per link** (`sessionStorage` key `ringGateSeen:<event>:<code>`).
  - Scroll reveal, gallery caption effects, rings merge scroll, photo viewer, music toggle, RSVP submit guard.
  - Photo viewer: every `[data-lightbox]` button opens PhotoSwipe (`openViewer()`). Slides are built at open time from the button's `<img>` (`width`/`height` attrs required) and `.gallery__caption-title`/`-desc` (falls back to `alt`). Phones get edge-to-edge images; ≥768px uses `paddingFn` margins. Icons, caption gradient and colors live in `.pswp--wedding` / `.pswp__caption` in `style.css`. If the CDN fails, the click opens the raw image in a new tab
  - Month calendar is generated by `buildCalendar()` from the event date (weeks start Monday).
- `css/style.css`: design tokens in `:root` + all styling. A global `[hidden] { display: none !important }` lets JS toggle components regardless of their `display`. `.hero--poster` visually hides the Hero text (kept for screen readers) when the photo already has names/date printed on it.
- `links.html` + `js/links.js`: **internal page for the couple** (`noindex`, not linked from the site). Features:
  - Search guests with diacritics stripped (name, alias, code, group).
  - Pick the variant per guest, copy the link.
  - "Đã gửi" checkboxes stored in `localStorage` (per origin). On `*.github.io` a button copies a `links.html#sent=<side>:<code>,…` link that re-imports them on the new domain.
  - Warns about duplicate or missing codes.

### Báo hỉ page (`bao-hi.html`)

Separate redesign in the "red champagne" style (wine `#511419`, cream `#ece4d8`, gold `#b58b2f`), modeled on a chungdoi.com minimalist template. It shares `js/events.js`, `js/guests/*.js`, `js/lunar.js`, `assets/music.mp3` and PhotoSwipe with `index.html`, and nothing else: editing `bao-hi.html` / `css/bao-hi.css` / `js/bao-hi.js` never affects `nha-trai`/`nha-gai`.

- Flow: envelope-style cover `<dialog id="bh-gate">` ("Mở thiệp", opened inline during parse, once per session per guest: `sessionStorage` `bhGateSeen:<code>`; clicking starts the music) → Hero envelope with a polaroid sliding out (`html.bh-play` triggers the intro) → invite card (families, couple, guest line) → 3D coverflow album → party card (time, lunar date, countdown, calendar, Google Calendar link, RSVP button) → venue + lazy Google Maps iframe → gift QR cards → footer.
- Auto-scroll (`initAutoScroll`): starts ~1.6s after the cover closes (or ~3.2s after load when the cover was already seen and the page is at the top), 40px/s on phones, 48px/s ≥768px. Any wheel/touch/pointer/key input stops it for good (no toggle button, by request). Paused while the RSVP dialog or PhotoSwipe is open or the tab is hidden; off with `prefers-reduced-motion`. The cover dispatches `bh:opened` on `document` when it is removed.
- `js/bao-hi.js` re-implements (copies) guest lookup, calendar, gift QR, PhotoSwipe config and RSVP submit from `main.js`; keep both in sync when changing shared behaviour. RSVP is a `<dialog id="bh-rsvp">` posting to the same `WEDDING_RSVP_URL` with `event=bao-hi`.
- Coverflow (`initCoverflow`): slides are `button.bh-cf__slide` with `--ar` (album image w / h), `data-full` (the `-m` file), `data-srcset`, `data-w`/`data-h` (largest file), `data-thumb`, optional `data-desc`; `<img alt>` is the caption. Slide width = `min(--cf-h × --ar, 86%)`, so landscape photos keep their ratio (shorter, not cropped). Only the first slide has `src`; the others use `data-src` and `layout()` loads the ones within 4 steps of the centre. Autoplay 3.8s only while on screen, paused on hover/drag/hidden tab/open viewer, 7s hold after user interaction; tapping the centre slide opens PhotoSwipe, a side slide moves to it.
- Album files: every photo has 4 webp in `assets/bao-hi/album/`: `<id>-s` (180px tall, thumbnail strip), `<id>-c` (900px tall, coverflow; `gallery-5-c` is also the Hero polaroid), `<id>-m` (long edge 1800, ~30-220KB, what phones load in the viewer), `<id>-l` (long edge 2700, desktop/zoom; skipped when the source is not bigger than `-m`). Generated with Pillow (LANCZOS, quality 62/72/74/80, sources are sRGB). Order (26 photos, chosen by the couple): chibi photo (`gallery-10`), ring-on-hand photo (`proposal-2`), studio photos (`gallery-5`, `-3`, `-2`, `-4`, `-6`), welcome sign (`le-15`), white áo dài (bride alone first: `le-13`, `le-16`; then the couple: `le-03`, `-12`, `-10`; the two confetti photos `le-01`, `-02` close the group), invitation and shoes (`le-14`), red áo dài (groom alone first: `le-18`, `-19`; bride, starting at the gate: `le-05`, `-04`, `-11`; the couple: `le-09`, `-08`, `-07`; meeting both families `le-17` closes the group), and last the gown and suit under the dragon-phoenix arch (`le-20`, the version the couple picked; it replaced `le-06`). The first slide's `<img>` uses `src`, the rest `data-src` (loaded as they come near the centre). The earlier 25 wedding-day photos (`cuoi-*`) were removed by request; do not reuse that prefix (browsers may have cached the old files). `proposal-moment-1` is left out on purpose.
- Viewer thumbnail strip (`registerThumbs`): one row of `-s` images under the PhotoSwipe caption, active one gold-bordered and scrolled to the centre, click jumps to it; `paddingFn` leaves room for it (bottom 68 on phones, 180 on ≥768px).
- Wine cards: paper texture `assets/bao-hi/paper.jpg` (multiply) + gold hairline + offset shadow. Flowers (`.bh-deco--*`, `data-parallax`) overhang card edges and stay hidden until the first `[data-reveal]` of their `<section>` gets `.is-in` (`initReveal` adds it to the flowers too; the fade uses `translate`/`scale`, not `transform`, which parallax sets inline); on phones `.bh-page` clips horizontally, on ≥768px flowers may spill outside the paper column.
- Assets in `assets/bao-hi/` (envelope back/front split from one image so the photo sits between them, seal, flower PNG→webp, paper, album webp). Bump the `?v=` query on `css/bao-hi.css`, `js/bao-hi.js` and `events.js` in `bao-hi.html` when deploying changes.
- Fonts: Alex Brush (couple names, `--bh-font-couple`, same script as the `index.html` invite), Viaoda Libre (titles, guest name, numbers), Cormorant Garamond (body), The Nautigal (script accents), Be Vietnam Pro (bank details).

## Guest data

Each entry in `js/guests/*.js`:

```js
{ code: "hieu", name: "Hiếu", xung: "bạn", alias: ["hà nội"], event: "bao-hi" /* optional */ }
```

- `code`: unique across **both** files. Use a group suffix for duplicate names (`tu-cty`/`tu-dh`).
- `name`: shown on the invite. `xung` (default "bạn") is used in the invite sentence.
- `minh` (optional): how the couple refers to themselves to this guest. Default is derived from `xung` by `selfPronoun()` in `main.js`: em/cháu → "anh chị", ông/bà/cô/chú/bác/dì/cậu/mợ/thím → "chúng cháu", anh/chị → "chúng em", otherwise "chúng mình". Links without a guest use "quý khách" / "chúng tôi". In HTML, pronouns are `data-bind="xung"`/`"minh"` (and `"Xung"`/`"Minh"` capitalized for sentence starts); never hardcode "bạn"/"chúng mình" in copy.
- `alias`: search-only notes/nicknames for `links.html`. Never displayed on the invite.
- `event`: overrides the list's `defaultEvent` (groom's list → `nha-trai`, bride's list → `nha-gai`).
- If an original name contains a parenthetical note, confirm the display name with the user before adding it.

## Customization Points

| What                                                  | Where                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Dates, times, venues, wording, Hero photo per variant | `js/events.js` (`iso`, `time`, `venue: { name, address, mapQuery }`, `ceremony`, `inviteVerb`, `lead`, `heroImage`, `heroPoster`, `heroPosition`, `firstSide`). When swapping a poster, resize to ~1718×2576 JPEG first and re-check `heroPosition` so the printed text is not cropped on portrait screens (landscape shows the whole photo)                                                                                                                                                                                                                                                                                           |
| Gift QR (bank transfer)                               | `window.WEDDING_GIFT` in `js/events.js` (`trai`/`gai`: `{ bankId, bankName, account, holder }`, `null` shows "Sẽ cập nhật"). `renderGift()` in `main.js` builds the VietQR image URL (`img.vietqr.io`, `compact` template) with the guest name pre-filled as the transfer note, orders cards by `firstSide`, and wires the "Sao chép STK" button                                                                                                                                                                                                                                                                   |
| Link preview + favicon                                | `assets/og-bao-hi.jpg` (1200×630, wine panel + wedding photo, rendered from HTML with headless Chrome) in the `og:*` meta of both `index.html` and `bao-hi.html`. Crawlers don't run JS, so every link to the root (`?mã`, `?e=bao-hi&k=mã`) previews with `index.html`'s tags, which now say báo hỉ (the October ceremonies are over). The old October card `assets/og-image.jpg` is kept but unused. `og:image` is absolute (`https://tuandiepthuthao.date/…`) with a `?v=` query: bump it when the image changes so Zalo/Facebook refetch. `favicon.ico`, `assets/favicon-32.png`, `assets/apple-touch-icon.png` (囍 gold on dark red), `theme-color`                                                                                                                                                                                                                                                                              |
| Open TODOs                                            | none                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Guest lists                                           | `js/guests/nha-trai.js`, `js/guests/nha-gai.js`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Couple names                                          | `COUPLE` in `js/main.js` + defaults in `index.html`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Ring intro gate photos + SFX                          | `assets/ring-box.webp`, `assets/ring-box-open.webp`, `assets/ring-fly.webp`, `assets/proposal-ring.webp`, `assets/proposal-moment-*.jpg`, `assets/open.mp3`, `assets/whoosh.mp3`                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| RSVP form                                             | Submitted in the background (`fetch`, guest stays on the page) to a Google Apps Script Web App that writes to a Google Sheet. Script source: `apps-script/rsvp.gs` (paste into the Sheet's Apps Script, deploy as Web App, access "Anyone"). Put the `/exec` URL in `window.WEDDING_RSVP_URL` (`js/events.js`); empty shows "Chưa mở nhận xác nhận". Hidden fields `event` and `guest` identify the submitter; the same event+code resubmitting updates its row. Hidden `website` field is a bot honeypot. After editing `rsvp.gs`, redeploy as a **new version** of the same deployment so the URL stays the same |
| Gallery images                                        | `index.html` `.gallery__panel` (real photos `assets/gallery-*.jpg`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Gallery video                                         | `index.html` `.gallery__video` → `assets/video.mp4` (H.264/AAC, faststart, `preload="none"`) + `assets/video-poster.jpg`. iPhone .MOV is HDR (HLG): convert to SDR first with `avconvert --preset PresetHighestQuality` (local ffmpeg has no zscale), then `ffmpeg -c:v libx264 -crf 25 -movflags +faststart`. Playing the video pauses the background music and resumes it on pause/end (`main.js`)                                                                                                                                                                                                               |
| Background music                                      | `index.html` `assets/music.mp3` ("Bắt Đầu Chúng Ta", made on Suno), `<audio id="bg-music">` in `index.html`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

## External Dependencies

All loaded via CDN — no npm install needed:

- **Google Fonts**: Cormorant Garamond, Be Vietnam Pro, Playfair Display, Alex Brush, Dancing Script
- **PhotoSwipe 5.4.4** (jsDelivr, UMD core + lightbox + CSS): full-screen photo viewer
- **Google Apps Script + Google Sheet**: RSVP storage (`apps-script/rsvp.gs`)

## Conventions

- All animations respect `prefers-reduced-motion` media query
- Mobile-first responsive; breakpoints at `480px` and `768px`
- `clamp()` used for fluid typography
- Ring gate uses native `<dialog>`; the photo viewer is PhotoSwipe (the only JS library)
- No JS framework — keep it vanilla (ES5-style `var`/functions, matching `main.js`)
- Guest names are inserted with `textContent`/text nodes, never `innerHTML`
- No em dash (`—`) in visitor-facing text; use `·` or commas
