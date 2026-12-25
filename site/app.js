// Swappable brand constants. Visible wordmarks in HTML carry data-brand-name.
const BRAND = {
  name: 'Mauna',
  repoUrl: 'https://github.com/RudreshNarwal/mauna',
  repoLabel: 'github.com/RudreshNarwal/mauna',
  issuesUrl: 'https://github.com/RudreshNarwal/mauna/issues',
};

// Every string this script shows to visitors. scripts/check-web.py scans this block.
const COPY = {
  helper: 'Early access opens on TestFlight first, then Google Play. Zero trackers.',
  join: 'Join early access',
  empty: 'Enter an email address first.',
  invalid: 'Check that email format and try again.',
  valid: `Email format verified locally. Nothing was sent because early access signups are not live yet. Check ${BRAND.repoLabel} for the TestFlight link.`,
  checked: 'Checked locally',
  replaying: 'Replaying diagram.',
};

(() => {
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Mobile menu: inert when closed, focus in on open, focus back to the toggle on Escape.
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('open', open);
      menu.inert = !open;
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (open) menu.querySelector('a').focus();
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); }
    });
  }

  // Section reveals (once). Sections holding illustrations never use .reveal.
  const revealItems = document.querySelectorAll('.reveal');
  if (reducedQuery.matches || !('IntersectionObserver' in window)) {
    revealItems.forEach((el) => el.classList.add('visible'));
  } else {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    revealItems.forEach((el) => observer.observe(el));
  }

  // B11 word by word tagline reveal (rAF throttled scroll progress, live reduced motion)
  const tagline = document.getElementById('tagline-reveal');
  if (tagline) {
    const words = Array.from(tagline.querySelectorAll('.tagline-word'));
    let ticking = false;
    const updateTagline = () => {
      ticking = false;
      if (reducedQuery.matches) { words.forEach((w) => w.classList.add('lit')); return; }
      const rect = tagline.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.85;
      const end = vh * 0.25;
      const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
      const activeCount = Math.round(progress * words.length);
      words.forEach((w, idx) => w.classList.toggle('lit', idx < activeCount));
    };
    const onScroll = () => {
      if (!ticking) { ticking = true; window.requestAnimationFrame(updateTagline); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    reducedQuery.addEventListener('change', updateTagline);
    updateTagline();
  }

  // Optional motion over complete static artwork: one build and route pass, still within 4800ms.
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BUDGET = 4800;
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const visible = (el) => {
    if (el.closest('[inert]')) return false;
    const panel = el.closest('.mech-panel');
    if (panel && panel.getAttribute('aria-hidden') === 'true') return false;
    const b = el.getBoundingClientRect();
    return b.width > 0 || b.height > 0;
  };

  // ponytail: unbounded Map, fine for the dozen fixed paths on this page.
  const cache = new Map();
  const along = (d, steps, rotate) => {
    const key = `${d}|${steps}|${rotate}`;
    if (cache.has(key)) return cache.get(key);
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    const length = path.getTotalLength();
    const delta = Math.min(0.5, length * 0.01);
    const frames = Array.from({ length: steps + 1 }, (_, i) => {
      const at = length * i / steps;
      const p = path.getPointAtLength(at);
      let transform = `translate(${p.x}px, ${p.y}px)`;
      if (rotate) {
        const n = path.getPointAtLength(Math.min(length, at + delta));
        const q = path.getPointAtLength(Math.max(0, at - delta));
        transform += ` rotate(${Math.atan2(n.y - q.y, n.x - q.x) * 180 / Math.PI}deg)`;
      }
      return { transform, offset: i / steps };
    });
    cache.set(key, frames);
    return frames;
  };

  const shift = (el, y) => `translate(${el.dataset.x || 0}px, ${el.dataset.y || y}px)`;
  const FRAMES = {
    // Safari safe: the opacity gate hides the round cap dot during the delay, and the 2 gap
    // keeps a second dash from showing on closed paths.
    draw: () => [
      { strokeDasharray: '1.02 2', strokeDashoffset: 1.02, opacity: 0 },
      { strokeDasharray: '1.02 2', strokeDashoffset: 1.02, opacity: 1, offset: 0.02 },
      { strokeDasharray: '1.02 2', strokeDashoffset: 0, opacity: 1 },
    ],
    enter: (el) => [{ transform: shift(el, 8), opacity: 0.5 }, { transform: 'translate(0px, 0px)', opacity: 1 }],
    reveal: (el) => [{ transform: shift(el, 4), opacity: 0 }, { transform: 'translate(0px, 0px)', opacity: 1 }],
    ghost: () => [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
    ripple: () => [{ transform: 'scale(.4)', opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { transform: 'scale(1)', opacity: 0 }],
    signal: (el) => along(el.dataset.path, 24, false).map((f, i) => ({ ...f, opacity: i === 0 || i === 24 ? 0 : 1 })),
  };

  function illustrate(figure) {
    let animations = [], flows = [], played = false, onscreen = false, enough = false;
    const replayButton = figure.querySelector('[data-replay]');
    const status = figure.querySelector('[data-motion-status]');
    const cancel = () => { animations.forEach((a) => a.cancel()); animations = []; };
    const sync = () => {
      const running = onscreen && !document.hidden && !reducedQuery.matches;
      animations.forEach((a) => {
        if (a.playState === 'finished' || a.playState === 'idle') return;
        if (running && a.playState === 'paused') a.play();
        else if (!running && a.playState !== 'paused') a.pause();
      });
    };
    const play = () => {
      cancel();
      if (reducedQuery.matches) return;
      played = true;
      let settle = 0;
      for (const el of figure.querySelectorAll('[data-motion]')) {
        const kind = el.dataset.motion;
        if (kind === 'flow' || !visible(el)) continue;
        const delay = Number(el.dataset.delay || 0);
        const duration = Math.min(Number(el.dataset.duration), BUDGET - delay);
        if (duration <= 0) continue;
        settle = Math.max(settle, delay + duration);
        animations.push(el.animate(FRAMES[kind](el), { duration, delay, fill: 'backwards', iterations: 1, easing: EASE }));
      }
      flows = [...figure.querySelectorAll('[data-motion="flow"]')].filter(visible);
      for (const el of flows) {
        const delay = Math.max(settle, Number(el.dataset.delay || 0));
        const duration = Math.min(2500, BUDGET - delay);
        if (duration <= 0) continue;
        const frames = along(el.dataset.path, 48, el.dataset.rotate === '1')
          .map((f, i) => ({ ...f, opacity: i < 3 || i > 45 ? 0 : 1 }));
        animations.push(el.animate(frames, { duration, delay, fill: 'none', iterations: 1, easing: EASE }));
      }
      sync();
    };
    // The visitor just acted inside the figure, so it is on screen; the observer corrects on scroll.
    const replay = () => { if (!reducedQuery.matches) { onscreen = true; play(); } };
    const preference = () => {
      if (replayButton) replayButton.hidden = reducedQuery.matches;
      if (reducedQuery.matches) cancel();
      else if (!played && onscreen && enough) play();
    };
    preference();
    reducedQuery.addEventListener('change', preference);
    document.addEventListener('visibilitychange', sync);
    replayButton?.addEventListener('click', () => {
      replay();
      if (status) {
        status.textContent = '';
        window.requestAnimationFrame(() => { status.textContent = COPY.replaying; });
      }
    });
    // Play once 60% of the smaller of figure height and viewport height is on screen.
    new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const rootH = entry.rootBounds?.height ?? window.innerHeight;
        onscreen = entry.isIntersecting;
        enough = entry.intersectionRect.height >= Math.min(entry.boundingClientRect.height, rootH) * 0.6;
        if (!played && onscreen && enough && !reducedQuery.matches) play();
        sync();
      }
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6] }).observe(figure);
    // A layout swap settles to the complete static drawing; it never restarts the budget.
    new ResizeObserver(() => {
      if (!played || reducedQuery.matches) return;
      const now = [...figure.querySelectorAll('[data-motion="flow"]')].filter(visible);
      if (now.length === flows.length && now.every((el, i) => el === flows[i])) return;
      cancel();
    }).observe(figure);
    return replay;
  }

  // Mechanism switcher: WAI ARIA tabs, cross-fade stage, and smooth sticky scroll sync.
  function tabs(figure, onSelect) {
    const list = figure.querySelector('[role="tablist"]');
    if (!list) return;
    const all = [...list.querySelectorAll('[role="tab"]')];
    const panels = all.map((t) => document.getElementById(t.getAttribute('aria-controls')));
    const runway = figure.closest('[data-mech-runway]');
    const sticky = runway?.querySelector('.mech-sticky');
    const stepOut = figure.querySelector('[data-mech-step]');
    const progressFill = figure.querySelector('[data-mech-progress]');
    const cssScrollProgress = CSS.supports('animation-timeline', 'scroll()') && CSS.supports('animation-range', '0% 100%');
    let currentIndex = -1;
    let jumpTargetY = null;
    let jumpUntil = 0;

    const select = (tab, focus, shouldScroll) => {
      const nextIndex = all.indexOf(tab);
      if (nextIndex < 0) return;
      if (nextIndex !== currentIndex) {
        currentIndex = nextIndex;
        all.forEach((t, i) => {
          const on = i === nextIndex;
          const panel = panels[i];
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          if (panel) {
            panel.classList.toggle('is-active', on);
            panel.inert = !on;
            panel.setAttribute('aria-hidden', String(!on));
          }
        });
        if (stepOut) stepOut.textContent = `0${nextIndex + 1} of 0${all.length}`;
        if (progressFill && !runway?.classList.contains('mech-scroll-active') && !reducedQuery.matches) {
          progressFill.style.transform = `scaleX(${(nextIndex + 1) / all.length})`;
        }
        const fr = figure.getBoundingClientRect();
        if (shouldScroll || (fr.bottom > 0 && fr.top < window.innerHeight)) onSelect();
      }
      if (focus) tab.focus();
      if (shouldScroll && runway?.classList.contains('mech-scroll-active') && sticky) {
        const stickyTop = parseFloat(getComputedStyle(sticky).top) || 84;
        const travel = Math.max(1, runway.offsetHeight - sticky.offsetHeight);
        const runwayDocTop = runway.getBoundingClientRect().top + window.scrollY;
        const targetY = Math.round(runwayDocTop - stickyTop + ((nextIndex + 0.35) / all.length) * travel);
        jumpTargetY = targetY;
        jumpUntil = Date.now() + 750;
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    };

    list.hidden = false; // without JS the tablist stays hidden and all six panels stay stacked
    select(all[0], false, false);
    list.addEventListener('click', (e) => { const t = e.target.closest('[role="tab"]'); if (t) select(t, false, true); });
    list.addEventListener('keydown', (e) => {
      const i = all.indexOf(document.activeElement);
      const next = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
      if (i < 0 || next === undefined) return;
      e.preventDefault();
      select(all[(next + all.length) % all.length], true, true);
    });

    if (runway && sticky) {
      let ticking = false;
      const syncScroll = () => {
        ticking = false;
        const active = !reducedQuery.matches && window.innerHeight > 640;
        runway.classList.toggle('mech-scroll-active', active);
        if (!active) {
          if (progressFill) progressFill.style.transform = reducedQuery.matches ? 'scaleX(1)' : `scaleX(${(currentIndex + 1) / all.length})`;
          return;
        }
        const stickyTop = parseFloat(getComputedStyle(sticky).top) || 84;
        const travel = Math.max(1, runway.offsetHeight - sticky.offsetHeight);
        const progress = Math.max(0, Math.min(1, (stickyTop - runway.getBoundingClientRect().top) / travel));
        if (progressFill) {
          progressFill.style.transform = cssScrollProgress ? '' : `scaleX(${progress})`;
        }
        if (jumpTargetY !== null) {
          if (Math.abs(window.scrollY - jumpTargetY) < 40 || Date.now() > jumpUntil) jumpTargetY = null;
          else return;
        }
        const idx = Math.min(all.length - 1, Math.floor(progress * all.length));
        if (idx !== currentIndex) select(all[idx], false, false);
      };
      const onScroll = () => {
        if (!ticking) { ticking = true; window.requestAnimationFrame(syncScroll); }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      reducedQuery.addEventListener('change', syncScroll);
      syncScroll();
    }
  }

  if ('animate' in Element.prototype && 'IntersectionObserver' in window && 'ResizeObserver' in window) {
    document.querySelectorAll('[data-illustration]').forEach((figure) => {
      let replay;
      tabs(figure, () => replay?.()); // hide inactive panels BEFORE the engine measures visibility
      replay = illustrate(figure);
    });
  }

  // Interactive lost days calculator
  const slider = document.getElementById('hours-slider');
  const hoursOut = document.getElementById('hours-out');
  const daysOut = document.getElementById('days-out');
  const weeksOut = document.getElementById('weeks-out');
  const decadeOut = document.getElementById('decade-out');
  if (slider && hoursOut && daysOut && weeksOut && decadeOut) {
    const recalc = () => {
      const h = parseFloat(slider.value);
      hoursOut.textContent = `${h.toFixed(1)} h`;
      daysOut.textContent = `${Math.round((h * 365) / 24)} days`;
      weeksOut.textContent = `${((h * 365) / 112).toFixed(1)} weeks`;
      decadeOut.textContent = `${((h * 365 * 10) / 8760).toFixed(1)} years`;
    };
    slider.addEventListener('input', recalc);
    recalc();
  }

  // Waitlist: honest local format check only. Nothing is sent anywhere.
  document.querySelectorAll('.waitlist-form').forEach((form) => {
    const input = form.querySelector('input[type="email"]');
    const msg = form.querySelector('.waitlist-msg');
    const btn = form.querySelector('button[type="submit"]');
    const show = (state, text) => { msg.className = `waitlist-msg caption-2 ${state}`; msg.textContent = text; };
    input.addEventListener('input', () => {
      if (btn.textContent === COPY.join && !msg.classList.contains('error')) return;
      btn.textContent = COPY.join;
      show('muted', COPY.helper);
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (input.value || '').trim();
      if (!email) { show('error', COPY.empty); input.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { show('error', COPY.invalid); input.focus(); return; }
      show('success', COPY.valid);
      btn.textContent = COPY.checked;
    });
  });
})();
