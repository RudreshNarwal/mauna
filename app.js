(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile menu toggle
  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    const closeMenu = () => {
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      menu.setAttribute('aria-hidden', 'true');
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      menu.classList.toggle('open', !open);
      menu.setAttribute('aria-hidden', String(open));
    });
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
  }

  // IntersectionObserver section reveals (reveal once)
  const revealItems = document.querySelectorAll('.reveal');
  if (prefersReduced) {
    revealItems.forEach((el) => el.classList.add('visible'));
  } else if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('visible'));
  }

  // Mandatory B11 word by word tagline reveal (rAF throttled scroll progress)
  const tagline = document.getElementById('tagline-reveal');
  if (tagline) {
    const words = Array.from(tagline.querySelectorAll('.tagline-word'));
    if (prefersReduced) {
      words.forEach((w) => w.classList.add('lit'));
    } else {
      let ticking = false;
      const updateTagline = () => {
        ticking = false;
        const rect = tagline.getBoundingClientRect();
        const vh = window.innerHeight;
        const start = vh * 0.85;
        const end = vh * 0.25;
        const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
        const activeCount = Math.round(progress * words.length);
        words.forEach((w, idx) => w.classList.toggle('lit', idx < activeCount));
      };
      const onScroll = () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateTagline);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      updateTagline();
    }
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
      const fullDays = Math.round((h * 365) / 24);
      const awakeWeeks = ((h * 365) / 112).toFixed(1);
      const decadeYears = ((h * 365 * 10) / 8760).toFixed(1);
      hoursOut.textContent = `${h.toFixed(1)} h`;
      daysOut.textContent = `${fullDays} days`;
      weeksOut.textContent = `${awakeWeeks} weeks`;
      decadeOut.textContent = `${decadeYears} years`;
    };
    slider.addEventListener('input', recalc);
    recalc();
  }

  // Waitlist form validation (zero external network calls to honor Data Not Collected)
  const forms = document.querySelectorAll('.waitlist-form');
  forms.forEach((form) => {
    const input = form.querySelector('input[type="email"]');
    const msg = form.querySelector('.waitlist-msg');
    const btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = (input.value || '').trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!email) {
        msg.className = 'waitlist-msg caption-2 error';
        msg.textContent = 'Enter an email address to join early access.';
        input.focus();
        return;
      }
      if (!valid) {
        msg.className = 'waitlist-msg caption-2 error';
        msg.textContent = 'Check that email format and try again.';
        input.focus();
        return;
      }
      msg.className = 'waitlist-msg caption-2 success';
      msg.textContent = `Saved locally for ${email}. Connect your form endpoint before launch.`;
      btn.textContent = 'Added to preview';
      btn.disabled = true;
      btn.style.opacity = '0.72';
      input.value = '';
    });
  });
})();
