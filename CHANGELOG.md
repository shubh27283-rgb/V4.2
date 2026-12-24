## v4.1.1 — 24 December 2026

### Fixed
- **Dead sign-out button on Profile.** `#profileSignOut` (in `.profile-hero`) had no
  listener; `wireProfile()` now wires it alongside `#signOutBtnProfile`.
- **Sign-in failures were swallowed.** `#googleSignInBtn` used a bare
  `.catch(() => toast("Sign-in cancelled."))`; `#toast` lives inside `#app`, which is
  hidden behind the gate. It now routes through `handleAuthError()` / `setAuthNotice()`,
  so domain-authorisation, offline and disabled-provider cases surface on the gate,
  and the redirect fallback is reachable.
- **Stale local data on sign-out.** `doSignOut()` only removed `cq-cache` (never
  written). It now clears `cq-cache`, `cq-entries`, `cq-meta` and `cq-profile`, so a
  second user on a shared browser no longer inherits the previous account's drafts.
- **Stale wax-seal state on date switch.** `sealState()` ran only at boot; it now also
  runs inside `hydrateEditor()`, so switching dates refreshes the seal visual.
- **Boot fade snapped under a season theme.** `html[data-season] .boot { opacity:1
  !important }` outranked `#loadingScreen.boot.is-done { opacity:0 }`. Added an
  explicit `html[data-season] .boot.is-done` override so the fade-out runs.
- **Duplicate Service Worker registration.** `sw.js` was registered by both `app.js`
  (`registerSW()`) and an inline IIFE in `index.html`, each with its own
  `updatefound`/`SKIP_WAITING` path. The inline block is removed; `app.js` is the
  single registration path, and it now also calls `reg.update()` on load and reloads
  once on `controllerchange` (guarded by `window.__cqReloading`) so deploys refresh
  open tabs without a manual hard reload.
- **Missing precache entries.** `icons/icon-maskable-512.png`, `icons/icon-1024.png`,
  `icons/maker-avatar.png` and `icons/og-preview.png` are referenced by the manifest
  and `index.html` but were not in the SW `SHELL`; they are now precached.

### Changed
- **Overflow guard aligned to the documented rule.** `styles.css` now ships
  `.shell{overflow-x:clip}` and `body{overflow-x:clip}`, matching the v4.0.3
  layout notes. `clip` (not `hidden`) is used so the guard does not create a
  scroll container and cannot break the `position:sticky` rail/inspector.
- Version bumped to 4.1.1 across `sw.js`, `manifest.webmanifest` and the `?v=`
  query strings in `index.html`.

### Still to verify manually (unchanged)
- Firebase Console → Authentication → Settings → Authorized domains must list the
  Vercel production/custom domain.
- Season/UI smoke test: `cq-season-sim` (2026-12-25 → 2026-12-26), manual theme
  override persistence across reload, 360–430px mobile header/CTA spacing.

---

## v4.1.0 — 24 December 2026

### Added
- **New animated loading screen.** Canvas backdrop with drifting ink motes and a
  breathing vignette, a stroke-drawn quill mark, pulsing halo rings, a staggered
  wordmark reveal, a sheen progress bar with a live percentage, staged boot labels
  (`Preparing the desk` → `Waking the quill` → `Checking the archive` →
  `Reading your pages` → `Opening your chronicle`), and a maker signature.
- **Fluid motion layer.** One shared easing curve across all interactive chrome,
  press/hover transforms, view and card rise-in, and pop-in modals. Includes a
  `data-motion="off"` switch and full `prefers-reduced-motion` support.
- **Maker credit.** Shubham · [@shubham_29051](https://instagram.com/shubham_29051)
  on the landing footer, the boot screen, the Profile view and the Settings view.
- New assets: `icons/maker-avatar.png`, `icons/og-preview.png`, `icons/icon-1024.png`,
  plus Open Graph / Twitter card metadata.

### Fixed / corrected
- **Reading time** now uses an explicit 200 wpm constant and reports 0 min for an
  empty entry instead of a hard-coded 1.
- **Streak arithmetic** is DST-safe: day gaps are computed from UTC-anchored date
  keys, so a streak no longer breaks across a daylight-saving transition.
- **Heat levels** use documented fixed thresholds (0 · 1–200 · 201–500 · 500+).
- **Year heatmap** is now a true rolling 53-week grid (exactly 371 cells, Monday-first,
  always ending on the current week) instead of a sparse Jan–Dec calendar strip.
- All of the above are covered by unit tests run against the shipped functions.

# Chronicle & Quill — v4.0.3

## Layout fixes in this build (verified)

### The "layout keeps crashing" bug — root cause
A **451px discontinuity at the 1050/1051px boundary**: at 1051px the shell
received 521px; one pixel narrower it jumped to 972px. Anything rendering in
that band collapsed. Fixed with a continuous three-step breakpoint ladder that
hides the inspector *before* collapsing the rail:

    >1280px     250px | 1fr | 280px   three zones
    1051-1280   250px | 1fr           inspector hidden, full rail kept
    721-1050     78px | 1fr           icon rail
    <=720px     display:block         tabbar

Grid tracks now come from tokens (`--rail-w`, `--insp-w`, `--tabbar-h`) so the
grid and the rail can never disagree again.

### Topbar overflow at 320-480px — fixed
`.topbar-title` had no `flex` basis, so it never yielded space and pushed
`.topbar-actions` past the viewport edge (up to 78px of overflow at 320px).
Fixed: `.topbar-title{flex:1 1 0;min-width:0}`, actions `flex:0 1 auto`, and a
`@media(max-width:480px)` guard that drops the save-pill and inspector button.

### Tabbar overflow at 320px — fixed
Five tabs could not fit at 320px; the 5th (Profile, 46px) overflowed to 340px.
Fixed: `.tab{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap}`.

### Overflow guard
`.shell{overflow-x:clip}`, `body{overflow-x:clip}`, `min-width:0` on containers,
`max-width:100%` on media — no child can push the page sideways. `clip` is used
rather than `hidden` deliberately: `hidden` makes the element a scroll
container, which can break the `position:sticky` `.rail`/`.inspector`; `clip`
enforces the same horizontal guard without that side effect.

## Assets added (were missing entirely)
`icons/` — icon-192, icon-512, icon-maskable-512 (mark inside the 80% adaptive
safe circle), apple-touch-icon, favicon-64. `index.html` referenced
`icons/icon-192.png` and the directory did not exist, so every load 404'd. The
manifest declared no icons at all, which made the app non-installable. Both fixed.

## Verified in this build
- Headless Chromium, **13 viewports** (320/360/390/400/430/480/600/720/900/
  1050/1100/1280/1440): **0 horizontal overflow, 0 page errors, 0 HTTP 4xx**
  on both the landing page and the app shell.
- Grid resolves as designed: `78px 1fr` at 320-1050, `250px 1fr` at 1051-1280,
  `250px 1fr 280px` at >1280.
- Content measure `--measure: 68ch` — inside the advertised 66-72ch band.
- `node --check` passes on app.js, sw.js, season.js, penguin.js.

## Load order (critical)
1. `season.js` in `<head>`
2. `styles.css`
3. `styles-revamp.css`

## Cutover
Christmas Dec 1-25 · New Year Dec 26-Jan 6 · neutral otherwise.
Precedence: manual override > QA simulation > local date.
QA: `localStorage.setItem('cq-season-sim','2026-12-26')`

## Vercel + Firebase
Add every Vercel production/custom domain to
Firebase Console -> Authentication -> Settings -> Authorized domains.

## NOTE
`styles.css` is the restored layout foundation, not the original upstream file.
Its base layout is what this verification was run against.

## Landing page — investigated, NOT a bug (correction)

Earlier notes in this file (and three prior build reports) claimed the landing
hero "never appears on its own" because `html[data-landing="on"]` was never set.

**That claim was wrong, and the cause was the test harness, not the app.**
The probe script called `window.CQ.season()`. `season` is exposed as a
*property*, not a function, so the call threw
`TypeError: window.CQ.season is not a function` inside `page.evaluate()`.
Playwright aborted the evaluation at that line, so the returned object never
included `dataLanding` — and `undefined` was misread as "attribute not set".
The app was correct the whole time.

Corrected verification (headless Chromium, clean localStorage, Firebase CDN
blocked, 1280x900):

| path | data-landing | .landing | #app | #authScreen | seen flag |
|---|---|---|---|---|---|
| cold load (no flag) | `on` | `block` | `none` | `none` | `null` |
| click "Open journal" | removed | `none` | `none` | `grid` | `1` |
| reload (flag set) | removed | `none` | `none` | `grid` | `1` |
| `CQ_landing.show()` | `on` | `block` | — | — | — |

- 0 page errors on every path.
- Landing height 900px = full viewport; `scrollWidth == clientWidth` (no overflow).
- Cold-visit branch taken correctly when `cq-seen-landing` is absent; returning
  users skip the hero as designed; the sign-out re-show path works.

**Lesson recorded:** a probe that throws is not evidence about the app. Verify
the harness returns data before treating a missing field as a missing feature.
