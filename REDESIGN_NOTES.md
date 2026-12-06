# Pro UI Redesign Notes (2026-12-03)

## Overview
Implemented the editorial engineering Pro UI redesign across the static portfolio site in full compliance with `docs/superpowers/specs/2026-12-03-pro-ui-redesign-design.md` (effects **E1–E11**) and `AGENTS.md` (zero external runtime dependencies, zero CDN scripts, preserved content and DOM hooks).

---

## What Changed
1. **`js/effects.js` (New)**:
   - Implemented `class SiteEffects` (instantiated on `DOMContentLoaded` as `window.siteEffectsInstance`) covering **E1** and **E3–E11**.
2. **`index.html`**:
   - Added `<canvas id="hero-shader" aria-hidden="true"></canvas>` inside `#hero`.
   - Added `<div class="nav-scroll-progress" aria-hidden="true">` under `<nav class="navbar">` inside `.navbar-wrapper`.
   - Added `<section class="tech-marquee-strip" aria-label="Core engineering stack">` (**E9**) between `#hero` and `#architecture`.
   - Added `data-section-num="01"` through `"07"` on `.section-tag` elements and `.reveal` classes on section headers and cards.
   - Appended `<script src="js/effects.js"></script>` as the **last** script after `js/app.js`.
   - Preserved all existing IDs, class hooks, `data-*` attributes, and professional copy untouched.
3. **`css/style.css`**:
   - Refined `:root` and theme tokens (`midnight`, `emerald`, `amber`, `light`), adding `--ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1)` and light-theme high-contrast tokens (`--accent-cyan: #0284c7`, `--accent-indigo: #4f46e5`, `--text-muted: #475569`, `--spotlight-color`, `--hairline-top`, `--hairline-mid`).
   - Appended a clearly delimited `PRO UI REDESIGN LAYER` covering Space Grotesk `-0.03em` tracking, fluid `clamp()` scale, `01 / ...` mono eyebrow labels, 1px masked gradient-hairline glass borders + inner top highlights, **E1–E11** styles, mobile `>= 44px` tap-target sizing, and `prefers-reduced-motion: reduce` overrides.
4. **`AGENTS.md` & `README.md`**:
   - Updated the repository file matrix, script load order, and added subsection **4.7 Pro UI Visual Effects Layer (`js/effects.js` & `css/style.css`)** in `AGENTS.md`.
   - Added a concise summary of `js/effects.js` in `README.md`.

---

## Key Architectural & Design Decisions
1. **Raw WebGL1 Shader + Theme Synchronization (E1)**:
   - Built a 3-vertex fullscreen triangle WebGL1 program with 2D simplex noise + 4-octave domain-warped FBM aurora curtains.
   - Colors (`--accent-cyan`, `--accent-indigo`, `--bg-primary`) are parsed dynamically from `getComputedStyle(document.documentElement)` and refreshed via a `MutationObserver` watching `data-theme`.
   - In `light` theme, `uLightMode` dials the shader into a subtle, low-opacity wash to preserve high text contrast.
   - `#hero-shader` sits inside `#hero` with a soft bottom CSS mask (`linear-gradient` fade) and `#fluid-canvas` opacity was toned down (`0.62` dark, `0.42` light) so the two canvases complement each other without visual clash.
   - Pauses `requestAnimationFrame` when offscreen (`IntersectionObserver`) or hidden (`visibilitychange`), clamps DPR to `Math.min(window.devicePixelRatio || 1, 2)`, renders a single static frame under `prefers-reduced-motion: reduce`, and falls back cleanly to a 2D canvas gradient on a fresh canvas node if WebGL1 is unavailable.
2. **Accessible Word-Split Headline Reveal (E3)**:
   - Sets `aria-label` on `.hero-title` to the normalized headline string, wraps each word in `<span class="hero-word-mask" aria-hidden="true"><span class="hero-word">...</span></span>`, and propagates `.gradient-text` directly onto the innermost `.hero-word` spans so `background-clip: text` renders reliably across Safari/Chrome/Firefox.
3. **Non-Conflicting Scroll Reveals & Magnetic Composition (E4, E7)**:
   - Used the individual CSS `translate` property (`translate: 0 24px` -> `translate: 0 0` for `.reveal` / `.is-visible`, and `translate: var(--mag-x) var(--mag-y)` for `.btn-primary` / `.btn-secondary`) so existing `:hover` `transform` lifts are never overridden.
   - Filtered `.skill-card` elements automatically gain `.is-visible` when revealed by category filter clicks.
4. **Pointer & Motion Guards (E5, E6, E7, E9, E10)**:
   - Card spotlights (`--mx`/`--my`), 3D telemetry card tilt (clamped to `±6deg`), magnetic buttons (clamped to `6px` vector radius), and shader pointer tracking only activate when `(hover: hover) and (pointer: fine)` matches and `prefers-reduced-motion` is off.
5. **Non-Invasive View Transitions Theme Crossfade (E11)**:
   - Registered a capture-phase click listener on `#theme-toggle-btn` and `.drawer-theme-chip` in `js/effects.js` that delegates synchronously inside `document.startViewTransition(...)` when supported, leaving `js/app.js` and its closure state completely intact.
6. **Shared Tokens for `/apps/**`**:
   - `/apps/stick/` pages already load `/css/style.css` before `/css/apps.css`, so the refined theme and typography tokens apply automatically without touching `css/apps.css`.

---

## Verification Summary
- **Syntax Check**: `node -c server.js js/*.js` passed with exit code `0`.
- **Script Order & Zero-CDN Check**: `grep -n "<script" index.html` confirmed `audio.js`, `fluid-canvas.js`, `system-simulator.js`, `terminal.js`, `app.js`, and `effects.js` last, with zero remote script `src`s.
- **HTTP Serving Check**: Started `PORT=3123 node server.js`, verified `curl -s -o /dev/null -w "%{http_code}" http://localhost:3123/js/effects.js` returned `200`, then stopped the server.
- **Headless Chrome Verification**: Loaded `http://localhost:3123/` at `375px` and `1440px` across all 4 themes (`midnight`, `emerald`, `amber`, `light`) and `/apps/stick/` at `375px` and `1440px`:
  - `0` console/runtime errors across all 10 viewport/theme/page runs.
  - `overflowX: false` (`scrollWidth === innerWidth`) across all runs.
  - `0` mobile tap-target failures (`>= 44px`) on visible interactive controls at `375px`.
  - Confirmed `h1` `aria-label` (`"Hi, I'm Sidharth Sreekumar"`), word-split spans, active `#hero-shader`, `.tech-marquee-strip`, and `window.siteEffectsInstance`.

---

## Polish Pass (2026-12-03)

Resolved design critique findings **F1–F36** from `.impeccable/critique/2026-12-02T19-32-09Z__index-html.md`:

| Finding | Fix Applied |
| :--- | :--- |
| **F1** | Removed `.reveal` classes from `index.html`, `.reveal` / `.is-visible` styles from `css/style.css`, and `initScrollReveal()` from `js/effects.js`. Content is always visible without scrolling or JS. |
| **F2** | Removed 3D hero card tilt (`initHeroCardTilt`, `--tilt-rx`, `--tilt-ry`, `.card-glare`). |
| **F3** | Removed magnetic button pull (`initMagneticButtons`, `--mag-x`, `--mag-y`). |
| **F4** | Deleted `js/fluid-canvas.js`, removed `#fluid-canvas`, `.ambient-glow-orb`s, `.ambient-noise`, grain, spotlights, tilt, magnets, marquee, count-ups, typewriter, pulsing dots, and blinking cursor — keeping only the calm `#hero-shader`, gated `html.js` hero load entrance, and scroll progress bar. |
| **F5** | Dialed `#hero-shader` intensity/contrast down ~60% and slowed time (`uTime * 0.05`), added right-column bias in GLSL and `.hero-section::before` directional gradient scrim fading left ~55% to `var(--bg-primary)` (faint in light mode). |
| **F6** | Removed `--accent-indigo`, `--accent-violet`, `--glow-indigo`, and purple `--border-active`; replaced with `--accent-secondary` (`#0ea5e9` in midnight, `#0369a1` in light). Removed all gradient text; solid `var(--text-primary)` name with one word in `var(--text-accent)`. |
| **F7** | Standardized house hover/press spec under `@media (hover: hover) and (pointer: fine)`: interactive cards lift `-2px` (`180ms` in / `120ms` out, `cubic-bezier(.2,.8,.2,1)`), buttons step `-1px` and press `+1px scale(.985)` at `90ms`; replaced all `transition: all` with named properties; removed all zero-offset glow shadows. |
| **F8** | Shortened `.hero-bio` to a single concise positioning sentence (preserving full bio in terminal `about`). |
| **F9** | Renamed `LIVE SYSTEM TELEMETRY` to `What I run in production`, removed `ALL SYSTEMS NORMAL` badge and fake progress bars, kept 4 plain fact rows, updated stat labels (`Faster feature scaffolding`, `p99 gRPC latency`, `Service availability SLA`), and kept only LinkedIn/GitHub chips on the hero card. |
| **F10** | Replaced jargon simulator labels with plain labels + term second (`Send a flight search`, `Profile the JVM (JFR)`, `Select a service to see how it works`, `gRPC mesh`, `Simulate load spike`). |
| **F11** | Removed all `.section-tag` eyebrows (`01 /`–`07 /`) and `"Interactive Simulation"`; updated headings (`Try the Riyadh Air request path`, `Where I've worked`, `Hiring for backend? Email me.`), plain contact subtext, and plain copyright footer (`© 2026 Sidharth Sreekumar`). |
| **F12** | Replaced the `#hero-typed-text` typewriter loop and blinking cursor with static `"Scalable backend microservices & distributed systems"` and removed dead typing code from `js/app.js`. |
| **F13** | Removed `<section class="tech-marquee-strip">` and marquee CSS. |
| **F14** | Hid `.terminal-hud` below `768px` (`display: none`) and added a `Terminal` button to the mobile drawer alongside the footer `Terminal` button. |
| **F15** | Unified action labels across nav, drawer, hero, contact, footer, and terminal help to `"Résumé (PDF)"` and `"Terminal"`. |
| **F16** | Left-aligned `.section-header` and `.skills-filter-bar` to container edge, expanded `.timeline-wrapper` and `.contact-wrapper` to full container width, and matched `.navbar` (`max-width: 1152px`) to container outer edges. |
| **F17** | Set `.projects-grid` to `2` columns on desktop (`1` on mobile) and `.skills-grid` to `4` columns on desktop (`2` on tablet, `1` on mobile). |
| **F18** | Separated `<a>` and `<button class="copy-btn">` as siblings inside `.contact-channel-card` with `>= 44px` hit target and `aria-label="Copy email"` / `"Copy phone number"`. |
| **F19** | Changed `SoundEngine` (`js/audio.js`) to muted by default (`localStorage.getItem('sdd_sound_muted') !== 'false'`) and wired the `'M'` hotkey + dynamic `aria-label`/`title` in `js/app.js`. |
| **F20** | Updated `#theme-toggle-btn` `aria-label` and `title` dynamically to announce current and next theme; added `aria-pressed` on `.drawer-theme-chip`. |
| **F21** | Added `role="status" aria-live="polite" aria-atomic="true"` to `#toast-container`. |
| **F22** | Converted `.arch-node` elements from `<div>` to `<button type="button" aria-pressed="...">` and updated `js/system-simulator.js` to toggle `aria-pressed`. |
| **F23** | Added `document.execCommand('copy')` fallback in `copyToClipboard`, and on total failure shows `"Couldn't copy: <value>"` while selecting the source element's text. |
| **F24** | Removed all `outline: none` declarations, added global `:focus-visible { outline: 2px solid var(--accent-cyan); outline-offset: 2px; }`, and themed `::selection` and scrollbars from CSS tokens. |
| **F25** | Replaced all emoji icons in `#skills` (8) and `#education` (2) with uniform-stroke inline SVG line icons (`currentColor`). |
| **F26** | Removed per-word gradient text on `h1.hero-title` (now solid `var(--text-primary)` with one accent word). |
| **F27** | Replaced hard-coded hex values in redesign/light-theme rules and inline SVG strokes with CSS tokens / `currentColor`; added high-contrast light-theme `--accent-emerald`, `--accent-amber`, `--accent-rose`. |
| **F28** | Removed `initStatCounters()` count-ups; hero stats render final values statically on load. |
| **F29** | Removed `body::after` SVG film-grain overlay and `.ambient-noise`. |
| **F30** | Removed synthetic click re-dispatch (`initThemeTransitions`); moved `document.startViewTransition` directly inside `setTheme()` in `js/app.js`. |
| **F31** | Removed perpetual pulsing animations from `.pulse-indicator`, `.brand-dot`, and `.timeline-node-marker`. |
| **F32** | Replaced `"3+ years"` hero phrasing with concise Verteil role wording. |
| **F33** | Ensured all interactive controls (including `.copy-btn`, footer `Terminal` / `Résumé (PDF)`, drawer buttons) meet `>= 44px` height on mobile. |
| **F34** | Replaced gradient `.btn-primary` with solid theme tokens (`--btn-primary-bg` / `--btn-primary-hover` / `--btn-primary-text`) passing `>= 4.5:1` (`5.95:1`–`14.7:1`) in all 4 themes. |
| **F35** | Raised all sub-12px typography (`.stat-label`, `.arch-node-subtitle`, `.sim-cell-lbl`, `.live-badge`, `.log-entry`, `.app-status`, etc.) to `>= 12px` (`0.75rem`) across all breakpoints, and raised `--text-muted` in dark themes to pass `>= 4.5:1`. |
| **F36** | Replaced `"elevate"` with `"improve"` in the CKD ML project description. |

---

## Polish round 2 (2026-12-03)

Resolved design critique findings **F1–F28** from `.impeccable/critique/2026-12-02T19-54-11Z__index-html.md`:

| Finding | Fix Applied |
| :--- | :--- |
| **F1** | Renamed hero card to `Stack I work on`, removed unsourced `0.38ms GC pause` and `94.6% cache hit rate` metrics, removed `< 15ms p99` and `99.99% SLA` from hero stats (keeping only `+30%` as one plain line tied to Experience), labeled the simulator `Simulated`, and re-seeded simulator initial metrics (`120 /s`, `18.4ms`, `89.2%`, `1,240`). |
| **F2** | Removed single-surface claims (`sub-millisecond cache lookups`, `over 80%`, `Latency reduced by ~45%`, and `Sub-1ms Fare Cache`) across `index.html` and `js/system-simulator.js`; synchronized Experience, Projects, Skills, Education, and Bio across `index.html`, `js/terminal.js`, and `README.md`. |
| **F3** | Reordered sections to `Hero -> Architecture sim -> Experience -> Projects -> Skills -> Education -> Apps -> Contact`; removed the duplicate `Riyadh Air NDC Integration Platform` project card; led `#projects` with `Security & Surveillance using Swarm Drones` (and its live 2D sim button), collapsed Sign Language and CKD ML into a compact `Earlier work` list, and added one `More on GitHub` link (`https://github.com/sdd410`). |
| **F4** | Deleted the `App #002 / ?` placeholder card, rewrote Apps for a hiring reader, and turned `#apps` into one compact row (`Also building Stick, a habit app, in public`) placed near Contact with `Details →` and `Privacy` links. |
| **F5** | Replaced the 3×2 node grid with a left-to-right `.topology-flow` (`AWS API Gateway -> Spring Boot 3 -> branching Redis Cluster / gRPC Service -> PostgreSQL`) using theme-tokenized inline SVG connectors, eliminated the empty 6th cell, changed the gRPC icon from a bell to a network/share glyph, stacked the flow top-to-bottom on phones, and animated a single 1.2s pass along the active hop on `Send a flight search` (`transform`/`opacity`/`stroke-dashoffset` only, instant under `prefers-reduced-motion`). |
| **F6** | Removed `startBackgroundMetrics()` idle `setInterval` ticking from `js/system-simulator.js`; simulator metrics now update only in response to user actions (`Send a flight search`, `Simulate load spike`, `Profile the JVM (JFR)`). |
| **F7** | Removed `.nav-scroll-progress`, `.is-scrolled`, and `initScrollProgress()` from `index.html`, `css/style.css`, and `js/effects.js` so the navbar stays in one fixed state. |
| **F8** | Removed `.terminal-hud` / `#terminal-hud-launcher` from `index.html`, `css/style.css`, and `js/terminal.js`; kept the `T` hotkey, mobile drawer `Terminal` button, and footer `Terminal` button, and updated `AGENTS.md`. |
| **F9** | Removed the `<head>` inline `js` script; `js/effects.js` now adds `html.js` right before running `initHeroEntrance()`, and `.hero-word` / `.hero-entrance` animate from a visible base using `animation-fill-mode: backwards` so the hero is never stuck at `opacity: 0` if JS fails. |
| **F10** | Removed the clipped `.skills-filter-bar` strip on phones and desktop. |
| **F11** | Removed all filter buttons, per-card `.skill-category-tag` badges, and filter JS (`js/app.js`); regrouped the 8 skill cards under 3 labelled groups: `Backend & data`, `Cloud & delivery`, and `Performance & tooling`. |
| **F12** | Cut long pill rows on Experience cards to at most 4 differentiating pills per role (`Java 18+`, `Spring Boot`, `gRPC`, `AWS` and `Java`, `Spring Boot`, `REST APIs`, `PostgreSQL`), leaving the full stack in Skills. |
| **F13** | Reduced the current Software Engineer role to 4 outcome-focused bullets and bolded only metrics and outcome phrases. |
| **F14** | Moved `#mobile-drawer` and `#mobile-drawer-backdrop` to top-level siblings, added `aria-modal="true"`, moved focus to the close button on open, marked background content `inert`, trapped `Tab`/`Shift+Tab` inside `#mobile-drawer` and `#drone-modal`, and returned focus to the trigger on close (`Esc`, close button, or backdrop). |
| **F15** | Added `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls`, `tabindex`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching to `.telemetry-tabs`, `role="tabpanel"` and `aria-live="polite"` to `#telemetry-log`, and consolidated per-action log output to one summary line per action. |
| **F16** | Enforced `min-height: 44px` on `.app-links a` (`Details →`, `Privacy`) and all interactive controls at `390px`. |
| **F17** | Kept the `Résumé` text label visible on `.nav-resume-btn` at mobile widths, hid `#theme-toggle-btn` and `#sound-toggle-btn` from the header below `1100px`, added `#drawer-sound-toggle` inside `#mobile-drawer`, and replaced the microphone SVG with speaker / speaker-x glyphs. |
| **F18** | Trimmed desktop `.nav-links` to 5 links (`Work`, `Experience`, `Projects`, `Skills`, `Contact`) and aligned drawer link order (`Home`, `Work`, `Experience`, `Projects`, `Skills`, `Education`, `Contact`). |
| **F19** | Changed `.hero-badge` to sentence case (`Open to backend engineering roles`) with no uppercase or letter-spacing, and made `h1.hero-title` the name (`Sidharth Sreekumar`) with the role line directly below. |
| **F20** | Aligned hero bio and first experience bullet wording for the airline integration summary (later corrected in Task 9 to Riyadh Air co-owned and Pegasus owned at the connector layer). |
| **F21** | Removed the `Verified Technical Credentials` subtitle and compacted `#education` into a single card with the degree plus a one-line certificate summary. |
| **F22** | Standardized `.contact-channel-card` (both button-paired and link-only rows) to an exact `56px` height. |
| **F23** | Mapped `.telemetry-log-output` background, border, text, timestamp, and log-level colors to CSS theme tokens so the console tracks `midnight`, `emerald`, `amber`, and `light` themes. |
| **F24** | Removed `.project-category` and `.skill-category-tag` uppercase mono labels inside cards, folding category context into the Swarm Drones date line in sentence case. |
| **F25** | Preloaded a simulated sample trace in `#telemetry-log` so the console is populated at rest. |
| **F26** | Compacted `#skills` on phones (`<= 768px`) into tight 2-column cards with concise tech pills. |
| **F27** | Replaced `leading mission-critical integrations` in `#experience` with `maintaining production partner integrations`. |
| **F28** | Applied `text-wrap: balance` to headings and `text-wrap: pretty` to paragraphs and list items. |

---

Task 5 (statement scroll moment) was added and then reverted at the user's request on 2026-12-03.


---

## Poster rebrand, part 1 (2026-12-03)

Implemented Part 1 of `docs/superpowers/specs/2026-12-03-poster-rebrand-design.md` (identity, living line grid, hero binary decode, and full section restyling), leaving **P3** (`#request-story` scroll chapter) and **P4** (pixel dissolves) for Task 8.

### Key Architectural & Design Decisions
1. **Two-Colour Poster Palette & Grounds (`css/style.css`, `index.html`)**:
   - Replaced all 4 `[data-theme=...]` palettes, glassmorphism (`backdrop-filter`), soft glows, gradients, and rounded radii with `--signal: #FF5A1F` and `--ink: #121110` (plus alpha tints `--ink-06/14/25/78` and `--signal-08/16/28/78`) and `border-radius: 0` across every element.
   - Kept semantic tokens (`--bg-primary`, `--text-primary`, `--text-secondary`, `--text-accent`, `--bg-card`, `--border-subtle`, `--border-glow`, `--radius-*`) mapped to `--signal`, `--ink`, and `0` in `:root` so `/apps/stick/**` pages stay readable without modifying `css/apps.css`.
   - Assigned `data-ground="signal"` / `data-ground="ink"` per section (`#hero`: signal, `#request-story`: ink, `#architecture`: signal, `#experience`: signal, `#projects`: ink, `#skills`: signal, `#education` & `#apps`: signal, `#contact` & `footer`: ink).
   - Updated Google Fonts to `Big Shoulders Display` (700/800/900), `Inter` (400/500/600, `17–18px` body, `1.55` leading), and `JetBrains Mono` (500).
   - Placed every section `h2` (`clamp(3.5rem, 9vw, 9rem)`, uppercase condensed) inside a full-width `1px` top/bottom ruled band without eyebrow kickers or section numbers.
2. **Living Line Grid (`css/style.css`, `index.html`)**:
   - Added fixed full-viewport `<div class="page-grid" aria-hidden="true">` aligned to `--container-w` (`12` columns >1024px, `6` at <=1024px, `4` at <=600px) using CSS linear gradients (`14%` ink on signal grounds, `16%` signal via `[data-ground="ink"]::before` on ink sections so lines remain legible across ground inversions).
3. **Hero Binary Decode P1 & Bit Strips (`js/effects.js`, `index.html`, `css/style.css`)**:
   - Removed `#hero-shader`, its CSS scrim, and all WebGL/2D shader code from `js/effects.js`.
   - Built `initHeroBinaryDecode()` in `SiteEffects` (`html.js` gated): wraps each character of `SIDHARTH` / `SREEKUMAR` in a `.hero-decode-cell` using a hidden `.hero-decode-sizer` in flow and an absolutely positioned `.hero-decode-glyph` so cell widths stay 100% locked with zero layout shift even while web fonts load. Flips `0`/`1` every `40ms` and locks left-to-right at `45ms` stagger (`~900ms` total, once). Preserves `aria-label="Sidharth Sreekumar"` on `h1` and disables animation under `prefers-reduced-motion: reduce`.
   - Added static 8-bit ASCII `"SIDHARTH"` bit strips (`01010011 01001001 01000100 01001000 01000001 01010010 01010100 01001000`) above and below `h1`, and aligned `.hero-content` (cols 1–6) and `.hero-visual-card` (cols 8–12) to the 12-column grid below the name.
4. **Placeholder for Task 8 (`#request-story`)**:
   - Added `<section id="request-story" class="section" data-ground="ink">` between `#hero` and `#architecture` holding the 6 scenes as a plain stacked `<ol class="story-scenes">` fallback with a `"Try it yourself"` CTA to `#architecture`.
5. **Navbar Inversion, Simulator, Modals & Theme Removal (`js/app.js`, `js/terminal.js`)**:
   - Removed `#theme-toggle-btn`, `.drawer-theme-chip` UI, `sdd_theme` `localStorage` usage, `startViewTransition` theme code, and `data-theme` attributes (including in `apps/stick/**/*.html`).
   - Added an `IntersectionObserver` in `js/app.js` watching `[data-ground="ink"]` (`rootMargin: '-1px 0px -93% 0px'`) to toggle `.is-inverted` on `.navbar-wrapper` with a `120ms` colour transition.
   - Restyled `#architecture` nodes as outlined squares and its console as an ink panel with signal mono text; restyled `#terminal-modal`, `#drone-modal`, and `#mobile-drawer` as ink panels with signal text and square corners; updated `#drone-swarm-canvas` to read `--signal` and `--ink` via `getComputedStyle`.
   - Updated `js/terminal.js` `cmdTheme()` to print `"One palette now: signal orange on ink."` and removed theme names from `help` and autocomplete.

---

## Poster rebrand, part 2 (2026-12-03)

Implemented Part 2 of `docs/superpowers/specs/2026-12-03-poster-rebrand-design.md` (single rAF scroll engine, P2 living grid header rules, P3 `#request-story` scroll-scrubbed chapter, P4 pixel dissolves) alongside the new AI & agentic workflows content (`claude-agy-cowork` and `AI & agentic workflows` skills group).

### What Changed
1. **`js/effects.js` (`class SiteEffects`)**:
   - **One Unified Scroll Engine**: Added a single `requestAnimationFrame` loop driven by an `IntersectionObserver` (`rootMargin: '250px 0px 250px 0px'`) that runs only while active elements are near the viewport and pauses when `document.hidden` is true. Every frame executes all `getBoundingClientRect()` reads before any CSS `--p`, SVG attribute, or 2D canvas writes (zero layout thrashing), and never starts under `prefers-reduced-motion: reduce`.
   - **P3 + P2 Request Chapter (`#request-story`)**: Activates `.is-story-active` (`500vh` desktop / `400vh` at `<=600px`) with a `position: sticky; top: 0; height: 100vh` stage. Scrubs the 6 `<ol class="story-scenes">` scenes (`[i/6, (i+1)/6]`) with masked `translateY(100%)` slide-up entrances and alternating horizontal/scale offsets, holds Scene 6 with its clickable `"Try it yourself"` CTA, updates the 6-tick progress rail, draws the `12×8` SVG grid (scenes 1–2), draws the 5 capsule outlines (`API Gateway`, `Spring Boot 3`, `gRPC service`, `Redis`, `PostgreSQL`) and connectors via `stroke-dashoffset`, and moves signal packets along SVG `<path>` elements via `getPointAtLength` (splitting into two packets in scene 4 and resting at PostgreSQL in scene 6).
   - **P4 Pixel Dissolve Boundaries**: Inserts `<div class="dissolve" aria-hidden="true"><canvas>` (`28vh` tall) at all 5 `signal ↔ ink` ground boundaries using a seeded Mulberry32 PRNG grid (`24px` desktop, `16px` at `<=600px`, DPR `<=2`) with top-to-bottom bias, redrawing only when `|Δp| > 0.002`. Skipped and removed under `prefers-reduced-motion: reduce`.
   - **P2 Section Header Top Rules**: Draws each `.section-title::before` top rule left-to-right (`scaleX(0 → 1)` via `--p`) once per entry.
2. **`index.html` & `css/style.css`**:
   - Replaced `overflow-x: hidden` with `overflow-x: clip` on `html` and `body` so `position: sticky` works reliably.
   - Built `#request-story` `.story-stage`, `.story-scene-mask`, inline SVG diagram, and `.story-progress-rail` with full static stacked + drawn diagram fallback when `html.js` is absent or `prefers-reduced-motion: reduce` is active.
   - Added `claude-agy-cowork` (`2026 · Claude Code plugin`) as the first card in `#projects` (paired side-by-side with Swarm Drones on desktop, `Earlier work` full-width below), moved and expanded `AI-Assisted Engineering` into a 4th `#skills` group (`AI & agentic workflows`) with responsive 4-group grid rules at `1440px`, `768px`, and `390px`, added `"AI tooling: Claude Code, Antigravity, Codex"` to the hero stack card, appended the second sentence to `.hero-bio`, and added `"Built with Claude Code and Antigravity, using claude-agy-cowork."` to `footer`.
3. **Sync & Docs (`js/terminal.js`, `README.md`, `AGENTS.md`)**:
   - Synchronized `claude-agy-cowork`, `AI & agentic workflows`, and the updated bio in `js/terminal.js` (`cmdProjects`, `cmdSkills`, `cmdBio`, `cmdHelp`), `README.md`, and `AGENTS.md` (sections 4.5, 4.6, 8).

### Verification Summary
- **Syntax Check**: `node -c server.js` and `node -c` across all `js/*.js` passed with exit code `0`.
- **Headless Chrome (`1440×900`, `768×1024`, `390×844`)**:
  - `0` console/runtime errors across all runs; `0` horizontal overflow (`scrollWidth === innerWidth` at `1440`, `768`, and `390`).
  - Verified `#request-story` at `5%`, `25%`, `45%`, `65%`, `75%`, `85%`, and `100%` progress at `1440×900` and `390×844` (`stageTop: 0`, `<= 3` lines per scene, no type/diagram collision, packets tracking path and splitting in scene 4, resting at PostgreSQL in scene 6, clickable `49px` CTA).
  - Verified mid-way `signal ↔ ink` pixel dissolves and `44px` `claude-agy-cowork` GitHub link.
  - Scroll loop frame cost across `#request-story` (21 samples): `0.133ms` avg, `1.3ms` max (`< 4ms`).
  - `prefers-reduced-motion: reduce` (`1440×900` full-page): static stacked list + full diagram (`storyActive: false`), `0` dissolves, `rafId: null`.

---

## Facts correction + connector flow (2026-12-03)

Updated Sidharth's Verteil work facts and redrew both `#request-story` and `#architecture` around the real airline connector flow:

1. **Corrected Work Facts & Cross-Surface Sync (`index.html`, `js/terminal.js`, `README.md`, `AGENTS.md`, `docs/superpowers/specs/2026-12-03-poster-rebrand-design.md`)**:
   - Updated ownership from present-tense co-ownership to **co-owned the Riyadh Air NDC integration** and **owned the Pegasus Airlines integration** at the connector layer.
   - Added the 4-connector breakdown: two connectors per airline (`v1` REST, `v3` gRPC for internal use) calling each airline's NDC provider (Riyadh Air and Pegasus), receiving **IATA NDC 21.3** responses and unifying them into **Verteil Direct Connect (VDC)** format.
   - Updated Hero bio, Hero "Stack I work on" card (`Riyadh Air & Pegasus connectors · NDC 21.3 → VDC`, dropping `OAuth 2.0 / JWT` from the card while keeping it in Experience/Skills), Experience bullets (5 total, keeping the `+30%` bullet intact), `cmdBio`/`cmdExperience` in `js/terminal.js`, `README.md`, and `AGENTS.md` sections 1, 4.4, 4.6, and 8.
2. **Real Connector Flow in `#request-story` (`index.html`, `css/style.css`, `js/effects.js`)**:
   - Replaced the 6 scene lines with the real Verteil path (`Verteil client` → `EntryGate` → `Offer / Order mgmt` → emphasised `Connector` with `v1 REST` & `v3 gRPC` ports → `Riyadh Air · NDC provider` & `Pegasus · NDC provider`, and back via dashed return lines with the connector tag flipping from `NDC 21.3` to `VDC`).
   - Added responsive desktop (left-to-right) and mobile (top-to-bottom) SVG diagrams driven by the same single-rAF scroll engine, falling back statically with `NDC 21.3 → VDC` when JS is off or `prefers-reduced-motion: reduce` is enabled.
3. **Real Connector Simulator in `#architecture` (`index.html`, `css/style.css`, `js/system-simulator.js`)**:
   - Replaced the old nodes and Redis cache logic with the 6 inspectable connector-flow nodes (`Verteil client`, `EntryGate`, `Offer / Order mgmt`, emphasised `Connector`, `Riyadh Air · NDC provider`, `Pegasus · NDC provider`).
   - Added `aria-pressed` segmented toggles for **Airline** (`Riyadh Air` / `Pegasus`) and **Connector** (`v1 REST` / `v3 gRPC`).
   - Updated `Send a flight search` to animate one outbound and return pass along the chosen airline and connector path only, logging a simulated `NDC 21.3 → VDC` summary line; replaced the metric tiles with `Simulated latency`, `Airline`, `Connector`, and `Format out: VDC`; and replaced the `.proto` tab with a clearly labelled illustrative `AirlineConnectorV3` v3 service (`// illustrative, not Verteil's real schema`).

---

## Connector operations + provider names removed (2026-12-03)

1. **Provider Names Removed Across All Surfaces (`index.html`, `js/system-simulator.js`, `js/effects.js`, `js/terminal.js`, `README.md`, `AGENTS.md`, `REDESIGN_NOTES.md`, `docs/superpowers/specs/2026-12-03-poster-rebrand-design.md`)**:
   - Removed all public provider names per user decision, referring instead to `"the airline's NDC provider"` while keeping **Riyadh Air** and **Pegasus Airlines** named.
   - Updated `#request-story` Scene 4 (`"It calls the airline's NDC provider. Riyadh Air or Pegasus."`) and desktop/mobile SVG provider capsules (`Riyadh Air · NDC provider` and `Pegasus · NDC provider`).
   - Updated `#architecture` airline toggles (`Riyadh Air` / `Pegasus`), branch nodes (`Riyadh Air · NDC provider` / `Pegasus · NDC provider`), `Connector` node detail copy, console log summary (`Search · Pegasus · v3 gRPC · NDC 21.3 → VDC · 212 ms (simulated)`), and changed the `Provider` metric tile to `Airline`.
2. **Connector Operations Added to One Experience Bullet (`index.html`, `js/terminal.js`, `README.md`, `AGENTS.md`)**:
   - Documented the v1 REST operations (air shopping, flight price, order create, and ancillaries before and after booking) and v3 gRPC internal operations (reissue, deferred ticketing, and processing order change notifications sent to Verteil's webhook) in the single connector experience bullet and synced `cmdExperience`/`cmdBio` in `js/terminal.js`, `README.md`, and `AGENTS.md` section 8 (plus added the provider-omission note).
3. **Illustrative v3 `.proto` Updated (`js/system-simulator.js`)**:
   - Kept the simulator controls simple (no operation picker) and updated the illustrative `.proto` tab to `service AirlineConnectorV3` with `Reissue`, `DeferredTicketing`, and `ProcessOrderChangeNotification`, removing `AirShopping`, `OfferPrice`, and `OrderCreate`.

---

## Motion suite (2026-12-03)

Added 12 zero-dependency vanilla JS/CSS motion effects inside `js/effects.js` (`class SiteEffects`, sharing one `requestAnimationFrame` loop with P2–P4), `css/style.css`, `index.html`, and `js/app.js` while keeping the two-colour poster palette, `html.js` gating, `2.5s` reveal safety net, pointer-only guards, and `prefers-reduced-motion: reduce` off switch.

| # | Effect | Implementation Mapping |
| :--- | :--- | :--- |
| **1** | **Perlin noise wave lines** | `<canvas class="hero-waves">` inside `#hero`, rendered via `createPerlin2D()` + `renderHeroWavesFrame()` (`28–34` ink lines, `destination-out` radial fade behind hero name/bio, paused offscreen via `IntersectionObserver`). |
| **2** | **Mouse-interactive ripple** | Fine-pointer `pointermove` local `180px` damped-spring push + `click` ring ripples in `initHeroWaves()`; single-ripple `touchstart` on touch devices without continuous tracking. |
| **3** | **SVG draw animation** | Added `initSimulatorConnectorDraw()` (`.topology-flow .flow-path` on first view, clearing inline strokes afterwards) and `initContactUnderlineDraw()` (`.contact-underline-path` below `#contact` headline) alongside `.section-title::before` and `#request-story`. |
| **4** | **Scroll-triggered reveal** | `initScrollReveals()` + `reveal-item` (`opacity: 0; translate: 0 16px` -> visible) across `.section-desc`, `#system-simulator`, `.timeline-item`, `.project-card`, `.earlier-work-panel`, `.skill-card`, `.edu-compact-card`, `.apps-compact-row`, `.contact-channel-card`, and `.contact-cta-row`, backed by `IntersectionObserver`, scroll check, and `scheduleSafetyNet()`. |
| **5** | **Split-text animation** | `initSplitText()` splits all `h2.section-title` into `.split-word` / `.split-char` (`18ms` char stagger, `aria-label` preserved); `initExperienceLineReveals()` wraps `.exp-role` and `.exp-company` in `.line-mask` for line-by-line reveal. |
| **6** | **Stagger animation** | `.stagger-nav` on `.nav-link` (`55ms` on load), `.stagger-chip` on `.skill-pill` tags (`45ms`), plus staggered project cards, `.earlier-work-item`s, and `.contact-channel-card`s (`55–70ms`). |
| **7** | **Kinetic typography** | Full-bleed `.kinetic-strip` (`aria-hidden="true"`) between `#experience` and `#projects` driven by scroll velocity + `skewX` (`±8deg` cap) easing to idle drift, plus scroll-linked `scaleX`/`scaleY` stretch on `.hero-title`. |
| **8** | **Smooth scrolling (inertia)** | `initSmoothScroll()` intercepts fine-pointer `wheel` (`passive: false`) and `#` anchor clicks with `0.11` lerp into `window.scrollTo`, disabled over modals/drawers/scrollable children (`#telemetry-log`, `#terminal-log-body`, `#drone-modal`, `#mobile-drawer`) and cancelling immediately on keyboard/hash/scrollbar scroll. |
| **9** | **Magnetic cursor interaction** | `initMagneticCursor()` pulls buttons (`max 8px`) and `.nav-link`s (`max 4px`) toward fine pointers with `1.4x` `.mag-inner` depth via individual `translate` / `transform` composition so hover lifts and press states stay intact. |
| **10** | **SVG morphing** | (a) `initMenuMorph()` interpolates 3 `<path>`s on `#mobile-menu-toggle` between hamburger and X; (b) `getPacketPathD()` morphs `#request-story` packets square <-> circle on VDC return; (c) `getRoundedRectPathD()` morphs the connector capsule pill <-> rounded rect in Scene 3. |
| **11** | **Parallax scrolling** | Multi-rate `translate3d` offsets in `runFrame()`: `.hero-waves` (`0.65x`), `.hero-bit-strip` (`1.14x` / `0.90x`), `.hero-title` (`1.06x`), non-story `h2.section-title` bands (`0 -> -38px`), and `.page-grid` (`0.98x`). |
| **12** | **Image mask reveal** | Added 16:9 panels to `claude-agy-cowork` (inline poster SVG workflow diagram) and Swarm Drones (`#project-swarm-canvas` via shared `window.drawDroneSwarmFrame` in `js/app.js`), revealed once via `clip-path: inset(...)` + `initProjectMaskReveals()` stepped pixel mask canvas (`~820ms`) and `scale(1.03)` fine-pointer hover zoom. |

---

## Wave field + title-block header (2026-12-03)

Rebuilt the hero wave canvas as a dedicated dense vertical-line field inside a `1px`-ruled hero frame, and converted the desktop navbar into a 5-cell technical title block (`index.html`, `css/style.css`, `js/effects.js`):

1. **Dense Vertical-Line Wave Field (`.hero-wave-panel` + `<canvas class="hero-waves">`)**:
   - Placed in its own ruled band above the top bit strip and `SIDHARTH SREEKUMAR` name (`clamp(320px, 58vh, 640px)` desktop, `clamp(220px, 42vh, 360px)` phones) inside `.hero-frame`, with equal outer edges (`var(--container-w)`).
   - Draws `Math.round(width / 9)` (`133` at `1200px` content width) full-ink `1px` vertical polylines (`58` samples/line) displaced horizontally by 2-octave 3D Simplex noise (`baseX * 0.004, y * 0.006, t * 0.00015` warped and combined with a lower-frequency contour octave) in a single batched `ctx.stroke()`, pausing offscreen via `IntersectionObserver` on `.hero-wave-panel` and when `document.hidden` is true.
   - Fine-pointer lens (`r = 140px`, `0.12`-lerped spring + swirl) pinches and wraps lines around a `6px` filled ink dot while hiding the native cursor (`cursor: none`) inside `.hero-wave-panel`; clicks emit horizontal ring ripples across vertical lines, and touch taps emit a ripple while tracking the finger lens until `touchend`/`touchcancel`.
   - Draws a single static frame under `prefers-reduced-motion: reduce`, falls back to CSS `repeating-linear-gradient` vertical lines without JS, and exposes `window.siteEffectsInstance.waveField` (`getEnergy()`, `onRipple(cb)`, `getFrameStats()`) for Task 13 audio hooks.
2. **Title-Block Header Cell Grid (`.navbar`)**:
   - Converted desktop (`> 900px`) `.navbar` into 5 `1px`-ruled cells: geometric block-bar `"SS"` monogram, `aria-hidden` 3-line mono uppercase status cell cycling/typing 6 Verteil/JVM lines every `~3s` (no `aria-live`, static single line under reduced motion), nav links, sound toggle + Résumé button, and `"Backend engineer, Kerala, India"` + `"Open to backend roles →"` (`#contact`).
   - Below `<= 900px`, collapses to the compact bar (`SS sidharth.dev`, `Résumé`, `Menu`) with `>= 44px` controls, preserving sticky positioning, ground-aware `.is-inverted` colour inversion, drawer focus trap, and `Escape` restore.
3. **Ruled Bit Strips (`.hero-bit-strip`)**:
   - Framed as `1px`-ruled bands with fixed `▸` and `◂` end caps and `"SIDHARTH"` 8-bit ASCII binary groups alternating with `//////` (20s GPU-composited drift, static under reduced motion).
4. **Verification**:
   - `node -c server.js js/*.js`: `0` errors.
   - Headless Chrome CDP (`1440×900`, `1024×768`, `390×844`, `prefers-reduced-motion: reduce`): `0` console errors, `0` horizontal overflow, steady-state wave frame cost at `1440px` measured `0.907ms` avg / `1.2ms` max (`0.941ms` avg / `5.6ms` max across all `222` frames including cold initialization), mobile drawer open + `Tab` trap + `Escape` close verified.

---

## Sound design (2026-12-03)

Added synthesized Web Audio API sound design in `js/audio.js` (`SoundEngine`), stronger hero wave pointer lens in `js/effects.js`, and visible sound controls across UI and terminal:

1. **Hero Wave Lens Fix (`js/effects.js`)**:
   - Raised `rLens` to `160px`, `lensK` to `2.05` with soft-core radial push (`32 / sqrt(d2 + 256)`) and subtle swirl (`0.22`), initialized `waveVisible` synchronously from `getBoundingClientRect()`, and snapped pointer targets when entering so synthetic `mouseMoved` events and real pointers produce an obvious `30–60px` eye/lens displacement within `<= 6ms` frame budget.
2. **Master Chain, Rate Limits & Lifecycle (`js/audio.js`)**:
   - Muted by default (`localStorage.sdd_sound_muted !== 'false'`); `AudioContext` initializes/resumes only on unmute click, `M`, or `sound on`.
   - Routes all voices through `masterGain` (`-20 dB`, `1.2s` fade-in on unmute, `0.4s` fade-out to `0` on mute) → `DynamicsCompressorNode` → `destination`.
   - Enforces a `12`-voice polyphony ceiling, per-effect minimum intervals, tab-hidden `suspend()`/`resume()`, calm static modulation under `prefers-reduced-motion: reduce`, zero per-frame node creation for continuous beds, and automatic `stop()`/`disconnect()` cleanup on all one-shot sources (verifiable via opt-in `window.__soundDebug`).
3. **A-Minor Pentatonic Sound Map (`js/audio.js`, `js/effects.js`, `js/app.js`, `js/system-simulator.js`)**:
   - Implemented `playNote()` and `playNoise()` ADSR/filter/bitcrush (`WaveShaperNode` + sample-and-hold buffer) helpers wired to: Perlin-coupled ambient bed (with `-6 dB` offscreen ducking and `-0.3..0.3` parallax pan/filter), hero speed filter + `880 -> 293.66 Hz` ripple bloop, SVG draw zips + rising chapter capsule tones, scroll reveal ticks, single-active split-text granular chatter, ascending stagger triangle plucks (max `8` notes), velocity/direction-coupled kinetic whoosh, quiet smooth-scroll rumble, magnetic hover sine hum + press click, menu & chapter packet morph intervals + two-note split, bitcrushed mask-reveal & dissolve crackles, decode chatter (only if already unmuted & running), and simulator cues.
4. **Accessible Toggle & Terminal Command (`index.html`, `css/style.css`, `js/app.js`, `js/terminal.js`)**:
   - Updated `#sound-toggle-btn` and `#drawer-sound-toggle` to display `"Sound off"` / `"Sound on"` alongside speaker / speaker-x icons (`>= 44px`), and added `sound on|off` (with `cmdHelp` and autocomplete) to `InteractiveTerminal`.


## First screen shows the full name + contact underline removed (2026-12-03, Claude; Antigravity was out of quota)
- The user's laptop (about 1440x780) showed only the top half of "SIDHARTH". `.hero-frame` is now a grid exactly one viewport tall (`100svh` minus the header), with rows `minmax(120px, 1fr) auto auto auto`.
- The wave panel takes the leftover height, and a `ResizeObserver` re-lays out the canvas when that row changes.
- The name is capped at `min(clamp(3.3rem, 16.5vw, 15.5rem), 20svh)`.
- Under 600px tall, the hero flows with a 140px wave row.
- Measured with scrollY at 0, the bottom bit strip ends at innerHeight minus 1px at 1440x780, 1440x900, 1280x720, 1024x768 and 390x844. The waves are 288-586px tall. There is no overflow and there are 0 console errors.
- Removed the hand-drawn `.contact-underline-path` under the contact headline. The user asked what the line was: it sat detached below the section rule and read as a stray mark. `initContactUnderlineDraw()` returns early when the element is absent.

## Sound was not audible: two causes, fixed (2026-12-03, Claude; Antigravity out of quota)
1. **Saved "Sound on" never started the audio.** After a reload with `sdd_sound_muted === 'false'`, the button read "Sound on", but no AudioContext existed: it was created only by the toggle, and `_canPlay` returns false without a context. Measured: `ctx: null`.
   - Fix: `_armGestureUnlock()` waits for the first pointerdown, keydown or touchstart anywhere, then calls `setMuted(false)`, which creates and resumes the context and fades the master in. Browsers require such a gesture.
2. **Levels too low.** Master gain was 0.1 (-20 dB). The bed sat at A2 + E3 (110/165 Hz) through a 380 Hz lowpass, so laptop speakers barely reproduced it. Measured: bed -32 dBFS RMS, events peaking at -21 dB.
   - Fix: master 0.4 (-8 dB); bed moved an octave up (A3 + E4), oscillator gain 0.15, noise 0.08; filter base 900 Hz, modulation range 500-2600 Hz.
   - Now: bed -22.6 dBFS RMS (peak -15), ripple peaks -10.7 dB, packet morph -11.9 dB. The compressor (threshold -18, ratio 4) guards peaks.

## Effects replay on every pass + honest sound label (2026-12-03, Claude; Antigravity out of quota)
- **Replay.** The user reported that effects played on the first scroll but not after scrolling up and down again. They were one-shot by design: unobserved after the reveal, and header rules marked done.
  - Now `registerReveal(el, onReveal, onReset)` keeps observing. `resetRevealEntry()` runs when an element is fully out of view, which happens only offscreen. It removes `is-revealed` / `is-split-revealed` / `is-mask-revealed` from the element and its descendants and calls `onReset` (the simulator connectors are undrawn again, the project pixel masks re-cover).
  - Header rules scrub both ways and re-arm their draw sound near p=0.
  - The 2.5s safety net is unchanged.
  - Verified: the skills h2 and cards are revealed on pass 1, reset at the top, and revealed again on pass 2. 0 console errors.
- **Sound after a reload.** Browsers count only a click, tap or key press as a gesture that may start audio. A wheel or scroll never counts. The button used to read "Sound on" while nothing could play.
  - Now `awaitingGesture` makes it read "Click for sound" until the first pointerdown, keydown or touchend anywhere.
  - `_unlockedAt` stops the unlocking click on the button itself from also muting.
  - Verified under the real autoplay policy:
    - after reload: "Click for sound", ctx null;
    - wheel only: unchanged;
    - click anywhere: "Sound on", running;
    - clicking the button: unlocks and stays on;
    - second click: off.

## Project visuals blank after replay + background tune (2026-12-03, Claude; Antigravity out of quota)
- **Bug from the replay change.** After the user scrolled up and back down, the two project visual panels (the claude-agy-cowork loop and the drone-swarm still) stayed hidden (`clip-path: inset(100% 0 0)`, opacity 0). There were two causes:
  1. The card's reset stripped `is-mask-revealed` from its descendant frame. The frame's own entry still said `revealed: true`, so it never replayed.
  2. The mask frames were registered after the IntersectionObserver was created, so they were never observed.
- **Fix:**
  - A `revealByEl` map, and `registerReveal` now observes late targets too.
  - `resetRevealEntry` skips descendants that are reveal targets themselves.
  - Verified: pass 1 revealed, top reset with the canvas re-covered, pass 2 revealed again.
- **Background tune.** The user asked for "some tune" instead of the drone. `_tuneTick`/`_tuneStep` in `js/audio.js` play an A-minor music-box loop: Am-F-C-G, two bars each, 84 BPM, sine pads, a triangle bass, and a plucked melody with light variation on odd cycles.
  - It goes through the same wave-coupled filter, hero ducking and panner.
  - Measured: tune RMS -24.7 dB / peak -15.4; effect peaks -12.5 / -11.9 dB. 0 console errors.

## Nav links spilling over the cell rules (2026-12-03, Claude)
- **Two bugs, both seen in the user's photo:**
  1. `.nav-link.is-magnetic { display: inline-block }` (fine-pointer only) overrode `inline-flex; align-items: center`, so the labels sat about 4px high. That rule was removed.
  2. `.nav-cell { min-width: 0 }` let the auto-width links cell shrink below its text. With a wider font (for example the fallback during the font swap right after reload), "Work" and "Contact" crossed the cell rules.
- **Fix for bug 2:**
  - The brand, links, controls and location cells get `min-width: max-content`, and the links get `white-space: nowrap`.
  - The status column is now `minmax(0, 1fr)`, so it is the only one that gives way; it ellipsizes.
- **Verified** at 1440/1280/1181/1100/1024/920, both normal and with a forced wide fallback font (Courier New, 15px):
  - links 8-9px inside the cell on both sides;
  - no nav overflow and no page overflow.

## Header cells jumping when the sound label changes (2026-12-03, Claude)
- **Problem.** The sound button's label changes between "Click for sound", "Sound on" and "Sound off", and its width followed the label. That resized the controls cell and shifted the links and status cells, as the user's two photos showed.
- **Fix:**
  - `.nav-sound-btn` has one fixed width, `calc(15ch + icon + gap + padding)`, which fits the longest label. It measures 160px at 1440/1280 and 149px in the compact range.
  - Verified: the cell widths are identical in all three states at 1440, 1280 and 1100.
- **Status line shortened.** "CALLING THE AIRLINE'S NDC PROVIDER" became "CALLING NDC PROVIDER", so every status line fits without an ellipsis from 1440 down to 920.

## Critique fixes (2026-12-03, from `.impeccable/critique/2026-12-03T06-52-46Z__index-html.md`; built by Claude, Antigravity out of quota)

**Skipped by user decision:**
- Wave field and header kept: the F1 wave cap, F5, F17, F21, F22, F32.
- Story length kept: the F2 height.
- Replaying reveals kept: F10.
- Full experience as is: F8, F9, F15.

**Harden:**
- F33: the reveal observer resets only when the rect is more than 100px outside the viewport (rootMargin 120px). The hold test with 40px visible gives 0 toggles in 3s.
- F28: the terminal escapes unknown commands.
- F18: story packets are hidden under reduced motion.
- F38: the name and bit strips stay hidden until `document.fonts.ready` (capped at 1s). Cold CLS went from 0.065 to 0.0009.

**Layout:**
- F1: a role line and a Résumé button in the name band. At every size tested the name, role line and both strips stay on the first screen.
- F3: the order is hero > story > experience > architecture > projects > skills > education > apps > contact. Nav and drawer order match; dissolves are 5.
- F14: compact Education and Apps headers.
- F31: the stack card has 3 rows.

**Adapt:**
- F4: inline status under the simulator toolbar, with scrollIntoView on phones.
- F30/F37: story SVG labels are at least 12.2px. The cowork diagram labels were enlarged (12.2px at 1440) and replaced by an HTML step list at 600px and below.
- F29: the quick bar wraps.

**Clarify:**
- F6: scene notes in sentence case for EntryGate, NDC and VDC; the JFR tab explains Java Flight Recorder.
- F7: `.keep-case` for gRPC, v1 and v3.
- F11: Virtual Threads removed.
- F12/F13: Skills is now 4 groups with 5 pills each, plus an "Also used" line. The experience bullets became 5, with v1 and v3 split.
- F25: the +30% stat is reworded as delivery speed (no new numbers).
- F27: CKD gets a "No public repo" note.

**Distill:**
- F2/F20: the story header has an "01 / 06" counter, a "Scroll ↓" cue on scene 1, and "Skip to experience →".
- F19: "Send a flight search" is the single filled primary. "Load spike" sits in the Live Stream tab and "JFR" in the JFR tab.

**Typeset:**
- F34: card h3s are 27.4px against 17px body.
- F35: icon tiles removed from skills, and ✕ glyphs replaced with SVG.
- F26: paragraphs on ink are capped at 60ch with 1.6 line-height.
- F24: the decode takes 560ms.
- F23: square capsules. The morphing Connector capsule keeps its pill → rounded-rect morph, which the user asked for.

**Audit:**
- F16: `<main id="main">` with a "Skip to content" link. In-page anchors move focus to their target.
- F36: the placeholder uses full signal (6.05:1).

**Detector:** 29 findings fell to 22. The flat type scale is gone. What remains is intentional display leading, the bit strips, the marquee and grid, and a false positive on the modal close button.

## F1 from critique 2026-12-03T07-27-03Z: focus trap on the invisible story CTA (Claude)
- **Problem:** "Try it yourself" sits in story scene 6. Tab could focus it while scene 6 was at opacity 0, so keyboard focus landed on nothing visible.
- **Fix:** `renderStory` sets `storyCta.inert` whenever the active scene isn't the last one. The teardown (story inactive, or reduced motion) clears it.
- **Verified at 1440 in headless Chrome:**
  - With motion, 30 Tabs from the top never focus the CTA.
  - Scrolled to scene 6, the CTA is focusable and the scene opacity is 1.
  - Back at scene 1, it is inert again.
  - With reduced motion, the CTA is reachable at Tab 17 and visible.
  - 0 console errors.

## Resume refresh: experience and certifications (2026-12-06, Claude)
- **Résumé PDF:** `Sidharth_Sreekumar_SWE.pdf` now holds the updated resume. The filename stayed the same so all 6 page links and the terminal `resume` command still work. The untracked `Sidharth_Sreekumar_Resume.pdf` and `... copy.pdf` were deleted.
- **Experience (`index.html` `#experience`, `js/terminal.js` `cmdExperience`):**
  - The SWE card now has 9 bullets, curated from the resume's 12.
  - It keeps the NDC 21.3 → VDC and v1 REST / v3 gRPC line that the simulator and story rely on.
  - The NDC providers are still not named.
  - The tech pills gain PostgreSQL.
  - The intern card is one bullet ("promoted to production").
- **Certifications (`.edu-certs-inline` → `ul.edu-cert-list`, `cmdEducation`):** 8 entries; 6 link to their verification pages, all checked as HTTP 200.
  - HackerRank `/certificates/iframe/<id>` links were normalised to `/certificates/<id>`.
  - Coursera utm parameters were stripped.
  - `c32908f94c4e` is assumed to be SQL (Intermediate).
  - LearnTube (credential ID LT-T882-6YFQ) and Meta have no link.
  - The links inherit `--fg` with an underline and are ≥ 44px tall.
- **Bio:** `cmdBio` wording now says "co-code owner / code owner" to match the resume.
