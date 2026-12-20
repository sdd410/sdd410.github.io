/* ==========================================================================
   PALETTE SWITCHER — loaded synchronously in <head> on every page so the
   saved palette is applied before first paint (no flash).
   Christmas dark theme is the default; Newsprint, Ice and Signal are the alternates.
   - Sets html[data-palette], <meta name="theme-color"> and the favicon.
   - Any [data-palette-toggle] button cycles to the next palette.
   - Dispatches `palettechange` on window ({ detail: { id, label } }) so
     canvases (hero waves, dissolves, swarm visuals, snow) can recolour.
   - Persists the choice in localStorage under `sdd_palette_v2`.
   ========================================================================== */
(function () {
  'use strict';

  var PALETTES = {
    christmas: { label: 'Christmas', ground: '#0C1814', ink: '#F2EEE6' },
    newsprint: { label: 'Newsprint', ground: '#ECE7DC', ink: '#161514' },
    ice: { label: 'Ice', ground: '#8FD8FF', ink: '#0A1328' },
    signal: { label: 'Signal', ground: '#FF5A1F', ink: '#121110' }
  };
  var ORDER = ['christmas', 'newsprint', 'ice', 'signal'];
  var DEFAULT_ID = 'christmas';
  var STORAGE_KEY = 'sdd_palette_v2';
  var root = document.documentElement;
  var current = DEFAULT_ID;

  function readSaved() {
    try {
      var v = window.localStorage.getItem(STORAGE_KEY);
      return PALETTES[v] ? v : DEFAULT_ID;
    } catch (e) {
      return DEFAULT_ID;
    }
  }

  function nextId(id) {
    return ORDER[(ORDER.indexOf(id) + 1) % ORDER.length];
  }

  function setMeta(p) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', p.ground);
  }

  function setFavicon(p) {
    var link = document.querySelector('link[rel="icon"]');
    if (!link) return; // pages without a favicon keep the browser default
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>" +
      "<rect width='100' height='100' fill='" + p.ink + "'/>" +
      "<text x='50' y='68' text-anchor='middle' font-family='sans-serif' font-weight='800' font-size='56' fill='" + p.ground + "'>S.</text></svg>";
    link.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svg));
  }

  function syncButtons() {
    var p = PALETTES[current];
    var n = PALETTES[nextId(current)];
    var buttons = document.querySelectorAll('[data-palette-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      var text = 'Colours: ' + p.label + '. Switch to ' + n.label;
      b.setAttribute('aria-label', text);
      b.setAttribute('title', text);
      var label = b.querySelector('[data-palette-label]');
      if (label) label.textContent = p.label;
    }
  }

  function apply(id, persist) {
    if (!PALETTES[id]) return false;
    current = id;
    var p = PALETTES[id];
    root.setAttribute('data-palette', id);
    setMeta(p);
    setFavicon(p);
    syncButtons();
    if (persist) {
      try { window.localStorage.setItem(STORAGE_KEY, id); } catch (e) { /* private mode */ }
    }
    try {
      window.dispatchEvent(new CustomEvent('palettechange', { detail: { id: id, label: p.label } }));
    } catch (e) { /* very old browsers */ }
    return true;
  }

  apply(readSaved(), false);

  document.addEventListener('DOMContentLoaded', function () {
    setFavicon(PALETTES[current]); // the <link rel="icon"> may come after this script
    syncButtons();
  });

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-palette-toggle]') : null;
    if (!btn) return;
    apply(nextId(current), true);
    if (window.soundEngine && typeof window.soundEngine.playClick === 'function') {
      window.soundEngine.playClick();
    }
  });

  window.sitePalette = {
    list: function () { return ORDER.slice(); },
    get: function () { return current; },
    label: function (id) { return PALETTES[id] ? PALETTES[id].label : ''; },
    set: function (id) { return apply(String(id || '').toLowerCase(), true); },
    next: function () { apply(nextId(current), true); return current; },
    DEFAULT: DEFAULT_ID
  };
})();
