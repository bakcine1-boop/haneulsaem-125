(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav state, progress, active link */
  const nav = $('#nav'), bar = $('.progress');
  const darkSecs = $$('.eras:not(.eras-b), .mansei, .confluence, .voices, .next, footer, .deep3');
  const links = $$('.nav ul a');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const hero = $('.hero');
  let ticking = false;
  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    const probe = 70;
    const inHero = hero.getBoundingClientRect().bottom > probe;
    const overDark = darkSecs.some(s => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
    const mobile = innerWidth <= 760;
    let solid = !overDark, dark = overDark;
    if (inHero) {
      const ink = $('.hero-ink').getBoundingClientRect();
      solid = false; dark = mobile && ink.top <= probe;
    }
    nav.classList.toggle('solid', solid);
    nav.classList.toggle('dark', dark);
    let cur = null;
    secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = s; });
    const eb = $('.eras-b').getBoundingClientRect(); if (eb.top < innerHeight * 0.35 && eb.bottom > innerHeight * 0.35) cur = $('#eras');
    links.forEach(a => a.classList.toggle('on', !!cur && a.getAttribute('href') === '#' + cur.id));
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* mobile menu */
  const btn = $('.menu-btn'), sheet = $('#sheet');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    sheet.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
  };
  btn.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* reveal */
  const rvs = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rvs.forEach(el => el.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rvs.forEach(el => io.observe(el));
  }
  requestAnimationFrame(() => $$('.hero .rv').forEach(el => el.classList.add('in')));

  /* horizontal timeline */
  const track = $('.track');
  if (track) {
    const items = $$('li', track), pos = $('.cpos');
    const step = () => (items[1] ? items[1].offsetLeft - items[0].offsetLeft : 300);
    const idx = () => Math.min(items.length - 1, Math.round(track.scrollLeft / step()));
    const upd = () => { pos.textContent = `${idx() + 1} / ${items.length}`; };
    $('.cprev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }));
    $('.cnext').addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }));
    track.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: 'smooth' }); }
    });
    // mouse drag
    let down = false, sx = 0, sl = 0, moved = false;
    track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.style.scrollSnapType = 'none'; });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; track.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; track.style.scrollSnapType = ''; const i = idx(); track.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: 'smooth' }); });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    upd();
  }

  /* lightbox */
  const lb = $('#lb'), lbCap = $('#lb figcaption'); const lbImg = document.createElement('img'); lbImg.alt = '';
  let lastFocus = null;
  const openLb = img => {
    lastFocus = document.activeElement; $('#lb figure').prepend(lbImg);
    lbImg.src = img.currentSrc || img.src; lbImg.alt = img.alt;
    const fc = img.closest('figure')?.querySelector('figcaption');
    if (fc) { const bb = fc.querySelector('b'); lbCap.textContent = bb ? bb.textContent.trim() + ' · ' + fc.textContent.replace(bb.textContent, '').trim() : fc.textContent.trim(); } else lbCap.textContent = img.alt;
    lbImg.style.setProperty('--lbw', '');
    lbImg.onload = () => { const w = lbImg.naturalWidth; lbImg.style.setProperty('--lbw', w + 'px'); };
    lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-x').focus();
  };
  const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; lbImg.removeAttribute('src'); lbImg.remove(); if (lastFocus) lastFocus.focus(); };
  $$('img[data-lb]').forEach(img => {
    img.tabIndex = 0; img.setAttribute('role', 'button');
    img.addEventListener('click', () => openLb(img));
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(img); } });
  });
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-x')) closeLb(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!lb.hidden) closeLb(); setMenu(false); } });

  /* confluence lines */
  const cf = $('.cf-map');
  if (cf && reduce) cf.classList.add('in');

  /* youtube click-to-play */
  $$('.yt').forEach(b => {
    const go = () => {
      if (b.classList.contains('on')) return;
      b.classList.add('on');
      const f = document.createElement('iframe');
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen'; f.allowFullscreen = true;
      f.title = b.getAttribute('aria-label') || '영상';
      f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0&playsinline=1`;
      b.innerHTML = ''; b.appendChild(f);
    };
    b.addEventListener('click', go);
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* quiz */
  let score = 0; const sc = $('#qScore');
  $$('.qs li').forEach(li => {
    const ans = +li.dataset.a, bs = $$('button', li);
    bs.forEach((b, i) => b.addEventListener('click', () => {
      if (li.classList.contains('done')) return;
      li.classList.add('done');
      bs.forEach((x, j) => { x.disabled = true; if (j === ans) x.classList.add('right'); });
      if (i === ans) { score++; sc.textContent = score; } else b.classList.add('wrong');
    }));
  });

  /* countdown to 2028-07-06 (KST) */
  const target = new Date('2028-07-06T00:00:00+09:00').getTime();
  const kst = new Date(Date.now() + 9 * 3600000); const today0 = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3600000;
  const days = Math.round((target - today0) / 86400000);
  const txt = days > 0 ? days : (days === 0 ? 'D-Day' : '125');
  ['#dday', '#dday0'].forEach(s => { const el = $(s); if (el) el.textContent = txt; });
  const lbl = $('#ddayLbl'); if (days <= 0 && lbl) lbl.textContent = '창립 125주년을 맞았습니다';
})();
