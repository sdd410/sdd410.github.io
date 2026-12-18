# Sidharth Sreekumar — Personal Engineering Portfolio & Interactive Website

> A high-performance, zero-dependency static interactive personal website built for **Sidharth Sreekumar** (Software Engineer — Scalable Backend Microservices & Distributed Systems), based on the official resume.

---

## 🌟 Overview & Key Highlights

This website is engineered from first principles with **zero external runtime dependencies** (pure modern HTML5, CSS3, ES6 JavaScript, WebGL/Canvas, and Web Audio API synthesis). It runs natively in any modern browser and can be served statically on GitHub Pages, Netlify, Vercel, or locally.

### 🚀 Interactive Engineering Features

1. **Simulated Microservice & JVM Observability Hub (`js/system-simulator.js`)**:
   - Interactive left-to-right request path simulation (top-to-bottom on phones) of Sidharth's connector work at **Verteil Technologies**, where he co-owned the **Riyadh Air** NDC integration and owned the **Pegasus Airlines** integration at the connector layer.
   - Flow nodes: `Verteil client` → `EntryGate` → `Offer / Order mgmt` → `Connector` (emphasised, `v1 REST` / `v3 gRPC`) → branching `Riyadh Air · NDC provider` / `Pegasus · NDC provider`, returning unified responses in **VDC** (Verteil Direct Connect) format.
   - Connector operations: each airline has a `v1` REST connector (air shopping, flight price, order create, and ancillaries before and after booking) and a `v3` gRPC connector for internal use (reissue, deferred ticketing, and processing the order change notifications airlines send to Verteil's webhook).
   - Interactive components:
     - **Airline & Connector toggles**: Switch between `Riyadh Air` / `Pegasus` and `v1 REST` / `v3 gRPC` (`aria-pressed` segmented controls).
     - **Send a flight search**: Animates one outbound and return pass along the chosen route (`NDC 21.3 → VDC`) and logs one simulated summary line.
     - **Simulate load spike**: Ramps simulated throughput to 4,850 req/s, updating metrics on user action only (no idle ticking).
     - **Profile the JVM (JFR)**: Simulated Java Flight Recorder snapshot showing JVM heap metrics, ZGC pause times, and virtual thread counts.
     - **Inspect Nodes**: Click or activate with Enter/Space on any node (`Verteil client`, `EntryGate`, `Offer / Order mgmt`, `Connector`, `Riyadh Air · NDC provider`, `Pegasus · NDC provider`) to view its role.
     - **gRPC Protobuf Viewer**: Shows an illustrative `AirlineConnectorV3` v3 Protobuf service definition (`Reissue`, `DeferredTicketing`, `ProcessOrderChangeNotification`).

2. **Interactive Developer CLI Terminal (`js/terminal.js`)**:
   - Accessible via keyboard hotkey **`T`**, the mobile drawer, or the footer `Terminal` button.
   - Supports command autocomplete (Tab), command history (Up/Down arrows), and commands:
     - `help`, `about`, `skills`, `experience`, `projects`, `education`, `jfr`, `drone`, `sound`, `theme`, `resume`, `contact`, `clear`, `exit`.

3. **Projects, Skills & Apps (`index.html`, `apps/stick/`)**:
   - **Featured Projects**:
     - **[claude-agy-cowork](https://github.com/sdd410/claude-agy-cowork)** (2026 · Claude Code plugin): A switchable Claude Code plugin that splits the work between Claude (design, planning, review) and Antigravity (`agy`, code writing) with logged delegation, diff/test verification, and a stall watchdog.
     - **Security & Surveillance using Swarm Drones** (2022–2023) ([AeroSentinel](https://github.com/sdd410/AeroSentinel)) with an interactive 2D Canvas boids simulator (`js/app.js`).
   - **Skills**: 4 ruled groups, each with one concrete line and at most 5 pills: `Backend & data`, `Cloud & delivery`, `Performance & observability`, `AI & agentic workflows`. An "Also used" line lists Python, OpenCV, C++, JavaScript, MySQL, Neo4j, JUnit, Mockito, Cucumber, Postman, Maven/Gradle, LangChain, GPT-4o API.
   - **Page order**: hero (role line + Résumé on the first screen), "How a request flows" story (counter, scroll cue, "Skip to experience"), Experience, the connector simulator, Projects, Skills, Education, Apps, Contact. Sections sit in `<main id="main">` behind a "Skip to content" link.
   - **Earlier Work**: Sign Language Gesture Detection (2022–2023) ([SignBridge](https://github.com/sdd410/SignBridge)) and Chronic Kidney Disease (CKD) Prediction (2021–2022), plus a link to [github.com/sdd410](https://github.com/sdd410).
   - **Independent App**: Compact row linking to [Stick](/apps/stick/), its privacy policy, and [GitHub](https://github.com/sdd410/Stick).

4. **Web Audio API Synthesizer (`js/audio.js`)**:
   - Synthesized A-minor pentatonic sound design (clicks, simulator cues, a generative A-minor background tune (Am-F-C-G music-box loop) coupled to the Perlin waves, ripple bloops, SVG draw zips, split-text chatter, stagger plucks, velocity-coupled kinetic whoosh, smooth-scroll rumble, magnetic hover hum, morph glides, and bitcrushed mask/dissolve crackles) routed through a `-8 dB` master gain + `DynamicsCompressorNode` with rate limiting (`<= 12` concurrent voices) and zero external audio files.
   - Muted by default (`sdd_sound_muted !== 'false'`); toggle via the labelled `"Sound off"` / `"Sound on"` button in the desktop navbar or mobile drawer, press **`M`**, or run `sound on|off` in the terminal. Suspends automatically when the tab is hidden and calms bed modulation under `prefers-reduced-motion: reduce`.

5. **Two-Colour Poster System & Visual Effects (`js/effects.js`, `css/style.css`)**:
   - **Palette & Grounds**: Two colours at a time, in three switchable palettes: **Newsprint** (default, bone `#ECE7DC` / ink `#161514`), **Ice** (sky `#8FD8FF` / midnight `#0A1328`) and **Signal** (orange `#FF5A1F` / ink `#121110`). Visitors switch with the header colour button, the mobile drawer, or terminal `theme <name>`; the choice is remembered (`js/palette.js`). Grounds alternate across `data-ground="signal"` and `data-ground="ink"` sections, with square corners, `1px` rules, and a fixed navbar that inverts over ink sections.
   - **Typography**: `Big Shoulders Display` (uppercase condensed display), `Inter` (body), and `JetBrains Mono` (labels & bit strips).
   - **Title-Block Header & Framed Hero**: Desktop navigation renders as a 5-cell `1px`-ruled title block aligned to `.container` outer edges (the Stick app icon (`"S."` tile) as the logo, `aria-hidden` 3-line cycling domain status cell, nav links, sound + Résumé controls, and location/availability cell), stacking seamlessly above the framed vertical wave panel, ruled `"SIDHARTH"` ASCII bit strips (`▸` / `◂` end caps, `//////` separators, 20s drift), and decode `h1`. Collapses cleanly to a compact bar + drawer below `900px`.
   - **P1 Hero Binary Decode**: `h1` name decodes left-to-right from cycling `0`/`1` cells on load (~900ms, gated on `html.js`, skipped under `prefers-reduced-motion`).
   - **P2 Living Line Grid**: Fixed CSS-gradient vertical column grid (`12` cols desktop, `6` cols `<=1024px`, `4` cols `<=600px`) aligned to `.container`, plus section header top rules that draw left-to-right on entry (`scaleX(0 → 1)`).
   - **P3 Scroll-Scrubbed Request Chapter (`#request-story`)**: `500vh` (`400vh` at `<=600px`) chapter with a `position: sticky` `100vh` stage driven by a single `IntersectionObserver`-gated `rAF` scroll engine. Syncs 6 kinetic type scenes with an inline SVG diagram (left-to-right on desktop, top-to-bottom on phones) showing `Verteil client`, `EntryGate`, `Offer / Order mgmt`, the emphasised `Connector` (`v1 REST`, `v3 gRPC`), and branching providers `Riyadh Air · NDC provider` and `Pegasus · NDC provider`, plus parallel dashed return paths where the connector tag flips from `NDC 21.3` to `VDC` (falling back to a static stacked list + full diagram with `NDC 21.3 → VDC` without JS or under `prefers-reduced-motion`).
   - **P4 Pixel Dissolve Boundaries**: Seeded, vertical-bias canvas cell dissolves (`24px` desktop / `16px` mobile, DPR `<=2`) inserted by JS at every `signal ↔ ink` boundary (`~28vh` tall), reversible on scroll-up and skipped under `prefers-reduced-motion`.
   - **Motion Suite (12 Effects, `js/effects.js`, `css/style.css`)**: Shared single-rAF motion layer featuring the dedicated dense vertical-line 3D noise wave panel (`Math.round(width / 9)` full-ink lines, `0.12`-lerped pointer pinch/swirl lens + `6px` dot, click/tap ripples, `waveField` audio hook, and CSS vertical-line fallback without JS), SVG draws on simulator connectors, split-text `h2` & line-by-line experience reveals, staggered cards/chips/nav, a scroll-velocity-coupled kinetic marquee strip, fine-pointer Lenis-style inertia smooth scrolling & magnetic buttons/links (`1.4x` inner depth), 3-way SVG morphing (hamburger↔X, chapter packet square↔circle, connector pill↔rounded rect), multi-rate parallax (`h2` drift & `0.98x` grid), and 16:9 project visuals (`claude-agy-cowork` SVG loop & Swarm Drones canvas) revealed through clip-path + stepped pixel masks. All gated on `html.js`, guarded by a 2.5s reveal safety net, and disabled under `prefers-reduced-motion: reduce`.

6. **Blog (`blog/`, `css/blog.css`)**:
   - Static guide pages shared from Instagram reels. Index at `/blog/` (linked from the home footer); first post `/blog/claude-phone-reel/` walks through making a Malayalam-captioned vertical MP4 reel with the Claude phone app, with one-tap copy buttons on every prompt. Second post `/blog/claude-remote-control/` is a step-by-step guide to Claude Code Remote Control (drive a laptop session from the Claude phone app), with copyable commands, fixes and a cheat sheet. Third post `/blog/claude-save-tokens/` explains tokens, why long chats get expensive, and 16 token-saving habits for the Claude app and Claude Code (including letting Antigravity write the code via claude-agy-cowork).

7. **Direct Resume Integration**:
   - The official resume PDF (`Sidharth_Sreekumar_SWE.pdf`) is integrated with one-click download links labeled `Résumé (PDF)` across the navigation, drawer, hero, contact section, footer, and terminal. Refreshed 2026-12-18 from the updated resume (Java virtual threads, JFR load-test agent, Introduction to Generative AI certificate from Google); the Education section links each certificate's verification page.

---

## 📁 File Structure

```text
/Users/sdd410/personal website/
├── index.html                  # Semantic, accessible, SEO-optimized HTML5 structure
├── Sidharth_Sreekumar_SWE.pdf  # Original SWE Resume PDF
├── server.js                   # Lightweight zero-dependency local static server
├── package.json                # Project metadata & npm start script
├── README.md                   # Documentation & setup guide
├── AGENTS.md                   # AI agent instructions, architecture map & standards
├── apps/
│   └── stick/                  # Stick (App #001): app page, privacy/ (privacy policy for Google Play), terms/ (terms of service)
├── css/
│   ├── style.css               # Poster tokens (--signal, --ink), page grid, ruled bands, responsive layout
│   └── apps.css                # Styles for the /apps/ pages
└── js/
    ├── palette.js              # Palette switcher: Newsprint (default) / Ice / Signal, saved per visitor
    ├── audio.js                # Synthesized Web Audio API sound designer (muted by default)
    ├── system-simulator.js     # Verteil connector flow (Riyadh Air & Pegasus / gRPC / JFR) interactive hub
    ├── terminal.js             # Interactive CLI terminal modal (hotkey T / drawer / footer)
    ├── app.js                  # Navbar ground inversion, drawer & modal focus traps, swarm drone sim
    └── effects.js              # P1 hero binary decode, P2-P4 single rAF scroll engine, #request-story, pixel dissolves (gated on html.js)
```

---

## ⚡ How to Run Locally

### Option 1: Using the included Node.js server (Instant)
```bash
node server.js
```
Then open [http://localhost:3000](http://localhost:3000) in your browser.

### Option 2: Direct file open
Simply double-click [`index.html`](index.html) or open it directly in Safari, Chrome, Edge, or Firefox.

### Option 3: Deploy to GitHub Pages / Vercel / Netlify
Because this is a completely static, zero-build project, you can push this directory to a GitHub repository and enable **GitHub Pages** (Settings > Pages > Deploy from branch: `main` / root) for instant global deployment with HTTPS.
