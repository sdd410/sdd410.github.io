/**
 * SYNTHESIZED WEB AUDIO ENGINE (Zero external assets)
 * Background: a generative A-minor music-box tune (Am-F-C-G, 84 BPM).
 * Master chain: Voices -> Master Gain (-8 dB) -> DynamicsCompressorNode -> Destination.
 * Tuned to A minor pentatonic. Muted by default (sdd_sound_muted !== 'false').
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.isMuted = localStorage.getItem('sdd_sound_muted') !== 'false';
    this.initialized = false;

    // Was 0.1 (-20 dB): measured bed RMS -32 dBFS, inaudible on laptop speakers.
    this.MASTER_TARGET_GAIN = 0.4; // ~ -8 dB; the compressor keeps peaks in check
    this.FADE_IN_SEC = 1.2;
    this.FADE_OUT_SEC = 0.4;
    this.MAX_VOICES = 12;

    this.masterGain = null;
    this.compressor = null;

    // A minor pentatonic frequencies across 4 octaves
    this.PENTATONIC = [
      110.00, 130.81, 146.83, 164.81, 196.00,
      220.00, 261.63, 293.66, 329.63, 392.00,
      440.00, 523.25, 587.33, 659.25, 783.99,
      880.00, 1046.50
    ];

    // Active source tracking & rate limiting
    this._activeSources = new Set();
    this._continuousSources = new Set();
    this._lastTriggerTimes = new Map();
    this._scheduledTimers = new Set();
    this._headingChatterActive = false;
    this._muteSuspendTimer = null;
    this._unmuting = false;
    this._maxVoicesSeen = 0;

    // Shared noise buffers & bitcrush curves
    this.noiseBuffer = null;
    this.crushedNoiseBuffer = null;
    this.bitcrushCurves = new Map();

    // Long-lived continuous nodes (no per-frame node creation)
    this.bed = null;
    this.whoosh = null;
    this.rumble = null;
    this.magHum = null;

    this._heroVisible = true;
    this.reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.reducedMotion = Boolean(this.reducedMotionQuery && this.reducedMotionQuery.matches);

    this._debugWrapped = false;
    this._debugStats = {
      createdOsc: 0,
      stoppedOsc: 0,
      disconnectedOsc: 0,
      createdBuf: 0,
      stoppedBuf: 0,
      disconnectedBuf: 0,
      maxVoicesSeen: 0
    };

    this._bindEnvironment();
    this._armGestureUnlock();
  }

  _bindEnvironment() {
    if (this.reducedMotionQuery && this.reducedMotionQuery.addEventListener) {
      this.reducedMotionQuery.addEventListener('change', (e) => {
        this.reducedMotion = e.matches;
        this._syncReducedMotionState();
      });
    }

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this._clearScheduledTimers();
        if (this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (!this.isMuted && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    });
  }

  /* A saved "Sound on" (sdd_sound_muted === 'false') cannot start audio by
     itself: browsers only allow an AudioContext to run after a user gesture.
     So on load, wait for the first pointer/key/touch anywhere, then start the
     context and fade the master in. Before this, the button read "Sound on"
     while no context existed, so nothing was audible. */
  _armGestureUnlock() {
    if (this.isMuted) return;
    // Scrolling and the wheel do not count as a gesture in any browser, so
    // until a click/tap/key the UI says "Click for sound" (see app.js).
    this.awaitingGesture = true;
    const events = ['pointerdown', 'keydown', 'touchend'];
    const unlock = () => {
      events.forEach((t) => window.removeEventListener(t, unlock, true));
      this.awaitingGesture = false;
      if (!this.isMuted) {
        this._unlockedAt = performance.now();
        this.setMuted(false);
      }
      if (typeof window.updateSoundUI === 'function') window.updateSoundUI();
    };
    events.forEach((t) => window.addEventListener(t, unlock, { capture: true, passive: true }));
  }

  enableDebug() {
    if (typeof window !== 'undefined') {
      if (!window.__soundDebug || typeof window.__soundDebug !== 'object') {
        window.__soundDebug = { enabled: true };
      } else {
        window.__soundDebug.enabled = true;
      }
      window.__soundDebug.stats = this._debugStats;
    }
    this._installDebugWrapper();
    return this.getDebugStats();
  }

  _isDebugEnabled() {
    return typeof window !== 'undefined' && Boolean(window.__soundDebug);
  }

  _installDebugWrapper() {
    if (!this.ctx || this._debugWrapped || !this._isDebugEnabled()) return;
    this._debugWrapped = true;

    const stats = this._debugStats;
    if (typeof window.__soundDebug === 'object') {
      window.__soundDebug.stats = stats;
    }

    const origCreateOsc = this.ctx.createOscillator.bind(this.ctx);
    const origCreateBuf = this.ctx.createBufferSource.bind(this.ctx);

    const wrapNode = (node, kind) => {
      if (kind === 'osc') stats.createdOsc++;
      else stats.createdBuf++;

      const origStop = node.stop.bind(node);
      const origDisconnect = node.disconnect.bind(node);
      let stopped = false;
      let disconnected = false;

      node.stop = (...args) => {
        if (!stopped) {
          stopped = true;
          if (kind === 'osc') stats.stoppedOsc++;
          else stats.stoppedBuf++;
        }
        return origStop(...args);
      };

      node.disconnect = (...args) => {
        if (!disconnected) {
          disconnected = true;
          if (kind === 'osc') stats.disconnectedOsc++;
          else stats.disconnectedBuf++;
        }
        return origDisconnect(...args);
      };
      return node;
    };

    this.ctx.createOscillator = () => wrapNode(origCreateOsc(), 'osc');
    this.ctx.createBufferSource = () => wrapNode(origCreateBuf(), 'buf');
  }

  getActiveVoiceCount() {
    return this._activeSources.size;
  }

  getDebugStats() {
    const activeTotal = this._activeSources.size;
    const activeContinuous = this._continuousSources.size;
    const activeOneShot = Math.max(0, activeTotal - activeContinuous);
    return {
      ...this._debugStats,
      activeTotal,
      activeContinuous,
      activeOneShot,
      maxVoicesSeen: Math.max(this._maxVoicesSeen, this._debugStats.maxVoicesSeen)
    };
  }

  init() {
    if (this.initialized) {
      if (this._isDebugEnabled()) this._installDebugWrapper();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.initialized = true;

      if (this._isDebugEnabled()) {
        this._installDebugWrapper();
      }

      // One master chain: masterGain -> compressor -> destination
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-18, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this._buildNoiseBuffers();
      this._initContinuousNodes();
      this._syncReducedMotionState();
    } catch (e) {
      console.warn('Web Audio not supported');
    }
  }

  _buildNoiseBuffers() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate || 44100;

    // 2s pink-filtered noise buffer (Paul Kellet approximation)
    const len = Math.floor(sr * 2);
    const pinkBuf = this.ctx.createBuffer(1, len, sr);
    const pinkData = pinkBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      pinkData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    this.noiseBuffer = pinkBuf;

    // 1.5s sample-and-hold stepped noise buffer for bitcrushed crackles
    const shLen = Math.floor(sr * 1.5);
    const shBuf = this.ctx.createBuffer(1, shLen, sr);
    const shData = shBuf.getChannelData(0);
    const holdSamples = Math.max(4, Math.round(sr / 3600));
    let held = 0;
    for (let i = 0; i < shLen; i++) {
      if (i % holdSamples === 0) {
        held = Math.random() * 2 - 1;
      }
      shData[i] = held;
    }
    this.crushedNoiseBuffer = shBuf;
  }

  _getBitcrushCurve(levels = 16) {
    if (this.bitcrushCurves.has(levels)) {
      return this.bitcrushCurves.get(levels);
    }
    const n = 256;
    const curve = new Float32Array(n);
    const step = 2 / Math.max(2, levels);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.round(x / step) * step;
    }
    this.bitcrushCurves.set(levels, curve);
    return curve;
  }

  _registerContinuous(node) {
    this._continuousSources.add(node);
    this._activeSources.add(node);
    this._recordMaxVoices();
  }

  _recordMaxVoices() {
    const count = this._activeSources.size;
    if (count > this._maxVoicesSeen) {
      this._maxVoicesSeen = count;
    }
    if (count > this._debugStats.maxVoicesSeen) {
      this._debugStats.maxVoicesSeen = count;
    }
  }

  _initContinuousNodes() {
    if (!this.ctx || !this.masterGain || this.bed) return;
    const now = this.ctx.currentTime;

    // 1. Ambient bed: a generative tune (see _tuneTick) + a breath of pink
    //    noise, through the wave-coupled lowpass, hero ducking and panner.
    //    (Was a static A3+E4 drone; the user asked for "some tune".)
    const tuneBus = this.ctx.createGain();
    tuneBus.gain.setValueAtTime(1.5, now);

    const bedNoise = this.ctx.createBufferSource();
    bedNoise.buffer = this.noiseBuffer;
    bedNoise.loop = true;

    const bedNoiseGain = this.ctx.createGain();
    bedNoiseGain.gain.setValueAtTime(0.02, now);

    const bedFilter = this.ctx.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.setValueAtTime(2200, now);
    bedFilter.Q.setValueAtTime(0.7, now);

    const bedLfo = this.ctx.createOscillator();
    bedLfo.type = 'sine';
    bedLfo.frequency.setValueAtTime(0.11, now);

    const bedLfoGain = this.ctx.createGain();
    bedLfoGain.gain.setValueAtTime(this.reducedMotion ? 0 : 300, now);

    const bedDuckGain = this.ctx.createGain();
    bedDuckGain.gain.setValueAtTime(this._heroVisible ? 1.0 : 0.501, now);

    const bedPanner = this.ctx.createStereoPanner();
    bedPanner.pan.setValueAtTime(0, now);

    tuneBus.connect(bedFilter);
    bedNoise.connect(bedNoiseGain);
    bedNoiseGain.connect(bedFilter);

    bedLfo.connect(bedLfoGain);
    bedLfoGain.connect(bedFilter.frequency);

    bedFilter.connect(bedDuckGain);
    bedDuckGain.connect(bedPanner);
    bedPanner.connect(this.masterGain);

    bedNoise.start(now);
    bedLfo.start(now);

    this._registerContinuous(bedNoise);
    this._registerContinuous(bedLfo);

    this.tune = { bus: tuneBus, step: 0, cycle: 0, nextTime: 0 };
    this._tuneTimer = setInterval(() => this._tuneTick(), 25);

    this.bed = {
      tuneBus,
      noise: bedNoise,
      lfo: bedLfo,
      lfoGain: bedLfoGain,
      filter: bedFilter,
      duckGain: bedDuckGain,
      panner: bedPanner
    };

    // 2. Kinetic strip band-passed noise "whoosh" (continuous automation)
    const whooshSrc = this.ctx.createBufferSource();
    whooshSrc.buffer = this.noiseBuffer;
    whooshSrc.loop = true;

    const whooshFilter = this.ctx.createBiquadFilter();
    whooshFilter.type = 'bandpass';
    whooshFilter.frequency.setValueAtTime(560, now);
    whooshFilter.Q.setValueAtTime(2.1, now);

    const whooshGain = this.ctx.createGain();
    whooshGain.gain.value = 0;
    whooshGain.gain.setValueAtTime(0, now);

    whooshSrc.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(this.masterGain);
    whooshSrc.start(now);
    this._registerContinuous(whooshSrc);

    this.whoosh = { src: whooshSrc, filter: whooshFilter, gain: whooshGain };

    // 3. Smooth scroll low rumble (kept quietly under whoosh)
    const rumbleOsc = this.ctx.createOscillator();
    rumbleOsc.type = 'triangle';
    rumbleOsc.frequency.setValueAtTime(55.0, now); // A1

    const rumbleFilter = this.ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(110, now);
    rumbleFilter.Q.setValueAtTime(0.8, now);

    const rumbleGain = this.ctx.createGain();
    rumbleGain.gain.value = 0;
    rumbleGain.gain.setValueAtTime(0, now);

    rumbleOsc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumbleOsc.start(now);
    this._registerContinuous(rumbleOsc);

    this.rumble = { osc: rumbleOsc, filter: rumbleFilter, gain: rumbleGain };

    // 4. Magnetic cursor soft sine hum (long-lived oscillator, reused)
    const magOsc = this.ctx.createOscillator();
    magOsc.type = 'sine';
    magOsc.frequency.setValueAtTime(220.0, now); // A3

    const magGain = this.ctx.createGain();
    magGain.gain.value = 0;
    magGain.gain.setValueAtTime(0, now);

    magOsc.connect(magGain);
    magGain.connect(this.masterGain);
    magOsc.start(now);
    this._registerContinuous(magOsc);

    this.magHum = { osc: magOsc, gain: magGain };
  }

  _syncReducedMotionState() {
    if (!this.ctx || !this.bed) return;
    const now = this.ctx.currentTime;
    if (this.reducedMotion) {
      this.bed.lfoGain.gain.setTargetAtTime(0, now, 0.08);
      this.bed.filter.frequency.setTargetAtTime(2200, now, 0.12);
      this.bed.panner.pan.setTargetAtTime(0, now, 0.12);
      if (this.whoosh) this.whoosh.gain.gain.setTargetAtTime(0, now, 0.05);
      if (this.rumble) this.rumble.gain.gain.setTargetAtTime(0, now, 0.05);
      if (this.magHum) this.magHum.gain.gain.setTargetAtTime(0, now, 0.05);
    } else {
      this.bed.lfoGain.gain.setTargetAtTime(300, now, 0.12);
    }
  }

  _clearScheduledTimers() {
    this._scheduledTimers.forEach((id) => clearTimeout(id));
    this._scheduledTimers.clear();
    this._headingChatterActive = false;
  }

  _scheduleTimer(fn, delayMs) {
    const id = setTimeout(() => {
      this._scheduledTimers.delete(id);
      fn();
    }, delayMs);
    this._scheduledTimers.add(id);
    return id;
  }

  /* ----------------------------------------------------------------------
     Background tune: a gentle music-box loop in A minor at 84 BPM.
     Am - F - C - G, two bars each (64 eighth-note steps), soft sine pads,
     a triangle bass on beats 1 and 3, and a plucked melody. Odd cycles
     drop a few melody notes so it never feels like a hard loop. Scheduled
     with a 25 ms look-ahead timer; it only runs while sound is on, the
     context is running and the tab is visible.
     ---------------------------------------------------------------------- */
  _tuneTick() {
    const ctx = this.ctx;
    const tune = this.tune;
    if (!ctx || !tune) return;
    if (this.isMuted || ctx.state !== 'running' || document.hidden) {
      tune.nextTime = 0;
      return;
    }
    const stepDur = 60 / 84 / 2; // eighth note
    if (tune.nextTime < ctx.currentTime) tune.nextTime = ctx.currentTime + 0.08;
    while (tune.nextTime < ctx.currentTime + 0.25) {
      this._tuneStep(tune.step, tune.nextTime, stepDur);
      tune.step = (tune.step + 1) % 64;
      if (tune.step === 0) tune.cycle++;
      tune.nextTime += stepDur;
    }
  }

  _tuneStep(step, t, sd) {
    const CHORDS = [
      { pad: [220.00, 261.63, 329.63], bass: 110.00 }, // Am
      { pad: [174.61, 220.00, 261.63], bass: 87.31 },  // F
      { pad: [196.00, 261.63, 329.63], bass: 130.81 }, // C/G
      { pad: [196.00, 246.94, 293.66], bass: 98.00 }   // G
    ];
    const MELODY = [
      [659.25, 0, 523.25, 0, 440.00, 0, 0, 0, 493.88, 0, 523.25, 0, 659.25, 0, 0, 0],
      [880.00, 0, 698.46, 0, 523.25, 0, 0, 0, 659.25, 0, 698.46, 0, 880.00, 0, 783.99, 0],
      [783.99, 0, 659.25, 0, 523.25, 0, 0, 0, 587.33, 0, 659.25, 0, 783.99, 0, 0, 0],
      [493.88, 0, 587.33, 0, 783.99, 0, 0, 0, 587.33, 0, 493.88, 0, 392.00, 0, 0, 0]
    ];
    const chordIdx = Math.floor(step / 16);
    const pos = step % 16;
    const chord = CHORDS[chordIdx];
    if (pos === 0) {
      chord.pad.forEach((f) => this._tuneVoice(f, 'sine', t, sd * 16, 0.05, 0.9, 1.4));
    }
    if (pos === 0 || pos === 8) {
      this._tuneVoice(chord.bass, 'triangle', t, sd * 6, 0.09, 0.02, 0.7);
    }
    const note = MELODY[chordIdx][pos];
    if (note) {
      if (this.tune.cycle % 2 === 1 && Math.random() < 0.22) return;
      this._tunePluck(note, t);
    }
  }

  _tuneVoice(freq, type, t, dur, peak, attack, release) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, dur));
    g.gain.linearRampToValueAtTime(0, t + Math.max(attack, dur) + release);
    osc.connect(g);
    g.connect(this.tune.bus);
    osc.onended = () => { osc.disconnect(); g.disconnect(); };
    osc.start(t);
    osc.stop(t + Math.max(attack, dur) + release + 0.05);
  }

  _tunePluck(freq, t) {
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    g.connect(this.tune.bus);
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq, t);
    const shine = ctx.createOscillator();
    shine.type = 'sine';
    shine.frequency.setValueAtTime(freq * 2, t);
    const shineGain = ctx.createGain();
    shineGain.gain.setValueAtTime(0.3, t);
    body.connect(g);
    shine.connect(shineGain);
    shineGain.connect(g);
    body.onended = () => { body.disconnect(); shine.disconnect(); shineGain.disconnect(); g.disconnect(); };
    body.start(t);
    shine.start(t);
    body.stop(t + 1.15);
    shine.stop(t + 1.15);
  }

  setMuted(muted) {
    const nextMuted = Boolean(muted);
    this.isMuted = nextMuted;
    localStorage.setItem('sdd_sound_muted', String(this.isMuted));

    if (this._muteSuspendTimer !== null) {
      clearTimeout(this._muteSuspendTimer);
      this._muteSuspendTimer = null;
    }

    if (!this.isMuted) {
      this._unmuting = true;
      // iPhone: Web Audio is silenced by the ring/silent switch unless the
      // page's audio session is "playback" (Safari 16.4+). Only set once the
      // visitor has chosen sound on, like a video they pressed play on.
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (e) { /* older browsers: no audioSession API */ }
      this.init();
      if (this.ctx && this.masterGain) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        const now = this.ctx.currentTime;
        const cur = Math.min(this.MASTER_TARGET_GAIN, Math.max(0, this.masterGain.gain.value));
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(cur, now);
        this.masterGain.gain.linearRampToValueAtTime(this.MASTER_TARGET_GAIN, now + this.FADE_IN_SEC);
      }
      this._scheduleTimer(() => {
        this._unmuting = false;
      }, 150);
    } else {
      this._unmuting = false;
      this._clearScheduledTimers();
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        const cur = this.masterGain.gain.value;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(cur, now);
        this.masterGain.gain.linearRampToValueAtTime(0, now + this.FADE_OUT_SEC);

        if (this.whoosh) this.whoosh.gain.gain.setTargetAtTime(0, now, 0.04);
        if (this.rumble) this.rumble.gain.gain.setTargetAtTime(0, now, 0.04);
        if (this.magHum) this.magHum.gain.gain.setTargetAtTime(0, now, 0.04);

        this._muteSuspendTimer = setTimeout(() => {
          this._muteSuspendTimer = null;
          if (this.isMuted && this.ctx && this.ctx.state === 'running') {
            this.ctx.suspend().catch(() => {});
          }
        }, 440);
      }
    }

    return this.isMuted;
  }

  toggleMute() {
    return this.setMuted(!this.isMuted);
  }

  _canPlay(rateKey = null, minIntervalMs = 0, allowInReducedMotion = false) {
    if (this.isMuted || !this.ctx || document.hidden) return false;
    if (!allowInReducedMotion && this.reducedMotion) return false;
    if (this.ctx.state !== 'running' && !this._unmuting) return false;
    if (this._activeSources.size >= this.MAX_VOICES) return false;

    if (rateKey && minIntervalMs > 0) {
      const nowMs = performance.now();
      const last = this._lastTriggerTimes.get(rateKey) || 0;
      if (nowMs - last < minIntervalMs) return false;
      this._lastTriggerTimes.set(rateKey, nowMs);
    }
    return true;
  }

  _canUpdateContinuous() {
    return !this.isMuted && this.ctx && !document.hidden && (this.ctx.state === 'running' || this._unmuting);
  }

  /* ========================================================================
     CORE SYNTH HELPERS: playNote & playNoise (with ADSR, filter, bitcrush)
     ======================================================================== */
  playNote(freq, opts = {}) {
    const {
      type = 'sine',
      attack = 0.008,
      decay = 0.08,
      sustain = 0.25,
      release = 0.12,
      duration = 0.22,
      volume = 0.25,
      endFreq = null,
      filterType = 'lowpass',
      filterFreq = 2600,
      filterFreqEnd = null,
      filterQ = 1.0,
      pan = 0,
      bitcrush = 0,
      rateKey = null,
      minInterval = 0,
      allowInReducedMotion = false
    } = opts;

    if (!this._canPlay(rateKey, minInterval, allowInReducedMotion)) return false;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const created = [osc, env];

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== null && endFreq > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + Math.max(0.02, duration));
      }

      let head = osc;

      if (bitcrush > 0) {
        const shaper = this.ctx.createWaveShaper();
        shaper.curve = this._getBitcrushCurve(bitcrush);
        head.connect(shaper);
        head = shaper;
        created.push(shaper);
      }

      if (filterType && filterFreq > 0) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, now);
        if (filterFreqEnd !== null && filterFreqEnd > 0) {
          filter.frequency.exponentialRampToValueAtTime(filterFreqEnd, now + Math.max(0.02, duration));
        }
        filter.Q.setValueAtTime(filterQ, now);
        head.connect(filter);
        head = filter;
        created.push(filter);
      }

      head.connect(env);

      if (pan !== 0 && this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
        env.connect(panner);
        panner.connect(this.masterGain);
        created.push(panner);
      } else {
        env.connect(this.masterGain);
      }

      // ADSR envelope
      const total = Math.max(0.025, duration);
      const a = Math.min(attack, total * 0.35);
      const d = Math.min(decay, total * 0.45);
      const r = Math.min(release, total * 0.6);
      const holdEnd = Math.max(now + a + d, now + total - r);
      const stopAt = holdEnd + r;
      const peak = Math.max(0.001, volume);
      const sustLevel = Math.max(0.0005, peak * sustain);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + a);
      env.gain.linearRampToValueAtTime(sustLevel, now + a + d);
      env.gain.setValueAtTime(sustLevel, holdEnd);
      env.gain.linearRampToValueAtTime(0.0001, stopAt);

      this._activeSources.add(osc);
      this._recordMaxVoices();

      osc.onended = () => {
        this._activeSources.delete(osc);
        for (let i = 0; i < created.length; i++) {
          try { created[i].disconnect(); } catch (_) {}
        }
      };

      osc.start(now);
      osc.stop(stopAt + 0.005);
      return true;
    } catch (_) {
      return false;
    }
  }

  playNoise(opts = {}) {
    const {
      duration = 0.08,
      attack = 0.003,
      decay = 0.03,
      sustain = 0.2,
      release = 0.04,
      volume = 0.16,
      filterType = 'bandpass',
      filterFreq = 1800,
      filterFreqEnd = null,
      filterQ = 1.6,
      bitcrush = 0,
      sampleHold = false,
      pan = 0,
      rateKey = null,
      minInterval = 0,
      allowInReducedMotion = false
    } = opts;

    if (!this._canPlay(rateKey, minInterval, allowInReducedMotion)) return false;
    const buf = sampleHold ? this.crushedNoiseBuffer : this.noiseBuffer;
    if (!buf) return false;

    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const env = this.ctx.createGain();
      const created = [src, env];
      let head = src;

      if (bitcrush > 0) {
        const shaper = this.ctx.createWaveShaper();
        shaper.curve = this._getBitcrushCurve(bitcrush);
        head.connect(shaper);
        head = shaper;
        created.push(shaper);
      }

      if (filterType && filterFreq > 0) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, now);
        if (filterFreqEnd !== null && filterFreqEnd > 0) {
          filter.frequency.exponentialRampToValueAtTime(filterFreqEnd, now + Math.max(0.02, duration));
        }
        filter.Q.setValueAtTime(filterQ, now);
        head.connect(filter);
        head = filter;
        created.push(filter);
      }

      head.connect(env);

      if (pan !== 0 && this.ctx.createStereoPanner) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
        env.connect(panner);
        panner.connect(this.masterGain);
        created.push(panner);
      } else {
        env.connect(this.masterGain);
      }

      const total = Math.max(0.02, duration);
      const a = Math.min(attack, total * 0.3);
      const d = Math.min(decay, total * 0.4);
      const r = Math.min(release, total * 0.6);
      const holdEnd = Math.max(now + a + d, now + total - r);
      const stopAt = holdEnd + r;
      const peak = Math.max(0.001, volume);
      const sustLevel = Math.max(0.0005, peak * sustain);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(peak, now + a);
      env.gain.linearRampToValueAtTime(sustLevel, now + a + d);
      env.gain.setValueAtTime(sustLevel, holdEnd);
      env.gain.linearRampToValueAtTime(0.0001, stopAt);

      this._activeSources.add(src);
      this._recordMaxVoices();

      src.onended = () => {
        this._activeSources.delete(src);
        for (let i = 0; i < created.length; i++) {
          try { created[i].disconnect(); } catch (_) {}
        }
      };

      const offset = Math.random() * Math.max(0.01, buf.duration - 0.1);
      src.start(now, offset);
      src.stop(stopAt + 0.005);
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ========================================================================
     CONTINUOUS AUTOMATION: BED (M1/M2/M11), KINETIC WHOOSH (M7), RUMBLE (M8), HUM (M9)
     ======================================================================== */
  setHeroVisible(visible) {
    this._heroVisible = Boolean(visible);
    if (!this.ctx || !this.bed) return;
    const now = this.ctx.currentTime;
    this.bed.duckGain.gain.setTargetAtTime(this._heroVisible ? 1.0 : 0.501, now, 0.2);
  }

  updateAmbientBed({ visible = true, energy = 0, noiseVal = 0, speedBoost = 0, awayProgress = 0, pan = 0 } = {}) {
    this._heroVisible = Boolean(visible);
    if (!this._canUpdateContinuous() || !this.bed) return;

    const now = this.ctx.currentTime;
    // Duck -6 dB when hero is offscreen
    this.bed.duckGain.gain.setTargetAtTime(this._heroVisible ? 1.0 : 0.501, now, 0.18);

    if (this.reducedMotion) {
      this.bed.lfoGain.gain.setTargetAtTime(0, now, 0.08);
      this.bed.filter.frequency.setTargetAtTime(2200, now, 0.12);
      this.bed.panner.pan.setTargetAtTime(0, now, 0.12);
      return;
    }

    this.bed.lfoGain.gain.setTargetAtTime(300, now, 0.12);
    const waveMod = (noiseVal * 0.5 + 0.5) * 240;
    const speedOpen = Math.min(1.8, speedBoost) * 190;
    const energyOpen = Math.min(1, energy) * 150;
    const parallaxDrop = Math.max(0, Math.min(1, awayProgress)) * 210;
    const cutoff = Math.max(1200, Math.min(4200, 1900 + waveMod + speedOpen + energyOpen - parallaxDrop));

    this.bed.filter.frequency.setTargetAtTime(cutoff, now, 0.12);
    const clampedPan = Math.max(-0.3, Math.min(0.3, pan));
    this.bed.panner.pan.setTargetAtTime(clampedPan, now, 0.15);
  }

  updateKineticWhoosh(visible, velocity = 0) {
    if (!this._canUpdateContinuous() || !this.whoosh || this.reducedMotion) return;
    const now = this.ctx.currentTime;
    const absV = Math.abs(velocity);
    if (!visible || absV < 0.35) {
      this.whoosh.gain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const norm = Math.min(1, absV / 42);
    const targetGain = norm * 0.16;
    const freq = velocity >= 0
      ? 560 + norm * 880   // scrolling down: rises 560 -> 1440 Hz
      : 560 - norm * 280;  // scrolling up: drops 560 -> 280 Hz

    this.whoosh.gain.gain.setTargetAtTime(targetGain, now, 0.05);
    this.whoosh.filter.frequency.setTargetAtTime(Math.max(180, freq), now, 0.06);
  }

  updateScrollRumble(remainingDistPx = 0) {
    if (!this._canUpdateContinuous() || !this.rumble || this.reducedMotion) return;
    const now = this.ctx.currentTime;
    const absD = Math.abs(remainingDistPx);
    if (absD < 2) {
      this.rumble.gain.gain.setTargetAtTime(0, now, 0.07);
      return;
    }

    const norm = Math.min(1, absD / 650);
    // Kept quietly under the kinetic whoosh
    this.rumble.gain.gain.setTargetAtTime(norm * 0.045, now, 0.06);
    this.rumble.osc.frequency.setTargetAtTime(55 + norm * 18, now, 0.08);
  }

  updateMagneticHum(active, proximity01 = 0) {
    if (!this._canUpdateContinuous() || !this.magHum || this.reducedMotion) return;
    const now = this.ctx.currentTime;
    if (!active) {
      this.magHum.gain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    const prox = Math.max(0, Math.min(1, proximity01));
    const freq = 220 + prox * 220; // A3 -> A4 as pointer nears centre
    this.magHum.osc.frequency.setTargetAtTime(freq, now, 0.04);
    this.magHum.gain.gain.setTargetAtTime(0.032, now, 0.05);
  }

  /* ========================================================================
     EVENT CUES FOR MOTION SUITE (M2-M12) + EXISTING EFFECTS
     ======================================================================== */
  // M2: Water-drop bloop on wave click/tap ripple (min 80ms)
  playRippleBloop() {
    this.playNote(880.0, {
      type: 'sine',
      endFreq: 293.66, // A5 -> D4 (~900 -> 300 Hz)
      duration: 0.18,
      attack: 0.006,
      decay: 0.08,
      sustain: 0.25,
      release: 0.09,
      volume: 0.22,
      filterType: null,
      rateKey: 'ripple',
      minInterval: 80
    });
  }

  // M3: Rising filtered-noise zip for SVG draws (once per draw)
  playSvgDrawZip(durationSec = 0.6) {
    const dur = Math.max(0.25, Math.min(1.0, durationSec));
    this.playNoise({
      duration: dur,
      attack: 0.02,
      decay: dur * 0.35,
      sustain: 0.35,
      release: dur * 0.3,
      volume: 0.12,
      filterType: 'bandpass',
      filterFreq: 420,
      filterFreqEnd: 2200,
      filterQ: 3.0,
      rateKey: 'svgDraw',
      minInterval: 140
    });
  }

  // M3 (chapter): Soft rising pentatonic tone as each capsule draws
  playCapsuleTone(sceneIdx = 0) {
    const scale = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00];
    const freq = scale[Math.max(0, Math.min(scale.length - 1, sceneIdx))];
    this.playNote(freq, {
      type: 'triangle',
      duration: 0.24,
      attack: 0.012,
      decay: 0.09,
      sustain: 0.2,
      release: 0.13,
      volume: 0.16,
      filterFreq: 1600,
      rateKey: 'capsuleTone',
      minInterval: 100
    });
  }

  // M4: Very quiet highpassed tick on scroll reveal (min 120ms)
  playScrollRevealTick() {
    this.playNoise({
      duration: 0.026,
      attack: 0.002,
      decay: 0.01,
      sustain: 0.05,
      release: 0.014,
      volume: 0.075,
      filterType: 'highpass',
      filterFreq: 3600,
      filterQ: 1.2,
      rateKey: 'revealTick',
      minInterval: 120
    });
  }

  // M5: Soft granular chatter (~1 click per 3 chars, max 1 heading at a time)
  playSplitChatter(charCount = 12) {
    if (!this._canPlay('splitHeading', 260)) return;
    if (this._headingChatterActive) return;

    this._headingChatterActive = true;
    const clicks = Math.max(1, Math.min(10, Math.round(charCount / 3)));
    const pitches = [659.25, 783.99, 880.00, 1046.50];

    for (let i = 0; i < clicks; i++) {
      this._scheduleTimer(() => {
        if (this.isMuted || this.reducedMotion || document.hidden) return;
        const f = pitches[Math.floor(Math.random() * pitches.length)];
        this.playNote(f, {
          type: 'triangle',
          duration: 0.032,
          attack: 0.002,
          decay: 0.014,
          sustain: 0.05,
          release: 0.016,
          volume: 0.065,
          filterType: 'bandpass',
          filterFreq: 2200 + Math.random() * 900,
          filterQ: 2.0,
          rateKey: 'splitClick',
          minInterval: 40
        });
        if (i === clicks - 1) {
          this._headingChatterActive = false;
        }
      }, i * 54);
    }

    // Fallback release guard
    this._scheduleTimer(() => {
      this._headingChatterActive = false;
    }, clicks * 54 + 60);
  }

  // M6: Ascending pentatonic triangle plucks (max 8 notes per group, min 45ms)
  playStaggerGroup(itemCount = 4) {
    if (!this._canPlay('staggerGroup', 110)) return;
    const count = Math.max(1, Math.min(8, itemCount));
    const notes = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];

    for (let i = 0; i < count; i++) {
      this._scheduleTimer(() => {
        if (this.isMuted || this.reducedMotion || document.hidden) return;
        this.playNote(notes[i], {
          type: 'triangle',
          duration: 0.14,
          attack: 0.004,
          decay: 0.055,
          sustain: 0.12,
          release: 0.08,
          volume: 0.11,
          filterFreq: 2000,
          rateKey: 'staggerNote',
          minInterval: 45
        });
      }, i * 50);
    }
  }

  // M10a: Hamburger <-> X pitch glide
  playMenuMorph(opening = true) {
    this.playNote(opening ? 261.63 : 440.00, {
      type: 'sine',
      endFreq: opening ? 440.00 : 261.63,
      duration: 0.16,
      attack: 0.01,
      decay: 0.06,
      sustain: 0.3,
      release: 0.08,
      volume: 0.14,
      filterFreq: 1800,
      rateKey: 'menuMorph',
      minInterval: 120
    });
  }

  // M10b: Chapter packet morph (square -> circle = 5th up; reverse on scroll back)
  playPacketMorph(toVdc = true) {
    if (!this._canPlay('packetMorph', 220)) return;
    const first = toVdc ? 440.00 : 659.25; // A4 <-> E5
    const second = toVdc ? 659.25 : 440.00;
    this.playNote(first, {
      type: 'sine',
      duration: 0.15,
      attack: 0.008,
      decay: 0.05,
      sustain: 0.25,
      release: 0.08,
      volume: 0.16,
      filterFreq: 2400
    });
    this._scheduleTimer(() => {
      if (this.isMuted || this.reducedMotion || document.hidden) return;
      this.playNote(second, {
        type: 'sine',
        duration: 0.24,
        attack: 0.008,
        decay: 0.08,
        sustain: 0.25,
        release: 0.14,
        volume: 0.18,
        filterFreq: 2600
      });
    }, 85);
  }

  // Existing: Chapter packet split (two notes at once)
  playPacketSplit() {
    if (!this._canPlay('packetSplit', 220)) return;
    this.playNote(293.66, { // D4
      type: 'triangle',
      duration: 0.22,
      attack: 0.008,
      decay: 0.07,
      sustain: 0.2,
      release: 0.12,
      volume: 0.15,
      pan: -0.25
    });
    this.playNote(440.00, { // A4
      type: 'triangle',
      duration: 0.22,
      attack: 0.008,
      decay: 0.07,
      sustain: 0.2,
      release: 0.12,
      volume: 0.15,
      pan: 0.25
    });
  }

  // M12: Image mask reveal bitcrushed noise crackle (~700ms sweep, once per panel)
  playMaskRevealCrackle(durationSec = 0.7) {
    const dur = Math.max(0.45, Math.min(0.9, durationSec));
    this.playNoise({
      duration: dur,
      attack: 0.02,
      decay: dur * 0.3,
      sustain: 0.4,
      release: dur * 0.25,
      volume: 0.13,
      filterType: 'bandpass',
      filterFreq: 420,
      filterFreqEnd: 2600,
      filterQ: 2.2,
      sampleHold: true,
      bitcrush: 10,
      rateKey: 'maskReveal',
      minInterval: 140
    });
  }

  // Existing P1: Hero decode data chatter (plays only if already unmuted & running)
  playDecodeChatter(cellCount = 17) {
    if (this.isMuted || this.reducedMotion || !this.ctx || this.ctx.state !== 'running') return;
    const hits = Math.max(4, Math.min(8, Math.round(cellCount / 2)));
    for (let i = 0; i < hits; i++) {
      this._scheduleTimer(() => {
        if (this.isMuted || this.reducedMotion || !this.ctx || this.ctx.state !== 'running') return;
        this.playNoise({
          duration: 0.03,
          attack: 0.002,
          decay: 0.012,
          sustain: 0.1,
          release: 0.015,
          volume: 0.08,
          filterType: 'bandpass',
          filterFreq: 1200 + i * 220,
          filterQ: 3.5,
          sampleHold: true,
          bitcrush: 8,
          rateKey: 'decodeChatter',
          minInterval: 45
        });
      }, i * 55);
    }
  }

  // Existing P4: Pixel dissolve crackle (density/brightness tracks p, min 60ms)
  playDissolveCrackle(progress01 = 0.5) {
    const p = Math.max(0, Math.min(1, progress01));
    if (p <= 0.02 || p >= 0.98) return;
    // Density & brightness peak around mid-dissolve and climb gently with progress
    const bell = Math.sin(p * Math.PI);
    const freq = 900 + p * 1800;
    const vol = 0.045 + bell * 0.065;
    this.playNoise({
      duration: 0.032 + p * 0.024,
      attack: 0.002,
      decay: 0.015,
      sustain: 0.15,
      release: 0.018,
      volume: vol,
      filterType: 'bandpass',
      filterFreq: freq,
      filterQ: 2.5,
      sampleHold: true,
      bitcrush: 8,
      rateKey: 'dissolve',
      minInterval: 60
    });
  }

  /* ========================================================================
     STANDARD UI & SIMULATOR CUES (routed through master chain, pentatonic)
     ======================================================================== */
  playPop(freq = 440, type = 'sine', duration = 0.08, volume = 0.2) {
    this.playNote(freq, {
      type,
      endFreq: freq * 0.5,
      duration,
      attack: 0.004,
      decay: duration * 0.4,
      sustain: 0.15,
      release: duration * 0.45,
      volume: Math.min(0.32, Math.max(0.06, volume * 3.2)),
      filterFreq: 2800,
      allowInReducedMotion: true
    });
  }

  playClick() {
    this.playNote(523.25, { // C5
      type: 'sine',
      endFreq: 261.63,
      duration: 0.06,
      attack: 0.003,
      decay: 0.025,
      sustain: 0.1,
      release: 0.03,
      volume: 0.18,
      rateKey: 'uiClick',
      minInterval: 45,
      allowInReducedMotion: true
    });
  }

  playHover() {
    this.playNote(329.63, { // E4
      type: 'triangle',
      endFreq: 220.00,
      duration: 0.045,
      attack: 0.003,
      decay: 0.02,
      sustain: 0.1,
      release: 0.02,
      volume: 0.10,
      rateKey: 'uiHover',
      minInterval: 45,
      allowInReducedMotion: true
    });
  }

  playTerminalKey() {
    this.playNote(880.00, { // A5
      type: 'sine',
      endFreq: 440.00,
      duration: 0.03,
      attack: 0.002,
      decay: 0.012,
      sustain: 0.05,
      release: 0.015,
      volume: 0.09,
      rateKey: 'termKey',
      minInterval: 28,
      allowInReducedMotion: true
    });
  }

  playSuccess() {
    if (!this._canPlay('uiSuccess', 90, true)) return;
    const notes = [440.00, 523.25, 659.25]; // A minor pentatonic triad (A4, C5, E5)
    notes.forEach((freq, idx) => {
      this._scheduleTimer(() => {
        if (this.isMuted || document.hidden) return;
        this.playNote(freq, {
          type: 'sine',
          duration: 0.15,
          attack: 0.006,
          decay: 0.05,
          sustain: 0.25,
          release: 0.09,
          volume: 0.16,
          allowInReducedMotion: true
        });
      }, idx * 55);
    });
  }

  playSpike() {
    this.playNote(220.00, { // A3
      type: 'sawtooth',
      endFreq: 110.00,
      duration: 0.18,
      attack: 0.005,
      decay: 0.06,
      sustain: 0.3,
      release: 0.1,
      volume: 0.22,
      filterFreq: 1400,
      rateKey: 'uiSpike',
      minInterval: 90,
      allowInReducedMotion: true
    });
  }
}

window.soundEngine = new SoundEngine();
