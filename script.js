(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE = 'cubic-bezier(0.22, 0.8, 0.24, 1)';

  const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

  /* Scroll progress */
  const progress = $('.progress');
  let ticking = false;
  function onFrame() {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
  }
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
  addEventListener('scroll', requestTick, { passive: true });

  /* Opening: photos float behind the title. Scrolling dives through an eye into About, then gathers the photos up. */
  const opening = $('.opening');
  const hero = $('.hero');
  const sky = $('.sky');
  const shade = $('.shade', sky);
  const about = $('.about');
  const drift = $('.drift');
  const heroText = $('.hero-text');
  const floaters = $$('img', sky);
  const wheel = sky.dataset.photos.split(' ').map((p) => p.split('#'));
  const words = (() => {
    const p = $('p', about);
    p.innerHTML = p.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(' ');
    return $$('.word', p);
  })();
  const smooth = (t) => t * t * (3 - 2 * t);
  const part = (t, from, to) => clamp((t - from) / (to - from));
  let floatTime = 0; // seconds of drifting, which stops when paused
  let sway = { x: 0, y: 0 };
  let dive = 0; // 0 at the title, 1 at About
  let gather = 0; // 0 at About, 1 when the photos are in a pile
  let eyeAt = null;
  function drawSky() {
    const W = sky.offsetWidth;
    const H = sky.offsetHeight;
    const count = W < 700 ? 14 : floaters.length;
    const rush = 0.4 * (1 - clamp(floatTime / 2.4)) ** 3; // the photos fly in when the page opens
    const travel = floatTime * 0.014 - rush + smooth(dive) * 0.75;
    const pull = smooth(gather);
    floaters.forEach((img, k) => {
      img.hidden = k >= count;
      if (img.hidden) return;
      // Each photo comes slowly closer; when it has gone past, it starts again far away as the next one in colour order.
      const run = k / count + travel;
      const lap = Math.floor(run);
      const u = run - lap;
      const n = k + lap * count;
      const [id, colour] = wheel[((n % wheel.length) + wheel.length) % wheel.length];
      if (img.dataset.id !== id) {
        img.dataset.id = id;
        img.style.backgroundColor = `#${colour}`;
        img.src = `./photos/${id}-card.jpg`;
      }
      const near = 1 / (1.55 - 0.8 * u);
      const angle = n * 2.39996;
      const far = 0.3 + 0.7 * ((((n * 0.618) % 1) + 1) % 1);
      const x = (Math.cos(angle) * far * 0.6 * near + Math.sin(floatTime * 0.33 + k * 1.7) * 0.022) * W + sway.x * 26 * near;
      const y = (Math.sin(angle) * far * 0.62 * near + Math.cos(floatTime * 0.27 + k * 2.3) * 0.03) * H + sway.y * 20 * near;
      const mix = (from, to) => (from + (to - from) * pull).toFixed(2);
      const turn = Math.sin(floatTime * 0.23 + k) * 6 + ((k * 7) % 9) - 4;
      const seen = Math.min(u / 0.14, (1 - u) / 0.12, 1) * (0.7 + 0.3 * u);
      img.style.transform = `translate3d(${mix(x, ((k * 5) % 7) - 3)}px, ${mix(y, ((k * 3) % 7) - 3)}px, 0) perspective(900px) rotateX(${mix(Math.sin(floatTime * 0.31 + k * 2) * 16, 0)}deg) rotateY(${mix(Math.cos(floatTime * 0.29 + k * 3) * 20, 0)}deg) rotate(${mix(turn, ((k * 11) % 25) - 12)}deg) scale(${(near + (1 - near) * pull).toFixed(3)})`;
      img.style.opacity = mix(seen, 1);
      img.style.zIndex = Math.round(u * 100);
    });
    shade.style.opacity = (0.85 + part(dive, 0.7, 1) * 0.15 * (1 - pull) - pull * 0.75).toFixed(3);
  }
  // Where the first eye sits, so the dive can aim for its pupil.
  function findEye() {
    heroText.style.transform = '';
    const text = heroText.getBoundingClientRect();
    const eye = $('.eye', heroText).getBoundingClientRect();
    const x = eye.left + eye.width * 0.51;
    const y = eye.top + eye.height * 0.49;
    const box = hero.getBoundingClientRect();
    eyeAt = {
      x: x - text.left, y: y - text.top,
      toX: box.left + box.width / 2 - x, toY: box.top + box.height / 2 - y,
      zoom: Math.max(20, Math.hypot(box.width, box.height) * 0.3 / (eye.width * 0.068)),
    };
  }
  function drawOpening() {
    if (reduced.matches) return;
    if (dive > 0) {
      if (!eyeAt) findEye();
      const t = dive ** 1.25;
      const aim = smooth(part(dive, 0, 0.5));
      heroText.style.transformOrigin = `${eyeAt.x}px ${eyeAt.y}px`;
      heroText.style.transform = `translate(${(eyeAt.toX * aim).toFixed(1)}px, ${(eyeAt.toY * aim).toFixed(1)}px) scale(${(eyeAt.zoom ** t).toFixed(4)})`;
    } else {
      heroText.style.transform = '';
      eyeAt = null;
    }
    heroText.style.opacity = 1 - part(dive, 0.74, 0.9);
    [hero.firstElementChild, drift, $('.cue', hero)].forEach((el) => { el.style.opacity = 1 - part(dive, 0, 0.18); });
    hero.style.pointerEvents = dive > 0.3 ? 'none' : '';
    about.style.opacity = part(dive, 0.86, 0.95) * (1 - part(gather, 0.05, 0.5));
    about.style.transform = `translateY(${(-gather * 22).toFixed(2)}vh) scale(${(0.7 + 0.3 * smooth(part(dive, 0.8, 1))).toFixed(4)})`;
    const lit = part(dive, 0.86, 1) * (words.length + 8);
    words.forEach((w, i) => {
      const on = clamp((lit - i) / 8);
      w.style.opacity = 0.08 + 0.92 * on;
      w.style.transform = on < 1 ? `translateY(${((1 - on) * 0.45).toFixed(3)}em)` : '';
    });
  }
  function clearOpening() {
    dive = 0; gather = 0; eyeAt = null;
    [heroText, about, hero, drift, hero.firstElementChild, $('.cue', hero), ...words].forEach((el) => { el.style.transform = ''; el.style.opacity = ''; el.style.pointerEvents = ''; });
  }
  // The eyes in the title follow the pointer; left alone, they look around. They blink either way.
  const irises = $$('.iris', hero);
  const lids = $$('.lid', hero);
  const look = { x: 0, y: 0, toX: 0, toY: 0, next: 1800, blink: 2600, pointerAt: -1e9 };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !heroSeen) return;
    const [box, other] = $$('.eye', hero).map((eye) => eye.getBoundingClientRect());
    const dx = e.clientX - (box.left + other.right) / 2;
    const dy = e.clientY - (box.top + box.height / 2);
    const far = Math.hypot(dx, dy) || 1;
    const pull = Math.min(1, far / 160);
    look.toX = (dx / far) * pull;
    look.toY = (dy / far) * pull;
    look.pointerAt = performance.now();
  }, { passive: true });
  function moveEyes(now, dt) {
    if (reduced.matches) return;
    if (dive > 0.02) { look.toX = 0; look.toY = 0; } // look straight ahead for the dive
    else if (!paused && now - look.pointerAt > 4000 && now > look.next) {
      const straight = Math.random() < 0.35;
      look.toX = straight ? 0 : Math.random() * 2 - 1;
      look.toY = straight ? 0 : Math.random() * 1.6 - 0.6;
      look.next = now + 900 + Math.random() * 1800;
    }
    const step = 1 - 0.8 ** dt;
    look.x += (look.toX - look.x) * step;
    look.y += (look.toY - look.y) * step;
    const shift = `translate(${(look.x * 17).toFixed(2)} ${(look.y * 9).toFixed(2)})`;
    irises.forEach((iris) => iris.setAttribute('transform', shift));
    if (!paused && dive < 0.02 && now > look.blink) {
      const shut = [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0.02)', offset: 0.4 }, { transform: 'scaleY(0.02)', offset: 0.55 }, { transform: 'scaleY(1)' }];
      lids.forEach((lid) => lid.animate(shut, { duration: 260, easing: 'ease-in-out' }));
      look.blink = now + (Math.random() < 0.2 ? 380 : 2600 + Math.random() * 3200);
    }
  }
  let paused = false;
  let heroSeen = true;
  let lastTime = 0;
  let openingFrame = 0;
  function playOpening(now) {
    openingFrame = 0;
    const ms = Math.min(now - lastTime, 50);
    const dt = ms / 16.7;
    lastTime = now;
    if (reduced.matches) { floatTime = 60; drawSky(); return; }
    if (!paused) floatTime += ms / 1000;
    // Scroll position: 1.3 screens of diving, a rest at About, then 0.6 of gathering up (the CSS height is 330vh).
    const screen = sky.offsetHeight;
    const gone = -opening.getBoundingClientRect().top / screen;
    const glide = 1 - Math.exp(-Math.max(now - glideAt, 8) / 90);
    glideAt = now;
    const settle = (from, to) => (Math.abs(to - from) < 0.0005 ? to : from + (to - from) * glide);
    dive = settle(dive, clamp(gone / 1.3));
    gather = settle(gather, clamp((gone - 1.7) / 0.6));
    moveEyes(now, dt);
    const pointer = now - look.pointerAt < 4000 && !paused;
    sway.x += ((pointer ? -look.toX : 0) - sway.x) * 0.04 * dt;
    sway.y += ((pointer ? -look.toY : 0) - sway.y) * 0.04 * dt;
    drawSky();
    drawOpening();
    if (heroSeen && !document.hidden) openingFrame = requestAnimationFrame(playOpening);
  }
  let glideAt = 0;
  const startOpening = () => { if (!openingFrame) { lastTime = performance.now(); openingFrame = requestAnimationFrame(playOpening); } };
  new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; if (heroSeen) startOpening(); }).observe(opening);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && heroSeen) startOpening(); });
  addEventListener('resize', () => { eyeAt = null; startOpening(); });
  reduced.addEventListener('change', () => { clearOpening(); startOpening(); });
  hero.addEventListener('focusin', () => { if (dive > 0.3) scrollTo({ top: 0, behavior: 'instant' }); });
  const titles = new IntersectionObserver((entries) => entries.filter((e) => e.isIntersecting).forEach((e) => { e.target.classList.add('seen'); titles.unobserve(e.target); }), { rootMargin: '0px 0px -12% 0px' });
  $$('.rise').forEach((t) => titles.observe(t));
  drift.addEventListener('click', () => {
    paused = !paused;
    drift.setAttribute('aria-pressed', paused);
  });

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

  /* "All" as a scroll sequence: one photo at a time, with a different move into each next one */
  const story = $('.story');
  const slidesBox = $('.slides', story);
  const storyOpen = $('.story-open', story);
  const STEP = 0.7; // screens of scrolling per photo
  const HOLD = 0.34; // share of each step where the photo rests
  const storyCards = [...cards]; // section by section, in page order
  const slides = storyCards.map((card) => {
    const el = document.createElement('div');
    el.className = 'slide';
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    const frame = $('.frame', card);
    if (frame.dataset.tiny) el.style.setProperty('--tiny', `url("${frame.dataset.tiny}")`);
    el.append(img);
    return { el, img, frame, ratio: $('img', card).getAttribute('width') / $('img', card).getAttribute('height') };
  });
  slidesBox.append(...slides.map((s) => s.el));
  let telling = false;
  let shown = 0; // smoothed position, in photos
  let labelled = -1;
  let storyFrame = 0;
  let storyTime = 0;
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const pct = (n) => `${(n * 100).toFixed(2)}%`;
  // Each move gets eased progress t and returns styles for [old photo, new photo]; "over" keeps the old one on top.
  const MOVES = [
    // fly through the old photo
    (t) => ({ over: true, old: { transform: `scale(${1 + t * 2.4})`, opacity: 1 - clamp((t - 0.35) / 0.55) }, next: { transform: `scale(${0.8 + t * 0.2})` } }),
    // open like a lens
    (t) => ({ old: { transform: `scale(${1 + t * 0.14})` }, next: { clipPath: `circle(${pct(t * 0.78)} at 50% 45%)`, transform: `scale(${1.25 - t * 0.25})` } }),
    // curtain from the right
    (t) => ({ old: { transform: `translateX(${pct(-t * 0.22)})` }, next: { clipPath: `inset(0 0 0 ${pct(1 - t)})`, transform: `translateX(${pct((1 - t) * 0.12)})` } }),
    // the old photo tips back into a card and falls away
    (t) => ({ over: true, old: { transform: `perspective(1200px) translateY(${pct(t * t * -1.15)}) rotateX(${t * 38}deg) scale(${1 - t * 0.45})`, opacity: 1 - clamp((t - 0.75) / 0.25) }, next: { transform: `scale(${1.2 - t * 0.2})` } }),
    // doors open from the middle
    (t) => ({ old: { transform: `scale(${1 - t * 0.08})`, opacity: 1 - t * 0.5 }, next: { clipPath: `inset(0 ${pct((1 - t) / 2)})`, transform: `scale(${1.3 - t * 0.3})` } }),
    // slanted wipe
    (t) => { const x = t * 1.4; return { old: { transform: `scale(${1 + t * 0.1})` }, next: { clipPath: `polygon(0 0, ${pct(x)} 0, ${pct(x - 0.4)} 100%, 0 100%)`, transform: `scale(${1.16 - t * 0.16})` } }; },
    // a small card rises and grows to fill the screen
    (t) => ({ old: { transform: `scale(${1 - t * 0.12})`, opacity: 1 - t * 0.6 }, next: { clipPath: `inset(${pct((1 - t) * 0.3)} ${pct((1 - t) * 0.36)})`, transform: `translateY(${pct((1 - t) * 0.75)})` } }),
    // turn like the side of a cube
    (t) => ({ old: { transform: `perspective(1600px) translateX(${pct(-t)}) rotateY(${-t * 60}deg)`, transformOrigin: '100% 50%' }, next: { transform: `perspective(1600px) translateX(${pct(1 - t)}) rotateY(${(1 - t) * 60}deg)`, transformOrigin: '0 50%' } }),
  ];
  const RESET = { transform: '', opacity: '', clipPath: '', transformOrigin: '', zIndex: '' };
  const drawn = new Set();
  function need(i) {
    const s = slides[i];
    if (!s || s.img.src) return;
    const t = $('img', s.frame);
    s.img.sizes = s.el.classList.contains('fill') ? `max(100vw, ${Math.round(s.ratio * 100)}vh)` : `min(100vw, ${Math.round(s.ratio * 100)}vh)`;
    s.img.srcset = t.srcset;
    s.img.src = s.frame.dataset.full;
  }
  function drawStory(now) {
    storyFrame = 0;
    const dt = clamp(now - storyTime, 8, 100);
    storyTime = now;
    if (!telling) return;
    const top = story.getBoundingClientRect().top;
    const step = innerHeight * STEP;
    const target = clamp(-top / step, 0, slides.length - 1);
    // Glide to the scroll position, but jump if it is far away.
    shown = Math.abs(target - shown) > 3 ? target : shown + (target - shown) * (1 - Math.exp(-dt / 95));
    if (Math.abs(target - shown) < 0.0008) shown = target;
    const i = Math.min(Math.floor(shown), slides.length - 1);
    const part = shown - i;
    const t = ease(clamp((part - HOLD) / (1 - HOLD)));
    const move = MOVES[i % MOVES.length](t);
    const live = new Set([i]);
    if (t > 0 && slides[i + 1]) live.add(i + 1);
    drawn.forEach((k) => { if (!live.has(k)) { Object.assign(slides[k].el.style, RESET); slides[k].el.style.visibility = ''; drawn.delete(k); } });
    live.forEach((k) => { drawn.add(k); slides[k].el.style.visibility = 'visible'; });
    Object.assign(slides[i].el.style, RESET, t > 0 ? move.old : {}, { zIndex: move.over ? 2 : 1 });
    if (live.has(i + 1)) Object.assign(slides[i + 1].el.style, RESET, move.next, { zIndex: move.over ? 1 : 2 });
    // The photo keeps creeping in while it rests.
    slides[i].img.style.transform = `scale(${1 + part * 0.05})`;
    if (slides[i + 1]) slides[i + 1].img.style.transform = '';
    // The very first photo grows from a card as the sequence scrolls into view.
    if (top > 0) {
      const k = clamp(top / innerHeight);
      slides[0].el.style.clipPath = `inset(${pct(k * 0.2)} ${pct(k * 0.36)})`;
    }
    for (let k = i - 1; k <= i + 3; k++) need(k);
    label(t > 0.5 ? Math.min(i + 1, slides.length - 1) : i);
    if (shown !== target) requestStory();
  }
  const requestStory = () => { if (telling && !storyFrame) storyFrame = requestAnimationFrame(drawStory); };
  // A new section announces itself with its name across the screen.
  const chapterText = $('.story-chapter', story);
  function chapter(type) {
    if (chapterText.textContent === type) return;
    chapterText.textContent = type;
    chapterText.getAnimations().forEach((a) => a.cancel());
    chapterText.animate([
      { opacity: 0, transform: 'scale(1.35)', letterSpacing: '0.12em' },
      { opacity: 1, transform: 'scale(1)', letterSpacing: '-0.04em', offset: 0.35 },
      { opacity: 1, transform: 'scale(0.98)', letterSpacing: '-0.04em', offset: 0.65 },
      { opacity: 0, transform: 'scale(0.9)', letterSpacing: '-0.04em' },
    ], { duration: 1500, easing: 'ease-out' });
  }
  function label(i) {
    if (i === labelled) return;
    labelled = i;
    const card = storyCards[i];
    const type = $('h3', groupOf(card)).textContent;
    chapter(type);
    const event = $('.event', card).textContent;
    const text = $('.story-event', story);
    $('.story-type', story).textContent = type;
    if (text.textContent !== event) {
      text.textContent = event;
      text.animate([{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(60%)' }, { clipPath: 'inset(0 0 -20% 0)', transform: 'none' }], { duration: 520, easing: EASE });
    }
    $('.story-count', story).textContent = `${i + 1} / ${slides.length}`;
    storyOpen.setAttribute('aria-label', $('.frame', card).getAttribute('aria-label'));
  }
  function sizeStory() {
    // Fill the screen when little would be cropped; otherwise show the whole photo.
    const screen = innerWidth / innerHeight;
    slides.forEach((s) => s.el.classList.toggle('fill', Math.min(s.ratio / screen, screen / s.ratio) > 0.62));
    story.style.height = `${Math.round(innerHeight * (1 + STEP * (slides.length - 1) + 0.25))}px`;
    requestStory();
  }
  function tell(on) {
    telling = on;
    story.hidden = !on;
    work.classList.toggle('telling', on);
    if (on) { labelled = -1; chapterText.textContent = ''; sizeStory(); }
  }
  const storyTop = (i) => story.getBoundingClientRect().top + scrollY + innerHeight * STEP * i + 2;
  addEventListener('scroll', requestStory, { passive: true });
  let storyWidth = innerWidth;
  let storyHeight = innerHeight;
  addEventListener('resize', () => {
    // Phones change height when the address bar hides; ignore that so the photos don't jump.
    if (innerWidth === storyWidth && Math.abs(innerHeight - storyHeight) < 140) return;
    storyWidth = innerWidth; storyHeight = innerHeight;
    if (!telling) return;
    const keep = Math.round(shown);
    const inside = story.getBoundingClientRect().top < 0;
    sizeStory();
    if (inside) scrollTo({ top: storyTop(keep), behavior: 'instant' });
  });

  /* Filters, with FLIP movement for the cards that stay */
  const filterButtons = $$('.filters button');
  let filterRun = 0;
  async function applyFilter(name) {
    const run = ++filterRun;
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === name));
    const asStory = name === 'all' && !reduced.matches;
    const matches = (g) => !asStory && (name === 'all' || g.dataset.type === name);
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
    tell(asStory);
    layout();
    // Go back to the start of the photos if the page was scrolled past it.
    const start = $('#work-title').getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle($('.filters')).marginTop);
    if (scrollY > start) scrollTo({ top: asStory ? storyTop(0) : start, behavior: 'instant' });
    if (animate) visible().forEach((c) => {
      const now = c.getBoundingClientRect();
      const old = before.get(c);
      if (!near(now)) return;
      if (old && near(old)) c.animate([{ transformOrigin: '0 0', transform: `translate(${old.left - now.left}px, ${old.top - now.top}px) scale(${old.width / now.width})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 600, easing: EASE });
      else c.animate([{ opacity: 0, transform: 'scale(0.97)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: EASE });
    });
    $('#filter-status').textContent = `${asStory ? slides.length : visible().length} photographs shown`;
  }
  filterButtons.forEach((b) => b.addEventListener('click', () => applyFilter(b.dataset.filter)));
  if (!reduced.matches) { groups.forEach((g) => { g.hidden = true; }); tell(true); }
  reduced.addEventListener('change', () => applyFilter($('.filters [aria-pressed="true"]').dataset.filter));
  // Clicks and arrow keys scroll to the next or previous photo, so the same transitions play.
  let goal = null;
  let goalTimer = 0;
  function turnPage(by) {
    const from = goal === null ? Math.round(shown) : goal;
    const next = (from + by + slides.length) % slides.length;
    goal = next;
    clearTimeout(goalTimer);
    goalTimer = setTimeout(() => { goal = null; }, 900);
    scrollTo({ top: storyTop(next), behavior: Math.abs(next - from) > 1 ? 'instant' : 'smooth' });
    $('#filter-status').textContent = `Photo ${next + 1} of ${slides.length}: ${$('img', storyCards[next]).alt}`;
  }
  $('.story-prev', story).addEventListener('click', () => turnPage(-1));
  $('.story-next', story).addEventListener('click', () => turnPage(1));
  addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey || !telling || $('.lightbox').open) return;
    const r = story.getBoundingClientRect();
    if (r.top > innerHeight / 2 || r.bottom < innerHeight / 2) return;
    e.preventDefault();
    turnPage(e.key === 'ArrowLeft' ? -1 : 1);
  });
  storyOpen.addEventListener('click', () => { if (storyCards[labelled]) open(storyCards[labelled]); });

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
    if (!a.width || !b.width || a.bottom < 0 || a.top > innerHeight) return { opacity: 0, transform: 'scale(0.97)' };
    return { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` };
  }
  function open(card) {
    set = telling ? storyCards : visible();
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
    if (telling) {
      scrollTo({ top: storyTop(index), behavior: 'instant' });
      storyOpen.focus({ preventScroll: true });
      return;
    }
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
