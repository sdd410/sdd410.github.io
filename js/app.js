/**
 * MAIN APP CONTROLLER
 * Orchestrates navigation, ground-aware navbar inversion, interactive modals,
 * Swarm Drone simulation canvas, clipboard copy, and toast notifications.
 */

// Toast notification helper
function showToast(message, duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('role', 'status');
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-atomic', 'true');
    document.body.appendChild(container);
  } else {
    if (!container.hasAttribute('role')) container.setAttribute('role', 'status');
    if (!container.hasAttribute('aria-live')) container.setAttribute('aria-live', 'polite');
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
      <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
    <span></span>
  `;
  toast.querySelector('span').textContent = message;

  container.appendChild(toast);
  window.soundEngine && window.soundEngine.playSuccess();

  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 250);
  }, duration);
}
window.showToast = showToast;

function selectElementText(elementId) {
  if (!elementId) return;
  const el = document.getElementById(elementId);
  if (!el || !window.getSelection) return;
  try {
    const range = document.createRange();
    range.selectNodeContents(el);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  } catch (_) {}
}

function fallbackCopyText(text) {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    const ok = document.execCommand('copy');
    textarea.remove();
    return Boolean(ok);
  } catch (_) {
    return false;
  }
}

// Clipboard helper with honest fallback
function copyToClipboard(text, label = 'Value', sourceElId = null) {
  const onSuccess = () => showToast(`${label} copied to clipboard!`);
  const onFailure = () => {
    if (fallbackCopyText(text)) {
      onSuccess();
      return;
    }
    selectElementText(sourceElId);
    showToast(`Couldn't copy: ${text}`);
  };

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).then(onSuccess).catch(onFailure);
  } else {
    onFailure();
  }
}
window.copyToClipboard = copyToClipboard;

function parseHexToRgbTuple(hex, fallback) {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return fallback;
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return fallback;
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

function drawDroneSwarmFrame(ctx, w, h, state) {
  const {
    drones,
    target,
    pulseTime = 0,
    signalHex = '#ECE7DC',
    inkHex = '#161514',
    signalRgb = parseHexToRgbTuple(signalHex, '236, 231, 220'),
    showHud = true,
    showHint = true
  } = state;

  ctx.fillStyle = inkHex;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = `rgba(${signalRgb}, 0.12)`;
  ctx.lineWidth = 1;
  const gridSize = 40;
  ctx.beginPath();
  for (let x = gridSize; x < w; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = gridSize; y < h; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  const pulseRadius = 14 + Math.sin(pulseTime * 2) * 4;
  ctx.fillStyle = signalHex;
  ctx.fillRect(target.x - 4, target.y - 4, 8, 8);

  ctx.beginPath();
  ctx.arc(target.x, target.y, pulseRadius, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(${signalRgb}, 0.6)`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '12px "JetBrains Mono", monospace';
  ctx.fillStyle = signalHex;
  ctx.fillText('TARGET', target.x + 10, target.y - 10);

  for (let idx = 0; idx < drones.length; idx++) {
    const d = drones[idx];
    for (let oIdx = idx + 1; oIdx < drones.length; oIdx++) {
      const other = drones[oIdx];
      const dist = Math.hypot(d.x - other.x, d.y - other.y);
      if (dist < 65) {
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(other.x, other.y);
        ctx.strokeStyle = `rgba(${signalRgb}, ${(1 - dist / 65) * 0.45})`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    const distToTarget = Math.hypot(target.x - d.x, target.y - d.y);
    if (distToTarget < 90) {
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = `rgba(${signalRgb}, ${(1 - distToTarget / 90) * 0.5})`;
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = signalHex;
    ctx.fillRect(d.x - 3, d.y - 3, 6, 6);
  }

  if (showHud) {
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillStyle = signalHex;
    ctx.fillText(`SWARM STATUS: ${drones.length} UAVs TRACKING | TARGET: (${Math.round(target.x)}, ${Math.round(target.y)})`, 14, 22);
  }

  if (showHint) {
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.fillStyle = `rgba(${signalRgb}, 0.85)`;
    ctx.fillText('Drag / Click anywhere to relocate target', 14, h - 12);
  }
}
window.drawDroneSwarmFrame = drawDroneSwarmFrame;

document.addEventListener('DOMContentLoaded', () => {
  // 1. Navbar ground inversion (inverts when over data-ground="ink" sections)
  const navbarWrapper = document.querySelector('.navbar-wrapper');
  const inkSections = Array.from(document.querySelectorAll('[data-ground="ink"]'));
  if (navbarWrapper && inkSections.length > 0 && 'IntersectionObserver' in window) {
    const activeInk = new Set();
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activeInk.add(entry.target);
        } else {
          activeInk.delete(entry.target);
        }
      });
      navbarWrapper.classList.toggle('is-inverted', activeInk.size > 0);
    }, {
      rootMargin: '-1px 0px -93% 0px',
      threshold: 0
    });

    inkSections.forEach((sec) => navObserver.observe(sec));
  }

  // 2. Sound Toggle (muted by default, 'M' hotkey supported, speaker/speaker-x glyph + visible label)
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const drawerSoundToggleBtn = document.getElementById('drawer-sound-toggle');

  const speakerMutedPaths =
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
  const speakerOnPaths =
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>';

  const updateButtonSoundContent = (btn, isMuted, size) => {
    if (!btn) return;
    const waiting = !isMuted && window.soundEngine && window.soundEngine.awaitingGesture;
    const text = isMuted ? 'Sound off' : (waiting ? 'Click for sound' : 'Sound on');
    const ariaLabel = isMuted
      ? 'Sound off. Enable audio feedback (M)'
      : (waiting
        ? 'Sound is on but the browser needs a click or key press to start it'
        : 'Sound on. Mute audio feedback (M)');
    let svg = btn.querySelector('svg');
    let label = btn.querySelector('span');
    if (!svg || !label) {
      btn.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${isMuted ? speakerMutedPaths : speakerOnPaths}</svg><span>${text}</span>`;
    } else {
      svg.innerHTML = isMuted ? speakerMutedPaths : speakerOnPaths;
      label.textContent = text;
    }
    btn.setAttribute('aria-label', ariaLabel);
    btn.setAttribute('title', ariaLabel);
    btn.setAttribute('aria-pressed', isMuted ? 'false' : 'true');
  };

  const updateSoundIcon = () => {
    const isMuted = window.soundEngine ? window.soundEngine.isMuted : true;
    updateButtonSoundContent(soundToggleBtn, isMuted, 16);
    updateButtonSoundContent(drawerSoundToggleBtn, isMuted, 15);
  };
  window.updateSoundUI = updateSoundIcon;

  const toggleSoundState = () => {
    if (!window.soundEngine) return;
    // The same click/key that just unlocked audio must not also mute it.
    const unlockedAt = window.soundEngine._unlockedAt || 0;
    if (unlockedAt && performance.now() - unlockedAt < 700) {
      window.soundEngine._unlockedAt = 0;
      updateSoundIcon();
      return;
    }
    const muted = window.soundEngine.toggleMute();
    updateSoundIcon();
    showToast(muted ? 'Sound off' : 'Sound on');
  };

  updateSoundIcon();
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', toggleSoundState);
  }
  if (drawerSoundToggleBtn) {
    drawerSoundToggleBtn.addEventListener('click', toggleSoundState);
  }

  window.addEventListener('keydown', (e) => {
    if (
      (e.key === 'm' || e.key === 'M') &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
    ) {
      e.preventDefault();
      toggleSoundState();
    }
  });

  // Shared dialog focus trap & page inert helpers
  const setPageInert = (allowedElements = []) => {
    const allowed = new Set(allowedElements.filter(Boolean));
    Array.from(document.body.children).forEach(child => {
      if (child.tagName === 'SCRIPT' || child.id === 'toast-container' || allowed.has(child)) {
        child.removeAttribute('inert');
      } else {
        child.setAttribute('inert', '');
      }
    });
  };

  const clearPageInert = () => {
    Array.from(document.body.children).forEach(child => {
      child.removeAttribute('inert');
    });
  };

  const getFocusableElements = (container) => {
    if (!container) return [];
    const selector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.from(container.querySelectorAll(selector)).filter(el => {
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
  };

  const handleFocusTrap = (container, e) => {
    if (e.key !== 'Tab') return;
    const focusables = getFocusableElements(container);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !container.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
  };

  // 2b. Enhanced Mobile Drawer & Backdrop (focus management + inert + Tab trap)
  const mobileToggleBtn = document.getElementById('mobile-menu-toggle');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileDrawerBackdrop = document.getElementById('mobile-drawer-backdrop');
  const mobileDrawerClose = document.getElementById('mobile-drawer-close');
  const mobileDrawerTerminalBtn = document.getElementById('mobile-drawer-terminal-btn');
  let lastDrawerTrigger = null;

  const closeMobileDrawer = (restoreFocus = true) => {
    if (mobileDrawer) mobileDrawer.classList.remove('open');
    if (mobileDrawerBackdrop) mobileDrawerBackdrop.classList.remove('open');
    if (mobileToggleBtn) {
      mobileToggleBtn.classList.remove('open');
      mobileToggleBtn.setAttribute('aria-expanded', 'false');
    }
    document.body.style.overflow = '';
    clearPageInert();
    if (restoreFocus) {
      const returnTarget = lastDrawerTrigger || mobileToggleBtn;
      if (returnTarget && typeof returnTarget.focus === 'function') {
        returnTarget.focus();
      }
    }
  };

  const openMobileDrawer = () => {
    lastDrawerTrigger = (document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
      ? document.activeElement
      : mobileToggleBtn;
    if (mobileDrawer) mobileDrawer.classList.add('open');
    if (mobileDrawerBackdrop) mobileDrawerBackdrop.classList.add('open');
    if (mobileToggleBtn) {
      mobileToggleBtn.classList.add('open');
      mobileToggleBtn.setAttribute('aria-expanded', 'true');
    }
    document.body.style.overflow = 'hidden';
    setPageInert([mobileDrawer, mobileDrawerBackdrop]);
    requestAnimationFrame(() => {
      if (mobileDrawerClose) {
        mobileDrawerClose.focus();
      } else {
        const focusables = getFocusableElements(mobileDrawer);
        if (focusables[0]) focusables[0].focus();
      }
    });
  };

  if (mobileToggleBtn && mobileDrawer) {
    mobileToggleBtn.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.contains('open');
      if (isOpen) {
        closeMobileDrawer(true);
      } else {
        openMobileDrawer();
      }
      window.soundEngine && window.soundEngine.playClick();
    });

    if (mobileDrawerClose) {
      mobileDrawerClose.addEventListener('click', () => {
        closeMobileDrawer(true);
        window.soundEngine && window.soundEngine.playClick();
      });
    }

    if (mobileDrawerBackdrop) {
      mobileDrawerBackdrop.addEventListener('click', () => {
        closeMobileDrawer(true);
      });
    }

    const mobileLinks = mobileDrawer.querySelectorAll('.mobile-nav-link');
    mobileLinks.forEach(link => {
      link.addEventListener('click', () => {
        closeMobileDrawer(false);
      });
    });

    if (mobileDrawerTerminalBtn) {
      mobileDrawerTerminalBtn.addEventListener('click', () => {
        closeMobileDrawer(false);
        if (window.interactiveTerminalInstance) {
          window.interactiveTerminalInstance.toggle(true);
        }
      });
    }

    window.addEventListener('keydown', (e) => {
      if (!mobileDrawer.classList.contains('open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMobileDrawer(true);
      } else if (e.key === 'Tab') {
        handleFocusTrap(mobileDrawer, e);
      }
    });
  }

  // 3. Active Navbar Highlighting on Scroll
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    let currentId = '';
    const scrollPos = window.scrollY + 200;

    sections.forEach(sec => {
      if (scrollPos >= sec.offsetTop && scrollPos < sec.offsetTop + sec.offsetHeight) {
        currentId = sec.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('href') === `#${currentId}`) {
        link.classList.add('active');
      }
    });
  }, { passive: true });

  // 4. Drone Swarm Interactive Simulation Modal (focus management + inert + Tab trap)
  const openDroneBtn = document.getElementById('open-drone-sim-btn');
  const droneModal = document.getElementById('drone-modal');
  const closeDroneBtn = document.getElementById('close-drone-modal');

  let droneSimAnimationId = null;
  let simAbortController = null;
  let lastDroneTrigger = null;

  function closeDroneModal() {
    if (!droneModal) return;
    droneModal.classList.remove('open');
    document.body.style.overflow = '';
    clearPageInert();
    if (droneSimAnimationId) {
      cancelAnimationFrame(droneSimAnimationId);
      droneSimAnimationId = null;
    }
    if (simAbortController) {
      simAbortController.abort();
      simAbortController = null;
    }
    const returnTarget = lastDroneTrigger || openDroneBtn;
    if (returnTarget && typeof returnTarget.focus === 'function') {
      returnTarget.focus();
    }
  }

  function openDroneModal() {
    if (!droneModal) return;
    lastDroneTrigger = (document.activeElement instanceof HTMLElement && document.activeElement !== document.body)
      ? document.activeElement
      : openDroneBtn;
    window.soundEngine && window.soundEngine.playClick();
    droneModal.classList.add('open');
    document.body.style.overflow = 'hidden';
    setPageInert([droneModal]);
    initDroneSwarmSimulation();
    requestAnimationFrame(() => {
      if (closeDroneBtn) {
        closeDroneBtn.focus();
      } else {
        const focusables = getFocusableElements(droneModal);
        if (focusables[0]) focusables[0].focus();
      }
    });
  }

  if (openDroneBtn && droneModal) {
    openDroneBtn.addEventListener('click', openDroneModal);
  }

  if (closeDroneBtn && droneModal) {
    closeDroneBtn.addEventListener('click', closeDroneModal);
  }

  if (droneModal) {
    droneModal.addEventListener('click', (e) => {
      if (e.target === droneModal) {
        closeDroneModal();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!droneModal || !droneModal.classList.contains('open')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDroneModal();
    } else if (e.key === 'Tab') {
      handleFocusTrap(droneModal, e);
    }
  });

  function initDroneSwarmSimulation() {
    const canvas = document.getElementById('drone-swarm-canvas');
    if (!canvas) return;

    if (droneSimAnimationId) {
      cancelAnimationFrame(droneSimAnimationId);
      droneSimAnimationId = null;
    }
    if (simAbortController) {
      simAbortController.abort();
    }
    simAbortController = new AbortController();
    const { signal } = simAbortController;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const rect = canvas.getBoundingClientRect();
    let w = canvas.clientWidth || rect.width || 600;
    let h = canvas.clientHeight || rect.height || 280;

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(dpr, dpr);

    const numDrones = w < 480 ? 16 : 24;
    const drones = [];
    let target = { x: w * 0.5, y: h * 0.5, vx: 1.1, vy: 0.8 };
    let isDragging = false;

    const setTargetFromPos = (clientX, clientY) => {
      const cr = canvas.getBoundingClientRect();
      const scaleX = cr.width > 0 ? (w / cr.width) : 1;
      const scaleY = cr.height > 0 ? (h / cr.height) : 1;
      target.x = Math.max(25, Math.min(w - 25, (clientX - cr.left) * scaleX));
      target.y = Math.max(25, Math.min(h - 25, (clientY - cr.top) * scaleY));
    };

    canvas.addEventListener('mousedown', (e) => {
      isDragging = true;
      setTargetFromPos(e.clientX, e.clientY);
    }, { signal });

    window.addEventListener('mousemove', (e) => {
      if (isDragging) {
        setTargetFromPos(e.clientX, e.clientY);
      }
    }, { signal });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    }, { signal });

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        isDragging = true;
        setTargetFromPos(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { signal, passive: true });

    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        e.preventDefault();
        setTargetFromPos(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { signal, passive: false });

    window.addEventListener('touchend', () => {
      isDragging = false;
    }, { signal });

    window.addEventListener('resize', () => {
      const newRect = canvas.getBoundingClientRect();
      const newW = canvas.clientWidth || newRect.width || 600;
      const newH = canvas.clientHeight || newRect.height || 280;
      if (newW !== w || newH !== h) {
        w = newW;
        h = newH;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr);
        target.x = Math.max(25, Math.min(w - 25, target.x));
        target.y = Math.max(25, Math.min(h - 25, target.y));
      }
    }, { signal });

    for (let i = 0; i < numDrones; i++) {
      drones.push({
        x: Math.random() * (w - 60) + 30,
        y: Math.random() * (h - 60) + 30,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        id: `UAV-${101 + i}`,
        battery: Math.floor(Math.random() * 20 + 80)
      });
    }

    let pulseTime = 0;

    const rootStyles = getComputedStyle(document.documentElement);
    const isChristmas = document.documentElement.getAttribute('data-palette') === 'christmas';
    const signalHex = isChristmas
      ? (rootStyles.getPropertyValue('--ink').trim() || '#F2EEE6')
      : (rootStyles.getPropertyValue('--signal').trim() || '#ECE7DC');
    const inkHex = isChristmas
      ? (rootStyles.getPropertyValue('--signal').trim() || '#0C1814')
      : (rootStyles.getPropertyValue('--ink').trim() || '#161514');
    const signalRgb = parseHexToRgbTuple(signalHex, isChristmas ? '242, 238, 230' : '236, 231, 220');

    function simLoop() {
      pulseTime += 0.05;

      if (!isDragging) {
        target.x += target.vx;
        target.y += target.vy;
        if (target.x < 30 || target.x > w - 30) target.vx *= -1;
        if (target.y < 30 || target.y > h - 30) target.vy *= -1;
      }

      drones.forEach((d, idx) => {
        const dx = target.x - d.x;
        const dy = target.y - d.y;
        d.vx += dx * 0.0012;
        d.vy += dy * 0.0012;

        for (let oIdx = 0; oIdx < drones.length; oIdx++) {
          if (idx !== oIdx) {
            const other = drones[oIdx];
            const sepX = d.x - other.x;
            const sepY = d.y - other.y;
            const dist = Math.hypot(sepX, sepY);
            if (dist < 28 && dist > 0) {
              d.vx += (sepX / dist) * 0.15;
              d.vy += (sepY / dist) * 0.15;
            }
          }
        }

        if (d.x < 25) d.vx += 0.2;
        if (d.x > w - 25) d.vx -= 0.2;
        if (d.y < 25) d.vy += 0.2;
        if (d.y > h - 25) d.vy -= 0.2;

        const speed = Math.hypot(d.vx, d.vy);
        if (speed > 2.8) {
          d.vx = (d.vx / speed) * 2.8;
          d.vy = (d.vy / speed) * 2.8;
        }

        d.x += d.vx;
        d.y += d.vy;
      });

      drawDroneSwarmFrame(ctx, w, h, {
        drones,
        target,
        pulseTime,
        signalHex,
        inkHex,
        signalRgb,
        showHud: true,
        showHint: true
      });

      droneSimAnimationId = requestAnimationFrame(simLoop);
    }

    simLoop();
  }
});
