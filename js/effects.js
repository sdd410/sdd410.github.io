/**
 * SITE EFFECTS ENGINE
 * Poster Rebrand + Motion Suite (12 Effects):
 *  - P1: Hero binary decode on load (gated on html.js)
 *  - P2: Living line grid + section header top-rule draws + SVG diagram stroke draws
 *  - P3: Scroll-scrubbed request chapter (#request-story) with single rAF engine
 *  - P4: Scroll-scrubbed pixel dissolves at every signal<->ink ground boundary
 *  - M1: Perlin noise wave lines in hero (pauses offscreen, fades behind text)
 *  - M2: Mouse-interactive damped spring ripple + click/tap ring ripples
 *  - M3: SVG draw animations (chapter, header rules, simulator connectors, contact underline)
 *  - M4: Scroll-triggered reveals (fade + 16px rise, 2.5s safety net)
 *  - M5: Split-text h2 word/char mask reveals + experience line-by-line title reveals
 *  - M6: Stagger animations (nav on load, skill chips, project cards, earlier work, contact rows)
 *  - M7: Kinetic marquee strip (scroll velocity + skewX) + hero name scroll stretch
 *  - M8: Vanilla Lenis-style inertia smooth scrolling (fine pointer only, modal/child safe)
 *  - M9: Magnetic cursor pull on buttons & nav links (fine pointer, 1.4x inner label)
 *  - M10: SVG morphing (hamburger<->X, chapter packet square<->circle, connector pill<->rect)
 *  - M11: Parallax scrolling (hero waves/strips/name, h2 drift, 0.98x page grid)
 *  - M12: Image mask reveals (16:9 Swarm canvas & claude-agy-cowork SVG + stepped pixel/clip mask)
 * Loaded last, after js/app.js.
 */

class SiteEffects {
  constructor() {
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    this.prefersReducedMotion = this.reducedMotionQuery.matches;
    this.isFinePointer = this.finePointerQuery.matches;

    this.decodeTimer = null;
    this.lockTimers = [];
    this.decodeCells = [];

    // Unified single rAF engine state
    this.scrollItems = [];
    this.activeItems = new Set();
    this.scrollObserver = null;
    this.rafId = null;
    this._frameBound = (now) => this.runFrame(now);
    this.lastFrameNow = 0;
    this.scrollDirty = true;
    this.lastScrollY = window.scrollY || 0;
    this.lastFrameCostMs = 0;
    this.maxFrameCostMs = 0;

    // P2 / P3 / P4 state
    this.dissolveNodes = [];
    this.storyState = null;
    this.headerItems = [];

    // M1 / M2: Hero vertical wave field + pointer lens + ripples
    this.heroEl = null;
    this.wavePanelEl = null;
    this.wavePanelRect = null;
    this.heroWaveCanvas = null;
    this.heroWaveCtx = null;
    this.heroWaveW = 0;
    this.heroWaveH = 0;
    this.heroWaveDpr = 1;
    this.heroWaveLines = 133;
    this.waveSamples = 58;
    this.waveBaseX = null;
    this.waveYCoords = null;
    this.waveY1 = null;
    this.waveY2 = null;
    this.waveInkColor = '#161514';
    this.waveVisible = false;
    this.waveTimeMs = 0;
    this.waveNoise = this.createSimplex3D(0x51D4A7);
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerTargetX = 0;
    this.pointerTargetY = 0;
    this.pointerActive = false;
    this.pointerInside = false;
    this.lensStrength = 0;
    this.pointerSpeedBoost = 0;
    this.lastPointerClientX = 0;
    this.lastPointerClientY = 0;
    this.ripples = [];
    this.rippleListeners = new Set();
    this.waveFrameCount = 0;
    this.waveFrameTotalMs = 0;
    this.waveFrameLastMs = 0;
    this.waveFrameMaxMs = 0;
    this.waveField = {
      getEnergy: () => this.getWaveEnergy(),
      onRipple: (cb) => {
        if (typeof cb !== 'function') return () => {};
        this.rippleListeners.add(cb);
        return () => this.rippleListeners.delete(cb);
      },
      getFrameStats: () => ({
        samples: this.waveFrameCount,
        lastMs: this.waveFrameLastMs,
        avgMs: this.waveFrameCount > 0 ? this.waveFrameTotalMs / this.waveFrameCount : 0,
        maxMs: this.waveFrameMaxMs
      })
    };

    // Header title-block status cell typewriter
    this.statusCycleTimer = null;
    this.statusTypeTimer = null;
    this.statusLines = [];
    this.statusMsgIndex = 0;
    this.statusBuffer = [];

    // M3 / M4 / M5 / M6 / M12: Reveals + safety net
    this.revealTargets = [];
    this.revealObserver = null;
    this.safetyTimer = null;
    this.simConnectorState = null;
    this.contactUnderlineState = null;

    // M7: Kinetic marquee + hero stretch
    this.kineticStrip = null;
    this.kineticTrack = null;
    this.kineticItemW = 0;
    this.kineticVisible = false;
    this.kineticOffset = 0;
    this.kineticScrollVel = 0;
    this.kineticPrevScrollY = window.scrollY || 0;
    this.heroTitleEl = null;
    this.heroTopStripEl = null;
    this.heroBotStripEl = null;

    // M8: Smooth scroll
    this.smoothActive = false;
    this.smoothCurrentY = window.scrollY || 0;
    this.smoothTargetY = window.scrollY || 0;
    this.lastSmoothSetY = window.scrollY || 0;

    // M9: Magnetic cursor
    this.magnets = [];
    this.activeMagnets = new Set();

    // M10a: Hamburger morph
    this.menuToggleBtn = null;
    this.menuPaths = null;
    this.menuMorphT = 0;
    this.menuMorphTarget = 0;
    this.menuMorphActive = false;
    this.menuObserver = null;

    // M11: Parallax & ambient bed coupling
    this.pageGridEl = null;
    this.parallaxHeaders = [];
    this.heroAwayProgress = 0;
    this.heroBedPan = 0;
    this.heroBedVisible = true;
    this.kineticWasVisible = false;
    this.smoothWasActive = false;
    this.menuMorphInitialized = false;

    // M12: Project visual panels & stepped pixel masks
    this.swarmCardState = null;
    this.maskReveals = [];
    this.activeMaskReveals = new Set();

    this.resizeTimer = null;
    this.init();
  }

  init() {
    this.pageGridEl = document.querySelector('.page-grid');
    this.heroEl = document.getElementById('hero');
    this.wavePanelEl = document.querySelector('.hero-wave-panel');
    this.heroTitleEl = document.querySelector('.hero-title');
    this.heroTopStripEl = document.querySelector('.hero-bit-strip:not(.hero-bit-strip--bottom)');
    this.heroBotStripEl = document.querySelector('.hero-bit-strip--bottom');

    // Palette switch (js/palette.js): recolour every canvas in place.
    window.addEventListener('palettechange', () => this.refreshPaletteColors());

    this.syncHeaderHeight();
    this.initHeroBinaryDecode();
    this.initMenuMorph();
    this.initSwarmCardVisual();

    if (this.prefersReducedMotion) {
      document.documentElement.classList.add('reduced-motion');
      this.initHeaderStatusCell(true);
      this.initHeroWaves(true);
      this.forceAllVisibleImmediately();
      this.bindEnvironmentChanges();
      return;
    }

    document.documentElement.classList.remove('reduced-motion');
    this.initHeaderStatusCell(false);
    this.initHeroWaves(false);
    this.initPixelDissolves();
    this.initRequestStory();
    this.initSectionHeaders();
    this.initSplitText();
    this.initExperienceLineReveals();
    this.initSimulatorConnectorDraw();
    this.initContactUnderlineDraw();
    this.initScrollReveals();
    this.initProjectMaskReveals();
    this.initKineticStrip();
    this.initParallaxItems();
    this.initMagneticCursor();
    this.initSmoothScroll();
    this.initScrollEngine();
    this.bindEnvironmentChanges();
  }

  /* ========================================================================
     ENVIRONMENT & SAFETY NET LISTENERS
     ======================================================================== */
  bindEnvironmentChanges() {
    const onMotionChange = (e) => {
      this.prefersReducedMotion = e.matches;
      if (this.prefersReducedMotion) {
        document.documentElement.classList.add('reduced-motion');
        this.finishDecodeImmediately();
        this.teardownMotionSuite();
        this.initHeaderStatusCell(true);
        this.initHeroWaves(true);
        this.forceAllVisibleImmediately();
      } else {
        window.location.reload();
      }
    };

    if (this.reducedMotionQuery.addEventListener) {
      this.reducedMotionQuery.addEventListener('change', onMotionChange);
    }

    const onPointerChange = (e) => {
      this.isFinePointer = e.matches;
      if (!this.isFinePointer) {
        this.disableSmoothScroll();
        this.resetMagnets();
      }
    };
    if (this.finePointerQuery.addEventListener) {
      this.finePointerQuery.addEventListener('change', onPointerChange);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopLoop();
        this.stopHeaderStatusCell();
      } else if (!this.prefersReducedMotion) {
        this.lastFrameNow = performance.now();
        this.scrollDirty = true;
        this.ensureLoopRunning();
        this.startHeaderStatusCycle();
      }
    });

    window.addEventListener('scroll', () => {
      this.scrollDirty = true;
      if (!this.prefersReducedMotion) {
        if (this.smoothActive && Math.abs((window.scrollY || 0) - this.lastSmoothSetY) > 6) {
          this.smoothActive = false;
          this.smoothCurrentY = this.smoothTargetY = window.scrollY || 0;
        }
        this.scheduleSafetyNet();
        this.ensureLoopRunning();
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      if (this.resizeTimer !== null) clearTimeout(this.resizeTimer);
      this.resizeTimer = setTimeout(() => {
        this.resizeTimer = null;
        this.syncHeaderHeight();
        this.renderSwarmCardSnapshot();
        this.layoutHeroWaves();
        if (this.prefersReducedMotion) {
          this.renderHeroWavesFrame(0);
          return;
        }
        this.dissolveNodes.forEach((item) => {
          this.layoutDissolveCanvas(item);
          item.needsRedraw = true;
        });
        this.measureKineticTrack();
        this.maskReveals.forEach((m) => this.layoutMaskCanvas(m));
        this.scrollDirty = true;
        this.ensureLoopRunning();
      }, 120);
    }, { passive: true });
  }

  teardownMotionSuite() {
    this.stopLoop();
    this.disableSmoothScroll();
    this.resetMagnets();

    if (this.scrollObserver) {
      this.scrollObserver.disconnect();
      this.scrollObserver = null;
    }
    if (this.revealObserver) {
      this.revealObserver.disconnect();
      this.revealObserver = null;
    }
    if (this.safetyTimer !== null) {
      clearTimeout(this.safetyTimer);
      this.safetyTimer = null;
    }
    this.activeItems.clear();
    this.scrollItems = [];
    this.activeMaskReveals.clear();
    this.waveVisible = false;
    this.kineticVisible = false;
    this.stopHeaderStatusCell();

    const storySection = document.getElementById('request-story');
    if (storySection) {
      storySection.classList.remove('is-story-active');
      const cta = storySection.querySelector('.story-cta');
      if (cta) cta.inert = false;
      storySection.style.removeProperty('--p');
      storySection.querySelectorAll('.story-scene').forEach((scene) => {
        scene.classList.remove('is-active');
        scene.style.removeProperty('--scene-o');
        scene.style.removeProperty('--scene-x');
        scene.style.removeProperty('--scene-s');
        scene.style.removeProperty('--scene-y');
        scene.style.removeProperty('--cta-o');
        scene.style.removeProperty('--cta-y');
      });
      storySection.querySelectorAll('.story-grid-line, .story-conn, .story-capsule-outline').forEach((el) => {
        el.style.strokeDasharray = '';
        el.style.strokeDashoffset = '';
        el.style.fillOpacity = '';
        el.style.opacity = '';
      });
      storySection.querySelectorAll('.story-capsule-label, .story-port-labels').forEach((el) => {
        el.style.opacity = '';
      });
      storySection.querySelectorAll('.story-format-tag').forEach((el) => {
        el.style.opacity = '';
        el.textContent = 'NDC 21.3 → VDC';
      });
      storySection.querySelectorAll('.story-svg').forEach((svg) => {
        const isMobile = svg.classList.contains('story-svg--mobile');
        const half = isMobile ? 4.5 : 6;
        const sq = this.getPacketPathD(half, 0);
        const packetA = svg.querySelector('.story-packet--a');
        const packetB = svg.querySelector('.story-packet--b');
        if (packetA) {
          packetA.setAttribute('d', sq);
          packetA.setAttribute('transform', isMobile ? 'translate(193.5, 51.5)' : 'translate(286, 74)');
        }
        if (packetB) {
          packetB.setAttribute('d', sq);
          packetB.style.opacity = '';
          packetB.setAttribute('transform', isMobile ? 'translate(193.5, 240.5)' : 'translate(274, 318)');
        }
        const connMorph = svg.querySelector('.story-connector-morph');
        if (connMorph) {
          connMorph.setAttribute('d', isMobile
            ? this.getRoundedRectPathD(110, 222, 160, 46, 23)
            : this.getRoundedRectPathD(170, 292, 220, 64, 32));
        }
      });
    }

    this.dissolveNodes.forEach((item) => {
      if (item.el && item.el.isConnected) item.el.remove();
    });
    this.dissolveNodes = [];

    document.querySelectorAll('.section-title').forEach((el) => {
      el.style.setProperty('--p', '1');
      el.style.removeProperty('--h2-py');
    });
    if (this.pageGridEl) this.pageGridEl.style.removeProperty('--grid-py');
    if (this.heroWaveCanvas) this.heroWaveCanvas.style.removeProperty('--hero-wave-py');
    if (this.heroTopStripEl) this.heroTopStripEl.style.removeProperty('--strip-py');
    if (this.heroBotStripEl) this.heroBotStripEl.style.removeProperty('--strip-py');
    if (this.heroTitleEl) {
      this.heroTitleEl.style.removeProperty('--hero-title-py');
      this.heroTitleEl.style.removeProperty('--hero-sx');
      this.heroTitleEl.style.removeProperty('--hero-sy');
    }
    if (this.kineticTrack) this.kineticTrack.style.transform = '';
    this.headerItems = [];
  }

  forceAllVisibleImmediately() {
    document.querySelectorAll('.hero-entrance').forEach((el) => el.classList.add('is-entered'));
    document.querySelectorAll('.section-title').forEach((el) => {
      el.style.setProperty('--p', '1');
      el.classList.add('is-split-revealed');
    });
    document.querySelectorAll('.reveal-item, .stagger-nav, .stagger-chip').forEach((el) => {
      el.classList.add('is-revealed');
    });
    document.querySelectorAll('.project-visual-frame').forEach((el) => {
      el.classList.add('is-mask-revealed');
    });
    document.querySelectorAll('.project-mask-canvas').forEach((c) => c.remove());
    const contactWrap = document.querySelector('.contact-underline-wrap');
    if (contactWrap) {
      contactWrap.classList.add('is-drawn');
      const path = contactWrap.querySelector('.contact-underline-path');
      if (path) {
        path.style.strokeDasharray = '';
        path.style.strokeDashoffset = '';
      }
    }
    document.querySelectorAll('.topology-flow .flow-path').forEach((p) => {
      p.style.strokeDasharray = '';
      p.style.strokeDashoffset = '';
      p.style.opacity = '';
    });
  }

  finishDecodeImmediately() {
    if (this.decodeTimer !== null) {
      clearInterval(this.decodeTimer);
      this.decodeTimer = null;
    }
    this.lockTimers.forEach((id) => clearTimeout(id));
    this.lockTimers = [];

    this.decodeCells.forEach((cell) => {
      cell.classList.add('is-locked');
      const glyph = cell.querySelector('.hero-decode-glyph');
      if (glyph) glyph.remove();
    });
  }

  /* ========================================================================
     P1: HERO BINARY DECODE ON LOAD
     ======================================================================== */
  initHeroBinaryDecode() {
    // F38: the font swap re-sized the name's letters mid-decode (CLS 0.065).
    // Keep the name and bit strips invisible until the web fonts are ready
    // (capped at 1 s so a slow font never hides the name), then decode.
    const fontsPending = document.fonts && document.fonts.status !== 'loaded' && !this.prefersReducedMotion;
    if (fontsPending && !this._decodeWaited) {
      this._decodeWaited = true;
      const root = document.documentElement;
      root.classList.add('fonts-pending');
      let started = false;
      const go = () => {
        if (started) return;
        started = true;
        root.classList.remove('fonts-pending');
        this.initHeroBinaryDecode();
      };
      document.fonts.ready.then(go, go);
      setTimeout(go, 1000);
      return;
    }
    const h1 = this.heroTitleEl;
    const entranceItems = Array.from(document.querySelectorAll('.hero-entrance'));
    if (!h1) return;

    const normalizedName = h1.textContent.replace(/\s+/g, ' ').trim();
    if (normalizedName && !h1.getAttribute('aria-label')) {
      h1.setAttribute('aria-label', normalizedName);
    }

    document.documentElement.classList.add('js');

    if (this.prefersReducedMotion) {
      entranceItems.forEach((el) => el.classList.add('is-entered'));
      return;
    }

    const lines = Array.from(h1.querySelectorAll('.hero-line'));
    const targets = lines.length > 0 ? lines : [h1];
    const cells = [];

    targets.forEach((lineEl) => {
      const text = lineEl.textContent.trim();
      lineEl.setAttribute('aria-hidden', 'true');
      const frag = document.createDocumentFragment();

      for (const ch of text) {
        if (/\s/.test(ch)) {
          frag.appendChild(document.createTextNode(' '));
          continue;
        }
        const cell = document.createElement('span');
        cell.className = 'hero-decode-cell';
        cell.setAttribute('aria-hidden', 'true');

        const sizer = document.createElement('span');
        sizer.className = 'hero-decode-sizer';
        sizer.textContent = ch;

        const glyph = document.createElement('span');
        glyph.className = 'hero-decode-glyph';
        glyph.textContent = Math.random() < 0.5 ? '0' : '1';

        cell.appendChild(sizer);
        cell.appendChild(glyph);
        frag.appendChild(cell);
        cells.push({ cell, glyph });
      }

      lineEl.textContent = '';
      lineEl.appendChild(frag);
    });

    this.decodeCells = cells.map((item) => item.cell);

    this.decodeTimer = setInterval(() => {
      for (let i = 0; i < cells.length; i++) {
        const { cell, glyph } = cells[i];
        if (!cell.classList.contains('is-locked') && glyph.isConnected) {
          glyph.textContent = Math.random() < 0.5 ? '0' : '1';
        }
      }
    }, 40);

    // F24: whole decode ≤ 600 ms (17 cells: 80 + 16 × 30 = 560 ms), left to right
    const initialDelay = 80;
    const staggerMs = 30;

    if (window.soundEngine && !window.soundEngine.isMuted && window.soundEngine.ctx && window.soundEngine.ctx.state === 'running') {
      window.soundEngine.playDecodeChatter(cells.length);
    }

    cells.forEach(({ cell, glyph }, idx) => {
      const t = setTimeout(() => {
        cell.classList.add('is-locked');
        if (glyph.isConnected) glyph.remove();

        if (idx === cells.length - 1 && this.decodeTimer !== null) {
          clearInterval(this.decodeTimer);
          this.decodeTimer = null;
        }
      }, initialDelay + idx * staggerMs);
      this.lockTimers.push(t);
    });

    requestAnimationFrame(() => {
      entranceItems.forEach((el) => el.classList.add('is-entered'));
    });
  }

  /* ========================================================================
     HEADER TITLE-BLOCK HEIGHT SYNC & STATUS CELL TYPEWRITER
     ======================================================================== */
  syncHeaderHeight() {
    const wrapper = document.querySelector('.navbar-wrapper');
    if (!wrapper) return;
    const h = Math.round(wrapper.getBoundingClientRect().height || wrapper.offsetHeight || 73);
    if (h > 0) {
      document.documentElement.style.setProperty('--header-h', `${h}px`);
    }
  }

  initHeaderStatusCell(staticOnly) {
    const cell = document.querySelector('.nav-cell--status');
    if (!cell) return;
    this.statusLines = Array.from(cell.querySelectorAll('.nav-status-line'));
    if (this.statusLines.length === 0) return;

    this.stopHeaderStatusCell();

    const messages = [
      'RESOLVING ENTRYGATE…',
      "CALLING NDC PROVIDER",
      'MAPPING NDC 21.3 → VDC',
      '200 OK',
      'BACKEND ENGINEER',
      'WARMING THE JVM',
      'PROFILING WITH JFR'
    ];
    this.statusMessages = messages;

    if (staticOnly) {
      this.statusLines.forEach((line, idx) => {
        line.classList.remove('is-active');
        line.textContent = idx === 1 ? 'MAPPING NDC 21.3 → VDC' : '';
      });
      return;
    }

    this.statusBuffer = [messages[0], messages[1], messages[2]];
    this.statusMsgIndex = 2;
    this.renderStatusBuffer(messages[2], true);
    this.startHeaderStatusCycle();
  }

  renderStatusBuffer(activeText, showCursor) {
    if (!this.statusLines || this.statusLines.length === 0) return;
    const count = this.statusLines.length;
    for (let i = 0; i < count; i++) {
      const el = this.statusLines[i];
      const isLast = i === count - 1;
      el.classList.toggle('is-active', Boolean(showCursor && isLast));
      el.textContent = isLast ? activeText : (this.statusBuffer[i] || '');
    }
  }

  startHeaderStatusCycle() {
    if (this.prefersReducedMotion || !this.statusLines || this.statusLines.length === 0) return;
    this.stopHeaderStatusCell();

    const stepNext = () => {
      if (document.hidden || this.prefersReducedMotion) return;
      this.statusMsgIndex = (this.statusMsgIndex + 1) % this.statusMessages.length;
      const nextMsg = this.statusMessages[this.statusMsgIndex];
      this.statusBuffer.shift();
      this.statusBuffer.push(nextMsg);

      let charPos = 0;
      const typeNext = () => {
        if (document.hidden || this.prefersReducedMotion) return;
        charPos++;
        this.renderStatusBuffer(nextMsg.slice(0, charPos), true);
        if (charPos < nextMsg.length) {
          this.statusTypeTimer = setTimeout(typeNext, 28);
        } else {
          this.statusTypeTimer = null;
        }
      };
      this.renderStatusBuffer('', true);
      this.statusTypeTimer = setTimeout(typeNext, 45);
    };

    this.statusCycleTimer = setInterval(stepNext, 3000);
  }

  stopHeaderStatusCell() {
    if (this.statusCycleTimer !== null) {
      clearInterval(this.statusCycleTimer);
      this.statusCycleTimer = null;
    }
    if (this.statusTypeTimer !== null) {
      clearTimeout(this.statusTypeTimer);
      this.statusTypeTimer = null;
    }
  }

  /* ========================================================================
     M1 + M2: HERO DENSE VERTICAL-LINE 3D NOISE WAVE FIELD + POINTER LENS
     ======================================================================== */
  createSimplex3D(seed) {
    const perm = new Uint8Array(512);
    const permMod12 = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    let s = seed >>> 0;
    for (let i = 255; i > 0; i--) {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      const j = ((t ^ (t >>> 14)) >>> 0) % (i + 1);
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) {
      perm[i] = p[i & 255];
      permMod12[i] = perm[i] % 12;
    }

    const gradX = new Float32Array([1, -1, 1, -1, 1, -1, 1, -1, 0, 0, 0, 0]);
    const gradY = new Float32Array([1, 1, -1, -1, 0, 0, 0, 0, 1, -1, 1, -1]);
    const gradZ = new Float32Array([0, 0, 0, 0, 1, 1, -1, -1, 1, 1, -1, -1]);
    const F3 = 1 / 3;
    const G3 = 1 / 6;

    return (xin, yin, zin) => {
      let n0 = 0, n1 = 0, n2 = 0, n3 = 0;
      const sSkew = (xin + yin + zin) * F3;
      const i = Math.floor(xin + sSkew);
      const j = Math.floor(yin + sSkew);
      const k = Math.floor(zin + sSkew);
      const t = (i + j + k) * G3;
      const x0 = xin - (i - t);
      const y0 = yin - (j - t);
      const z0 = zin - (k - t);

      let i1, j1, k1, i2, j2, k2;
      if (x0 >= y0) {
        if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
        else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
      } else {
        if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
        else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
        else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      }

      const x1 = x0 - i1 + G3;
      const y1 = y0 - j1 + G3;
      const z1 = z0 - k1 + G3;
      const x2 = x0 - i2 + 2 * G3;
      const y2 = y0 - j2 + 2 * G3;
      const z2 = z0 - k2 + 2 * G3;
      const x3 = x0 - 1 + 3 * G3;
      const y3 = y0 - 1 + 3 * G3;
      const z3 = z0 - 1 + 3 * G3;

      const ii = i & 255;
      const jj = j & 255;
      const kk = k & 255;

      let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
      if (t0 >= 0) {
        const gi0 = permMod12[ii + perm[jj + perm[kk]]];
        t0 *= t0;
        n0 = t0 * t0 * (gradX[gi0] * x0 + gradY[gi0] * y0 + gradZ[gi0] * z0);
      }

      let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
      if (t1 >= 0) {
        const gi1 = permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]];
        t1 *= t1;
        n1 = t1 * t1 * (gradX[gi1] * x1 + gradY[gi1] * y1 + gradZ[gi1] * z1);
      }

      let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
      if (t2 >= 0) {
        const gi2 = permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]];
        t2 *= t2;
        n2 = t2 * t2 * (gradX[gi2] * x2 + gradY[gi2] * y2 + gradZ[gi2] * z2);
      }

      let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
      if (t3 >= 0) {
        const gi3 = permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]];
        t3 *= t3;
        n3 = t3 * t3 * (gradX[gi3] * x3 + gradY[gi3] * y3 + gradZ[gi3] * z3);
      }

      return 32 * (n0 + n1 + n2 + n3);
    };
  }

  getWaveEnergy() {
    let rippleEnergy = 0;
    for (let i = 0; i < this.ripples.length; i++) {
      const rp = this.ripples[i];
      rippleEnergy = Math.max(rippleEnergy, (1 - rp.radius / rp.maxRadius) * rp.strength);
    }
    const pointerEnergy = Math.min(1, this.lensStrength * 0.4 + this.pointerSpeedBoost * 0.35);
    return Math.min(1, Math.max(rippleEnergy, pointerEnergy));
  }

  initHeroWaves(staticOnly) {
    if (!this.wavePanelEl) this.wavePanelEl = document.querySelector('.hero-wave-panel');
    const panel = this.wavePanelEl;
    if (!panel) return;
    this.heroWaveCanvas = panel.querySelector('.hero-waves');
    if (!this.heroWaveCanvas) return;
    this.heroWaveCtx = this.heroWaveCanvas.getContext('2d');
    if (!this.heroWaveCtx) return;

    this.layoutHeroWaves();
    this.renderHeroWavesFrame(0);

    // The wave row is the flexible 1fr track of the first-screen grid, so its
    // height changes with font loading and viewport resizes: re-layout then.
    if ('ResizeObserver' in window && !this.waveResizeObserver) {
      let lastW = Math.round(this.heroWaveW || 0);
      let lastH = Math.round(this.heroWaveH || 0);
      this.waveResizeObserver = new ResizeObserver((entries) => {
        const box = entries[0] && entries[0].contentRect;
        if (!box) return;
        const w = Math.round(box.width);
        const h = Math.round(box.height);
        if (w === lastW && h === lastH) return;
        lastW = w;
        lastH = h;
        this.layoutHeroWaves();
        this.renderHeroWavesFrame(0);
      });
      this.waveResizeObserver.observe(panel);
    }

    if (staticOnly) {
      if ('IntersectionObserver' in window) {
        const staticObs = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            this.heroBedVisible = entry.isIntersecting;
            if (window.soundEngine) {
              window.soundEngine.setHeroVisible(entry.isIntersecting);
            }
          });
        }, { rootMargin: '120px 0px 120px 0px', threshold: 0 });
        staticObs.observe(panel);
      }
      return;
    }

    const initRect = panel.getBoundingClientRect();
    const initVh = window.innerHeight || 900;
    this.waveVisible = initRect.bottom > -120 && initRect.top < initVh + 120;
    this.heroBedVisible = this.waveVisible;

    if ('IntersectionObserver' in window) {
      const panelObs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          this.waveVisible = entry.isIntersecting;
          this.heroBedVisible = entry.isIntersecting;
          if (window.soundEngine) {
            window.soundEngine.setHeroVisible(entry.isIntersecting);
          }
          if (this.waveVisible) {
            this.wavePanelRect = panel.getBoundingClientRect();
            this.ensureLoopRunning();
          }
        });
      }, { rootMargin: '120px 0px 120px 0px', threshold: 0 });
      panelObs.observe(panel);
    } else {
      this.waveVisible = true;
      this.heroBedVisible = true;
    }

    const toLocal = (clientX, clientY) => {
      this.wavePanelRect = panel.getBoundingClientRect();
      return {
        x: clientX - this.wavePanelRect.left,
        y: clientY - this.wavePanelRect.top
      };
    };

    if (this.isFinePointer) {
      const handleFinePointerMove = (e) => {
        const pt = toLocal(e.clientX, e.clientY);
        if (!this.waveVisible) {
          const r = this.wavePanelRect;
          const vhNow = window.innerHeight || 900;
          if (r && r.bottom > -120 && r.top < vhNow + 120) {
            this.waveVisible = true;
            this.heroBedVisible = true;
          } else {
            return;
          }
        }
        const dx = this.pointerInside ? (e.clientX - this.lastPointerClientX) : 0;
        const dy = this.pointerInside ? (e.clientY - this.lastPointerClientY) : 0;
        this.lastPointerClientX = e.clientX;
        this.lastPointerClientY = e.clientY;
        this.pointerTargetX = pt.x;
        this.pointerTargetY = pt.y;
        if (!this.pointerInside && this.lensStrength < 0.05) {
          this.pointerX = pt.x;
          this.pointerY = pt.y;
        }
        this.pointerActive = true;
        this.pointerInside = true;
        const dist = Math.hypot(dx, dy);
        this.pointerSpeedBoost = Math.min(1.8, this.pointerSpeedBoost + dist * 0.035);
        this.ensureLoopRunning();
      };

      panel.addEventListener('pointerenter', (e) => {
        const pt = toLocal(e.clientX, e.clientY);
        this.pointerTargetX = pt.x;
        this.pointerTargetY = pt.y;
        if (this.lensStrength < 0.05) {
          this.pointerX = pt.x;
          this.pointerY = pt.y;
        }
        this.lastPointerClientX = e.clientX;
        this.lastPointerClientY = e.clientY;
        this.pointerActive = true;
        this.pointerInside = true;
        this.ensureLoopRunning();
      }, { passive: true });

      panel.addEventListener('pointermove', handleFinePointerMove, { passive: true });

      panel.addEventListener('pointerleave', () => {
        this.pointerActive = false;
        this.pointerInside = false;
      }, { passive: true });

      panel.addEventListener('click', (e) => {
        if (!this.waveVisible) return;
        const pt = toLocal(e.clientX, e.clientY);
        this.spawnWaveRipple(pt.x, pt.y, 420, 1);
      }, { passive: true });
    }

    // Touch: tap sends a ripple, and lens follows the finger while down
    panel.addEventListener('touchstart', (e) => {
      if (!this.waveVisible || e.touches.length === 0) return;
      const pt = toLocal(e.touches[0].clientX, e.touches[0].clientY);
      this.pointerTargetX = pt.x;
      this.pointerTargetY = pt.y;
      if (this.lensStrength < 0.02) {
        this.pointerX = pt.x;
        this.pointerY = pt.y;
      }
      this.pointerActive = true;
      this.pointerInside = true;
      this.spawnWaveRipple(pt.x, pt.y, 340, 0.9);
      this.ensureLoopRunning();
    }, { passive: true });

    panel.addEventListener('touchmove', (e) => {
      if (!this.waveVisible || e.touches.length === 0) return;
      const pt = toLocal(e.touches[0].clientX, e.touches[0].clientY);
      this.pointerTargetX = pt.x;
      this.pointerTargetY = pt.y;
      this.pointerActive = true;
      this.pointerInside = true;
    }, { passive: true });

    const endTouch = () => {
      this.pointerActive = false;
      this.pointerInside = false;
    };
    panel.addEventListener('touchend', endTouch, { passive: true });
    panel.addEventListener('touchcancel', endTouch, { passive: true });
  }

  spawnWaveRipple(x, y, maxRadius, strength) {
    if (this.ripples.length >= 6) this.ripples.shift();
    const ripple = { x, y, radius: 6, maxRadius, strength };
    this.ripples.push(ripple);
    if (!this.prefersReducedMotion && window.soundEngine) {
      window.soundEngine.playRippleBloop();
    }
    this.rippleListeners.forEach((cb) => {
      try {
        cb({ x, y, maxRadius, strength });
      } catch (_) {}
    });
  }

  layoutHeroWaves() {
    if (!this.wavePanelEl || !this.heroWaveCanvas || !this.heroWaveCtx) return;
    const rect = this.wavePanelEl.getBoundingClientRect();
    this.wavePanelRect = rect;
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || 400));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.heroWaveW = w;
    this.heroWaveH = h;
    this.heroWaveDpr = dpr;
    this.heroWaveLines = Math.max(12, Math.round(w / 9));

    const rootStyles = getComputedStyle(document.documentElement);
    this.waveInkColor = rootStyles.getPropertyValue('--ink').trim() || '#161514';

    this.heroWaveCanvas.width = Math.round(w * dpr);
    this.heroWaveCanvas.height = Math.round(h * dpr);
    this.heroWaveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const lineCount = this.heroWaveLines;
    const padX = w <= 600 ? 48 : 64;
    const spanX = w + padX * 2;
    this.waveBaseX = new Float32Array(lineCount);
    for (let i = 0; i < lineCount; i++) {
      this.waveBaseX[i] = -padX + (i / Math.max(1, lineCount - 1)) * spanX;
    }

    const samples = this.waveSamples;
    const padY = 8;
    this.waveYCoords = new Float32Array(samples);
    this.waveY1 = new Float32Array(samples);
    this.waveY2 = new Float32Array(samples);
    for (let j = 0; j < samples; j++) {
      const y = -padY + (j / (samples - 1)) * (h + padY * 2);
      this.waveYCoords[j] = y;
      this.waveY1[j] = y * 0.006;
      this.waveY2[j] = y * 0.0024 - 17.3;
    }
  }

  renderHeroWavesFrame(dt) {
    const ctx = this.heroWaveCtx;
    const w = this.heroWaveW;
    const h = this.heroWaveH;
    if (!ctx || w <= 0 || h <= 0 || !this.waveBaseX) return;

    const tStart = performance.now();

    if (dt > 0) {
      this.waveTimeMs += dt * 1000;
      const steps = Math.max(1, dt * 60);
      const alphaLerp = 1 - Math.pow(1 - 0.18, steps);
      this.pointerX += (this.pointerTargetX - this.pointerX) * alphaLerp;
      this.pointerY += (this.pointerTargetY - this.pointerY) * alphaLerp;
      if (Math.abs(this.pointerTargetX - this.pointerX) < 0.15) this.pointerX = this.pointerTargetX;
      if (Math.abs(this.pointerTargetY - this.pointerY) < 0.15) this.pointerY = this.pointerTargetY;
      const targetLens = this.pointerActive ? 1 : 0;
      this.lensStrength += (targetLens - this.lensStrength) * alphaLerp;
      if (Math.abs(targetLens - this.lensStrength) < 0.01) this.lensStrength = targetLens;
      this.pointerSpeedBoost *= Math.pow(0.86, steps);

      for (let i = this.ripples.length - 1; i >= 0; i--) {
        const rp = this.ripples[i];
        rp.radius += dt * 380;
        if (rp.radius > rp.maxRadius) {
          this.ripples.splice(i, 1);
        }
      }
    }

    ctx.clearRect(0, 0, w, h);

    const tz = (this.waveTimeMs + 14000) * 0.00015;
    const tz2 = tz * 0.62;
    const noise = this.waveNoise;
    const lineCount = this.heroWaveLines;
    const samples = this.waveSamples;
    const baseXs = this.waveBaseX;
    const ys = this.waveYCoords;
    const y1s = this.waveY1;
    const y2s = this.waveY2;

    const amp1 = w <= 600 ? 28 : 36;
    const amp2 = w <= 600 ? 15 : 22;
    const px = this.pointerX;
    const py = this.pointerY;
    const lens = this.lensStrength;
    const hasLens = !this.prefersReducedMotion && lens > 0.003;
    const rLens = 105;
    const invTwoR2 = 1 / (2 * rLens * rLens);
    const lensCutSq = 380 * 380;
    const lensK = 1.35;
    const radialPush = 34;
    const swirlK = 0.15;
    const hasRipples = !this.prefersReducedMotion && this.ripples.length > 0;

    ctx.strokeStyle = this.waveInkColor;
    ctx.lineWidth = 1;
    ctx.beginPath();

    for (let i = 0; i < lineCount; i++) {
      const bx = baseXs[i];
      const bx1 = bx * 0.004;
      const bx2 = bx * 0.0017 + 31.7;

      for (let j = 0; j < samples; j++) {
        const y = ys[j];
        const n2 = noise(bx2, y2s[j], tz2);
        const n1 = noise(bx1 + n2 * 0.48, y1s[j] + n2 * 0.28, tz);
        let x = bx + n1 * amp1 + n2 * amp2;
        let yDraw = y;

        if (hasLens) {
          const dx0 = x - px;
          const dy0 = yDraw - py;
          const d2 = dx0 * dx0 + dy0 * dy0;
          if (d2 < lensCutSq) {
            const dist = Math.sqrt(d2 + 144);
            const wFalloff = Math.exp(-d2 * invTwoR2) * lens;
            x += (dx0 * (lensK + radialPush / dist) - dy0 * swirlK) * wFalloff;
            yDraw += (dx0 * swirlK * 0.42 + (dy0 * radialPush * 0.24) / dist) * wFalloff;
          }
        }

        if (hasRipples) {
          for (let r = 0; r < this.ripples.length; r++) {
            const rp = this.ripples[r];
            const rdx = x - rp.x;
            const rdy = yDraw - rp.y;
            const dist = Math.hypot(rdx, rdy);
            const band = Math.abs(dist - rp.radius);
            if (band < 56) {
              const env = (1 - band / 56) * (1 - rp.radius / rp.maxRadius) * rp.strength;
              const dirX = dist > 0.001 ? rdx / dist : 0;
              x += Math.sin((dist - rp.radius) * 0.14) * env * 22 * dirX;
            }
          }
        }

        if (j === 0) ctx.moveTo(x, yDraw);
        else ctx.lineTo(x, yDraw);
      }
    }

    ctx.stroke();

    if (this.pointerInside && !this.prefersReducedMotion) {
      ctx.fillStyle = this.waveInkColor;
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (dt > 0 && !this.prefersReducedMotion && window.soundEngine) {
      const bedNoise = noise(0.5, 0.5, tz);
      window.soundEngine.updateAmbientBed({
        visible: this.heroBedVisible,
        energy: this.getWaveEnergy(),
        noiseVal: bedNoise,
        speedBoost: this.pointerSpeedBoost,
        awayProgress: this.heroAwayProgress,
        pan: this.heroBedPan
      });
    }

    const waveCost = performance.now() - tStart;
    this.waveFrameLastMs = waveCost;
    this.waveFrameTotalMs += waveCost;
    this.waveFrameCount += 1;
    if (waveCost > this.waveFrameMaxMs) {
      this.waveFrameMaxMs = waveCost;
    }
  }

  /* ========================================================================
     P4: PIXEL DISSOLVE BOUNDARIES
     ======================================================================== */
  initPixelDissolves() {
    if (this.dissolveNodes.length > 0) return;

    const grounded = Array.from(document.querySelectorAll('section[data-ground], footer[data-ground]'));
    if (grounded.length < 2) return;

    const rootStyles = getComputedStyle(document.documentElement);
    const signalColor = rootStyles.getPropertyValue('--signal').trim() || '#0C1814';
    const inkColor = this.getInkGroundColor(rootStyles);

    let boundaryIndex = 0;
    for (let i = 1; i < grounded.length; i++) {
      const prevGround = grounded[i - 1].getAttribute('data-ground');
      const nextGround = grounded[i].getAttribute('data-ground');
      if (!prevGround || !nextGround || prevGround === nextGround) continue;

      const wrap = document.createElement('div');
      wrap.className = 'dissolve';
      wrap.setAttribute('aria-hidden', 'true');
      wrap.dataset.from = prevGround;
      wrap.dataset.to = nextGround;

      const canvas = document.createElement('canvas');
      wrap.appendChild(canvas);

      grounded[i].parentNode.insertBefore(wrap, grounded[i]);

      const item = {
        kind: 'dissolve',
        el: wrap,
        canvas,
        ctx: canvas.getContext('2d'),
        seed: (0x9E3779B9 ^ ((boundaryIndex + 1) * 0x85EBCA6B)) >>> 0,
        nextGround,
        nextColor: nextGround === 'ink' ? inkColor : signalColor,
        width: 0,
        height: 0,
        dpr: 1,
        cellSize: 24,
        cols: 0,
        rows: 0,
        thresholds: null,
        lastP: -1,
        needsRedraw: true
      };

      this.layoutDissolveCanvas(item);
      this.dissolveNodes.push(item);
      this.scrollItems.push(item);
      boundaryIndex++;
    }
  }

  layoutDissolveCanvas(item) {
    const rect = item.el.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || 200));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cellSize = window.innerWidth <= 600 ? 16 : 24;

    if (item.width === w && item.height === h && item.dpr === dpr && item.cellSize === cellSize && item.thresholds) {
      return;
    }

    item.width = w;
    item.height = h;
    item.dpr = dpr;
    item.cellSize = cellSize;

    item.canvas.width = Math.round(w * dpr);
    item.canvas.height = Math.round(h * dpr);
    if (item.ctx) {
      item.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cols = Math.ceil(w / cellSize);
    const rows = Math.ceil(h / cellSize);
    item.cols = cols;
    item.rows = rows;

    let state = item.seed;
    const rand = () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const thresholds = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      const rowNorm = rows > 1 ? r / (rows - 1) : 0;
      for (let c = 0; c < cols; c++) {
        const thr = rowNorm * 0.62 + rand() * 0.36 + 0.01;
        thresholds[r * cols + c] = Math.min(0.995, Math.max(0.005, thr));
      }
    }
    item.thresholds = thresholds;
  }

  drawDissolve(item, p) {
    const { ctx, width, height, cellSize, cols, rows, thresholds, nextColor } = item;
    if (!ctx || !thresholds) return;

    ctx.clearRect(0, 0, width, height);
    if (p <= 0.005) return;

    ctx.fillStyle = nextColor;
    if (p >= 0.995) {
      ctx.fillRect(0, 0, width, height);
      return;
    }

    for (let r = 0; r < rows; r++) {
      const y = r * cellSize;
      const rowOffset = r * cols;
      for (let c = 0; c < cols; c++) {
        if (p > thresholds[rowOffset + c]) {
          ctx.fillRect(c * cellSize, y, cellSize, cellSize);
        }
      }
    }
  }

  /* ========================================================================
     M10: SVG MORPHING PATH HELPERS
     (a) Hamburger <-> X, (b) Packet square <-> circle, (c) Capsule pill <-> rect
     ======================================================================== */
  getPacketPathD(half, u) {
    const lerp = (a, b) => a + (b - a) * u;
    const s = half * 2;
    const cx = half;
    const cy = half;
    const r = half * 1.06;
    const k = r * 0.2652; // 8-segment Bezier circle tangent

    // 8 points at 0, 45, 90, 135, 180, 225, 270, 315 degrees
    const sqPts = [
      [s, half], [s, s], [half, s], [0, s],
      [0, half], [0, 0], [half, 0], [s, 0]
    ];

    const anchors = [];
    const c1s = [];
    const c2s = [];

    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 4;
      const a1 = ((i + 1) * Math.PI) / 4;
      const nx0 = Math.cos(a0);
      const ny0 = Math.sin(a0);
      const nx1 = Math.cos(a1);
      const ny1 = Math.sin(a1);

      const cp0x = cx + r * nx0;
      const cp0y = cy + r * ny0;
      const cp1x = cx + r * nx1;
      const cp1y = cy + r * ny1;

      const cc1x = cp0x - ny0 * k;
      const cc1y = cp0y + nx0 * k;
      const cc2x = cp1x + ny1 * k;
      const cc2y = cp1y - nx1 * k;

      const sp0 = sqPts[i];
      const sp1 = sqPts[(i + 1) & 7];
      const sc1x = sp0[0] + (sp1[0] - sp0[0]) / 3;
      const sc1y = sp0[1] + (sp1[1] - sp0[1]) / 3;
      const sc2x = sp0[0] + ((sp1[0] - sp0[0]) * 2) / 3;
      const sc2y = sp0[1] + ((sp1[1] - sp0[1]) * 2) / 3;

      anchors.push([lerp(sp0[0], cp0x), lerp(sp0[1], cp0y)]);
      c1s.push([lerp(sc1x, cc1x), lerp(sc1y, cc1y)]);
      c2s.push([lerp(sc2x, cc2x), lerp(sc2y, cc2y)]);
    }

    let d = `M ${anchors[0][0].toFixed(2)} ${anchors[0][1].toFixed(2)}`;
    for (let i = 0; i < 8; i++) {
      const next = anchors[(i + 1) & 7];
      d += ` C ${c1s[i][0].toFixed(2)} ${c1s[i][1].toFixed(2)} ${c2s[i][0].toFixed(2)} ${c2s[i][1].toFixed(2)} ${next[0].toFixed(2)} ${next[1].toFixed(2)}`;
    }
    return d + ' Z';
  }

  getRoundedRectPathD(x, y, w, h, r) {
    const k = 0.55228475 * r;
    const f = (n) => n.toFixed(2);
    return [
      `M ${f(x + r)} ${f(y)}`,
      `L ${f(x + w - r)} ${f(y)}`,
      `C ${f(x + w - r + k)} ${f(y)} ${f(x + w)} ${f(y + r - k)} ${f(x + w)} ${f(y + r)}`,
      `L ${f(x + w)} ${f(y + h - r)}`,
      `C ${f(x + w)} ${f(y + h - r + k)} ${f(x + w - r + k)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}`,
      `L ${f(x + r)} ${f(y + h)}`,
      `C ${f(x + r - k)} ${f(y + h)} ${f(x)} ${f(y + h - r + k)} ${f(x)} ${f(y + h - r)}`,
      `L ${f(x)} ${f(y + r)}`,
      `C ${f(x)} ${f(y + r - k)} ${f(x + r - k)} ${f(y)} ${f(x + r)} ${f(y)} Z`
    ].join(' ');
  }

  initMenuMorph() {
    this.menuToggleBtn = document.getElementById('mobile-menu-toggle');
    if (!this.menuToggleBtn) return;

    const top = this.menuToggleBtn.querySelector('.line-top');
    const mid = this.menuToggleBtn.querySelector('.line-mid');
    const bot = this.menuToggleBtn.querySelector('.line-bot');
    if (!top || !mid || !bot) return;

    this.menuPaths = { top, mid, bot };
    const syncState = () => {
      const isOpen = this.menuToggleBtn.classList.contains('open') ||
        this.menuToggleBtn.getAttribute('aria-expanded') === 'true';
      const target = isOpen ? 1 : 0;
      if (this.prefersReducedMotion) {
        this.menuMorphT = target;
        this.menuMorphTarget = target;
        this.menuMorphActive = false;
        this.applyMenuMorph(target);
      } else if (target !== this.menuMorphTarget) {
        if (this.menuMorphInitialized && !this.prefersReducedMotion && window.soundEngine) {
          window.soundEngine.playMenuMorph(target === 1);
        }
        this.menuMorphTarget = target;
        this.menuMorphActive = true;
        this.ensureLoopRunning();
      }
    };

    syncState();
    this.menuMorphInitialized = true;
    this.menuObserver = new MutationObserver(syncState);
    this.menuObserver.observe(this.menuToggleBtn, {
      attributes: true,
      attributeFilter: ['class', 'aria-expanded']
    });
  }

  applyMenuMorph(t) {
    if (!this.menuPaths) return;
    const lerp = (a, b) => (a + (b - a) * t).toFixed(2);
    // Top: (3,6)-(12,6)-(21,6) -> (5,5)-(12,12)-(19,19)
    this.menuPaths.top.setAttribute('d', `M ${lerp(3, 5)} ${lerp(6, 5)} Q 12 ${lerp(6, 12)} ${lerp(21, 19)} ${lerp(6, 19)}`);
    // Mid: (3,12)-(12,12)-(21,12) -> (12,12)-(12,12)-(12,12)
    this.menuPaths.mid.setAttribute('d', `M ${lerp(3, 12)} 12 Q 12 12 ${lerp(21, 12)} 12`);
    this.menuPaths.mid.style.opacity = (1 - t).toFixed(3);
    // Bot: (3,18)-(12,18)-(21,18) -> (5,19)-(12,12)-(19,5)
    this.menuPaths.bot.setAttribute('d', `M ${lerp(3, 5)} ${lerp(18, 19)} Q 12 ${lerp(18, 12)} ${lerp(21, 19)} ${lerp(18, 5)}`);
  }

  /* ========================================================================
     P3 + P2 + M10b/c: SCROLL-SCRUBBED REQUEST CHAPTER (#request-story)
     ======================================================================== */
  initRequestStory() {
    const section = document.getElementById('request-story');
    if (!section) return;

    section.classList.add('is-story-active');

    const scenes = Array.from(section.querySelectorAll('.story-scene')).map((el, idx) => ({
      el,
      idx,
      even: idx % 2 === 0
    }));

    const ticks = Array.from(section.querySelectorAll('.story-tick'));
    const counterCur = section.querySelector('.story-counter-cur');
    const storyCta = section.querySelector('.story-cta');
    const storyHeader = section.querySelector('.story-header');

    const diagrams = Array.from(section.querySelectorAll('.story-svg')).map((svg) => {
      const gridH = Array.from(svg.querySelectorAll('.story-grid-h')).map((el) => {
        const len = Math.ceil(el.getTotalLength());
        el.style.strokeDasharray = `${len}`;
        el.style.strokeDashoffset = `${len}`;
        return { el, len };
      });

      const gridV = Array.from(svg.querySelectorAll('.story-grid-v')).map((el) => {
        const len = Math.ceil(el.getTotalLength());
        el.style.strokeDasharray = `${len}`;
        el.style.strokeDashoffset = `${len}`;
        return { el, len };
      });

      const conns = {};
      svg.querySelectorAll('.story-conn').forEach((el) => {
        const name = el.dataset.conn;
        const len = Math.ceil(el.getTotalLength());
        const isReturn = el.classList.contains('story-conn--ret');
        if (isReturn) {
          el.style.strokeDasharray = `0 ${len}`;
          el.style.strokeDashoffset = '';
        } else {
          el.style.strokeDasharray = `${len}`;
          el.style.strokeDashoffset = `${len}`;
        }
        el.style.opacity = '0';
        conns[name] = { el, len, isReturn };
      });

      const capsules = {};
      svg.querySelectorAll('.story-capsule').forEach((group) => {
        const name = group.dataset.capsule;
        const rect = group.querySelector('.story-capsule-outline');
        const labels = Array.from(group.querySelectorAll('.story-capsule-label'));
        const isEmph = rect && rect.classList.contains('story-capsule-outline--emph');
        if (!rect) return;
        const len = Math.ceil(rect.getTotalLength());
        rect.style.strokeDasharray = `${len}`;
        rect.style.strokeDashoffset = `${len}`;
        if (isEmph) rect.style.fillOpacity = '0';
        labels.forEach((lbl) => { lbl.style.opacity = '0'; });
        capsules[name] = { rect, labels, len, isEmph };
      });

      const ports = svg.querySelector('.story-port-labels');
      if (ports) ports.style.opacity = '0';

      const formatTag = svg.querySelector('.story-format-tag');
      if (formatTag) {
        formatTag.style.opacity = '0';
        formatTag.textContent = 'NDC 21.3';
      }

      const hops = {};
      svg.querySelectorAll('.story-hop').forEach((pathEl) => {
        const id = pathEl.dataset.hop;
        if (id) {
          hops[id] = { el: pathEl, len: pathEl.getTotalLength() };
        }
      });

      const packetA = svg.querySelector('.story-packet--a');
      const packetB = svg.querySelector('.story-packet--b');
      if (packetB) packetB.style.opacity = '0';

      return {
        svg,
        isMobile: svg.classList.contains('story-svg--mobile'),
        gridH,
        gridV,
        conns,
        capsules,
        ports,
        formatTag,
        hops,
        packetA,
        packetB,
        lastPacketMorphU: -1,
        lastConnMorphU: -1
      };
    });

    const state = {
      kind: 'story',
      el: section,
      scenes,
      ticks,
      counterCur,
      storyHeader,
      storyCta,
      lastCounter: -1,
      diagrams,
      lastP: -1,
      capsuleSound: {
        client: false,
        entrygate: false,
        mgmt: false,
        connector: false,
        airlines: false
      },
      wasSplit: false,
      lastPacketState: 'sq'
    };

    this.storyState = state;
    this.scrollItems.push(state);
    this.renderStory(state, 0, false);
  }

  renderStory(state, p, emitSound = true) {
    const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const seg = (val, a, b) => clamp01((val - a) / (b - a));
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeIn = (t) => t * t * t;

    const sceneIndex = Math.min(5, Math.floor(p * 6));

    // 1. Update 6 scenes
    for (let i = 0; i < state.scenes.length; i++) {
      const s = state.scenes[i];
      const u = (p - i / 6) * 6;
      const isLast = i === 5;
      const isActive = isLast ? u >= 0 : u >= 0 && u < 1;

      s.el.classList.toggle('is-active', isActive);

      let y = 100;
      let x = s.even ? -18 : 22;
      let scale = s.even ? 0.985 : 1.015;
      let opacity = 0;

      if (u >= 0 && (isLast || u < 1)) {
        const enterEnd = i === 0 ? 0.04 : 0.08;
        if (u < enterEnd) {
          const k = easeOut(u / enterEnd);
          const startY = i === 0 ? 35 : 100;
          y = startY * (1 - k);
          x = (s.even ? -18 : 22) * (1 - k);
          scale = (s.even ? 0.985 : 1.015) + (1 - (s.even ? 0.985 : 1.015)) * k;
          opacity = i === 0 ? 0.45 + 0.55 * k : k;
        } else if (isLast || u <= 0.92) {
          y = 0;
          x = 0;
          scale = 1;
          opacity = 1;
        } else {
          const k = easeIn((u - 0.92) / 0.08);
          y = -105 * k;
          x = (s.even ? 16 : -18) * k;
          scale = 1 + (s.even ? 0.015 : -0.015) * k;
          opacity = 1 - k;
        }
      }

      s.el.style.setProperty('--scene-y', `${y.toFixed(2)}%`);
      s.el.style.setProperty('--scene-x', `${x.toFixed(2)}px`);
      s.el.style.setProperty('--scene-s', scale.toFixed(4));
      s.el.style.setProperty('--scene-o', opacity.toFixed(4));

      if (isLast) {
        const ctaT = easeOut(seg(u, 0.04, 0.16));
        s.el.style.setProperty('--cta-o', ctaT.toFixed(4));
        s.el.style.setProperty('--cta-y', `${((1 - ctaT) * 14).toFixed(2)}px`);
      }
    }

    // 2. Progress rail ticks + F20 counter ("03 / 06") and first-scene cue
    if (state.counterCur && state.lastCounter !== sceneIndex) {
      state.lastCounter = sceneIndex;
      state.counterCur.textContent = String(sceneIndex + 1).padStart(2, '0');
      if (state.storyHeader) state.storyHeader.classList.toggle('is-first-scene', sceneIndex === 0);
      // F1: the CTA lives in the last scene; while that scene is invisible it
      // must not take keyboard focus (focus would land on nothing visible).
      if (state.storyCta) state.storyCta.inert = sceneIndex !== state.scenes.length - 1;
    }
    for (let i = 0; i < state.ticks.length; i++) {
      state.ticks[i].classList.toggle('is-current', i === sceneIndex);
      state.ticks[i].classList.toggle('is-past', i < sceneIndex);
    }

    const setStroke = (entry, t) => {
      if (!entry) return;
      const k = clamp01(t);
      if (!entry.isReturn) {
        entry.el.style.opacity = k <= 0.005 ? '0' : '';
        entry.el.style.strokeDashoffset = `${(entry.len * (1 - k)).toFixed(2)}`;
        return;
      }
      if (k <= 0.005) {
        entry.el.style.opacity = '0';
        entry.el.style.strokeDasharray = `0 ${entry.len}`;
      } else if (k >= 0.995) {
        entry.el.style.opacity = '';
        entry.el.style.strokeDasharray = '5 5';
      } else {
        entry.el.style.opacity = '';
        const v = k * entry.len;
        const full = Math.floor(v / 10);
        const rem = v - full * 10;
        let arr = '';
        for (let i = 0; i < full; i++) arr += '5 5 ';
        const dash = rem > 0 ? Math.min(5, rem) : 0;
        arr += dash > 0 ? `${dash.toFixed(1)} ${entry.len}` : (full > 0 ? '' : `0 ${entry.len}`);
        entry.el.style.strokeDasharray = arr.trim();
      }
    };

    const setCapsule = (cap, drawT, labelT) => {
      if (!cap) return;
      const d = clamp01(drawT);
      const l = clamp01(labelT);
      cap.rect.style.strokeDashoffset = `${(cap.len * (1 - d)).toFixed(2)}`;
      if (cap.isEmph) {
        cap.rect.style.fillOpacity = clamp01(seg(d, 0.35, 1)).toFixed(4);
      }
      for (let i = 0; i < cap.labels.length; i++) {
        cap.labels[i].style.opacity = l.toFixed(4);
      }
    };

    const placePacket = (packetEl, hop, t, half) => {
      if (!packetEl || !hop) return;
      const pt = hop.el.getPointAtLength(clamp01(t) * hop.len);
      packetEl.setAttribute('transform', `translate(${(pt.x - half).toFixed(2)}, ${(pt.y - half).toFixed(2)})`);
    };

    // Morph values for M10b (square -> circle on VDC return) & M10c (connector pill -> rounded rect in Scene 3)
    const packetMorphU = seg(p, 4 / 6 + 0.055, 4 / 6 + 0.115);
    const connSceneU = p >= 2 / 6 && p <= 3 / 6 ? Math.sin(((p - 2 / 6) * 6) * Math.PI) : 0;

    // Sound hooks for request chapter: capsule tones, packet split, packet morph
    if (emitSound && !this.prefersReducedMotion && window.soundEngine) {
      const capChecks = [
        ['client', seg(p, 0.0, 0.07), 0],
        ['entrygate', seg(p, 0.04, 0.12), 1],
        ['mgmt', seg(p, 1 / 6 + 0.02, 1 / 6 + 0.12), 2],
        ['connector', seg(p, 2 / 6 + 0.02, 2 / 6 + 0.12), 3],
        ['airlines', seg(p, 3 / 6 + 0.04, 3 / 6 + 0.13), 4]
      ];
      for (let i = 0; i < capChecks.length; i++) {
        const [key, val, toneIdx] = capChecks[i];
        if (val > 0.12 && !state.capsuleSound[key]) {
          state.capsuleSound[key] = true;
          window.soundEngine.playCapsuleTone(toneIdx);
        } else if (val < 0.01 && state.capsuleSound[key]) {
          state.capsuleSound[key] = false;
        }
      }

      const isSplit = p >= 3 / 6 && p < 5 / 6;
      if (isSplit && !state.wasSplit && p < 4 / 6) {
        window.soundEngine.playPacketSplit();
      }
      state.wasSplit = isSplit;

      const nextPacketState = packetMorphU >= 0.5 ? 'circle' : 'sq';
      if (nextPacketState !== state.lastPacketState) {
        window.soundEngine.playPacketMorph(nextPacketState === 'circle');
        state.lastPacketState = nextPacketState;
      }
    } else {
      state.wasSplit = p >= 3 / 6 && p < 5 / 6;
      state.lastPacketState = packetMorphU >= 0.5 ? 'circle' : 'sq';
    }

    for (let d = 0; d < state.diagrams.length; d++) {
      const diag = state.diagrams[d];
      const half = diag.isMobile ? 4.5 : 6;

      for (let i = 0; i < diag.gridH.length; i++) {
        const g = diag.gridH[i];
        const stagger = i * 0.012;
        const t = seg(p, stagger, 1 / 6 + stagger * 0.4);
        g.el.style.strokeDashoffset = `${(g.len * (1 - t)).toFixed(2)}`;
      }
      for (let i = 0; i < diag.gridV.length; i++) {
        const g = diag.gridV[i];
        const stagger = i * 0.006;
        const t = seg(p, 1 / 6 + stagger, 2 / 6 - 0.02 + stagger * 0.25);
        g.el.style.strokeDashoffset = `${(g.len * (1 - t)).toFixed(2)}`;
      }

      setCapsule(diag.capsules.client, seg(p, 0.0, 0.07), seg(p, 0.015, 0.08));
      setCapsule(diag.capsules.entrygate, seg(p, 0.04, 0.12), seg(p, 0.06, 0.13));
      setStroke(diag.conns['out-1'], seg(p, 0.03, 0.11));

      setStroke(diag.conns['out-2'], seg(p, 1 / 6, 1 / 6 + 0.07));
      setCapsule(diag.capsules.mgmt, seg(p, 1 / 6 + 0.02, 1 / 6 + 0.12), seg(p, 1 / 6 + 0.04, 1 / 6 + 0.13));

      setStroke(diag.conns['out-3'], seg(p, 2 / 6, 2 / 6 + 0.07));
      setCapsule(diag.capsules.connector, seg(p, 2 / 6 + 0.02, 2 / 6 + 0.12), seg(p, 2 / 6 + 0.04, 2 / 6 + 0.13));
      if (diag.ports) diag.ports.style.opacity = seg(p, 2 / 6 + 0.05, 2 / 6 + 0.14).toFixed(4);

      // M10c: Connector capsule morphs slightly (pill -> rounded rect) while active in Scene 3
      if (diag.capsules.connector && Math.abs(connSceneU - diag.lastConnMorphU) > 0.005) {
        diag.lastConnMorphU = connSceneU;
        const rectPath = diag.isMobile
          ? this.getRoundedRectPathD(110, 222, 160, 46, 23 - 17 * connSceneU)
          : this.getRoundedRectPathD(170, 292, 220, 64, 32 - 24 * connSceneU);
        diag.capsules.connector.rect.setAttribute('d', rectPath);
      }

      setStroke(diag.conns['out-4a'], seg(p, 3 / 6, 3 / 6 + 0.08));
      setStroke(diag.conns['out-4b'], seg(p, 3 / 6, 3 / 6 + 0.08));
      setCapsule(diag.capsules.riyadh, seg(p, 3 / 6 + 0.04, 3 / 6 + 0.13), seg(p, 3 / 6 + 0.06, 3 / 6 + 0.14));
      setCapsule(diag.capsules.pegasus, seg(p, 3 / 6 + 0.04, 3 / 6 + 0.13), seg(p, 3 / 6 + 0.06, 3 / 6 + 0.14));

      setStroke(diag.conns['ret-4a'], seg(p, 4 / 6, 4 / 6 + 0.09));
      setStroke(diag.conns['ret-4b'], seg(p, 4 / 6, 4 / 6 + 0.09));
      if (diag.formatTag) {
        const tagO = seg(p, 4 / 6 - 0.006, 4 / 6 + 0.006);
        diag.formatTag.style.opacity = tagO.toFixed(4);
        const nextText = p >= 4 / 6 + 0.075 ? 'VDC' : 'NDC 21.3';
        if (diag.formatTag.textContent !== nextText) {
          diag.formatTag.textContent = nextText;
        }
      }

      setStroke(diag.conns['ret-3'], seg(p, 5 / 6, 5 / 6 + 0.04));
      setStroke(diag.conns['ret-2'], seg(p, 5 / 6 + 0.03, 5 / 6 + 0.07));
      setStroke(diag.conns['ret-1'], seg(p, 5 / 6 + 0.06, 5 / 6 + 0.10));

      // M10b: Packet square -> circle on VDC return
      if (Math.abs(packetMorphU - diag.lastPacketMorphU) > 0.005) {
        diag.lastPacketMorphU = packetMorphU;
        const pPath = this.getPacketPathD(half, packetMorphU);
        if (diag.packetA) diag.packetA.setAttribute('d', pPath);
        if (diag.packetB) diag.packetB.setAttribute('d', pPath);
      }

      if (p < 1 / 6) {
        placePacket(diag.packetA, diag.hops['1'], p * 6, half);
        if (diag.packetB) diag.packetB.style.opacity = '0';
      } else if (p < 2 / 6) {
        placePacket(diag.packetA, diag.hops['2'], (p - 1 / 6) * 6, half);
        if (diag.packetB) diag.packetB.style.opacity = '0';
      } else if (p < 3 / 6) {
        placePacket(diag.packetA, diag.hops['3'], (p - 2 / 6) * 6, half);
        if (diag.packetB) diag.packetB.style.opacity = '0';
      } else if (p < 4 / 6) {
        const localT = (p - 3 / 6) * 6;
        placePacket(diag.packetA, diag.hops['4a'], localT, half);
        placePacket(diag.packetB, diag.hops['4b'], localT, half);
        if (diag.packetB) diag.packetB.style.opacity = '1';
      } else if (p < 5 / 6) {
        const localT = (p - 4 / 6) * 6;
        placePacket(diag.packetA, diag.hops['5a'], localT, half);
        placePacket(diag.packetB, diag.hops['5b'], localT, half);
        if (diag.packetB) diag.packetB.style.opacity = '1';
      } else {
        const localT = seg(p, 5 / 6, 0.96);
        placePacket(diag.packetA, diag.hops['6'], localT, half);
        if (diag.packetB) diag.packetB.style.opacity = '0';
      }
    }
  }

  /* ========================================================================
     P2 + M11: SECTION HEADERS & PARALLAX
     ======================================================================== */
  initSectionHeaders() {
    const vh = window.innerHeight || 900;
    const startTop = vh * 0.96;
    const endTop = vh * 0.62;
    const span = Math.max(1, startTop - endTop);

    document.querySelectorAll('.section-title').forEach((el) => {
      const rect = el.getBoundingClientRect();
      const rawP = Math.min(1, Math.max(0, (startTop - rect.top) / span));
      el.style.setProperty('--p', rawP.toFixed(4));
      const item = {
        kind: 'header',
        el,
        maxP: rawP,
        lastP: rawP,
        done: false
      };
      this.headerItems.push(item);
      this.scrollItems.push(item);
    });
  }

  initParallaxItems() {
    document.querySelectorAll('.section-title').forEach((h2) => {
      if (h2.closest('#request-story')) return;
      const item = { kind: 'h2-parallax', el: h2, lastOffset: -999 };
      this.parallaxHeaders.push(item);
      this.scrollItems.push(item);
    });
  }

  /* ========================================================================
     M3: SIMULATOR CONNECTORS & CONTACT UNDERLINE SVG DRAWS
     ======================================================================== */
  initSimulatorConnectorDraw() {
    const flow = document.querySelector('#architecture .topology-flow');
    if (!flow) return;

    const paths = Array.from(flow.querySelectorAll('.flow-path')).map((el) => {
      let len = 36;
      try {
        len = Math.ceil(el.getTotalLength()) || 36;
      } catch (_) {
        len = 36;
      }
      const isReturn = el.classList.contains('flow-path--ret');
      if (isReturn) {
        el.style.opacity = '0';
        el.style.strokeDashoffset = '28';
      } else {
        el.style.strokeDasharray = `${len}`;
        el.style.strokeDashoffset = `${len}`;
      }
      return { el, len, isReturn };
    });

    this.simConnectorState = { el: flow, paths, drawn: false };
    this.registerReveal(flow, () => {
      if (this.simConnectorState.drawn) return;
      this.simConnectorState.drawn = true;
      if (!this.prefersReducedMotion && window.soundEngine) {
        window.soundEngine.playSvgDrawZip(0.68);
      }
      paths.forEach((p, idx) => {
        const delay = (idx % 6) * 45;
        p.el.style.transition = `stroke-dashoffset 680ms var(--ease-house) ${delay}ms, opacity 480ms var(--ease-house) ${delay}ms`;
        p.el.style.strokeDashoffset = '0';
        p.el.style.opacity = '';
      });
      this.simConnectorState.timer = setTimeout(() => {
        this.simConnectorState.timer = null;
        paths.forEach((p) => {
          p.el.style.transition = '';
          p.el.style.strokeDasharray = '';
          p.el.style.strokeDashoffset = '';
          p.el.style.opacity = '';
        });
      }, 950);
    }, () => {
      // Offscreen again: put the connectors back undrawn so they redraw next pass.
      const st = this.simConnectorState;
      if (st.timer) { clearTimeout(st.timer); st.timer = null; }
      st.drawn = false;
      paths.forEach((p) => {
        p.el.style.transition = 'none';
        if (p.isReturn) {
          p.el.style.opacity = '0';
          p.el.style.strokeDashoffset = '28';
        } else {
          p.el.style.strokeDasharray = `${p.len}`;
          p.el.style.strokeDashoffset = `${p.len}`;
        }
      });
    });
  }

  initContactUnderlineDraw() {
    const wrap = document.querySelector('.contact-underline-wrap');
    if (!wrap) return;
    const path = wrap.querySelector('.contact-underline-path');
    if (!path) return;

    let len = 600;
    try {
      len = Math.ceil(path.getTotalLength()) || 600;
    } catch (_) {
      len = 600;
    }
    path.style.strokeDasharray = `${len}`;
    path.style.strokeDashoffset = `${len}`;

    this.contactUnderlineState = { el: wrap, path, len, drawn: false };
    this.registerReveal(wrap, () => {
      if (this.contactUnderlineState.drawn) return;
      this.contactUnderlineState.drawn = true;
      wrap.classList.add('is-drawn');
      path.style.strokeDashoffset = '0';
      if (!this.prefersReducedMotion && window.soundEngine) {
        window.soundEngine.playSvgDrawZip(0.75);
      }
    });
  }

  /* ========================================================================
     M5: SPLIT-TEXT H2 (WORDS + CHARS) & EXPERIENCE LINE-BY-LINE TITLES
     ======================================================================== */
  initSplitText() {
    document.querySelectorAll('.section-title').forEach((h2) => {
      const text = h2.textContent.replace(/\s+/g, ' ').trim();
      if (!text) return;
      h2.setAttribute('aria-label', text);

      const words = text.split(' ');
      const frag = document.createDocumentFragment();
      let charIndex = 0;

      words.forEach((word, wIdx) => {
        if (wIdx > 0) frag.appendChild(document.createTextNode(' '));
        const wordSpan = document.createElement('span');
        wordSpan.className = 'split-word';
        wordSpan.setAttribute('aria-hidden', 'true');

        for (const ch of word) {
          const chSpan = document.createElement('span');
          chSpan.className = 'split-char';
          chSpan.setAttribute('aria-hidden', 'true');
          chSpan.style.setProperty('--char-i', String(charIndex));
          chSpan.textContent = ch;
          wordSpan.appendChild(chSpan);
          charIndex++;
        }

        frag.appendChild(wordSpan);
      });

      h2.textContent = '';
      h2.appendChild(frag);
      h2.classList.add('is-split-ready');

      this.registerReveal(h2, () => {
        h2.classList.add('is-split-revealed');
        if (!this.prefersReducedMotion && window.soundEngine) {
          window.soundEngine.playSplitChatter(charIndex);
        }
      });
    });
  }

  initExperienceLineReveals() {
    document.querySelectorAll('#experience .timeline-item').forEach((item) => {
      const role = item.querySelector('.exp-role');
      const company = item.querySelector('.exp-company');
      [role, company].forEach((el, lineIdx) => {
        if (!el || el.querySelector('.line-mask')) return;
        const text = el.textContent;
        const mask = document.createElement('span');
        mask.className = 'line-mask';
        const inner = document.createElement('span');
        inner.className = 'line-mask-inner';
        inner.style.setProperty('--line-delay', `${lineIdx * 80}ms`);
        inner.textContent = text;
        mask.appendChild(inner);
        el.textContent = '';
        el.appendChild(mask);
      });
    });
  }

  /* ========================================================================
     M4 + M6: SCROLL-TRIGGERED REVEALS, STAGGER & 2.5s SAFETY NET
     ======================================================================== */
  registerReveal(el, onReveal, onReset = null) {
    if (!el) return;
    const entry = { el, onReveal, onReset, revealed: false };
    this.revealTargets.push(entry);
    if (!this.revealByEl) this.revealByEl = new Map();
    this.revealByEl.set(el, entry);
    // Targets registered after the observer exists (e.g. project mask
    // frames) must be observed too, or they never replay.
    if (this.revealObserver) this.revealObserver.observe(el);
    return entry;
  }

  triggerRevealEntry(entry) {
    if (!entry || entry.revealed) return;
    entry.revealed = true;
    entry.onReveal();
  }

  /* Effects replay on every pass (user request): once an element is fully
     out of view, put it back in its pre-reveal state so it animates again
     next time it enters. It only happens offscreen, so nothing visible
     blanks; the safety net still forces anything in view to show. */
  resetRevealEntry(entry) {
    if (!entry || !entry.revealed) return;
    entry.revealed = false;
    const el = entry.el;
    const registered = this.revealByEl || new Map();
    ['is-revealed', 'is-split-revealed', 'is-mask-revealed'].forEach((cls) => {
      el.classList.remove(cls);
      // Descendants that are reveal targets themselves (e.g. a project's mask
      // frame) own their state and reset through their own entry.
      el.querySelectorAll('.' + cls).forEach((n) => {
        if (n !== el && registered.has(n)) return;
        n.classList.remove(cls);
      });
    });
    if (entry.onReset) entry.onReset();
  }

  initScrollReveals() {
    // M6: Nav links stagger on first load
    const navLinks = Array.from(document.querySelectorAll('.navbar .nav-links .nav-link'));
    navLinks.forEach((link, idx) => {
      link.classList.add('stagger-nav');
      link.style.setProperty('--stagger-delay', `${idx * 55}ms`);
    });
    requestAnimationFrame(() => {
      navLinks.forEach((link) => link.classList.add('is-revealed'));
    });

    // Helper for standard reveal items
    const addRevealItem = (el, delayMs = 0, extraFn = null, soundKind = 'tick') => {
      if (!el) return;
      el.classList.add('reveal-item');
      if (delayMs > 0) el.style.setProperty('--stagger-delay', `${delayMs}ms`);
      this.registerReveal(el, () => {
        el.classList.add('is-revealed');
        if (!this.prefersReducedMotion && window.soundEngine && soundKind === 'tick') {
          window.soundEngine.playScrollRevealTick();
        }
        if (extraFn) extraFn();
      });
    };

    // Body section descriptions
    document.querySelectorAll('.section:not(#request-story) .section-desc').forEach((el) => {
      addRevealItem(el, 60);
    });

    // Simulator card
    addRevealItem(document.getElementById('system-simulator'), 0);

    // Experience timeline items + inner pills
    document.querySelectorAll('#experience .timeline-item').forEach((item, idx) => {
      const pills = Array.from(item.querySelectorAll('.exp-tech-stack .skill-pill'));
      pills.forEach((pill, pIdx) => {
        pill.classList.add('stagger-chip');
        pill.style.setProperty('--stagger-delay', `${Math.min(pIdx, 5) * 45}ms`);
      });
      addRevealItem(item, idx * 70, () => {
        pills.forEach((pill) => pill.classList.add('is-revealed'));
        if (!this.prefersReducedMotion && window.soundEngine && pills.length > 0) {
          window.soundEngine.playStaggerGroup(pills.length);
        }
      }, 'stagger');
    });

    // Project cards + pills
    document.querySelectorAll('.projects-primary-grid .project-card').forEach((card, idx) => {
      const pills = Array.from(card.querySelectorAll('.project-tags .skill-pill'));
      pills.forEach((pill, pIdx) => {
        pill.classList.add('stagger-chip');
        pill.style.setProperty('--stagger-delay', `${Math.min(pIdx, 5) * 45}ms`);
      });
      addRevealItem(card, idx * 65, () => {
        pills.forEach((pill) => pill.classList.add('is-revealed'));
        if (!this.prefersReducedMotion && window.soundEngine && pills.length > 0) {
          window.soundEngine.playStaggerGroup(pills.length);
        }
      }, 'stagger');
    });

    // Earlier work panel & staggered items
    addRevealItem(document.querySelector('.earlier-work-panel'), 0);
    const earlierItems = Array.from(document.querySelectorAll('.earlier-work-list .earlier-work-item'));
    earlierItems.forEach((item, idx) => {
      addRevealItem(item, idx * 65, idx === 0 ? () => {
        if (!this.prefersReducedMotion && window.soundEngine) {
          window.soundEngine.playStaggerGroup(earlierItems.length);
        }
      } : null, 'stagger');
    });

    // Skills cards & staggered skill chips
    document.querySelectorAll('.skills-grid').forEach((grid) => {
      grid.querySelectorAll('.skill-card').forEach((card, idx) => {
        const pills = Array.from(card.querySelectorAll('.skill-tags .skill-pill'));
        pills.forEach((pill, pIdx) => {
          pill.classList.add('stagger-chip');
          pill.style.setProperty('--stagger-delay', `${Math.min(pIdx, 5) * 45}ms`);
        });
        addRevealItem(card, (idx % 3) * 55, () => {
          pills.forEach((pill) => pill.classList.add('is-revealed'));
          if (!this.prefersReducedMotion && window.soundEngine && pills.length > 0) {
            window.soundEngine.playStaggerGroup(pills.length);
          }
        }, 'stagger');
      });
    });

    // Education & Apps
    addRevealItem(document.querySelector('.edu-compact-card'), 0);
    addRevealItem(document.querySelector('.apps-compact-row'), 0);

    // Contact rows & CTA
    const contactCards = Array.from(document.querySelectorAll('.contact-channels .contact-channel-card'));
    contactCards.forEach((card, idx) => {
      addRevealItem(card, idx * 55, idx === 0 ? () => {
        if (!this.prefersReducedMotion && window.soundEngine) {
          window.soundEngine.playStaggerGroup(contactCards.length);
        }
      } : null, 'stagger');
    });
    addRevealItem(document.querySelector('.contact-cta-row'), 180);

    // Set up IntersectionObserver + immediate viewport check + 2.5s safety net

    if ('IntersectionObserver' in window) {
      this.revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((ioEntry) => {
          const target = this.revealByEl && this.revealByEl.get(ioEntry.target);
          if (!target) return;
          if (ioEntry.isIntersecting) {
            this.triggerRevealEntry(target);
          } else {
            // F33: decide the reset from the layout rect with hysteresis, not
            // from the observer alone. A mask frame starts fully clipped
            // (clip-path inset 100%), so the observer could report it as not
            // intersecting while checkRevealsInViewport re-revealed it from
            // its rect every frame: a 65 ms reveal/reset flicker.
            const rect = ioEntry.target.getBoundingClientRect();
            const vh = window.innerHeight || 900;
            if (rect.bottom < -100 || rect.top > vh + 100) {
              this.resetRevealEntry(target);
            }
          }
        });
      }, { rootMargin: '120px 0px 120px 0px', threshold: 0 });

      this.revealTargets.forEach((entry) => {
        this.revealObserver.observe(entry.el);
      });
    }

    this.checkRevealsInViewport(true);
    this.scheduleSafetyNet();
  }

  checkRevealsInViewport(includeAbove = false) {
    const vh = window.innerHeight || 900;
    for (let i = 0; i < this.revealTargets.length; i++) {
      const entry = this.revealTargets[i];
      if (entry.revealed) continue;
      const rect = entry.el.getBoundingClientRect();
      const inOrAbove = includeAbove
        ? rect.top <= vh * 1.04
        : (rect.top <= vh * 1.04 && rect.bottom >= -120);
      if (inOrAbove) {
        this.triggerRevealEntry(entry);
      }
    }
  }

  scheduleSafetyNet() {
    if (this.safetyTimer !== null) clearTimeout(this.safetyTimer);
    this.safetyTimer = setTimeout(() => {
      this.safetyTimer = null;
      this.checkRevealsInViewport(true);
    }, 1800);
  }

  /* Poster canvas colours for dark-field visuals (Swarm Drones card, pixel mask wipes).
     In Newsprint/Ice/Signal, --ink is dark ground and --signal is light ink; in Christmas
     dark mode we keep the same dark-pine field (#0C1814) and warm-snow ink (#F2EEE6). */
  getPosterCanvasColors(rootStyles) {
    const styles = rootStyles || getComputedStyle(document.documentElement);
    const paletteId = document.documentElement.getAttribute('data-palette');
    if (paletteId === 'christmas') {
      return {
        signalHex: styles.getPropertyValue('--ink').trim() || '#F2EEE6',
        inkHex: styles.getPropertyValue('--signal').trim() || '#0C1814'
      };
    }
    return {
      signalHex: styles.getPropertyValue('--signal').trim() || '#ECE7DC',
      inkHex: styles.getPropertyValue('--ink').trim() || '#161514'
    };
  }

  /* Read the actual background colour used for [data-ground="ink"] sections.
     In the Christmas dark theme this is --alt-ground (#152620) instead of snow --ink. */
  getInkGroundColor(rootStyles) {
    const styles = rootStyles || getComputedStyle(document.documentElement);
    const paletteId = document.documentElement.getAttribute('data-palette');
    if (paletteId === 'christmas') {
      const alt = styles.getPropertyValue('--alt-ground').trim();
      if (alt) return alt;
    }
    const inkSection = document.querySelector('[data-ground="ink"]');
    if (inkSection) {
      const bg = getComputedStyle(inkSection).backgroundColor;
      if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') return bg;
    }
    return styles.getPropertyValue('--ink').trim() || '#161514';
  }

  /* Re-read --signal / --ink after a palette switch and redraw the canvases
     that cache colours (hero waves, P4 dissolves, swarm card, mask wipes). */
  refreshPaletteColors() {
    const rootStyles = getComputedStyle(document.documentElement);
    const signalColor = rootStyles.getPropertyValue('--signal').trim() || '#0C1814';
    const inkColor = rootStyles.getPropertyValue('--ink').trim() || '#F2EEE6';
    const inkGroundColor = this.getInkGroundColor(rootStyles);

    this.waveInkColor = inkColor;
    if (this.waveBaseX && (this.prefersReducedMotion || !this.waveVisible)) {
      this.renderHeroWavesFrame(0);
    }

    this.dissolveNodes.forEach((item) => {
      item.nextColor = item.nextGround === 'ink' ? inkGroundColor : signalColor;
      item.needsRedraw = true;
      if (item.lastP >= 0) this.drawDissolve(item, item.lastP);
    });

    this.renderSwarmCardSnapshot();
    (this.maskReveals || []).forEach((m) => {
      if (!m.done) this.drawMaskCanvas(m, m.progress || 0);
    });

    this.scrollDirty = true;
    if (typeof this.ensureLoopRunning === 'function' && !this.prefersReducedMotion) {
      this.ensureLoopRunning();
    }
  }

  /* ========================================================================
     M12: PROJECT VISUAL PANELS + STEPPED PIXEL / CLIP-PATH MASK REVEAL
     ======================================================================== */
  initSwarmCardVisual() {
    const canvas = document.getElementById('project-swarm-canvas');
    if (!canvas || typeof window.drawDroneSwarmFrame !== 'function') return;

    // Seeded deterministic 24-drone flock around a surveillance target
    let s = 0xA1E571B3;
    const rand = () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const normDrones = [];
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2 + rand() * 0.4;
      const dist = 0.14 + rand() * 0.28;
      normDrones.push({
        nx: Math.min(0.92, Math.max(0.08, 0.54 + Math.cos(angle) * dist)),
        ny: Math.min(0.88, Math.max(0.12, 0.50 + Math.sin(angle) * dist * 1.15))
      });
    }

    this.swarmCardState = { canvas, normDrones };
    this.renderSwarmCardSnapshot();
  }

  renderSwarmCardSnapshot() {
    if (!this.swarmCardState || typeof window.drawDroneSwarmFrame !== 'function') return;
    const { canvas, normDrones } = this.swarmCardState;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || 520));
    const h = Math.max(180, Math.round(rect.height || Math.round((w * 9) / 16)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rootStyles = getComputedStyle(document.documentElement);
    const { signalHex, inkHex } = this.getPosterCanvasColors(rootStyles);

    const drones = normDrones.map((d) => ({ x: d.nx * w, y: d.ny * h }));
    const target = { x: w * 0.54, y: h * 0.50 };

    window.drawDroneSwarmFrame(ctx, w, h, {
      drones,
      target,
      pulseTime: 0.7,
      signalHex,
      inkHex,
      showHud: false,
      showHint: false
    });
  }

  initProjectMaskReveals() {
    const frames = Array.from(document.querySelectorAll('.project-visual-frame'));
    frames.forEach((frame, idx) => {
      const maskCanvas = document.createElement('canvas');
      maskCanvas.className = 'project-mask-canvas';
      maskCanvas.setAttribute('aria-hidden', 'true');
      frame.appendChild(maskCanvas);

      const item = {
        frame,
        canvas: maskCanvas,
        ctx: maskCanvas.getContext('2d'),
        seed: (0x51A7F00D + idx * 0x9E3779B9) >>> 0,
        width: 0,
        height: 0,
        cols: 0,
        rows: 0,
        cellSize: 16,
        thresholds: null,
        progress: 0,
        done: false
      };
      this.layoutMaskCanvas(item);
      this.drawMaskCanvas(item, 0);
      this.maskReveals.push(item);

      this.registerReveal(frame, () => {
        frame.classList.add('is-mask-revealed');
        if (!item.soundPlayed) {
          item.soundPlayed = true;
          if (!this.prefersReducedMotion && window.soundEngine) {
            window.soundEngine.playMaskRevealCrackle(0.72);
          }
        }
        if (!item.done) {
          this.activeMaskReveals.add(item);
          this.ensureLoopRunning();
        }
      }, () => {
        // Offscreen again: cover the panel so the pixel mask plays next pass.
        this.activeMaskReveals.delete(item);
        item.done = false;
        item.progress = 0;
        item.soundPlayed = false;
        if (item.canvas && !item.canvas.isConnected) item.frame.appendChild(item.canvas);
        this.layoutMaskCanvas(item);
        this.drawMaskCanvas(item, 0);
      });
    });
  }

  layoutMaskCanvas(item) {
    const rect = item.frame.getBoundingClientRect();
    const w = Math.max(160, Math.round(rect.width || 480));
    const h = Math.max(90, Math.round(rect.height || 270));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cellSize = w <= 360 ? 14 : 18;

    item.width = w;
    item.height = h;
    item.cellSize = cellSize;
    item.canvas.width = Math.round(w * dpr);
    item.canvas.height = Math.round(h * dpr);
    if (item.ctx) item.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = Math.ceil(w / cellSize);
    const rows = Math.ceil(h / cellSize);
    item.cols = cols;
    item.rows = rows;

    let state = item.seed;
    const rand = () => {
      state = (state + 0x6D2B79F5) >>> 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const thresholds = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      const rowNorm = rows > 1 ? 1 - r / (rows - 1) : 0;
      for (let c = 0; c < cols; c++) {
        thresholds[r * cols + c] = Math.min(0.98, Math.max(0.02, rowNorm * 0.58 + rand() * 0.38));
      }
    }
    item.thresholds = thresholds;
  }

  drawMaskCanvas(item, p) {
    const { ctx, width, height, cellSize, cols, rows, thresholds } = item;
    if (!ctx || !thresholds) return;
    ctx.clearRect(0, 0, width, height);
    if (p >= 0.995) return;

    const { inkHex } = this.getPosterCanvasColors();
    ctx.fillStyle = inkHex;
    for (let r = 0; r < rows; r++) {
      const y = r * cellSize;
      const offset = r * cols;
      for (let c = 0; c < cols; c++) {
        if (p < thresholds[offset + c]) {
          ctx.fillRect(c * cellSize, y, cellSize, cellSize);
        }
      }
    }
  }

  /* ========================================================================
     M7: KINETIC MARQUEE STRIP
     ======================================================================== */
  initKineticStrip() {
    this.kineticStrip = document.querySelector('.kinetic-strip');
    this.kineticTrack = document.querySelector('.kinetic-track');
    if (!this.kineticStrip || !this.kineticTrack) return;

    this.measureKineticTrack();

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          this.kineticVisible = entry.isIntersecting;
          if (this.kineticVisible) {
            this.kineticPrevScrollY = window.scrollY || 0;
            this.ensureLoopRunning();
          }
        });
      }, { rootMargin: '140px 0px 140px 0px', threshold: 0 });
      obs.observe(this.kineticStrip);
    } else {
      this.kineticVisible = true;
    }
  }

  measureKineticTrack() {
    if (!this.kineticTrack) return;
    const first = this.kineticTrack.querySelector('.kinetic-track-item');
    if (first) {
      const w = first.getBoundingClientRect().width;
      if (w > 10) this.kineticItemW = w;
    }
  }

  /* ========================================================================
     M8: VANILLA INERTIA SMOOTH SCROLL (fine pointer desktop only)
     ======================================================================== */
  initSmoothScroll() {
    if (!this.isFinePointer || this.prefersReducedMotion) return;

    document.documentElement.classList.add('has-smooth-scroll');
    this.smoothCurrentY = this.smoothTargetY = this.lastSmoothSetY = window.scrollY || 0;

    const isScrollableChild = (target, deltaY) => {
      if (!target || !(target instanceof Element)) return false;
      if (target.closest('#telemetry-log, #terminal-log-body, #terminal-modal, #drone-modal, #mobile-drawer, .modal-window, .telemetry-log-output')) {
        return true;
      }
      let el = target;
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.scrollHeight > el.clientHeight + 1) {
          const ov = getComputedStyle(el).overflowY;
          if (ov === 'auto' || ov === 'scroll') {
            if ((deltaY < 0 && el.scrollTop > 0) || (deltaY > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) {
              return true;
            }
          }
        }
        el = el.parentElement;
      }
      return false;
    };

    const isModalOpen = () => {
      if (document.body.style.overflow === 'hidden') return true;
      const drawer = document.getElementById('mobile-drawer');
      if (drawer && drawer.classList.contains('open')) return true;
      const drone = document.getElementById('drone-modal');
      if (drone && drone.classList.contains('open')) return true;
      return false;
    };

    this._onWheel = (e) => {
      if (e.ctrlKey || e.metaKey || isModalOpen() || isScrollableChild(e.target, e.deltaY)) {
        return;
      }
      e.preventDefault();

      const vh = window.innerHeight || 900;
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 40;
      else if (e.deltaMode === 2) dy *= vh;

      if (!this.smoothActive) {
        this.smoothCurrentY = this.smoothTargetY = window.scrollY || 0;
      }
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      this.smoothTargetY = Math.min(maxScroll, Math.max(0, this.smoothTargetY + dy));
      this.smoothActive = true;
      this.ensureLoopRunning();
    };
    window.addEventListener('wheel', this._onWheel, { passive: false });

    // Anchor link smooth scroll via the same smoother (honors scroll-margin-top)
    this._onAnchorClick = (e) => {
      if (e.defaultPrevented || isModalOpen()) return;
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;

      e.preventDefault();
      const vh = window.innerHeight || 900;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const marginTop = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const top = (window.scrollY || 0) + target.getBoundingClientRect().top - marginTop;

      if (!this.smoothActive) {
        this.smoothCurrentY = this.smoothTargetY = window.scrollY || 0;
      }
      this.smoothTargetY = Math.min(maxScroll, Math.max(0, top));
      this.smoothActive = true;
      if (window.history && window.history.pushState) {
        window.history.pushState(null, '', href);
      }
      // preventDefault() also cancels the browser's focus move, so keyboard
      // users of "Skip to content" / "Skip to experience" would stay put.
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      this.ensureLoopRunning();
    };
    document.addEventListener('click', this._onAnchorClick);

    // Keyboard & hash jumps cancel smooth inertia immediately
    this._onKeyScroll = (e) => {
      if (['Space', ' ', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) {
        this.smoothActive = false;
      }
    };
    window.addEventListener('keydown', this._onKeyScroll, { passive: true });
    window.addEventListener('hashchange', () => {
      this.smoothActive = false;
      this.smoothCurrentY = this.smoothTargetY = window.scrollY || 0;
      this.scrollDirty = true;
      this.checkRevealsInViewport(true);
      this.ensureLoopRunning();
    });
  }

  disableSmoothScroll() {
    document.documentElement.classList.remove('has-smooth-scroll');
    this.smoothActive = false;
    if (this._onWheel) {
      window.removeEventListener('wheel', this._onWheel);
      this._onWheel = null;
    }
    if (this._onAnchorClick) {
      document.removeEventListener('click', this._onAnchorClick);
      this._onAnchorClick = null;
    }
    if (this._onKeyScroll) {
      window.removeEventListener('keydown', this._onKeyScroll);
      this._onKeyScroll = null;
    }
  }

  /* ========================================================================
     M9: MAGNETIC CURSOR INTERACTION (fine pointer only)
     ======================================================================== */
  initMagneticCursor() {
    if (!this.isFinePointer || this.prefersReducedMotion) return;

    const addMagnet = (el, maxPull) => {
      if (!el || el.classList.contains('is-magnetic')) return;
      el.classList.add('is-magnetic');

      let inner = el.querySelector('span');
      if (!inner) {
        inner = document.createElement('span');
        inner.textContent = el.textContent;
        el.textContent = '';
        el.appendChild(inner);
      }
      inner.classList.add('mag-inner');

      const m = {
        el,
        inner,
        maxPull,
        rect: null,
        hovered: false,
        curX: 0,
        curY: 0,
        targetX: 0,
        targetY: 0
      };
      this.magnets.push(m);

      el.addEventListener('pointerenter', (e) => {
        m.rect = el.getBoundingClientRect();
        m.hovered = true;
        this.activeMagnets.add(m);
        this.ensureLoopRunning();
        if (window.soundEngine) {
          const cx = m.rect.left + m.rect.width * 0.5;
          const cy = m.rect.top + m.rect.height * 0.5;
          const nx = m.rect.width > 0 ? (e.clientX - cx) / (m.rect.width * 0.5) : 0;
          const ny = m.rect.height > 0 ? (e.clientY - cy) / (m.rect.height * 0.5) : 0;
          const proximity = 1 - Math.min(1, Math.hypot(nx, ny) / Math.SQRT2);
          window.soundEngine.updateMagneticHum(true, proximity);
        }
      }, { passive: true });

      el.addEventListener('pointermove', (e) => {
        if (!m.rect) m.rect = el.getBoundingClientRect();
        const cx = m.rect.left + m.rect.width * 0.5;
        const cy = m.rect.top + m.rect.height * 0.5;
        const nx = m.rect.width > 0 ? (e.clientX - cx) / (m.rect.width * 0.5) : 0;
        const ny = m.rect.height > 0 ? (e.clientY - cy) / (m.rect.height * 0.5) : 0;
        m.targetX = Math.max(-maxPull, Math.min(maxPull, nx * maxPull));
        m.targetY = Math.max(-maxPull, Math.min(maxPull, ny * maxPull));
        if (window.soundEngine && m.hovered) {
          const proximity = 1 - Math.min(1, Math.hypot(nx, ny) / Math.SQRT2);
          window.soundEngine.updateMagneticHum(true, proximity);
        }
      }, { passive: true });

      el.addEventListener('pointerleave', () => {
        m.hovered = false;
        m.targetX = 0;
        m.targetY = 0;
        this.activeMagnets.add(m);
        this.ensureLoopRunning();
        if (window.soundEngine) {
          window.soundEngine.updateMagneticHum(false, 0);
        }
      }, { passive: true });

      el.addEventListener('pointerdown', () => {
        if (window.soundEngine) {
          window.soundEngine.playClick();
        }
      }, { passive: true });
    };

    document.querySelectorAll('.btn, .project-interactive-btn, .project-code-link, .github-more-link').forEach((el) => {
      addMagnet(el, 8);
    });
    document.querySelectorAll('.navbar .nav-link').forEach((el) => {
      addMagnet(el, 4);
    });
  }

  resetMagnets() {
    this.activeMagnets.clear();
    this.magnets.forEach((m) => {
      m.el.style.removeProperty('--mag-x');
      m.el.style.removeProperty('--mag-y');
      m.inner.style.removeProperty('--mag-inner-x');
      m.inner.style.removeProperty('--mag-inner-y');
    });
  }

  /* ========================================================================
     ONE UNIFIED SCROLL & ANIMATION ENGINE (single rAF)
     ======================================================================== */
  initScrollEngine() {
    if (this.prefersReducedMotion) return;

    const itemByEl = new Map();
    this.scrollItems.forEach((item) => itemByEl.set(item.el, item));

    if ('IntersectionObserver' in window) {
      this.scrollObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const item = itemByEl.get(entry.target);
          if (!item || item.done) return;
          if (entry.isIntersecting) {
            this.activeItems.add(item);
          } else {
            this.activeItems.delete(item);
          }
        });
        this.scrollDirty = true;
        this.ensureLoopRunning();
      }, {
        rootMargin: '250px 0px 250px 0px',
        threshold: 0
      });

      this.scrollItems.forEach((item) => {
        this.scrollObserver.observe(item.el);
      });
    } else {
      this.scrollItems.forEach((item) => this.activeItems.add(item));
    }

    this.lastFrameNow = performance.now();
    this.ensureLoopRunning();
  }

  hasActiveWork() {
    if (this.prefersReducedMotion || document.hidden) return false;
    return (
      this.smoothActive ||
      this.waveVisible ||
      this.kineticVisible ||
      this.activeMagnets.size > 0 ||
      this.activeMaskReveals.size > 0 ||
      this.menuMorphActive ||
      (this.scrollDirty && this.activeItems.size > 0)
    );
  }

  ensureLoopRunning() {
    if (this.rafId !== null || !this.hasActiveWork()) return;
    this.lastFrameNow = performance.now();
    this.rafId = requestAnimationFrame(this._frameBound);
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  runFrame(now) {
    this.rafId = null;
    if (this.prefersReducedMotion || document.hidden) return;

    const t0 = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - (this.lastFrameNow || now)) / 1000));
    this.lastFrameNow = now;

    // ---- PHASE 1: LAYOUT READS ONLY ----
    const vh = window.innerHeight || 900;
    let scrollY = window.scrollY || 0;
    let maxScroll = 0;

    if (this.smoothActive) {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      if (this.smoothTargetY > maxScroll) this.smoothTargetY = maxScroll;
    }

    const scrollChanged = this.scrollDirty || Math.abs(scrollY - this.lastScrollY) > 0.1 || this.smoothActive;
    const updates = [];

    if ((scrollChanged || this.waveVisible) && this.heroEl) {
      const heroRect = this.heroEl.getBoundingClientRect();
      const heroAway = Math.min(1, Math.max(0, -heroRect.top / Math.max(1, heroRect.height)));
      this.heroAwayProgress = heroAway;
      this.heroBedPan = Math.max(-0.3, Math.min(0.3, (heroAway * 2 - 1) * 0.3));
      this.heroBedVisible = !(heroRect.bottom <= 0 || heroRect.top >= vh);
    }

    if (scrollChanged) {
      this.checkRevealsInViewport(false);

      this.activeItems.forEach((item) => {
        if (item.done) return;
        const rect = item.el.getBoundingClientRect();

        if (item.kind === 'story') {
          const travel = Math.max(1, rect.height - vh);
          const p = Math.min(1, Math.max(0, -rect.top / travel));
          updates.push({ item, p });
        } else if (item.kind === 'dissolve') {
          const startTop = vh * 0.92;
          const endTop = vh * 0.08 - rect.height;
          const span = Math.max(1, startTop - endTop);
          const p = Math.min(1, Math.max(0, (startTop - rect.top) / span));
          updates.push({ item, p });
        } else if (item.kind === 'header') {
          const startTop = vh * 0.96;
          const endTop = vh * 0.62;
          const rawP = Math.min(1, Math.max(0, (startTop - rect.top) / Math.max(1, startTop - endTop)));
          const p = Math.max(item.maxP, rawP);
          updates.push({ item, p });
        } else if (item.kind === 'h2-parallax') {
          const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
          const offset = -38 * progress;
          updates.push({ item, offset });
        }
      });
    }

    // ---- PHASE 2: WRITES & CANVAS ONLY ----
    let smoothDiff = 0;
    if (this.smoothActive) {
      smoothDiff = this.smoothTargetY - this.smoothCurrentY;
      if (Math.abs(smoothDiff) < 0.5) {
        this.smoothCurrentY = this.smoothTargetY;
        this.smoothActive = false;
        smoothDiff = 0;
      } else {
        this.smoothCurrentY += smoothDiff * 0.11;
      }
      window.scrollTo(0, this.smoothCurrentY);
      this.lastSmoothSetY = window.scrollY || 0;
      scrollY = this.lastSmoothSetY;
    }
    if (window.soundEngine) {
      if (this.smoothActive) {
        window.soundEngine.updateScrollRumble(smoothDiff);
        this.smoothWasActive = true;
      } else if (this.smoothWasActive) {
        this.smoothWasActive = false;
        window.soundEngine.updateScrollRumble(0);
      }
    }

    if (scrollChanged) {
      this.lastScrollY = scrollY;
      this.scrollDirty = false;

      // M11: Page grid 0.98x parallax
      if (this.pageGridEl) {
        const gridY = -((scrollY * 0.98) % 140);
        this.pageGridEl.style.setProperty('--grid-py', `${gridY.toFixed(2)}px`);
      }

      for (let i = 0; i < updates.length; i++) {
        const u = updates[i];
        const { item } = u;

        if (item.kind === 'header') {
          if (Math.abs(u.p - item.lastP) > 0.001 || item.lastP < 0) {
            if (!item.soundPlayed && item.lastP >= 0 && u.p > 0.04 && u.p < 0.98 && window.soundEngine) {
              item.soundPlayed = true;
              window.soundEngine.playSvgDrawZip(0.45);
            }
            item.el.style.setProperty('--p', u.p.toFixed(4));
            item.maxP = u.p;
            item.lastP = u.p;
          }
          // Replay on every pass (user request): re-arm the sound once the
          // rule has retracted, instead of finishing and unobserving.
          if (u.p <= 0.02) item.soundPlayed = false;
        } else if (item.kind === 'dissolve') {
          if (item.needsRedraw || Math.abs(u.p - item.lastP) > 0.002) {
            const hadPrev = item.lastP >= 0;
            this.drawDissolve(item, u.p);
            if (hadPrev && Math.abs(u.p - item.lastP) > 0.002 && window.soundEngine) {
              window.soundEngine.playDissolveCrackle(u.p);
            }
            item.lastP = u.p;
            item.needsRedraw = false;
          }
        } else if (item.kind === 'story') {
          if (Math.abs(u.p - item.lastP) > 0.0002 || item.lastP < 0) {
            const emitStorySound = item.lastP >= 0;
            item.el.style.setProperty('--p', u.p.toFixed(4));
            this.renderStory(item, u.p, emitStorySound);
            item.lastP = u.p;
          }
        } else if (item.kind === 'h2-parallax') {
          if (Math.abs(u.offset - item.lastOffset) > 0.15) {
            item.el.style.setProperty('--h2-py', `${u.offset.toFixed(2)}px`);
            item.lastOffset = u.offset;
          }
        }
      }
    }

    // M1 + M2: Hero vertical wave field (or parallax bed update when hero offscreen)
    if (this.waveVisible) {
      this.renderHeroWavesFrame(dt);
    } else if (scrollChanged && window.soundEngine) {
      window.soundEngine.updateAmbientBed({
        visible: this.heroBedVisible,
        energy: 0,
        noiseVal: 0,
        speedBoost: 0,
        awayProgress: this.heroAwayProgress,
        pan: this.heroBedPan
      });
    }

    // M7: Kinetic typography marquee
    if (this.kineticVisible && this.kineticTrack && this.kineticItemW > 0) {
      const sy = scrollY;
      const scrollDelta = sy - this.kineticPrevScrollY;
      this.kineticPrevScrollY = sy;
      this.kineticScrollVel += (scrollDelta - this.kineticScrollVel) * 0.22;
      this.kineticScrollVel *= 0.90;

      const step = -0.6 - this.kineticScrollVel * 0.48;
      this.kineticOffset = (((this.kineticOffset + step) % this.kineticItemW) + this.kineticItemW) % this.kineticItemW - this.kineticItemW;
      const skew = Math.max(-8, Math.min(8, -this.kineticScrollVel * 0.24));
      this.kineticTrack.style.transform = `translate3d(${this.kineticOffset.toFixed(2)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
      if (window.soundEngine) {
        window.soundEngine.updateKineticWhoosh(true, this.kineticScrollVel);
      }
      this.kineticWasVisible = true;
    } else if (this.kineticWasVisible) {
      this.kineticWasVisible = false;
      if (window.soundEngine) {
        window.soundEngine.updateKineticWhoosh(false, 0);
      }
    }

    // M9: Magnetic springs
    if (this.activeMagnets.size > 0) {
      this.activeMagnets.forEach((m) => {
        m.curX += (m.targetX - m.curX) * 0.22;
        m.curY += (m.targetY - m.curY) * 0.22;
        if (!m.hovered && Math.abs(m.curX) < 0.04 && Math.abs(m.curY) < 0.04) {
          m.curX = 0;
          m.curY = 0;
          m.el.style.setProperty('--mag-x', '0px');
          m.el.style.setProperty('--mag-y', '0px');
          m.inner.style.setProperty('--mag-inner-x', '0px');
          m.inner.style.setProperty('--mag-inner-y', '0px');
          this.activeMagnets.delete(m);
        } else {
          m.el.style.setProperty('--mag-x', `${m.curX.toFixed(2)}px`);
          m.el.style.setProperty('--mag-y', `${m.curY.toFixed(2)}px`);
          m.inner.style.setProperty('--mag-inner-x', `${(m.curX * 0.4).toFixed(2)}px`);
          m.inner.style.setProperty('--mag-inner-y', `${(m.curY * 0.4).toFixed(2)}px`);
        }
      });
    }

    // M10a: Hamburger <-> X morph
    if (this.menuMorphActive) {
      const dir = this.menuMorphTarget > this.menuMorphT ? 1 : -1;
      this.menuMorphT += dir * (dt / 0.22);
      if ((dir > 0 && this.menuMorphT >= this.menuMorphTarget) || (dir < 0 && this.menuMorphT <= this.menuMorphTarget)) {
        this.menuMorphT = this.menuMorphTarget;
        this.menuMorphActive = false;
      }
      this.applyMenuMorph(this.menuMorphT);
    }

    // M12: Stepped pixel masks on project visuals
    if (this.activeMaskReveals.size > 0) {
      this.activeMaskReveals.forEach((item) => {
        item.progress = Math.min(1, item.progress + dt / 0.82);
        this.drawMaskCanvas(item, item.progress);
        if (item.progress >= 1) {
          item.done = true;
          this.activeMaskReveals.delete(item);
          if (item.canvas && item.canvas.isConnected) item.canvas.remove();
        }
      });
    }

    this.lastFrameCostMs = performance.now() - t0;
    if (this.lastFrameCostMs > this.maxFrameCostMs) {
      this.maxFrameCostMs = this.lastFrameCostMs;
    }

    if (this.hasActiveWork()) {
      this.rafId = requestAnimationFrame(this._frameBound);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.siteEffectsInstance = new SiteEffects();
});
