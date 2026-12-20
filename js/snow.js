/* ==========================================================================
   CHRISTMAS SNOW ENGINE — zero-dependency Canvas 2D depth-layered snow with
   cursor-blowing wind wake, vortex swirl, velocity streaks & click gusts.
   Active only when html[data-palette="christmas"]. Stops and clears cleanly
   when another palette is selected, the tab is hidden, or reduced motion is on.
   ========================================================================== */
(function () {
  'use strict';

  var ACTIVE_PALETTE = 'christmas';
  var MAX_DPR = 1;
  var MAX_DT = 0.05;
  var MAX_GUSTS = 14;
  var SNOW_RGB = '242, 238, 230';
  var GOLD_RGB = '223, 184, 100';
  var crystalSprite = null;
  var goldCrystalSprite = null;

  var reducedQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  var canvas = null;
  var ctx = null;
  var width = 0;
  var height = 0;
  var dpr = 1;
  var flakes = [];
  var gusts = [];
  var puffs = [];
  var rafId = null;
  var lastTime = 0;
  var clock = 0;
  var active = false;
  var reduced = Boolean(reducedQuery.matches);
  var resizeTimer = null;

  var pointer = {
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    active: false,
    hasMoved: false,
    lastMoveAt: 0
  };

  function isChristmasPalette() {
    return document.documentElement.getAttribute('data-palette') === ACTIVE_PALETTE;
  }

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return canvas;
    canvas = document.getElementById('christmas-snow');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'christmas-snow';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
    }
    ctx = canvas.getContext('2d');
    return canvas;
  }

  function makeCrystalSprite(rgb) {
    var off = document.createElement('canvas');
    off.width = 24;
    off.height = 24;
    var octx = off.getContext('2d');
    if (!octx) return null;
    octx.translate(12, 12);
    octx.strokeStyle = 'rgba(' + rgb + ', 0.9)';
    octx.lineWidth = 1.6;
    octx.lineCap = 'round';
    octx.beginPath();
    for (var i = 0; i < 3; i++) {
      var a = (i * Math.PI) / 3;
      var cx = Math.cos(a) * 8;
      var cy = Math.sin(a) * 8;
      octx.moveTo(-cx, -cy);
      octx.lineTo(cx, cy);
    }
    octx.stroke();
    return off;
  }

  function computeFlakeCount(w, h) {
    var area = w * h;
    var scaled = Math.round(area / 9200);
    return Math.max(65, Math.min(140, scaled));
  }

  function createFlake(randomY) {
    var r = Math.random();
    // Weighted toward far/mid layers for airy 3D parallax depth.
    var depth;
    var size;
    var baseVy;
    var alpha;
    var isCrystal = false;
    var isWarmGlint = false;

    if (r < 0.48) {
      depth = 0.16 + Math.random() * 0.24;
      size = 0.9 + Math.random() * 0.9;
      baseVy = 18 + Math.random() * 16;
      alpha = 0.28 + Math.random() * 0.18;
    } else if (r < 0.84) {
      depth = 0.42 + Math.random() * 0.30;
      size = 1.7 + Math.random() * 1.4;
      baseVy = 34 + Math.random() * 28;
      alpha = 0.50 + Math.random() * 0.24;
      isWarmGlint = Math.random() < 0.06;
    } else {
      depth = 0.74 + Math.random() * 0.26;
      size = 3.0 + Math.random() * 2.2;
      baseVy = 60 + Math.random() * 34;
      alpha = 0.70 + Math.random() * 0.24;
      isCrystal = Math.random() < 0.24;
      isWarmGlint = !isCrystal && Math.random() < 0.08;
    }

    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -12 - Math.random() * 30,
      vx: 0,
      vy: baseVy,
      baseVy: baseVy,
      depth: depth,
      size: size,
      alpha: alpha,
      swayAmp: 8 + Math.random() * 18 * depth,
      swayFreq: 0.45 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.9,
      angle: Math.random() * Math.PI * 2,
      isCrystal: isCrystal,
      isWarmGlint: isWarmGlint,
      flutter: 0.82 + Math.random() * 0.36
    };
  }

  function initFlakes() {
    var count = computeFlakeCount(width, height);
    flakes = new Array(count);
    for (var i = 0; i < count; i++) {
      flakes[i] = createFlake(true);
    }
  }

  function layoutCanvas() {
    ensureCanvas();
    var w = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1024);
    var h = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 768);
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    var changedSize = Math.abs(w - width) > 2 || Math.abs(h - height) > 2;
    width = w;
    height = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (flakes.length === 0 || changedSize) {
      var target = computeFlakeCount(w, h);
      if (flakes.length === 0) {
        initFlakes();
      } else {
        for (var i = 0; i < flakes.length; i++) {
          if (flakes[i].x > w) flakes[i].x = Math.random() * w;
          if (flakes[i].y > h) flakes[i].y = Math.random() * h;
        }
        while (flakes.length < target) flakes.push(createFlake(true));
        if (flakes.length > target) flakes.length = target;
      }
    }
  }

  function clearCanvas() {
    if (ctx) {
      ctx.clearRect(0, 0, width, height);
    }
  }

  function spawnGust(x, y, vx, vy) {
    var speed = Math.hypot(vx, vy);
    if (speed < 45) return;
    if (gusts.length >= MAX_GUSTS) gusts.shift();
    var radius = Math.min(230, 115 + speed * 0.085);
    gusts.push({
      x: x,
      y: y,
      vx: vx,
      vy: vy,
      radius: radius,
      life: 0,
      maxLife: 0.42 + Math.min(0.24, speed * 0.00018)
    });
  }

  function spawnPuff(x, y) {
    if (puffs.length >= 6) puffs.shift();
    puffs.push({
      x: x,
      y: y,
      radius: 18,
      maxRadius: 210,
      life: 0,
      maxLife: 0.52
    });
  }

  function recordPointerMove(clientX, clientY) {
    if (!active || reduced) return;
    var now = performance.now();
    if (!pointer.hasMoved || now - pointer.lastMoveAt > 180) {
      pointer.x = clientX;
      pointer.y = clientY;
      pointer.prevX = clientX;
      pointer.prevY = clientY;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.hasMoved = true;
      pointer.active = true;
      pointer.lastMoveAt = now;
      return;
    }

    var dt = Math.max(0.008, Math.min(0.08, (now - pointer.lastMoveAt) / 1000));
    var rawVx = (clientX - pointer.prevX) / dt;
    var rawVy = (clientY - pointer.prevY) / dt;
    // Cap extreme teleport velocities while keeping fast flicks punchy.
    var mag = Math.hypot(rawVx, rawVy);
    if (mag > 2200) {
      var scale = 2200 / mag;
      rawVx *= scale;
      rawVy *= scale;
    }

    pointer.vx = pointer.vx * 0.42 + rawVx * 0.58;
    pointer.vy = pointer.vy * 0.42 + rawVy * 0.58;
    pointer.prevX = pointer.x;
    pointer.prevY = pointer.y;
    pointer.x = clientX;
    pointer.y = clientY;
    pointer.active = true;
    pointer.lastMoveAt = now;

    spawnGust(clientX, clientY, pointer.vx, pointer.vy);
  }

  function stepPhysics(dt) {
    clock += dt;

    // Gentle global winter breeze varying smoothly over time.
    var ambientWind = Math.sin(clock * 0.23) * 14 + Math.cos(clock * 0.09) * 8;

    // Decay pointer velocity smoothly when stopped.
    pointer.vx *= Math.exp(-dt * 8);
    pointer.vy *= Math.exp(-dt * 8);

    // Advance gust wake nodes.
    for (var g = gusts.length - 1; g >= 0; g--) {
      var gn = gusts[g];
      gn.life += dt;
      gn.x += gn.vx * dt * 0.14;
      gn.y += gn.vy * dt * 0.14;
      gn.vx *= Math.exp(-dt * 4.5);
      gn.vy *= Math.exp(-dt * 4.5);
      if (gn.life >= gn.maxLife) {
        gusts.splice(g, 1);
      }
    }

    // Advance click/tap radial puffs.
    for (var p = puffs.length - 1; p >= 0; p--) {
      var pf = puffs[p];
      pf.life += dt;
      pf.radius = 18 + (pf.maxRadius - 18) * (pf.life / pf.maxLife);
      if (pf.life >= pf.maxLife) {
        puffs.splice(p, 1);
      }
    }

    var pointerIdle = performance.now() - pointer.lastMoveAt > 140;

    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      var response = 0.35 + f.depth * 0.95;

      // Target ambient fall & sway drift.
      var targetVx = ambientWind * (0.45 + f.depth * 0.75) +
        Math.sin(clock * f.swayFreq + f.phase) * f.swayAmp;
      var targetVy = f.baseVy;

      // Exponential settle back toward natural falling velocity.
      var settle = 1 - Math.exp(-dt * (2.6 - f.depth * 0.75));
      f.vx += (targetVx - f.vx) * settle;
      f.vy += (targetVy - f.vy) * settle;

      // Directional gust wake + perpendicular swirl vortex curl.
      for (var j = 0; j < gusts.length; j++) {
        var gust = gusts[j];
        var dx = f.x - gust.x;
        var dy = f.y - gust.y;
        var distSq = dx * dx + dy * dy;
        var rad = gust.radius;
        if (distSq > rad * rad || distSq < 0.01) continue;

        var dist = Math.sqrt(distSq);
        var fade = 1 - gust.life / gust.maxLife;
        var falloff = 1 - dist / rad;
        var strength = falloff * falloff * fade * response;

        var gSpeed = Math.hypot(gust.vx, gust.vy);
        if (gSpeed < 1) continue;
        var dirX = gust.vx / gSpeed;
        var dirY = gust.vy / gSpeed;

        // Push flakes directly along cursor swipe direction.
        var push = Math.min(920, gSpeed * 0.95) * strength * dt * 6.8;
        f.vx += dirX * push;
        f.vy += dirY * push;

        // Perpendicular vortex curl so flakes arc & tumble around the wake.
        var cross = dx * dirY - dy * dirX;
        var swirlSign = cross >= 0 ? 1 : -1;
        var perpX = -dirY * swirlSign;
        var perpY = dirX * swirlSign;
        var swirl = Math.min(360, gSpeed * 0.38) * strength * dt * 5.2;
        f.vx += perpX * swirl;
        f.vy += perpY * swirl;

        // Subtle organic scatter so flakes never move as a rigid block.
        f.vx += (Math.sin(f.phase + clock * 9) * 32) * strength * dt * 4.5;
        f.vy += (Math.cos(f.phase + clock * 7) * 18) * strength * dt * 3.5;
      }

      // Gentle resting draft bubble when pointer pauses inside the viewport.
      if (pointer.active && pointerIdle) {
        var pdx = f.x - pointer.x;
        var pdy = f.y - pointer.y;
        var pDistSq = pdx * pdx + pdy * pdy;
        if (pDistSq < 88 * 88 && pDistSq > 1) {
          var pDist = Math.sqrt(pDistSq);
          var pForce = (1 - pDist / 88) * response * dt * 110;
          f.vx += (pdx / pDist) * pForce;
          f.vy += (pdy / pDist) * pForce * 0.55;
        }
      }

      // Click / tap radial wind puff.
      for (var k = 0; k < puffs.length; k++) {
        var puff = puffs[k];
        var kx = f.x - puff.x;
        var ky = f.y - puff.y;
        var kDist = Math.hypot(kx, ky);
        var band = Math.abs(kDist - puff.radius);
        if (band > 58 || kDist < 1) continue;
        var kFade = 1 - puff.life / puff.maxLife;
        var kStrength = (1 - band / 58) * kFade * response;
        var nx = kx / kDist;
        var ny = ky / kDist;
        var puffPush = kStrength * dt * 950;
        f.vx += nx * puffPush - ny * puffPush * 0.22;
        f.vy += ny * puffPush + nx * puffPush * 0.16;
      }

      // Soft speed ceiling keeps streaks graceful without teleporting.
      var speed = Math.hypot(f.vx, f.vy);
      if (speed > 760) {
        var clamp = 760 / speed;
        f.vx *= clamp;
        f.vy *= clamp;
      }

      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.angle += (f.spin + f.vx * 0.008) * dt;

      // Wrap horizontally and recycle gently from the top.
      if (f.x < -24) f.x += width + 48;
      else if (f.x > width + 24) f.x -= width + 48;

      if (f.y > height + 24) {
        f.y = -12 - Math.random() * 24;
        f.x = Math.random() * width;
        f.vx = ambientWind * (0.45 + f.depth * 0.75);
        f.vy = f.baseVy;
      } else if (f.y < -60) {
        f.y = -10;
        f.vy = Math.max(f.baseVy * 0.5, f.vy);
      }
    }
  }

  function renderFrame() {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    var i;
    var f;
    var len = flakes.length;

    // 1. Batch circular flakes into 4 alpha/colour buckets (far, mid, near, gold)
    //    to replace ~140 separate fill() calls with just 4 GPU-friendly batches.
    var farDots = [];
    var midDots = [];
    var nearDots = [];
    var goldDots = [];
    var snowStreaks = [];
    var goldStreaks = [];
    var crystals = [];

    for (i = 0; i < len; i++) {
      f = flakes[i];
      var speedSq = f.vx * f.vx + f.vy * f.vy;

      if (!reduced && speedSq > 18225) {
        var speed = Math.sqrt(speedSq);
        var stretch = Math.min(24, (speed - 115) * 0.044 * (0.65 + f.depth * 0.55));
        var inv = stretch / speed;
        var seg = [f.x - f.vx * inv, f.y - f.vy * inv, f.x, f.y];
        if (f.isWarmGlint) goldStreaks.push(seg);
        else snowStreaks.push(seg);
        continue;
      }

      if (f.isCrystal && f.size >= 3.2 && crystalSprite) {
        crystals.push(f);
        continue;
      }

      if (f.isWarmGlint) goldDots.push(f);
      else if (f.depth < 0.42) farDots.push(f);
      else if (f.depth < 0.74) midDots.push(f);
      else nearDots.push(f);
    }

    function fillDotBatch(list, fillStyle) {
      if (list.length === 0) return;
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      for (var b = 0; b < list.length; b++) {
        var dot = list[b];
        var r = dot.size * 0.52;
        ctx.moveTo(dot.x + r, dot.y);
        ctx.arc(dot.x, dot.y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    fillDotBatch(farDots, 'rgba(' + SNOW_RGB + ',0.36)');
    fillDotBatch(midDots, 'rgba(' + SNOW_RGB + ',0.62)');
    fillDotBatch(nearDots, 'rgba(' + SNOW_RGB + ',0.84)');
    fillDotBatch(goldDots, 'rgba(' + GOLD_RGB + ',0.72)');

    // 2. Draw pre-rendered crystal sprites (no save/restore/stroke inside loop).
    for (i = 0; i < crystals.length; i++) {
      f = crystals[i];
      var s = f.size * 2.8;
      var half = s * 0.5;
      var sprite = f.isWarmGlint && goldCrystalSprite ? goldCrystalSprite : crystalSprite;
      ctx.drawImage(sprite, f.x - half, f.y - half, s, s);
    }

    // 3. Batch wind streaks into at most 2 strokes.
    function strokeBatch(list, strokeStyle, lineWidth) {
      if (list.length === 0) return;
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (var sIdx = 0; sIdx < list.length; sIdx++) {
        var st = list[sIdx];
        ctx.moveTo(st[0], st[1]);
        ctx.lineTo(st[2], st[3]);
      }
      ctx.stroke();
    }

    strokeBatch(snowStreaks, 'rgba(' + SNOW_RGB + ',0.88)', 1.8);
    strokeBatch(goldStreaks, 'rgba(' + GOLD_RGB + ',0.85)', 1.8);
  }

  function tick(now) {
    if (!active || reduced || document.hidden) {
      rafId = null;
      return;
    }
    var dt = Math.min(MAX_DT, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    stepPhysics(dt);
    renderFrame();
    rafId = window.requestAnimationFrame(tick);
  }

  function start() {
    ensureCanvas();
    layoutCanvas();
    active = true;

    if (reduced) {
      stopLoop();
      renderFrame();
      return;
    }

    if (rafId === null && !document.hidden) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function stopLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function stop() {
    active = false;
    stopLoop();
    gusts.length = 0;
    puffs.length = 0;
    pointer.active = false;
    pointer.hasMoved = false;
    clearCanvas();
  }

  function syncState() {
    if (isChristmasPalette()) {
      start();
    } else {
      stop();
    }
  }

  function bindEvents() {
    window.addEventListener('palettechange', syncState);

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopLoop();
      } else if (active && !reduced) {
        lastTime = performance.now();
        if (rafId === null) rafId = window.requestAnimationFrame(tick);
      }
    });

    window.addEventListener('resize', function () {
      if (resizeTimer !== null) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resizeTimer = null;
        if (!active) return;
        layoutCanvas();
        if (reduced) renderFrame();
      }, 120);
    }, { passive: true });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      recordPointerMove(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener('pointerdown', function (e) {
      if (!active || reduced) return;
      spawnPuff(e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      pointer.active = false;
      pointer.hasMoved = false;
    }, { passive: true });

    window.addEventListener('touchmove', function (e) {
      if (!e.touches || e.touches.length === 0) return;
      recordPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });

    window.addEventListener('touchend', function () {
      pointer.active = false;
      pointer.hasMoved = false;
    }, { passive: true });

    if (reducedQuery.addEventListener) {
      reducedQuery.addEventListener('change', function (e) {
        reduced = e.matches;
        syncState();
      });
    }
  }

  function boot() {
    ensureCanvas();
    if (!crystalSprite) crystalSprite = makeCrystalSprite(SNOW_RGB);
    if (!goldCrystalSprite) goldCrystalSprite = makeCrystalSprite(GOLD_RGB);
    bindEvents();
    syncState();
  }

  window.christmasSnow = {
    isActive: function () { return active; },
    getParticleCount: function () { return flakes.length; },
    getGustCount: function () { return gusts.length; },
    puff: function (x, y) { if (active && !reduced) spawnPuff(x, y); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
