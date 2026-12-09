(() => {
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: k => { try { sessionStorage.removeItem(k); } catch (e) {} },
  };

  const PAGES = {
    'index.html': ['01', 'Home'],
    'about.html': ['02', 'About'],
    'work.html': ['03', 'Work'],
    'experience.html': ['04', 'Experience'],
    'skills.html': ['05', 'Skills'],
    'contact.html': ['06', 'Contact'],
  };
  const fileOf = href => new URL(href, location.href).pathname.split('/').pop() || 'index.html';
  const ptNum = document.getElementById('ptNum');
  const ptText = document.getElementById('ptText');
  const setLabel = file => {
    const [num, name] = PAGES[file] || ['', ''];
    ptNum.textContent = num ? `(${num})` : '';
    ptText.textContent = name;
  };
  const markReady = delay => setTimeout(() => body.classList.add('ready'), delay);

  /* ---------- 1. Split headlines into words (before anything animates) ---------- */
  document.querySelectorAll('.split').forEach(el => {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const nodes = [...el.childNodes];
    el.textContent = '';
    let i = 0;
    const addWord = content => {
      const w = document.createElement('span');
      w.className = 'w';
      w.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.style.transitionDelay = `${0.15 + i++ * 0.07}s`;
      if (typeof content === 'string') inner.textContent = content; else inner.appendChild(content);
      w.appendChild(inner);
      el.appendChild(w);
      el.appendChild(document.createTextNode(' '));
    };
    nodes.forEach(n => {
      if (n.nodeType === Node.TEXT_NODE) n.textContent.split(/\s+/).filter(Boolean).forEach(addWord);
      else if (n.nodeName === 'BR') el.appendChild(n.cloneNode());
      else n.textContent.split(/\s+/).filter(Boolean).forEach(t => { const c = n.cloneNode(false); c.textContent = t; addWord(c); });
    });
  });

  /* ---------- 2. Entry: first-visit loader, page transition, or plain ---------- */
  const loader = document.getElementById('loader');

  if (root.classList.contains('pt-incoming')) {
    setLabel(store.get('pt-to') || fileOf(location.href));
    store.del('pt-to');
    if (loader) loader.remove();
    setTimeout(() => root.classList.add('pt-out'), reduce ? 0 : 260);
    markReady(reduce ? 0 : 480);
    setTimeout(() => root.classList.remove('pt-incoming', 'pt-out'), reduce ? 60 : 1500);
  } else if (loader && !root.classList.contains('no-loader')) {
    runLoader();
  } else {
    if (loader) loader.remove();
    markReady(80);
  }

  function runLoader() {
    const countEl = document.getElementById('loaderCount');
    const barEl = document.getElementById('loaderBar');
    const DURATION = reduce ? 400 : 2600;
    const t0 = performance.now();
    const ease = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    (function step(now) {
      const k = Math.min((now - t0) / DURATION, 1), e = ease(k);
      countEl.textContent = Math.round(e * 100);
      barEl.style.transform = `scaleX(${e})`;
      if (k < 1) requestAnimationFrame(step);
      else setTimeout(finish, reduce ? 0 : 350);
    })(t0);
    function finish() {
      loader.classList.add('done');
      root.classList.remove('loading-lock');
      store.set('visited', '1');
      markReady(reduce ? 0 : 450);
      setTimeout(() => loader.remove(), 1600);
    }
  }

  /* ---------- 3. Page transitions between pages ---------- */
  let navigating = false;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href');
    if (href === '#') { e.preventDefault(); closeMenu(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    if (!/\.html(#.*)?$/.test(href)) return;
    e.preventDefault();
    if (navigating) return;
    const url = new URL(href, location.href);
    const target = fileOf(url.href);
    if (target === fileOf(location.href)) { closeMenu(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); return; }
    navigating = true;
    setLabel(target);
    store.set('pt-to', target);
    root.classList.remove('pt-incoming', 'pt-out');
    root.classList.add('pt-leaving');
    setTimeout(() => { location.href = url.href; }, reduce ? 60 : 1050);
  });
  // coming back with the browser's back button (page restored from cache)
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    root.classList.remove('pt-leaving', 'pt-incoming', 'pt-out', 'menu-open');
    navigating = false;
    body.classList.add('ready');
  });

  /* ---------- 4. Mobile menu ---------- */
  const menuBtn = document.getElementById('menuBtn');
  const menu = document.getElementById('menu');
  function closeMenu() {
    root.classList.remove('menu-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (menu) menu.setAttribute('aria-hidden', 'true');
  }
  if (menuBtn) menuBtn.addEventListener('click', () => {
    const open = root.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- 5. Scroll reveal + counters ---------- */
  const countUp = el => {
    const to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0, start = performance.now(), dur = 1800;
    (function f(now) {
      const k = Math.min((now - start) / dur, 1), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(f);
    })(start);
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in');
      el.querySelectorAll('.count').forEach(countUp);
      io.unobserve(el);
      setTimeout(() => { el.style.transitionDelay = ''; }, 1600);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  const startReveals = () => document.querySelectorAll('.reveal, .clip').forEach(el => {
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
    const idx = Math.max(sibs.indexOf(el), 0);
    el.style.transitionDelay = `${Math.min(idx, 5) * 0.08}s`;
    io.observe(el);
  });
  // wait until the page is uncovered so reveals are actually seen
  const waitReady = new MutationObserver(() => {
    if (body.classList.contains('ready')) { waitReady.disconnect(); startReveals(); }
  });
  waitReady.observe(body, { attributes: true, attributeFilter: ['class'] });

  /* ---------- 6. Live IST clock ---------- */
  const clock = document.getElementById('clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' });
    const tick = () => (clock.textContent = fmt.format(new Date()));
    tick(); setInterval(tick, 20000);
  }

  /* ---------- 7. Nav hide/show + reading progress ---------- */
  const nav = document.getElementById('nav');
  const progress = document.getElementById('progress');
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('scrolled', y > 40);
    nav.classList.toggle('hide', y > lastY && y > 400 && !root.classList.contains('menu-open'));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 7b. Light / dark theme toggle ---------- */
  const toggle = document.getElementById('themeToggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const syncToggle = () => {
    const dark = root.dataset.theme === 'dark';
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(dark));
      toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    if (metaTheme) metaTheme.setAttribute('content', dark ? '#0f0f0e' : '#f4f1ea');
  };
  const applyTheme = theme => {
    root.dataset.theme = theme;
    try { localStorage.setItem('theme', theme); } catch (e) {}
    syncToggle();
  };
  syncToggle();
  if (toggle) toggle.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    if (reduce) { applyTheme(next); return; }
    if (!document.startViewTransition) {
      // fallback: cross-fade colours
      root.classList.add('theme-anim');
      applyTheme(next);
      setTimeout(() => root.classList.remove('theme-anim'), 600);
      return;
    }
    // circular reveal of the new theme, growing out of the toggle button
    const r = toggle.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => applyTheme(next));
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 800, easing: 'cubic-bezier(.76,0,.24,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
  });
  // follow the system setting until the visitor picks a theme themselves
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    let saved = null;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (!saved) { root.dataset.theme = e.matches ? 'dark' : 'light'; syncToggle(); }
  });

  /* ---------- 8. Cursor, magnetic buttons, 3D tilt ---------- */
  if (finePointer && !reduce) {
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; dot.style.transform = `translate(${mx}px,${my}px)`; });
    (function loop() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(loop);
    })();
    document.querySelectorAll('a, button, .project, .chip, .cell').forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
    });

    document.querySelectorAll('.magnetic').forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const r = btn.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        btn.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1), color .45s';
        btn.style.transform = '';
        setTimeout(() => (btn.style.transition = ''), 600);
      });
    });

    document.querySelectorAll('.tilt').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) translateY(-6px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }
})();
