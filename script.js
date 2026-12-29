(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = 'cubic-bezier(0.22, 0.8, 0.24, 1)';

  /* Scroll progress and hero parallax */
  const progress = $('.progress');
  const media = $('.hero-media');
  let ticking = false;
  function onFrame() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
    if (reduced.matches) media.style.transform = '';
    else if (scrollY < innerHeight * 1.2) media.style.transform = `translate3d(0, ${(scrollY * 0.22).toFixed(1)}px, 0)`;
  }
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
  addEventListener('scroll', requestTick, { passive: true });

  /* Masonry: pick a column for each card, then span enough 4px rows to fit it */
  const ROW = 4;
  const groups = $$('.group');
  const grids = $$('.grid');
  const cards = $$('.card');
  const inner = (card) => card.firstElementChild;
  const groupOf = (card) => card.closest('.group');
  const visible = () => cards.filter((c) => !groupOf(c).hidden);
  const setSpan = (card) => {
    const gap = parseFloat(getComputedStyle(card.parentElement).columnGap) * 1.4;
    card.style.gridRowEnd = `span ${Math.ceil((inner(card).offsetHeight + gap) / ROW)}`;
  };
  // Choose a column for each photo, then column widths that make every column end on the same line.
  function balance(ratios, widths, extra) {
    const n = widths.length;
    const full = widths.reduce((sum, w) => sum + w, 0);
    const heights = widths.map(() => 0);
    const sums = widths.map(() => 0);
    const counts = widths.map(() => 0);
    const pick = [];
    let best = null;
    let bestCost = Infinity;
    // Skip choices that would stack photos far below the shortest column. Longer sections get less slack, for speed.
    const slack = Math.max(...widths) * (ratios.length > 14 ? 0.3 : 1.1);
    (function tryFrom(i, order) {
      if (order >= bestCost) return;
      if (i === ratios.length) {
        if (counts.includes(0)) return;
        let top = full;
        let under = 0;
        for (let c = 0; c < n; c++) { top += counts[c] * extra / sums[c]; under += 1 / sums[c]; }
        const height = top / under;
        let cost = order;
        const fit = sums.map((sum, c) => (height - counts[c] * extra) / sum);
        for (let c = 0; c < n; c++) cost += Math.abs(Math.log(Math.max(fit[c], 1) / widths[c]));
        if (cost < bestCost) { bestCost = cost; best = { pick: pick.slice(), widths: fit }; }
        return;
      }
      const low = Math.min(...heights);
      for (let c = 0; c < n; c++) {
        if (heights[c] - low > slack) continue;
        const add = widths[c] * ratios[i] + extra;
        const jump = (heights[c] - low) / full * 0.05;
        pick[i] = c;
        heights[c] += add; sums[c] += ratios[i]; counts[c]++;
        tryFrom(i + 1, order + jump);
        heights[c] -= add; sums[c] -= ratios[i]; counts[c]--;
      }
    })(0, 0);
    return best || { pick: ratios.map((r, i) => i % n), widths };
  }
  function layoutGrid(grid) {
    grid.classList.add('masonry');
    // Clear old columns first, or a narrower window would keep an extra one.
    [...grid.children].forEach((c) => { c.style.gridColumn = ''; });
    grid.style.gridTemplateColumns = '';
    const widths = getComputedStyle(grid).gridTemplateColumns.split(' ').map(parseFloat);
    const items = [...grid.children];
    const extra = $('.notes-toggle', grid).offsetHeight + parseFloat(getComputedStyle(grid).columnGap) * 1.4;
    const ratios = items.map((c) => { const i = $('img', c); return i.getAttribute('height') / i.getAttribute('width'); });
    if (widths.length > 1) {
      const plan = balance(ratios, widths, extra);
      grid.style.gridTemplateColumns = plan.widths.map((w) => `minmax(0, ${w.toFixed(2)}fr)`).join(' ');
      plan.pick.forEach((col, i) => { items[i].style.gridColumn = col + 1; });
    }
    items.forEach(setSpan);
  }
  function layout() {
    groups.filter((g) => !g.hidden).forEach((g) => layoutGrid($('.grid', g)));
    requestTick();
  }
  layout();
  const work = $('#work');
  let lastWidth = work.clientWidth;
  new ResizeObserver(() => {
    if (work.clientWidth !== lastWidth) { lastWidth = work.clientWidth; layout(); }
  }).observe(work);
  const cardResize = new ResizeObserver((entries) => entries.forEach((e) => {
    if (e.target.offsetHeight) setSpan(e.target.parentElement);
  }));
  cards.forEach((c) => cardResize.observe(inner(c)));

  /* Staggered reveals */
  const reveal = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--delay', `${Math.min(i, 5) * 0.09}s`);
      e.target.classList.add('seen');
      reveal.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  cards.forEach((c) => reveal.observe(c));

  /* Project notes */
  $$('.notes-toggle').forEach((button) => button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', open);
    document.getElementById(button.getAttribute('aria-controls')).classList.toggle('open', open);
  }));

  /* Filters, with FLIP movement for the cards that stay */
  const filterButtons = $$('.filters button');
  let filterRun = 0;
  async function applyFilter(name) {
    const run = ++filterRun;
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === name));
    const matches = (g) => name === 'all' || g.dataset.type === name;
    const animate = !reduced.matches;
    const near = (r) => r.bottom > -innerHeight && r.top < innerHeight * 2;
    if (animate) {
      const leaving = visible().filter((c) => !matches(groupOf(c)) && near(c.getBoundingClientRect()));
      await Promise.all(leaving.map((c) => c.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.97)' }], { duration: 180, easing: 'ease-out', fill: 'forwards' }).finished));
      if (run !== filterRun) return;
    }
    const before = new Map(visible().map((c) => [c, c.getBoundingClientRect()]));
    cards.forEach((c) => c.getAnimations().forEach((a) => a.cancel()));
    groups.forEach((g) => { g.hidden = !matches(g); });
    layout();
    // Keep the start of the grid in view if the page got shorter.
    const top = $('.filters').getBoundingClientRect().top;
    if (top < 0) scrollBy({ top: top - 16, behavior: 'instant' });
    if (animate) visible().forEach((c) => {
      const now = c.getBoundingClientRect();
      const old = before.get(c);
      if (!near(now)) return;
      if (old && near(old)) c.animate([{ transformOrigin: '0 0', transform: `translate(${old.left - now.left}px, ${old.top - now.top}px) scale(${old.width / now.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 600, easing: EASE });
      else c.animate([{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: EASE });
    });
    $('#filter-status').textContent = `${visible().length} photographs shown`;
  }
  filterButtons.forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.filter)));

  /* Lightbox */
  const box = $('.lightbox');
  const stage = $('.stage', box);
  let set = [];
  let index = 0;
  let current = null;
  const thumb = (card) => $('.frame img', card);
  const wrap = (i) => (i + set.length) % set.length;

  function makeImage(card) {
    const t = thumb(card);
    const img = new Image(t.getAttribute('width'), t.getAttribute('height'));
    img.alt = t.alt;
    img.draggable = false;
    img.src = $('.frame', card).dataset.full;
    return img;
  }
  function describe() {
    const card = set[index];
    $('.lb-title', box).textContent = $('.event', card).textContent;
    $('.lb-meta', box).textContent = $('h3', groupOf(card)).textContent;
    $('.lb-count', box).textContent = `${index + 1} / ${set.length}`;
    [1, -1].forEach((d) => { new Image().src = $('.frame', set[wrap(index + d)]).dataset.full; });
  }
  function fromThumb(img, card) {
    const a = thumb(card).getBoundingClientRect();
    const b = img.getBoundingClientRect();
    if (!b.width || a.bottom < 0 || a.top > innerHeight) return { opacity: 0, transform: 'scale(0.97)' };
    return { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` };
  }
  function open(card) {
    set = visible();
    index = set.indexOf(card);
    current = makeImage(card);
    // Show the grid copy underneath until the large file has loaded.
    current.style.background = `url("${thumb(card).currentSrc || thumb(card).src}") center / cover`;
    stage.replaceChildren(current);
    describe();
    document.documentElement.style.overflow = 'hidden';
    box.showModal();
    if (!reduced.matches) current.animate([fromThumb(current, card), { opacity: 1, transform: 'none' }], { duration: 480, easing: EASE });
  }
  async function step(delta) {
    if (box.classList.contains('closing') || set.length < 2) return;
    index = wrap(index + delta);
    const target = index;
    describe();
    const next = makeImage(set[index]);
    try { await next.decode(); } catch { /* show the alt text if a file is missing */ }
    if (target !== index || !box.open || box.classList.contains('closing')) return;
    const old = [...stage.children];
    current = next;
    stage.append(next);
    if (reduced.matches) { old.forEach((o) => o.remove()); return; }
    next.animate([{ opacity: 0, transform: `translateX(${delta * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE });
    old.forEach((o) => { o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: 'forwards' }).finished.then(() => o.remove(), () => o.remove()); });
  }
  async function close() {
    if (!box.open || box.classList.contains('closing')) return;
    const card = set[index];
    if (!reduced.matches) {
      box.classList.add('closing');
      await current.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, ...fromThumb(current, card) }], { duration: 340, easing: EASE, fill: 'forwards' }).finished.catch(() => {});
    }
    box.classList.remove('closing');
    box.close();
  }
  box.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
    stage.replaceChildren();
    const frame = $('.frame', set[index]);
    frame.focus({ preventScroll: true });
    const r = frame.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) frame.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  box.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  cards.forEach((c) => $('.frame', c).addEventListener('click', () => open(c)));
  $('.lb-prev').addEventListener('click', () => step(-1));
  $('.lb-next').addEventListener('click', () => step(1));
  $('.lb-close').addEventListener('click', close);
  stage.addEventListener('click', (e) => { if (e.target === stage) close(); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  });
  let touch = null;
  stage.addEventListener('touchstart', (e) => { touch = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch[0];
    const dy = e.changedTouches[0].clientY - touch[1];
    touch = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  onFrame();
})();
