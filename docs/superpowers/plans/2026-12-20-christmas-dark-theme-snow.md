# Christmas Dark Theme & Blowing Snow Implementation Plan

> **For agentic workers:** Executing natively in-session with `executing-plans` and `verification-before-completion`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dark Christmas theme (`christmas`) as the default palette across the portfolio, `/blog/`, and `/apps/`, with zero-dependency interactive snow that visibly blows, swirls, and streaks with cursor movement, while keeping `newsprint`, `ice`, and `signal` intact and switchable.

**Architecture:** Extend `js/palette.js` with `christmas` as `DEFAULT_ID` and bump the storage key to `sdd_palette_v2` so returning visitors see the new theme once. Keep existing palettes strictly two-colour; add scoped `:root[data-palette="christmas"]` tokens in `css/style.css` (deep pine `#0C1814`, alternate dark spruce `#152620`, warm snow `#F2EEE6`, sparse gold `#DFB864` / holly berry `#E55C5C` string-light accents). Add a standalone zero-dependency `js/snow.js` Canvas 2D engine with 3 depth layers, smoothed pointer-velocity wake, vortex curl, velocity-aligned wind streaks, click gusts, touch blowing, and `prefers-reduced-motion` support.

**Tech Stack:** Pure HTML5, CSS3, ES6+ JavaScript, HTML5 Canvas 2D, Node.js (syntax check & local preview).

## Global Constraints
- Zero external runtime client dependencies (no Three.js CDN, no external images/audio).
- Keep `newsprint`, `ice`, and `signal` palettes untouched and switchable.
- All text/background contrast ratios `>= 4.5:1`.
- Respect `prefers-reduced-motion: reduce` (static snow dusting, no blowing or twinkling).
- Snow canvas must be `pointer-events: none`, `aria-hidden="true"`, paused when another theme is active or `document.hidden` is true, and sit below navbar/drawer/modals/toasts.
- Keep `sdd_palette_v2` as the storage key so returning visitors default to `christmas` once.

## Review Focus
1. Dark alternating sections (`data-ground="ink"`), P4 pixel dissolves, `.terminal-modal`, `.mobile-drawer`, `.toast`, `.modal-window`, and `.sim-telemetry-panel` must remain dark in `christmas` mode instead of flipping to bright snow-white.
2. Fast mouse swipes must blow snowflakes in the actual movement direction with visible swirl and velocity streaks, not simple radial repulsion.
3. Switching from `christmas` to `newsprint` / `ice` / `signal` must immediately clear/hide the snow canvas, navbar lights, and hero snow dusting.
4. `blog/` and `apps/` pages must inherit the dark Christmas theme and run `js/snow.js` without console errors or broken paths.
5. `prefers-reduced-motion: reduce` must freeze snow and disable twinkling/gust animations.

---

### Task 1: Palette tokens & Christmas dark styling
**Files:**
- Modify: `css/style.css`
- Modify: `css/blog.css`

- [ ] Add `:root[data-palette="christmas"]` tokens (`--signal: #0C1814`, `--ink: #F2EEE6`, `--alt-ground: #152620`, `--xmas-gold: #DFB864`, `--xmas-berry: #E55C5C`, RGB tuples).
- [ ] Add scoped overrides for `[data-ground="ink"]`, `.navbar-wrapper.is-inverted`, `.dissolve[data-from="ink"]`, `.terminal-modal`, `.mobile-drawer`, `.toast`, `.modal-window`, `.sim-telemetry-panel`, and `.blog-band[data-ground="ink"]` so no surface turns bright white in `christmas` mode.
- [ ] Add `#christmas-snow` canvas styling, subtle twinkling navbar string lights (`.xmas-lights`, visible only in `christmas` mode), and thin uneven snow dusting cap along `.hero-title-band::before` (visible only in `christmas` mode).
- [ ] Gate animations cleanly off under `prefers-reduced-motion: reduce` / `html.reduced-motion`.

### Task 2: Standalone blowing-snow Canvas 2D engine (`js/snow.js`)
**Files:**
- Create: `js/snow.js`

- [ ] Create a self-contained IIFE mounting `<canvas id="christmas-snow" aria-hidden="true">` into `document.body` only when `document.documentElement.getAttribute('data-palette') === 'christmas'`.
- [ ] Implement 3 depth layers (`far`, `mid`, `near`) with 3D-perspective drift/scale, viewport-proportional flake count (~100–220), soft warm snow bokeh, and occasional 6-spoke crystal glint on near flakes.
- [ ] Implement real cursor-blowing physics: smoothed pointer velocity `(vx, vy)`, short trailing gust wake nodes, directional air drag, perpendicular vortex swirl/curl, velocity-aligned motion-blur wind streaks when whipped fast, gentle idle draft parting, exponential damping back to natural fall, click/tap radial gust puff, and passive touch-drag blowing.
- [ ] React to `palettechange`, `visibilitychange`, `resize`, and `prefers-reduced-motion` changes (static frame when reduced motion is enabled; loop stopped and canvas cleared when inactive).

### Task 3: Palette switcher default, terminal text, and dissolve color sync
**Files:**
- Modify: `js/palette.js`
- Modify: `js/terminal.js`
- Modify: `js/effects.js`

- [ ] Update `js/palette.js`: add `christmas` entry (`{ label: 'Christmas', ground: '#0C1814', ink: '#F2EEE6' }`), set `ORDER = ['christmas', 'newsprint', 'ice', 'signal']`, `DEFAULT_ID = 'christmas'`, and `STORAGE_KEY = 'sdd_palette_v2'`.
- [ ] Update `js/terminal.js`: update `theme` usage/help strings to list `christmas|newsprint|ice|signal|next`.
- [ ] Update `js/effects.js`: add a helper reading the computed `[data-ground="ink"]` background color (`--alt-ground` fallback to `--ink`) so `initPixelDissolves()` and `refreshPaletteColors()` use `#152620` instead of snow-white `#F2EEE6` in `christmas` mode.

### Task 4: Wire HTML pages (`index.html`, `/blog/**`, `/apps/**`)
**Files:**
- Modify: `index.html`
- Modify: `blog/index.html`, `blog/claude-phone-reel/index.html`, `blog/claude-remote-control/index.html`, `blog/claude-save-tokens/index.html`
- Modify: `apps/stick/index.html`, `apps/stick/privacy/index.html`, `apps/stick/terms/index.html`

- [ ] Update `index.html` fallback `theme-color` (`#0C1814`), favicon SVG (`#F2EEE6` / `#0C1814`), initial palette button `aria-label`/`title`/label (`Christmas` → `Newsprint`), add `<div class="xmas-lights" aria-hidden="true">` inside `.navbar-wrapper`, and load `<script src="js/snow.js"></script>` after `js/effects.js`.
- [ ] Update `theme-color` fallback in `/blog/**` HTML files and load `<script src="/js/snow.js" defer></script>` on all 7 `/blog/**` and `/apps/**` HTML pages.

### Task 5: Autonomous Verification
- [ ] Run `node -c server.js js/*.js` and verify exit code `0`.
- [ ] Run contrast calculation script on all Christmas palette pairs (`>= 4.5:1`).
- [ ] Start local server and verify in Chrome DevTools / headless check: default `christmas` palette loads with dark grounds, snow animates, fast pointer sweeps blow flakes with wind streaks, switching to `newsprint`/`ice`/`signal` clears snow and restores original themes, `/blog/` and `/apps/stick/` load cleanly with snow, mobile viewport renders cleanly, and reduced motion renders static snow.
- [ ] Record verification results and technical decisions clearly in the final summary (and `REDESIGN_NOTES.md` or root doc if needed).
