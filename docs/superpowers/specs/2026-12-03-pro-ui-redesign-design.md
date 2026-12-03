# Pro UI Redesign: Design Spec (2026-12-03)

## Goal
Make the portfolio look professionally designed, with polished, tasteful motion and effects. Use
the techniques from the installed skills: `threejs-shaders` and `threejs-postprocessing` (GLSL
noise fields, bloom-like glow, film grain) and the pixel-effect thinking from `pixelfx`. All of it
is written in **raw WebGL and vanilla JS**, because AGENTS.md requires zero runtime dependencies
(no three.js, no CDN).

## Decisions (made on my own, per AGENTS.md section 2)
1. **Content stays.** No change to biography, experience, skills or projects text. So `terminal.js` and
   README need no content sync.
2. **Every existing ID, class hook and script order stays**, so `app.js`, `terminal.js` and
   `system-simulator.js` keep working.
3. **The four themes stay.** Every new color comes from CSS custom properties. The shader reads
   its colors from the computed CSS variables, so it follows the theme.
4. **Restraint over noise.** One signature effect (the shader aurora in the hero) plus a set of
   small micro-interactions. Everything is off under `prefers-reduced-motion`.

## Visual direction: "Editorial engineering"
- Typography: Space Grotesk display with tighter tracking (-0.03em) and a fluid `clamp()` scale.
  Section headings get an eyebrow label in mono (`01 / Architecture`).
- Spacing: more generous vertical rhythm, a max content width of about 1200px, and a consistent 8px grid.
- Surfaces: glass cards with a 1px gradient hairline border (mask trick) and a soft inner highlight.

## Effects
| # | Effect | Where | Technique |
|---|---|---|---|
| E1 | GLSL aurora/noise-field backdrop, theme tinted, reacting to the pointer | behind the hero (new `<canvas id="hero-shader">`) | WebGL1 fullscreen triangle, simplex/fbm fragment shader, DPR clamped to 2, paused offscreen via IntersectionObserver, 2D fallback if WebGL is missing |
| E2 | Film-grain overlay | whole page, very subtle | an SVG `feTurbulence` data-URI on a fixed pseudo-element, ~0.04 opacity |
| E3 | Hero headline reveal by line or word, with a mask slide-up | `.hero-title` | CSS keyframes plus JS word wrapping (aria-label keeps the text accessible) |
| E4 | Scroll reveal (fade and rise, staggered children) | sections, cards | IntersectionObserver plus a `.reveal` / `.is-visible` class |
| E5 | Cursor spotlight on cards (a radial gradient that follows the pointer) and a border glow | `.simulator-card`, experience, project, app and skill cards | the pointer sets `--mx/--my` on the card |
| E6 | 3D tilt on the hero telemetry card, 6deg at most | `.hero-visual-card` | pointer, rAF-throttled |
| E7 | Magnetic primary buttons | `.btn-primary`, `.btn-secondary` | translate toward the pointer, 6px at most |
| E8 | Scroll progress bar under the navbar, and the navbar shrinks or blurs on scroll | header | a CSS var set from scroll in rAF |
| E9 | Infinite tech-stack marquee strip under the hero | new element | pure CSS animation, pauses on hover, mask fades at the edges |
| E10 | Animated stat counters | `.hero-stats-row .stat-value` | count up on reveal and keep the text formatting |
| E11 | Smooth theme crossfade | theme toggle | `document.startViewTransition` when it exists |

## Performance and accessibility
- `prefers-reduced-motion: reduce`: the shader draws a single static frame. Reveals, tilt, magnet,
  marquee and counters are off.
- Every rAF loop is cancelled when hidden (`visibilitychange` + IntersectionObserver).
- Pointer effects only on `(hover: hover) and (pointer: fine)`.
- No horizontal overflow at 375px. Tap targets stay ≥ 44px.

## Files
- New: `js/effects.js` (E1 and E3–E11, one `class SiteEffects`), loaded **after** `js/app.js`.
- Changed: `css/style.css` (new design layer, appended as a clearly marked section, plus refined
  tokens), `index.html` (hero canvas, marquee, eyebrow labels, reveal classes, script tag),
  `AGENTS.md` / `README.md` (document the new file and its load order), plus a decision record
  `REDESIGN_NOTES.md` in the root.
