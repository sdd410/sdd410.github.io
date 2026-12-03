# Poster Rebrand: Design Spec (2026-12-03)

## Why
The user asked for a site with the energy of two award-style portfolios (logartis.info and wodniack.dev):
scroll-driven kinetic type, a bold two-colour poster identity, architectural line grids and pixel/bit
transitions. They chose a **full poster rebrand**, **one bold two-colour palette** (the 4 themes are
removed), and four signature effects: **the name decodes from binary**, **scroll-scrubbed type scenes**,
**a living line grid**, and **pixel dissolve transitions**.

The references supply techniques only. Nothing is copied: no red/black, no capsule tunnel, no
"Creative ★ Developer" lockup and no "Start" sound gate. Every motif is tied to Sidharth's subject,
backend systems: **bits, requests and services.**

This replaces the "calm, one effect" policy from the earlier polish passes, at the user's explicit request.
Content facts stay as they are (bio, experience, projects, skills, education, contact, repo links).

## Identity
- **Palette (the only two colours, plus tints of them):**
  - Ground "signal": `#FF5A1F`, a signal orange. Not red, not violet.
  - Ink: `#121110`.
  - Ink on signal is about 6:1 and signal on ink is about 6:1, so both pass 4.5:1 at every text size.
  - Tints only by alpha of ink (e.g. `rgba(18,17,16,.12)` for grid lines).
  - Sections alternate between **signal ground with ink text** and **ink ground with signal text**. Each inversion is where a pixel dissolve happens.
- **Type (Google Fonts, already allowed):**
  - Display: `Big Shoulders Display` 800/900, condensed and uppercase, for the name and the section headings, set very large.
  - Body: `Inter` 400/500, 17-18px.
  - Labels and bits: `JetBrains Mono` 500.
  - Drop Space Grotesk.
- **Grid:**
  - A fixed full-page line grid of 1px ink lines at about 14% opacity: 12 columns on desktop, 6 at ≤1024px, 4 at ≤600px.
  - Every section's content snaps to those column lines.
  - Content edges are equal left and right.
- **Shapes:**
  - Square corners everywhere (radius 0).
  - The one exception is the "service capsule" (a fully rounded pill outline), used only for the services in the request chapter.

## Effects
| # | Effect | Where | How |
|---|---|---|---|
| P1 | Name decodes from binary | hero h1 | Each letter starts as a cycling 0/1 glyph and locks in, staggered over about 900ms, once on load. Real text stays in the DOM (`aria-label` on the h1; the animated spans are `aria-hidden`). Above and below the name, a static mono strip of the 8-bit ASCII of "SIDHARTH" (so the decoration literally encodes the name), `aria-hidden`. |
| P2 | Living line grid | the whole page; strongest in the request chapter | A CSS-drawn page grid (background gradients on a fixed layer, no canvas). Inside the chapter, SVG lines and capsule outlines draw themselves (`stroke-dashoffset`) as the scroll advances. |
| P3 | Scroll-scrubbed type scenes | new pinned chapter `#request-story` between the hero and the simulator | A `position: sticky` stage inside a tall section (about 500vh on desktop, 400vh on phones). A rAF loop reads the section's progress (0..1) into the CSS var `--p` and per-scene vars. Huge condensed lines slide, scale and swap. The packet dot travels the drawn path. |
| P4 | Pixel dissolve | every signal↔ink boundary | A small canvas strip (about 30vh) at the boundary fills a grid of square cells in a seeded random order as the boundary scrolls through the viewport. Scroll-scrubbed and reversible. |

### The request chapter (copy: facts only, no numbers)
1. "A search hits Verteil's EntryGate." (client and EntryGate draw; packet leaves client)
2. "Offer and order management take it from there." (Offer / Order mgmt draws; packet moves on)
3. "Then my connector: v1 over REST, v3 over gRPC." (emphasised Connector draws with its v1 REST and v3 gRPC ports)
4. "It calls the airline's NDC provider. Riyadh Air or Pegasus." (branch draws; packet splits into two, one to each provider)
5. "The answer comes back as IATA NDC 21.3. The connector turns it into VDC." (both packets return along parallel dashed lines; connector mono tag flips from `NDC 21.3` to `VDC`)
6. "Back to Verteil's client. Riyadh Air: co-owned. Pegasus: owned." (packet arrives back at Verteil client; full diagram stays drawn) Then a button: "Try it yourself" (`#architecture`).

### Rules
- **Reduced motion** (`prefers-reduced-motion: reduce`):
  - No decode: the name renders at once.
  - The chapter becomes a static, stacked list of the 6 scenes with the full diagram drawn.
  - The dissolves become a hard edge.
  - The grid draws without animation.
- **No JS:** gated by `html.js`. Without the class the chapter is the same stacked, readable list and every section is visible.
- **Performance:**
  - One rAF scroll loop for P3 and P4 together. It reads `getBoundingClientRect` once per frame for active sections only (IntersectionObserver marks them active) and writes CSS vars / canvas only.
  - Animate only `transform`, `opacity` and `stroke-dashoffset`.
  - Clamp DPR to 2.
  - Pause when the tab is hidden.
- **Removed:**
  - the WebGL hero shader (`#hero-shader`);
  - the 4 themes and the theme toggle and drawer chips;
  - every glass or blur surface;
  - the radii.
- **Kept:**
  - the terminal (T), sound (muted by default, M), the interactive simulator (`#architecture`, restyled), the drone modal, the Stick apps row and all content;
  - accessibility (focus traps, aria, 44px targets, no text under 12px);
  - the hover layer: cards lift 2px, buttons step 1px and press, all under hover:hover.
