# AGENTS.md — AI Agent Guidelines & Architecture Handbook

> **Target Audience:** AI Coding Agents (Antigravity, Claude Code, Cursor, Copilot, Codex, etc.) and human contributors.  
> **Repository:** Sidharth Sreekumar — Personal Engineering Portfolio & Interactive Website  
> **Primary Technology Stack:** Zero-dependency static architecture (Pure HTML5, CSS3, ES6+ JavaScript, WebGL/Canvas 2D, Web Audio API, Node.js HTTP server).

---

## 1. Project Overview & Core Philosophy

This repository contains the interactive portfolio and engineering showcase for **Sidharth Sreekumar** (Software Engineer — Scalable Backend Microservices & Distributed Systems). It highlights production experience at **Verteil Technologies** (co-owned the **Riyadh Air** NDC integration and owned the **Pegasus Airlines** integration at the connector layer), Java 18+/Spring Boot, gRPC, AWS cloud-native architecture, JVM profiling (Java Flight Recorder), and computer science projects.

### Foundational Architectural Principles
1. **Zero External Runtime Client Dependencies**:  
   No frontend JavaScript frameworks (React, Vue, Angular), no bundlers (Webpack, Vite), no utility-class CSS engines (Tailwind), and no external CDN libraries. All UI components, sound synthesis, physics simulations, and terminal emulators are hand-crafted from first principles in vanilla web technologies.
2. **Zero-Build, Static-First Deployment**:  
   The codebase can be served directly by any static web server (GitHub Pages, Netlify, Vercel, Cloudflare Pages, S3/CloudFront) or run locally using the included lightweight Node.js HTTP server.
3. **High-Performance Client-Side Simulations**:  
   Features an interactive Verteil connector flow simulator (Riyadh Air & Pegasus Airlines) and an autonomous swarm drone surveillance simulation inside an interactive modal.
4. **Rich Ergonomics & Two-Colour Poster System**:
   Includes a Quake-style floating CLI HUD terminal (hotkey `T`, drawer/footer on mobile), a client-side Web Audio API synthesizer for sound effects (muted by default, hotkey `M`), and a bold two-colour poster system with three switchable palettes (Newsprint default, Ice, Signal; `--signal` = light ground, `--ink` = dark) alternating across `data-ground="signal"` and `data-ground="ink"` sections.

---

## 2. Repository Layout & File Responsibilities

```text
/Users/sdd410/personal website/
├── AGENTS.md                  # Comprehensive AI agent handbook and codebase reference
├── README.md                  # User-facing project documentation and quickstart
├── package.json               # Project metadata & npm script (`npm start`)
├── server.js                  # Zero-dependency local Node.js static HTTP server
├── index.html                 # Semantic HTML5 structure, SEO, meta tags, and layouts
├── Sidharth_Sreekumar_SWE.pdf # Official SWE resume PDF (linked across UI and CLI)
├── apps/
│   └── <app>/index.html       # One page per app (Apps section on the home page links here)
│       ├── privacy/index.html # That app's privacy policy (the URL given to Google Play)
│       └── terms/index.html   # That app's terms of service (optional Play field)
├── blog/
│   ├── index.html             # Blog index (linked from the home footer); add each new post to .post-list
│   └── <slug>/index.html      # One page per post, e.g. /blog/claude-phone-reel/, /blog/claude-save-tokens/
├── css/
│   ├── style.css              # Palette tokens (--signal, --ink per html[data-palette]), page grid, ruled panels, responsive grid
│   ├── apps.css               # Styles only for /apps/ pages (app page, privacy policy)
│   └── blog.css               # Styles only for /blog/ pages (two-colour, ruled, copyable prompt blocks)
└── js/
    ├── palette.js             # Palette switcher (Newsprint default / Ice / Signal), loaded in <head> on every page
    ├── audio.js               # Synthesized Web Audio API sound designer (SoundEngine)
    ├── system-simulator.js    # Verteil connector flow (Riyadh Air & Pegasus / gRPC / JFR) interactive telemetry hub
    ├── terminal.js            # Interactive CLI modal terminal (InteractiveTerminal)
    ├── app.js                 # App coordinator: navbar ground inversion, drawer/modal traps, swarm sim
    └── effects.js             # P1 hero binary decode, P2-P4 single rAF scroll engine, #request-story, pixel dissolves (gated on html.js)
```

### Detailed File Matrix

| File Path | Role | Key Components / Classes | Dependencies |
| :--- | :--- | :--- | :--- |
| `index.html` | Entry document | Header, Hero (`P1` + bit strips), `#request-story` (`P3` + `P2`), Architecture Flow, Experience, Projects, Skills, Education, Apps Row, Contact, Terminal Modal, Drone Modal | `css/style.css`, Google Fonts |
| `js/palette.js` | Palette switcher | `window.sitePalette` (`get`, `set`, `next`, `list`), sets `html[data-palette]`, theme-color meta & favicon, fires `palettechange`, persists `sdd_palette` | DOM, `localStorage` |
| `css/style.css` | Global styling | Palette tokens (`--signal`, `--ink`, `--*-rgb` per `html[data-palette]`), `data-ground` contexts, P2 living line grid, P3 sticky story stage, P4 dissolve strips, ruled section headers, square geometry | None |
| `server.js` | Dev web server | Node.js native `http`, `fs`, `path` server, MIME dictionary, directory-traversal sanitizer | Node.js standard library |
| `js/audio.js` | Audio engine | `class SoundEngine` (`playPop`, `playClick`, `playHover`, `playSuccess`, `playSpike`; muted by default) | Native Web Audio API |
| `js/system-simulator.js`| Microservice hub | `class SystemSimulator` (action-driven flow animation, traffic spike, JFR dump, gRPC protobuf viewer, ARIA tabs & live log) | DOM, `SoundEngine` |
| `js/terminal.js` | Interactive CLI | `class InteractiveTerminal` (command parser, autocompletion, history buffer, quick buttons; hotkey `T`, drawer & footer) | DOM, `SoundEngine` |
| `js/app.js` | UI coordinator | Navbar `IntersectionObserver` ground inversion, drawer/modal focus trap + `inert`, clipboard fallback, drone swarm modal sim | DOM, `SoundEngine` |
| `js/effects.js` | Visual effects engine | `class SiteEffects` (`P1` decode, `P2-P4` + 12-effect motion suite in single rAF loop, Perlin waves, smooth scroll, magnets, SVG morphs, parallax, mask reveals; gated on `html.js`) | DOM, `window.drawDroneSwarmFrame` |
| `Sidharth_Sreekumar_SWE.pdf` | Resume asset | Official resume downloadable via navbar, hero, terminal, drawer, contact, and footer | Static PDF reader |

---

## 3. Development Workflow & Operational Commands

### Prerequisites
- Node.js 16+ (recommended for running local server and syntax verification).
- Modern web browser (Chrome, Safari, Edge, Firefox).

### Common Commands

```bash
# Start local development server (runs on http://localhost:3000)
npm start
# or directly:
node server.js

# Custom port
PORT=8080 node server.js

# Validate JavaScript syntax across all JS files (essential pre-commit check for agents)
node -c server.js js/*.js

# Check git status and staged changes
git status
git diff
```

### Script Load Order (`index.html`)
The scripts at the bottom of `index.html` must maintain this exact order:
0. `js/palette.js` (in `<head>`, synchronous, right after the favicon link): applies the saved palette before first paint. Blog and app pages load it too (`/js/palette.js`).
1. `js/audio.js`: Initializes `window.soundEngine` needed by subsequent modules.
2. `js/system-simulator.js`: Boots the distributed systems architecture interactive hub.
3. `js/terminal.js`: Boots the terminal emulator and binds keyboard hotkeys.
4. `js/app.js`: Coordinates navigation, ground-aware navbar inversion, clipboard copy, focus traps, and drone modal.
5. `js/effects.js`: **Must be loaded last**; adds `html.js` right before the P1 binary decode animation and initializes `window.siteEffectsInstance` (`SiteEffects`).

---

## 4. Subsystem Deep-Dive & Implementation Rules

### 4.1 Two-Colour Poster System & Section Grounds (`css/style.css` & `js/app.js`)
Every palette is two colours. The token names are structural: `--signal` is the light ground colour and `--ink` the dark one. Three palettes are switchable (user decision, 2026-12-18), set by `js/palette.js` on `html[data-palette]` and saved in `localStorage` (`sdd_palette`):

| Palette | `data-palette` | `--signal` (light) | `--ink` (dark) | Contrast |
| :--- | :--- | :--- | :--- | :--- |
| **Newsprint** (default) | `newsprint` | `#ECE7DC` bone paper | `#161514` ink | `14.8:1` |
| Ice | `ice` | `#8FD8FF` pale sky | `#0A1328` midnight | `11.8:1` |
| Signal (the original) | `signal` | `#FF5A1F` orange | `#121110` ink | `6.05:1` |

- Visitors cycle Newsprint → Ice → Signal with the header switch (`#palette-toggle-btn`, 44px, desktop), the drawer button (`#drawer-palette-toggle`, shows "Colours: <name>"), or terminal `theme newsprint|ice|signal|next`. Any element with `data-palette-toggle` cycles.
- Alpha tints derive from `--signal-rgb` / `--ink-rgb` (`--ink-06/14/25/78/82/85`, `--signal-08/16/28/78`), so they follow the palette.
- Inline SVG uses `style="fill:var(--ink)"` / `style="stroke:var(--signal)"`, never hex. Canvases read `--signal` / `--ink` from computed style and `SiteEffects.refreshPaletteColors()` redraws them on `palettechange` (hero waves, P4 dissolves, swarm card, mask wipes).
- To add a palette: add its block in `css/style.css`, its entry in `PALETTES` / `ORDER` in `js/palette.js`, and check both colours at `>= 4.5:1`.
- Typography: `Big Shoulders Display` (700/800/900, uppercase, tight leading `0.85–0.9`) for `h1`/`h2`, `Inter` (400/500/600, `17–18px`, line-height `1.55`) for body copy, and `JetBrains Mono` (500) for labels and bit strips.
- Geometry: Square corners (`border-radius: 0`) everywhere (the service capsules in `#request-story` are the sole exception). No glass, `backdrop-filter`, gradients on cards/buttons, or soft glows.

#### Section Ground Assignment (`data-ground`)
Each section sets `data-ground="signal"` or `data-ground="ink"`, binding `--ground`, `--fg`, `--rule`, and `--grid-line`:
- `#hero`: `signal`
- `#request-story`: `ink`
- `#architecture`: `signal`
- `#experience`: `signal`
- `#projects`: `ink`
- `#skills`: `signal`
- `#education` & `#apps`: `signal`
- `#contact` & `footer`: `ink`

The fixed navbar (`.navbar-wrapper`) sits on the signal ground with a `1px` bottom rule and toggles `.is-inverted` (120ms colour transition) via an `IntersectionObserver` watching `[data-ground="ink"]` sections.

#### Palette Rules for Agents:
- **Never introduce a third colour within a palette or hardcode hex colours** in CSS, HTML or SVG. Always use `--signal`, `--ink`, `--ground`, `--fg`, or their alpha tint tokens, so every palette works.
- Keep all body and label text at `>= 12px` and `>= 4.5:1` contrast.

### 4.2 Web Audio API Synthesizer (`js/audio.js`)
- Exposes `window.soundEngine` with zero external audio assets (pure oscillators + generated pink/sample-and-hold noise buffers, tuned to **A minor pentatonic** via `playNote()` and `playNoise()` ADSR/filter/bitcrush helpers).
- **Mute State & Toggle Label**: Muted by default (`isMuted` is `true` unless `localStorage.getItem('sdd_sound_muted') === 'false'`). Both the desktop nav button (`#sound-toggle-btn`, `>= 44px`) and mobile drawer button (`#drawer-sound-toggle`) show a speaker / speaker-x glyph plus visible label `"Sound off"` / `"Sound on"`. Users can also toggle via hotkey `M` or terminal command `sound on|off`.
- **Autoplay & Tab Visibility**: `AudioContext` is initialized/resumed only on explicit unmute (`M`, button click, or `sound on`), suspended automatically when `document.hidden` becomes `true`, and resumed on return if unmuted. Under `prefers-reduced-motion: reduce`, effect cues are skipped while the ambient bed may still play with static modulation.
- **Master Chain**: Every voice routes through `masterGain` (`-8 dB` = `0.40` target gain; background tune voiced A3-A5 so laptop speakers reproduce it; a saved "Sound on" shows "Click for sound" and starts the context on the first click/key/tap anywhere (scroll never counts as a gesture), fading in over `1.2s` on unmute and out to `0` over `0.4s` on mute) → `DynamicsCompressorNode` (`threshold: -18`, `ratio: 4`) → `ctx.destination`.
- **Rate Limits, Polyphony & Cleanup**: Hard cap of **12 concurrent voices** (`MAX_VOICES = 12`). Long-lived continuous nodes (ambient bed, kinetic whoosh, scroll rumble, magnetic hum) automate params with zero per-frame node creation; every one-shot oscillator/buffer source stops and disconnects on `onended`.
- **Sound Map**:
  - **Background tune (Perlin waves + parallax)**: a generative A-minor music-box loop (`_tuneTick` / `_tuneStep`: Am-F-C-G, two bars each, 84 BPM, sine pads, triangle bass on beats 1 and 3, a plucked melody that drops about 22% of notes on odd cycles; 25 ms look-ahead scheduler that runs only while unmuted, running and visible) plus a breath of pink noise, through the wave-coupled lowpass (1200-4200 Hz) with a slow LFO, ducked `-6 dB` when the hero is offscreen, filter driven by wave noise + pointer speed, and panned (`StereoPannerNode`, `-0.3` to `0.3`) + lowered in cutoff as the hero scrolls away.
  - **Wave ripple**: Water-drop sine bloop (`880 -> 293.66 Hz`, `180ms`, `80ms` min interval).
  - **SVG draws & Chapter**: Rising filtered-noise zips (`140ms` min interval) on section rules, simulator connectors, and contact underline; rising pentatonic capsule tones (`100ms`), two-note packet split (`220ms`), and 5th-up/down packet morph (`220ms`) in `#request-story`; hamburger <-> X pitch glide (`120ms`).
  - **Scroll/Text/Stagger/Masks/Dissolves**: Quiet highpassed reveal tick (`120ms` min), split-text granular chatter (`~1 click / 3 chars`, max 1 heading active), ascending triangle stagger plucks (max `8` notes/group, `45ms` min), scroll-velocity/direction band-passed kinetic whoosh, low smooth-scroll rumble under whoosh, magnetic hover sine hum + press click (`45ms`), bitcrushed `~700ms` mask-reveal crackle (once per panel), progress-tracked dissolve crackle (`60ms` min), and load decode chatter (skipped if muted).
- **Agent Guardrail**: Never load external `.mp3` or `.wav` files. Retain synthesized sound generation to preserve zero-dependency, instant loading.

### 4.4 Distributed Systems & JVM Observability Hub (`js/system-simulator.js`)
- Simulates the real Verteil connector request path left-to-right (top-to-bottom on phones): `Verteil client` -> `EntryGate` -> `Offer / Order mgmt` -> `Connector` (emphasised, `v1 REST` & `v3 gRPC`) -> branching `Riyadh Air · NDC provider` / `Pegasus · NDC provider`, and back as unified **VDC** format.
  - **Segmented Toggles**: Airline (`Riyadh Air` / `Pegasus`) and Connector (`v1 REST` / `v3 gRPC`) buttons with `aria-pressed` (`>= 44px` height).
  - **Send a flight search**: Animates one outbound and return pass along the chosen airline and connector route (~1.2s total, or instant under `prefers-reduced-motion`) and appends one summary line to the `aria-live="polite"` console (e.g. `Search · Pegasus · v3 gRPC · NDC 21.3 → VDC · 212 ms (simulated)`).
  - **Simulate Load Spike**: Ramps simulated throughput and adjusts simulated latency on user action only (no idle `setInterval` ticking).
  - **Profile the JVM (JFR)**: Displays a simulated Java Flight Recorder snapshot.
  - **Node Inspection**: Clicking any of the 6 nodes (`Verteil client`, `EntryGate`, `Offer / Order mgmt`, `Connector`, `Riyadh Air · NDC provider`, `Pegasus · NDC provider`) logs its plain role in the telemetry console.
  - **Metrics Bar**: Displays `Simulated latency`, `Airline`, `Connector`, and `Format out: VDC`, updating only on user actions.
  - **Protobuf Viewer**: Displays an illustrative `AirlineConnectorV3` v3 `.proto` service definition (`// illustrative, not Verteil's real schema`, exposing `Reissue`, `DeferredTicketing`, `ProcessOrderChangeNotification`) inside an accessible `role="tablist"` / `role="tab"` / `role="tabpanel"` interface with arrow-key switching.

### 4.5 Interactive Developer CLI Terminal (`js/terminal.js`)
- Launchers: Pressing `T` toggles the terminal modal, alongside the mobile drawer `Terminal` button and the footer `Terminal` button (no floating HUD launcher button). Pressing `Esc` closes it.
- Autocompletion: `Tab` key automatically completes available commands.
- History: `ArrowUp` and `ArrowDown` navigate command history buffer.
- Quick command bar: Mobile-friendly buttons (`help`, `about`, `skills`, `experience`, `projects`, `jfr`, `resume`, `clear`).
- **Synchronized Commands Registry**:
  - `help`: Lists all supported commands.
  - `about` / `bio`: Professional summary, location, contact.
  - `skills`: Categorized technical skill stack.
  - `experience`: Verteil Technologies SWE and SWE Intern experience details.
  - `projects`: `claude-agy-cowork`, Swarm Drones and earlier work (Sign Language CV, CKD ML) plus GitHub link.
  - `education`: Amrita School of Engineering & certifications.
  - `jfr`: Simulated telemetry snapshot of JVM metrics.
  - `drone` / `sim`: Launches the Autonomous Swarm Drone simulation modal.
  - `sound`: Toggles synthesized audio (`sound on` | `sound off`).
  - `theme`: Lists palettes with the active one marked; `theme newsprint|ice|signal|next` switches.
  - `contact`: Email, phone, LinkedIn, GitHub links.
  - `resume`: Triggers direct download of `Sidharth_Sreekumar_SWE.pdf`.
  - `clear`: Empties the terminal output body.
  - `exit`: Hides the terminal window.

### 4.6 Drone Swarm Coordination Simulator (`js/app.js`)
- Runs in a full modal (`#drone-modal`) with focus management (`inert` background, `Tab` trap, focus restore on close) and an independent 60 FPS HTML5 canvas (`#drone-swarm-canvas`).
- Simulates 24 autonomous UAVs using:
  - **Target Attraction**: Vector pull toward a roaming target beacon.
  - **Boids Separation**: Inverse-square peer repulsion to avoid mid-air collisions.
  - **Mesh Networking**: Inter-drone proximity lines (`< 65px`) and target lock-lines.
  - **Interactive Drag & Click**: Users can drag or click to relocate the surveillance target in real time.
- **Memory & Resource Safety**:
  - Uses `cancelAnimationFrame(droneSimAnimationId)` and an `AbortController` signal to clean up event listeners and stop the loop when the modal is closed.

### 4.6 Visual Effects & Motion Suite (`js/effects.js` & `css/style.css`)
- Instantiates `window.siteEffectsInstance` (`class SiteEffects`) after `js/app.js` loads, running all scroll, wave, marquee, morph, and magnetic animations in **one shared `requestAnimationFrame` loop** that pauses when `document.hidden` is true or nothing is active, reads layout before writing (`Phase 1 -> Phase 2`), animates only `transform`, `opacity`, `clip-path`, `stroke-dashoffset`, and 2D `<canvas>` (`DPR <= 2`), and keeps wave/scroll frame cost `<= 6ms` at `1440px`.
- **No-JS & Safety Net**: All initial hidden states are gated strictly on `html.js:not(.reduced-motion)` so everything renders visible without JS (`.hero-wave-panel` falls back to CSS `repeating-linear-gradient` vertical lines). Every scroll-triggered reveal has an `IntersectionObserver`, per-scroll viewport check, and `1.8s–2.5s` safety-net timer so no element in the viewport can ever remain hidden.
- **Reduced Motion (`prefers-reduced-motion: reduce`)**: Sets `html.reduced-motion`, disables every motion effect (M1–M12, P1–P4), renders a single static frame of `.hero-waves`, keeps the header status cell at one static line (`MAPPING NDC 21.3 → VDC`), freezes `.bit-strip-track`, turns `#request-story` into a static stacked list + full diagram, removes `.dissolve` strips, and keeps all content static and `opacity: 1`.
- **Pointer-Only Guard (`(hover: hover) and (pointer: fine)`)**: Native cursor hiding (`cursor: none` on `.hero-wave-panel`) + pointer lens tracking, Lenis-style wheel smooth scrolling, magnetic cursor pull, hover lift/zoom, and press states run only on fine-pointer desktops.
- **Title-Block Header & Framed Hero (`index.html`, `css/style.css`, `js/effects.js`)**:
  - Desktop (`> 900px`) `.navbar` is a 5-cell `1px`-ruled title block matching `var(--container-w)` outer edges: (1) the Stick app `"S."` icon tile (`.app-icon--stick`, matches the favicon) (`brand-monogram`), (2) `aria-hidden` 3-line mono uppercase status cell cycling/typing domain lines (`RESOLVING ENTRYGATE…`, `CALLING NDC PROVIDER`, `MAPPING NDC 21.3 → VDC`, `200 OK`, `WARMING THE JVM`, `PROFILING WITH JFR`) every `~3s` without `aria-live`, (3) nav links, (4) sound toggle + Résumé button, and (5) `"Backend engineer, Kerala, India"` + `"Open to backend roles →"` (`#contact`). Below `<= 900px`, collapses to the compact bar (`S. sidharth.dev`, `Résumé`, `Menu`) with `>= 44px` controls.
  - `.hero-frame` is a one-viewport grid (`height: calc(100svh - var(--header-h))`, rows `minmax(120px, 1fr) auto auto auto`) so the full two-line name and both strips are always on the first screen (user request); the `.hero-wave-panel` row takes the leftover height (a `ResizeObserver` re-lays out the canvas) and the name is capped at `20svh`; under 600px tall it flows with a 140px wave row. It stacks `.hero-wave-panel`, top `.hero-bit-strip`, `.hero-title-band`, and bottom `.hero-bit-strip` inside equal-width `1px` ink rules above `.hero-grid`.
- **Core Poster Effects (`P1–P4`)**:
  - **P1 — Hero Binary Decode**: Splits `h1.hero-title` into `.hero-decode-cell` spans (`aria-label` on `h1`, `aria-hidden` on cells) cycling `0`/`1` (~40ms) and locking left-to-right (~900ms, once), framed by ruled `"SIDHARTH"` ASCII bit strips (`▸` / `◂` end caps, alternating `//////`, 20s CSS horizontal drift).
  - **P2 — Living Line Grid**: Fixed `.page-grid` CSS columns (`12` >1024px, `6` <=1024px, `4` <=600px) + `.section-title::before` top rules drawing left-to-right on entry.
  - **P3 — Scroll-Scrubbed Request Chapter (`#request-story`)**: `500vh` (`400vh` <=600px) sticky `100vh` stage syncing 6 scenes with the desktop/mobile SVG connector diagram (`NDC 21.3` -> `VDC`).
  - **P4 — Pixel Dissolve Boundaries**: Seeded `24px`/`16px` `<canvas>` strips (`~28vh`) at every `signal <-> ink` ground inversion.
- **Motion Suite (Effects 1–12)**:
  1. **3D Noise Vertical Wave Field (`js/effects.js`, `index.html`, `css/style.css`)**: `<canvas class="hero-waves" aria-hidden="true">` inside `.hero-wave-panel` draws `Math.round(width / 9)` (`~133` at `1200px` content width) full-ink `1px` vertical polylines (`~58` samples/line) displaced horizontally by 2-octave 3D Simplex noise (`baseX*0.004, y*0.006, t*0.00015` + lower-frequency ridge-forming octave), batched into one stroke path and paused when `.hero-wave-panel` is offscreen; exposes `this.waveField = { getEnergy(), onRipple(cb), getFrameStats() }` for Task 13 audio hooks.
  2. **Pointer Lens & Ring Ripple (`js/effects.js`)**: On fine pointers, cursor movement applies a `0.12`-lerped radial pinch + swirl lens (`r = 140px`) and draws a `6px` filled ink dot while inside `.hero-wave-panel`; clicks send horizontal ring ripples across vertical lines, and touch taps send a ripple while tracking the finger lens until release.
  3. **SVG Draw Animation (`js/effects.js`, `index.html`, `css/style.css`)**: Extends `stroke-dashoffset` draws beyond `.section-title::before` and `#request-story` to `#architecture` `.flow-path` connectors on first view (the contact-headline underline was removed at the user's request: it read as a stray line).
  4. **Scroll-Triggered Reveal (`js/effects.js`, `css/style.css`)**: `.section-desc`, `.simulator-card`, `.timeline-item`, `.project-card`, `.earlier-work-panel`, `.skill-card`, `.edu-compact-card`, `.apps-compact-row`, `.contact-channel-card`, and `.contact-cta-row` fade and rise `16px` into view on entry (with safety net). They replay on every pass (user request): once fully offscreen they reset (`resetRevealEntry`), as do split headings, stagger chips, simulator connector draws and project pixel masks; header rules scrub both ways.
  5. **Split-Text Animation (`js/effects.js`, `css/style.css`)**: Every `h2.section-title` splits into `.split-word` / `.split-char` (`aria-label` preserved on `h2`) rising from mask (`translateY(105%) -> 0`) with `18ms` per-char stagger; Experience `.exp-role` and `.exp-company` reveal line by line via `.line-mask`.
  6. **Stagger Animation (`js/effects.js`, `css/style.css`)**: `.nav-link` items stagger on load (`55ms`); `.skill-pill` tags, project cards, `.earlier-work-item`s, and `.contact-channel-card`s stagger (`45–70ms`) as they enter.
  7. **Kinetic Typography (`index.html`, `css/style.css`, `js/effects.js`)**: Full-bleed `.kinetic-strip` (`aria-hidden="true"`) between Experience and Projects repeats `"JAVA · SPRING BOOT · gRPC · NDC 21.3 → VDC · REST · AWS ·"`, coupling speed, direction, and `skewX` (`±8deg` max) to scroll velocity while easing back to idle drift.
  8. **Smooth Scrolling Inertia (`js/effects.js`, `css/style.css`)**: Vanilla Lenis-style `wheel` lerping (`0.11` factor) and anchor smooth scrolling (`html.has-smooth-scroll`, honoring `scroll-margin-top`) for fine-pointer desktops only; disabled when modals/drawers are open or inside scrollable areas (`#telemetry-log`, `#terminal-log-body`, `#drone-modal`, `#mobile-drawer`), and yields immediately to keyboard/hash/scrollbar input.
  9. **Magnetic Cursor Interaction (`js/effects.js`, `css/style.css`)**: Fine-pointer pull toward cursor on `.btn`/project buttons (max `8px`) and `.nav-link` (max `4px`), with `.mag-inner` moving `1.4x` total via `translate` / `transform` composition that preserves hover lifts and press states.
  10. **SVG Morphing (`index.html`, `js/effects.js`)**: (a) `#mobile-menu-toggle` 3-`<path>` hamburger <-> X morph; (b) `#request-story` packet `<path>` morphing square <-> circle on VDC return; (c) `#request-story` emphasised connector capsule morphing pill <-> rounded rectangle during Scene 3.
  11. **Parallax Scrolling (`js/effects.js`, `css/style.css`)**: Multi-rate `translate3d` offsets across non-story `h2.section-title` bands (`0 -> -38px` drift) and `.page-grid` (`0.98x`) while keeping `.hero-frame` bands strictly locked to their `1px` rules.
  12. **Image Mask Reveal (`index.html`, `css/style.css`, `js/app.js`, `js/effects.js`)**: Adds 16:9 visuals to `claude-agy-cowork` (inline poster SVG workflow loop) and Swarm Drones (`#project-swarm-canvas` rendered via shared `window.drawDroneSwarmFrame`), each revealed once via `clip-path: inset(...)` + stepped `<canvas class="project-mask-canvas">` wipe (`~820ms`) and `scale(1.03)` fine-pointer hover zoom.

---

## 5. Coding Standards & Agent Best Practices

### 1. Maintain Zero External Runtime Dependencies
- **DO NOT** run `npm install <package>` for frontend features.
- **DO NOT** add CDN `<script>` tags for external libraries (e.g. jQuery, React, Bootstrap, Tailwind, Lodash).
- Use native Web APIs (`fetch`, `AudioContext`, `CanvasRenderingContext2D`, `IntersectionObserver`, `ResizeObserver`, `localStorage`).

### 2. Synchronization Across Information Surfaces
Sidharth's professional information appears in three distinct locations that **must remain strictly synchronized**:
1. `index.html` (the primary webpage sections).
2. `js/terminal.js` (the CLI terminal command handlers: `cmdBio`, `cmdSkills`, `cmdExperience`, `cmdProjects`, `cmdEducation`, `cmdContact`).
3. `README.md` (the repository documentation).

> [!IMPORTANT]
> If you update job titles, dates, project descriptions, skills, or contact info in `index.html`, you **MUST** update the corresponding command method in `js/terminal.js` and relevant sections in `README.md`.

### 3. Responsive Design & Touch Targets
- All interactive controls (buttons, links, terminal chips, close buttons) must have a tap target of at least **44 × 44 pixels** on mobile.
- Use fluid typography with `clamp()` and responsive CSS variables.
- Always verify behavior on mobile viewports (e.g., 375px width, 390px iPhone, 412px Android) as well as desktop (1440px+).

### 4. Canvas Performance & Lifecycle Management
- Always clamp `devicePixelRatio` using `Math.min(window.devicePixelRatio || 1, 2)`.
- Always cancel animation frames using `cancelAnimationFrame` when a modal or canvas is hidden to prevent background CPU/GPU drain.
- Clean up window resize and interaction event listeners using `AbortController` or explicit `removeEventListener`.

### 5. Accessibility (a11y)
- Preserve `aria-label` and `title` attributes on all icon-only buttons (sound toggle, mobile menu toggle, close buttons).
- Ensure high contrast (`>= 4.5:1`) on both `signal` and `ink` grounds.
- Support keyboard users: modal closing via `Escape`, terminal toggle via `T`, audio mute via `M`.

### 6. Local Server Security (`server.js`)
- `server.js` includes directory traversal protection:
  ```javascript
  let safePath = path.normalize(urlPath).replace(/^(\.\.[\/\\])+/, '');
  ```
- Maintain correct MIME types in the `MIME_TYPES` dictionary when adding new asset types.

---

## 6. Common Modification Recipes for Agents

### Recipe A: Adding or Modifying a Technical Skill
1. In `index.html`:
   - Locate `#skills` section.
   - Find the appropriate `.skills-cell` in `.skills-board` (`Backend & data`, `Cloud & delivery`, `Performance & observability`, `AI & agentic workflows`). Keep at most 5 pills per group; extra tools go in the `.skills-also` line.
   - Add/edit the skill pill inside that cell's `.skill-tags`.
2. In `js/terminal.js`:
   - Locate `cmdSkills()`.
   - Update the terminal output string to reflect the change.
3. Validate syntax: `node -c js/terminal.js`.

### Recipe B: Updating Work Experience
1. In `index.html`:
   - Locate `#experience` section.
   - Update job title, duration, bullet points, tech tags, or metrics.
2. In `js/terminal.js`:
   - Locate `cmdExperience()` (around line 201).
   - Update the text format in the terminal command.
3. In `README.md`:
   - Update any summary references if affected.
4. Validate syntax: `node -c js/terminal.js`.

### Recipe C: Adding a New Terminal Command
1. Open `js/terminal.js`.
2. Add the command name to `this.commands` map in the constructor:
   ```javascript
   'newcmd': () => this.cmdNewCmd(),
   ```
3. Implement the command method:
   ```javascript
   cmdNewCmd() {
     this.print(`<span style="color:#38bdf8;font-weight:700;">Output Title</span>\nDetails here...`, false);
   }
   ```
4. Add the command to `cmdHelp()` so users see it in the `help` menu.
5. (Optional) If mobile users should have quick access, add a quick button in `index.html` under `.terminal-quick-cmds`:
   ```html
   <button type="button" class="term-quick-btn" data-cmd="newcmd">newcmd</button>
   ```
6. Validate syntax: `node -c js/terminal.js`.

### Recipe D: Updating the Resume PDF
1. Replace `Sidharth_Sreekumar_SWE.pdf` in the workspace root with the updated resume PDF.
2. Ensure file naming remains identical (`Sidharth_Sreekumar_SWE.pdf`).
3. Verify that all 5 download links in `index.html` point to the file:
   - Navbar resume button (`.nav-resume-btn`)
   - Mobile drawer resume button (`.mobile-drawer-resume-btn`)
   - Hero action button (`.hero-actions`)
   - Contact section resume button
   - Footer metadata link
4. Verify the `resume` command in `js/terminal.js` continues to download the correct filename.

---

## 7. Verification & Quality Assurance Protocol

Before submitting any code changes, every AI agent must execute this checklist:

- [ ] **Syntax Validation**: Run `node -c server.js js/*.js` and verify zero errors.
- [ ] **Cross-Surface Consistency**: Verify that changes made to biographical data, skills, experience, or projects in `index.html` are mirrored in `js/terminal.js` and `README.md`.
- [ ] **Poster Ground Integrity**: Verify that newly styled elements render cleanly on both `signal` and `ink` grounds in all three palettes (Newsprint, Ice, Signal) with `>= 4.5:1` contrast and no hardcoded hex colours.
- [ ] **Mobile Responsiveness**: Verify layout at 375px width. Ensure no horizontal overflow, drawer navigation opens and closes smoothly, and terminal HUD remains accessible.
- [ ] **Zero-Dependency Check**: Confirm no `package-lock.json`, `node_modules` additions, or remote script tags were introduced.
- [ ] **Console Cleanliness**: Ensure zero JavaScript runtime errors or unhandled exceptions when loading pages or opening modals.
- [ ] **Animation Cleanup**: Confirm any canvas animation loops (`requestAnimationFrame`) are properly cancelled when modal is closed.

---

## 8. Summary of Sidharth Sreekumar's Profile Data

For quick reference when maintaining or generating content:

| Field | Detail |
| :--- | :--- |
| **Full Name** | Sidharth Sreekumar |
| **Role** | Software Engineer (Backend Microservices & Distributed Systems) |
| **Current Employer** | Verteil Technologies Pvt. Ltd (Oct 2023 – Present) |
| **Key Airline Project** | Riyadh Air NDC integration (co-owned) and Pegasus Airlines integration (owned), connector layer |
| **Providers** | Each airline's NDC provider (not named publicly); IATA NDC 21.3 → VDC |
| **Connector operations** | v1 REST: air shopping, flight price, order create, ancillaries pre/post booking · v3 gRPC: reissue, deferred ticketing, order change notifications via webhook |
| **Previous Role** | Software Engineering Intern @ Verteil Technologies (Mar 2023 – Jul 2023) |
| **Education** | B.Tech in Computer Science and Engineering, Amrita School of Engineering (Graduated May 2023) |
| **Location** | Kerala, India |
| **Email** | sidharthsmsd@gmail.com |
| **Phone** | +91 9645332233 |
| **LinkedIn** | [linkedin.com/in/sdd410](https://linkedin.com/in/sdd410) |
| **GitHub** | [github.com/sdd410](https://github.com/sdd410) |
| **Key Technologies** | Java 18+ (virtual threads), Spring Boot 3, gRPC, Protobuf, Redis, PostgreSQL, AWS, Docker, ArgoCD, GitHub Actions, JFR, ZGC/G1GC, Grafana, Kibana, Python, OpenCV, Claude Code, Antigravity, Codex (agentic workflows) |

> **Note:** Do not name Verteil's airline providers on the site (user decision).
