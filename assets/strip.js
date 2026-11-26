// Sections sit side by side as slides. Pills, ← →, swipe, keyboard, or #hash.
// Each slide may hold an [data-anim] block; it plays when the slide becomes active.
(() => {
  const strip = document.getElementById('strip'), nav = document.getElementById('strip-nav');
  if (!strip || !nav) return;
  const slides = [...strip.children];
  const shell = nav.querySelector('.shell');
  shell.innerHTML = `<button class="arrow" data-step="-1" aria-label="Previous slide">←</button>` +
    slides.map((s, i) => `<button role="tab" data-go="${i}"><b>${i + 1}</b>${s.dataset.title || s.id}</button>`).join('') +
    `<button class="arrow" data-step="1" aria-label="Next slide">→</button><span class="count" aria-live="polite"></span>`;
  const pills = [...shell.querySelectorAll('[data-go]')], count = shell.querySelector('.count');
  slides.forEach((s, i) => {
    const inner = s.querySelector('.shell');
    inner.insertAdjacentHTML('beforeend', `<div class="slide-foot"><button data-step="-1" ${i ? '' : 'disabled'}>← ${i ? NXT(slides[i - 1]) : ''}</button><button data-step="1" ${i < slides.length - 1 ? '' : 'disabled'}>${i < slides.length - 1 ? NXT(slides[i + 1]) : ''} →</button></div>`);
  });
  function NXT(s) { return s.dataset.title || s.id; }
  const header = document.querySelector('.site-header');
  let cur = 0;
  const pin = () => { nav.style.top = header.offsetHeight + 'px'; };
  const toTop = () => {
    const y = strip.getBoundingClientRect().top + scrollY - header.offsetHeight - nav.offsetHeight;
    if (Math.abs(scrollY - y) <= 4) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return window.scrollTo({ top: y, behavior: 'instant' });
    const y0 = scrollY, t0 = performance.now(), ms = 450;   // own tween: native smooth scroll is unreliable alongside other scrolls
    const step = now => { const t = Math.min(1, (now - t0) / ms); window.scrollTo({ top: y0 + (y - y0) * (1 - Math.pow(1 - t, 3)), behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    setTimeout(() => { if (Math.abs(scrollY - y) > 4) window.scrollTo({ top: y, behavior: 'instant' }); }, ms + 150);  // background tabs pause rAF
  };
  const fit = () => { strip.style.height = slides[cur].offsetHeight + 'px'; };
  function mark(i) {
    if (i === cur && strip.dataset.ready) return;
    cur = i; strip.dataset.ready = 1;
    pills.forEach((p, k) => { p.classList.toggle('on', k === i); p.setAttribute('aria-selected', k === i); });
    { const p = pills[i], l = p.offsetLeft - shell.offsetLeft; if (l < shell.scrollLeft || l + p.offsetWidth > shell.scrollLeft + shell.clientWidth) shell.scrollTo({ left: l - 40, behavior: 'instant' }); }  // never scrolls the page
    count.textContent = `${i + 1} / ${slides.length}`;
    slides.forEach((s, k) => s.toggleAttribute('inert', k !== i));
    fit();
    if (typeof ANIM !== "undefined") { slides.forEach((s, k) => k !== i && ANIM.stop(s)); ANIM.play(slides[i]); }
    history.replaceState(null, '', '#' + slides[i].id);
  }
  let lock = null;
  const leftOf = i => slides[i].offsetLeft - strip.offsetLeft;
  function go(i, top = true) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    lock = { i, until: performance.now() + 600 };
    const dir = i > cur ? 'from-right' : i < cur ? 'from-left' : '';
    strip.scrollTo({ left: leftOf(i), behavior: 'instant' });   // instant: a smooth one would fight the page scroll
    if (dir) { const sl = slides[i]; sl.classList.remove('from-right', 'from-left'); void sl.offsetWidth; sl.classList.add(dir); }
    mark(i); if (top) toTop();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('#strip-nav button, .slide-foot button');
    if (b) { go(b.dataset.go != null ? +b.dataset.go : cur + +b.dataset.step); return; }
    const a = e.target.closest('a[href^="#"]');
    if (a) { const k = slides.findIndex(s => '#' + s.id === a.getAttribute('href')); if (k >= 0) { e.preventDefault(); go(k); } }
  });
  // a swipe changes slide; a programmatic move is locked until it arrives
  let t; strip.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => {
    if (lock) { if (Math.abs(strip.scrollLeft - leftOf(lock.i)) > 2 && performance.now() < lock.until) return; lock = null; }
    const i = Math.round(strip.scrollLeft / strip.clientWidth); if (i !== cur) mark(i); }, 140); });
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1, false); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1, false); }
  });
  new ResizeObserver(fit).observe(strip);
  slides.forEach(s => new ResizeObserver(() => s === slides[cur] && fit()).observe(s));
  pin(); new ResizeObserver(pin).observe(header);
  window.addEventListener('resize', () => strip.scrollTo({ left: leftOf(cur), behavior: 'instant' }));
  const start = Math.max(0, slides.findIndex(s => '#' + s.id === location.hash));
  window.STRIP = { go, start: () => { strip.scrollTo({ left: leftOf(start), behavior: 'instant' }); mark(start); } };
})();
