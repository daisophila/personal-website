(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- theme toggle ---- */
  document.querySelectorAll('.theme-toggle').forEach(btn => btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  }));

  /* ---- nav shadow ---- */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav && nav.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---- scroll reveal ---- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12 });
    revealEls.forEach((el, i) => { el.style.setProperty('--d', (i % 4) * 0.06 + 's'); io.observe(el); });
  } else revealEls.forEach(el => el.classList.add('in'));

  /* ---- scroll spy ---- */
  const links = [...document.querySelectorAll('.nav ul a[href^="#"]')];
  if (links.length && 'IntersectionObserver' in window) {
    const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { links.forEach(l => l.classList.remove('active')); map.get(e.target.id)?.classList.add('active'); }
    }), { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const s = document.getElementById(id); s && spy.observe(s); });
  }

  /* ---- spotlight on research cards ---- */
  document.querySelectorAll('.card').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  /* ---- publication filters ---- */
  const filters = document.querySelectorAll('.filters button');
  filters.forEach(b => b.addEventListener('click', () => {
    filters.forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.filter;
    document.querySelectorAll('.pub').forEach(p => { p.hidden = !(f === 'all' || p.dataset.type === f); });
  }));

  /* ---- news expand ---- */
  const more = document.querySelector('.more-btn');
  if (more) more.addEventListener('click', () => {
    const list = document.querySelector('.news');
    const collapsed = list.classList.toggle('collapsed');
    more.textContent = collapsed ? 'Show all news' : 'Show less';
  });

  /* ---- bibtex copy ---- */
  const copy = document.querySelector('.bib button');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(document.querySelector('.bib pre').innerText); copy.textContent = 'Copied ✓'; }
    catch (e) { copy.textContent = 'Press Ctrl+C'; }
    setTimeout(() => (copy.textContent = 'Copy'), 1600);
  });

  /* ---- hero: a policy field of arrows that steer toward the pointer ---- */
  const cv = document.getElementById('field');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const GAP = 38;
  let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, arrows = [], raf = 0, visible = true;
  const target = { x: -9999, y: -9999, active: false };
  let t0 = performance.now();

  function resize() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / GAP) + 1; rows = Math.ceil(H / GAP) + 1;
    arrows = Array.from({ length: cols * rows }, (_, i) => ({ x: (i % cols) * GAP + GAP / 2, y: ((i / cols) | 0) * GAP + GAP / 2, a: 0 }));
    draw(0);
  }

  function color() {
    return getComputedStyle(root).getPropertyValue('--accent').trim() || '#2b59ff';
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    const c = color();
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineCap = 'round';
    for (const p of arrows) {
      // idle "policy": a slow swirling flow field
      const idle = Math.sin(p.x * .008 + time * .0004) + Math.cos(p.y * .009 - time * .00035);
      let want = idle * 1.1;
      let near = 0;
      if (target.active) {
        const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy);
        near = Math.max(0, 1 - d / 320);
        const aim = Math.atan2(dy, dx);
        // shortest-angle blend toward the pointer
        let diff = aim - want; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        want += diff * near;
      }
      let diff = want - p.a; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      p.a += diff * .12;
      const len = 6 + near * 9;
      const alpha = .14 + near * .6;
      ctx.globalAlpha = alpha; ctx.lineWidth = 1.4 + near * .8;
      const cx = Math.cos(p.a), cy = Math.sin(p.a);
      const x1 = p.x - cx * len / 2, y1 = p.y - cy * len / 2, x2 = p.x + cx * len / 2, y2 = p.y + cy * len / 2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x2, y2, 1.6 + near * 1.2, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (visible && !document.hidden) draw(now - t0);
    raf = requestAnimationFrame(loop);
  }

  const hero = cv.parentElement;
  const setTarget = e => {
    const r = cv.getBoundingClientRect();
    target.x = e.clientX - r.left; target.y = e.clientY - r.top; target.active = true;
  };
  hero.addEventListener('pointermove', setTarget);
  hero.addEventListener('pointerdown', setTarget);
  hero.addEventListener('pointerleave', () => (target.active = false));
  new ResizeObserver(resize).observe(cv);
  new IntersectionObserver(es => (visible = es[0].isIntersecting)).observe(hero);
  new MutationObserver(() => draw(performance.now() - t0)).observe(root, { attributes: true, attributeFilter: ['data-theme'] });

  resize();
  if (!reduced) raf = requestAnimationFrame(loop);
})();
