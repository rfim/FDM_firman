// A slide deck, PowerPoint-style. Each section becomes a fixed 16:9 canvas
// (1280×720, or a 600×900 portrait card on phones) that is scaled to fit the
// window, with zoom (− fit +), fullscreen (F) and speaker notes underneath.
// Inside a canvas, content that is too tall is shrunk to fit, like PPT autofit.
// Pills, ← →, swipe, keyboard, or #hash. A slide's [data-anim] plays when it becomes active.
(() => {
  const strip = document.getElementById('strip'), nav = document.getElementById('strip-nav');
  if (!strip || !nav) return;
  const slides = [...strip.children];
  const shell = nav.querySelector('.shell');
  shell.innerHTML = `<button class="arrow" data-step="-1" aria-label="Previous slide">←</button>` +
    slides.map((s, i) => `<button role="tab" data-go="${i}"><b>${i + 1}</b>${s.dataset.title || s.id}</button>`).join('') +
    `<button class="arrow" data-step="1" aria-label="Next slide">→</button><span class="count" aria-live="polite"></span>` +
    `<span class="zoom" role="group" aria-label="Zoom"><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="0" class="zl" aria-label="Fit to window">Fit</button><button data-zoom="1" aria-label="Zoom in">+</button><button data-fs aria-label="Full screen (F)" title="Full screen (F)">⛶</button><button data-notes-toggle aria-pressed="false" title="Speaker notes (N)">Notes</button>${strip.dataset.voice ? '<button data-voice-toggle aria-pressed="false" title="Voice-over (V): plays each slide and moves on">▶ Voice</button>' : ''}</span>`;
  const pills = [...shell.querySelectorAll('[data-go]')], count = shell.querySelector('.count'), zl = shell.querySelector('.zl');
  const NXT = s => s.dataset.title || s.id;
  const pad2 = n => String(n).padStart(2, '0');

  // build: canvas (title, animation, short bullets) + notes (everything else)
  const frames = slides.map((s, i) => {
    const inner = s.querySelector('.shell');
    const kids = [...inner.children];
    const frame = document.createElement('div'); frame.className = 'frame';
    const canvas = document.createElement('div'); canvas.className = 'canvas';
    const fit = document.createElement('div'); fit.className = 'fit';
    const notes = document.createElement('div'); notes.className = 'notes';
    const head = kids.find(k => k.classList.contains('head'));
    const idx = kids.find(k => k.classList.contains('index'));
    const anim = kids.find(k => k.classList.contains('anim')) || inner.querySelector('[data-canvas]');
    let after = (head || anim) && (head || anim).nextElementSibling;
    if (after && after === anim) after = anim.nextElementSibling;      // title above the animation
    if (after && (after.hasAttribute('data-notes') || after.hidden)) after = null;      // author wants it in the notes, or it's a data source
    // the slide's body: short bullets right after the title, or else its main cards / table
    const bullets = after && after.tagName === 'UL' ? after
      : after && (after.classList.contains('grid') || after.classList.contains('tablewrap')) ? after : null;
    const longP = head ? [...head.querySelectorAll('p')].filter(p => p.textContent.length > 230) : [];
    [idx, head, anim, bullets].forEach(e => e && fit.appendChild(e));
    if (bullets && bullets.tagName === 'UL') bullets.removeAttribute('style'), bullets.className = 'pts';
    if (longP.length) notes.append(...longP);
    kids.forEach(k => { if (!fit.contains(k)) notes.appendChild(k); });
    canvas.appendChild(fit);
    canvas.addEventListener('scroll', () => { canvas.scrollTop = 0; canvas.scrollLeft = 0; });   // focusing a button must not shift the slide
    canvas.insertAdjacentHTML('beforeend', `<div class="cfoot"><span>Vim for FDM · ${NXT(s)}</span><span>${pad2(i + 1)} / ${pad2(slides.length)}</span></div>`);
    frame.appendChild(canvas);
    inner.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = 'stagewrap'; wrap.appendChild(frame);
    inner.appendChild(wrap);
    if (notes.children.length) { notes.insertAdjacentHTML('afterbegin', '<div class="nlabel">Notes</div>'); inner.appendChild(notes); }
    inner.insertAdjacentHTML('beforeend', `<div class="slide-foot"><button data-step="-1" ${i ? '' : 'disabled'}>← ${i ? NXT(slides[i - 1]) : ''}</button><button data-step="1" ${i < slides.length - 1 ? '' : 'disabled'}>${i < slides.length - 1 ? NXT(slides[i + 1]) : ''} →</button></div>`);
    return { frame, canvas, fit, wrap };
  });

  const header = document.querySelector('.site-header');
  let cur = 0, zoom = 1;
  const ZOOMS = [0.6, 0.75, 1, 1.25, 1.5, 2];
  const isFS = () => document.fullscreenElement === strip;
  const DECK = document.body.classList.contains('deck-page');   // one screen: the slide fills the window
  const dims = () => (strip.clientWidth < 700 && !isFS() && (!DECK || strip.clientHeight > strip.clientWidth * 0.9)) ? [600, 900] : [1280, 720];

  // scale one slide's canvas to the window, and shrink its content if it overflows
  function size(k) {
    const { frame, canvas, fit, wrap } = frames[k];
    const [W, H] = dims();
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    canvas.classList.toggle('portrait', W < H);
    // autofit: measure at natural size, then shrink until it fits (wider text → shorter, so iterate)
    const PADX = W < H ? 56 : 112, PADY = W < H ? 110 : 116, room = H - PADY;
    const key = W + 'x' + innerWidth;   // remember the fit, so a slide doesn't jump when its animation replays
    let f = frames[k].key === key ? frames[k].f : 1;
    for (let n = 0; n < 4; n++) {
      fit.style.width = (W - PADX) / f + 'px'; fit.style.transform = f < 1 ? `scale(${f})` : '';
      const h = fit.scrollHeight;
      const nf = Math.min(1, room / h);
      if (Math.abs(nf - f) < 0.01 || (nf > f && frames[k].key === key)) break; f = nf;
    }
    frames[k].f = f; frames[k].key = key;
    fit.style.width = (W - PADX) / f + 'px'; fit.style.transform = f < 1 ? `scale(${f})` : '';
    // fit the window (minus header, pill bar and a margin), then apply the user's zoom
    const aw = isFS() ? innerWidth : (wrap.clientWidth || strip.clientWidth - 32);
    const ah = isFS() ? innerHeight : DECK ? strip.clientHeight - 20 : innerHeight - header.offsetHeight - nav.offsetHeight - 40;
    const s = Math.max(0.2, Math.min(aw / W, Math.max(ah, 240) / H) * (isFS() ? 1 : zoom));
    canvas.style.transform = `scale(${s})`;
    frame.style.width = W * s + 'px'; frame.style.height = H * s + 'px';
  }
  const sizeAll = () => { frames.forEach((_, k) => size(k)); fitH(); };
  const fitH = () => { strip.style.height = isFS() || DECK ? '' : slides[cur].offsetHeight + 'px'; };
  const pin = () => { nav.style.top = header.offsetHeight + 'px'; };
  const toTop = () => {
    if (isFS() || DECK) return;
    const y = strip.getBoundingClientRect().top + scrollY - header.offsetHeight - nav.offsetHeight;
    if (Math.abs(scrollY - y) <= 4) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return window.scrollTo({ top: y, behavior: 'instant' });
    const y0 = scrollY, t0 = performance.now(), ms = 600;   // own tween: native smooth scroll is unreliable alongside other scrolls
    const step = now => { const t = Math.min(1, (now - t0) / ms); window.scrollTo({ top: y0 + (y - y0) * (1 - Math.pow(1 - t, 3)), behavior: 'instant' }); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    setTimeout(() => { if (Math.abs(scrollY - y) > 4) window.scrollTo({ top: y, behavior: 'instant' }); }, ms + 150);  // background tabs pause rAF
  };
  // top-bar shortcuts to the three parts of the role: jump in place, and light up the part you're in
  const partLinks = [...document.querySelectorAll('.site-header nav a[data-part]')];
  const partStart = partLinks.map(a => slides.findIndex(s => s.id === a.dataset.part));
  const partEnd = ['fdm'].map(id => slides.findIndex(s => s.id === id))[0];
  function markPart(i) {
    let on = -1; partStart.forEach((st, k) => { if (st >= 0 && i >= st && (partEnd < 0 || i < partEnd)) on = k; });
    partLinks.forEach((a, k) => k === on ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'));
  }
  partLinks.forEach((a, k) => a.addEventListener('click', e => { if (partStart[k] < 0) return; e.preventDefault(); go(partStart[k]); }));
  function mark(i) {
    if (i === cur && strip.dataset.ready) return;
    cur = i; strip.dataset.ready = 1;
    pills.forEach((p, k) => { p.classList.toggle('on', k === i); p.setAttribute('aria-selected', k === i); });
    { const p = pills[i], l = p.offsetLeft - shell.offsetLeft; if (l < shell.scrollLeft || l + p.offsetWidth > shell.scrollLeft + shell.clientWidth) shell.scrollTo({ left: l - 40, behavior: 'instant' }); }  // never scrolls the page
    count.textContent = `${i + 1} / ${slides.length}`;
    markPart(i);
    slides.forEach((s, k) => s.toggleAttribute('inert', k !== i));
    size(i); fitH();
    if (typeof ANIM !== "undefined") { slides.forEach((s, k) => k !== i && ANIM.stop(s)); ANIM.play(slides[i]); }
    history.replaceState(null, '', '#' + slides[i].id);
    syncArrows();
    if (typeof playVoice === 'function') playVoice(i);
  }
  let lock = null;
  const leftOf = i => slides[i].offsetLeft - strip.offsetLeft;
  function go(i, top = true) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    lock = { i, until: performance.now() + 900 };
    const dir = i > cur ? 'from-right' : i < cur ? 'from-left' : '';
    strip.scrollTo({ left: leftOf(i), behavior: 'instant' });   // instant: a smooth one would fight the page scroll
    if (dir) { const sl = slides[i]; sl.classList.remove('from-right', 'from-left'); void sl.offsetWidth; sl.classList.add(dir); }
    mark(i); if (top) toTop();
  }
  function setZoom(d) {
    if (d === 0) zoom = 1;
    else { const k = ZOOMS.findIndex(z => z >= zoom - 1e-6); zoom = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (k < 0 ? ZOOMS.length - 1 : k) + d))]; }
    zl.textContent = zoom === 1 ? 'Fit' : Math.round(zoom * 100) + '%';
    sizeAll(); strip.scrollTo({ left: leftOf(cur), behavior: 'instant' });
  }
  const fullscreen = () => isFS() ? document.exitFullscreen() : strip.requestFullscreen && strip.requestFullscreen().catch(() => {});
  document.addEventListener('fullscreenchange', () => { requestAnimationFrame(() => { sizeAll(); strip.scrollTo({ left: leftOf(cur), behavior: 'instant' }); }); });

  // voice-over. data-voice is either a folder of per-slide clips (assets/voice/ → intro.mp3 …) or a
  // segments file (assets/voice/segments.json) that maps each slide to a start and end in one recording.
  // It plays when a slide arrives, shows captions, and moves on when the slide's part ends.
  const VOICE = strip.dataset.voice || '';
  const audio = new Audio(); audio.preload = 'auto';
  let voiceOn = false, voiceNext = null, SEG = null, segNow = null;
  const voiceBtns = () => document.querySelectorAll('[data-voice-toggle]');
  const cap = document.createElement('div'); cap.className = 'vcap'; cap.setAttribute('aria-live', 'polite'); cap.hidden = true;
  strip.appendChild(cap);
  const capText = (t) => { cap.textContent = t || ''; cap.hidden = !voiceOn || !t; };
  if (VOICE.endsWith('.json')) fetch(VOICE).then(r => r.json()).then(j => { SEG = j; audio.src = j.src; }).catch(() => {});
  const clipEnded = () => { segNow = null; if (voiceOn && cur < slides.length - 1) voiceNext = setTimeout(() => go(cur + 1, false), 1100); };
  function playVoice(i) {
    clearTimeout(voiceNext); audio.pause(); segNow = null;
    if (!voiceOn || !VOICE) { capText(''); return; }
    if (VOICE.endsWith('.json')) {
      if (!SEG) { setTimeout(() => voiceOn && cur === i && playVoice(i), 400); return; }
      const sg = SEG.segments.find(x => x.id === slides[i].id);
      if (!sg) { capText(''); return; }
      segNow = sg; audio.currentTime = sg.start; audio.play().catch(() => {});
      return;
    }
    audio.src = VOICE + slides[i].id + '.mp3'; audio.currentTime = 0;
    audio.play().catch(() => {});
  }
  // captions follow the spoken paragraph; the slide's part stops at its end time
  audio.addEventListener('timeupdate', () => {
    if (!segNow) return;
    const t = audio.currentTime;
    if (t >= segNow.end) { audio.pause(); capText(''); return clipEnded(); }
    const paras = segNow.text.split('\n'); const total = paras.reduce((a, p) => a + p.length, 0);
    let acc = 0; const pos = (t - segNow.start) / (segNow.end - segNow.start) * total;
    const p = paras.find(x => (acc += x.length) >= pos) || paras[paras.length - 1];
    if (cap.textContent !== p) capText(p);
  });
  audio.addEventListener('ended', () => { if (!SEG) clipEnded(); });
  function toggleVoice(on) {
    voiceOn = on ?? !voiceOn;
    voiceBtns().forEach(b => { b.setAttribute('aria-pressed', voiceOn); b.textContent = b.dataset.label === 'keep' ? (voiceOn ? '❚❚ Pause the voice-over' : '▶ Hear me walk you through it') : (voiceOn ? '❚❚ Voice' : '▶ Voice'); });
    if (voiceOn) playVoice(cur); else { clearTimeout(voiceNext); audio.pause(); capText(''); }
  }
  window.VOICE_TOGGLE = toggleVoice;

  // one-screen extras: side arrows, a notes panel, click or Space to go on
  const notesBtn = shell.querySelector('[data-notes-toggle]');
  const toggleNotes = on => {
    on = on ?? !document.body.classList.contains('show-notes');
    document.body.classList.toggle('show-notes', on); notesBtn.setAttribute('aria-pressed', on);
    document.documentElement.style.setProperty('--notes-top', (nav.getBoundingClientRect().bottom + 8) + 'px');
  };
  let arrows = [];
  if (DECK) {
    strip.insertAdjacentHTML('afterend', '<button class="deck-arrow prev" aria-label="Previous slide">‹</button><button class="deck-arrow next" aria-label="Next slide">›</button>');
    arrows = [...document.querySelectorAll('.deck-arrow')];
    arrows[0].onclick = () => go(cur - 1); arrows[1].onclick = () => go(cur + 1);
  }
  const syncArrows = () => { if (arrows.length) { arrows[0].disabled = cur === 0; arrows[1].disabled = cur === slides.length - 1; } };

  document.addEventListener('click', e => {
    if (e.target.closest('[data-notes-toggle]')) return toggleNotes();
    if (e.target.closest('[data-voice-toggle]')) return toggleVoice();
    if (DECK && e.target.closest('.hstrip .canvas') && !e.target.closest('a, button, input, textarea, select, summary, label, pre, table, .replay')
        && !getSelection().toString()) return go(cur + 1);
    if (e.target.closest('[data-fs]')) return fullscreen();
    const z = e.target.closest('[data-zoom]'); if (z) return setZoom(+z.dataset.zoom);
    const b = e.target.closest('#strip-nav [data-go], #strip-nav [data-step], .slide-foot button');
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
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(cur + 1, false); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1, false); }
    else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); fullscreen(); }
    else if (DECK && e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); go(cur + (e.shiftKey ? -1 : 1), false); }
    else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); toggleNotes(); }
    else if ((e.key === 'v' || e.key === 'V') && VOICE) { e.preventDefault(); toggleVoice(); }
    else if (e.key === 'Escape' && document.body.classList.contains('show-notes')) toggleNotes(false);
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(1); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(-1); }
    else if (e.key === '0') { e.preventDefault(); setZoom(0); }
  });
  // refit when the window changes, or when an animation grows the active slide
  let rt; const refit = () => { clearTimeout(rt); rt = setTimeout(() => { sizeAll(); strip.scrollTo({ left: leftOf(cur), behavior: 'instant' }); }, 120); };
  window.addEventListener('resize', refit);
  frames.forEach(({ fit }, k) => { let ft; new ResizeObserver(() => { clearTimeout(ft); ft = setTimeout(() => k === cur && (size(k), fitH()), 200); }).observe(fit); });
  slides.forEach(s => new ResizeObserver(() => s === slides[cur] && fitH()).observe(s));
  pin(); new ResizeObserver(pin).observe(header);
  const start = Math.max(0, slides.findIndex(s => '#' + s.id === location.hash));
  window.addEventListener('hashchange', () => { const k = slides.findIndex(s => '#' + s.id === location.hash); if (k >= 0 && k !== cur) go(k, false); });
  window.STRIP = { go, start: () => { sizeAll(); strip.scrollTo({ left: leftOf(start), behavior: 'instant' }); mark(start); } };
  if (document.fonts) document.fonts.ready.then(refit);
})();
