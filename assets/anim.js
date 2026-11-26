// Animations shown first on each slide. Each one reads the run's numbers from
// site.json (NX.data), restarts when its slide becomes active, and stops when
// it leaves. With reduced motion, each one renders its final state at once.
const ANIM = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const reg = {};
  const sleep = (ms, tok) => new Promise(r => setTimeout(r, RM ? 0 : ms)).then(() => tok.alive);
  const tween = (ms, fn, tok) => new Promise(res => {
    if (RM) { fn(1); return res(tok.alive); }
    const t0 = performance.now();
    const step = now => {
      if (!tok.alive) return res(false);
      const t = Math.min(1, (now - t0) / ms); fn(1 - Math.pow(1 - t, 3));
      t < 1 ? requestAnimationFrame(step) : res(true);
    };
    requestAnimationFrame(step);
  });
  const svg = (w, h) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('role', 'img'); return s; };
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) k === 'text' ? (e.textContent = attrs[k]) : e.setAttribute(k, attrs[k]);
    parent && parent.appendChild(e); return e;
  };
  const n = x => Number(x).toLocaleString('en-GB');

  function play(slide) {
    slide.querySelectorAll('[data-anim]').forEach(host => {
      stopHost(host);
      const tok = { alive: true }; host._tok = tok;
      const f = reg[host.dataset.anim]; if (!f) return;
      host.innerHTML = '';
      const body = document.createElement('div'); host.appendChild(body);
      if (!RM) {
        const b = document.createElement('button'); b.className = 'replay'; b.type = 'button'; b.textContent = '↻ Replay';
        b.onclick = () => play({ querySelectorAll: () => [host] }); host.appendChild(b);
      }
      NX.load().then(d => f(body, d, tok)).catch(() => {});
    });
  }
  function stopHost(h) { if (h._tok) h._tok.alive = false; }
  function stop(slide) { slide.querySelectorAll('[data-anim]').forEach(stopHost); }

  // 1 · the path: rows flow through five stages; bad rows are caught on the way
  reg.path = async (host, d, tok) => {
    const s = svg(1000, 210); host.appendChild(s);
    const X = [110, 305, 500, 695, 890], L = ['LAND', 'STANDARDISE', 'MODEL', 'PROVE', 'EXPLAIN'];
    el('line', { x1: 0, y1: 70, x2: 1000, y2: 70, class: 'svg-line', 'stroke-width': 2, 'stroke-dasharray': '4 6' }, s);
    X.forEach((x, i) => {
      el('rect', { x: x - 82, y: 120, width: 164, height: 54, rx: 12, class: 'svg-box' }, s);
      el('text', { x, y: 146, 'text-anchor': 'middle', class: 'svg-ink', 'font-size': 15, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: L[i] }, s);
      el('text', { x, y: 164, 'text-anchor': 'middle', class: 'svg-muted', 'font-size': 11, text: ['keyed on txn_id', 'CRM ↔ core', 'SCD2 history', 'complete + reconciled', 'metric contracts'][i] }, s);
      el('line', { x1: x, y1: 78, x2: x, y2: 118, class: 'svg-line', 'stroke-width': 2 }, s);
    });
    const kept = el('text', { x: 995, y: 24, 'text-anchor': 'end', class: 'svg-ink', 'font-size': 16, 'font-weight': 700, text: 'trusted rows: 0' }, s);
    const caught = el('text', { x: 5, y: 24, class: 'svg-muted', 'font-size': 13, text: '' }, s);
    if (RM) { kept.textContent = `trusted rows: ${n(d.landing.rows_kept)}`; caught.textContent = '6 problem types caught'; return; }
    const parts = []; let k = 0, last = 0, count = 0;
    const kinds = ['ok', 'ok', 'ok', 'dup', 'ok', 'name', 'ok', 'late', 'ok', 'ok', 'pii', 'ok'];
    const note = (x, txt, col) => { const t = el('text', { x, y: 52, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: col, text: txt }, s); setTimeout(() => t.remove(), 1100); };
    const frame = now => {
      if (!tok.alive) return;
      if (now - last > 330) {
        last = now; const kind = kinds[k++ % kinds.length];
        parts.push({ x: -10, kind, held: 0, c: el('circle', { cx: -10, cy: 70, r: 7, style: `fill:${kind === 'ok' ? 'var(--accent)' : kind === 'late' || kind === 'name' ? 'var(--warn)' : 'var(--bad)'}` }, s) });
      }
      for (const p of parts) {
        if (p.dead) continue;
        if (p.held > now) continue;
        p.x += 3.2;
        if (p.kind === 'dup' && p.x >= X[0]) { p.dead = 1; p.c.remove(); note(X[0], 're-sent ✗', 'var(--bad)'); continue; }
        if (p.kind === 'name' && p.x >= X[1]) { p.kind = 'ok'; p.c.style.fill = 'var(--accent)'; note(X[1], 'matched ✓', 'var(--accent)'); }
        if (p.kind === 'pii' && p.x >= X[2]) { p.kind = 'ok'; p.c.style.fill = 'var(--accent)'; note(X[2], 'PII masked', 'var(--accent)'); }
        if (p.kind === 'late' && p.x >= X[3]) { p.held = now + 1200; p.kind = 'ok'; note(X[3], 'held, then published', 'var(--warn)'); setTimeout(() => tok.alive && (p.c.style.fill = 'var(--accent)'), 1200); }
        if (p.x > 1010) { p.dead = 1; p.c.remove(); count++; kept.textContent = `trusted rows: ${n(count)}`; continue; }
        p.c.setAttribute('cx', p.x);
      }
      caught.textContent = 'red = problem row · amber = fixed on the way';
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  // 2 · six problems flip from "as found" to "fixed"
  reg.six = async (host, d, tok) => {
    const g = document.createElement('div'); g.className = 'tiles6'; host.appendChild(g);
    const short = ['Counted once', 'Month-end close', 'CRM linked', 'History kept', 'No raw PII', 'One meaning'];
    const tiles = d.scorecard.map((s, i) => { const t = document.createElement('div'); t.className = 'tile6'; t.innerHTML = `<small>${i + 1} · ${short[i]}</small><b>${s.before}</b>`; g.appendChild(t); return t; });
    if (!await sleep(700, tok)) return;
    for (let i = 0; i < tiles.length; i++) {
      tiles[i].classList.add('fixed'); tiles[i].querySelector('b').textContent = '✓ ' + d.scorecard[i].after;
      if (!await sleep(550, tok)) return;
    }
  };

  // 3 · Lifepal before → after bars
  reg.bars = async (host, d, tok) => {
    const rows = [
      ['Reporting delay', 1440, 5, '24 h', '< 5 min'], ['Nightly batch', 360, 90, '6 h', '90 min'],
      ['Monthly cost', 19, 11, '$19K', '$11K'], ['Ad-hoc requests', 100, 40, '100%', '−60%'], ['Trust escalations', 100, 40, '100%', '−60%'],
    ];
    const els = rows.map(r => {
      const row = document.createElement('div'); row.className = 'barrow';
      row.innerHTML = `<span>${r[0]}</span><div class="track"><div class="fillb"></div></div><span class="val">${r[3]}</span>`;
      host.appendChild(row); return row;
    });
    const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = 'Lifepal, before → after. Bars are to scale.'; host.appendChild(cap);
    if (!await sleep(500, tok)) return;
    for (let i = 0; i < rows.length; i++) {
      const f = els[i].querySelector('.fillb'), v = els[i].querySelector('.val');
      f.style.width = Math.max(1, rows[i][2] / rows[i][1] * 100) + '%'; f.classList.add('done'); v.textContent = rows[i][4];
      if (!await sleep(380, tok)) return;
    }
  };

  // 4 · the last run: steps grow in order, then quality rules tick
  reg.run = async (host, d, tok) => {
    const total = d.steps.reduce((a, s) => a + s.ms, 0);
    const els = d.steps.map(s => {
      const row = document.createElement('div'); row.className = 'barrow';
      row.innerHTML = `<span>${s.step.split(':')[0]}</span><div class="track"><div class="fillb done" style="width:0%"></div></div><span class="val">0 ms</span>`;
      host.appendChild(row); return row;
    });
    const q = document.createElement('div'); q.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:10px'; host.appendChild(q);
    const max = Math.max(...d.steps.map(s => s.ms));
    for (let i = 0; i < d.steps.length; i++) {
      const s = d.steps[i], f = els[i].querySelector('.fillb'), v = els[i].querySelector('.val');
      if (!await tween(Math.max(250, s.ms / total * 2600), t => { f.style.width = (t * s.ms / max * 100) + '%'; v.textContent = (t * s.ms).toFixed(1) + ' ms'; }, tok)) return;
    }
    for (const r of d.quality) {
      const c = document.createElement('span'); c.className = 'chip'; c.textContent = '✓ ' + r.rule; q.appendChild(c);
      if (!await sleep(160, tok)) return;
    }
  };

  // 5 · governed AI: three questions meet four gates
  reg.gates = async (host, d, tok) => {
    const s = svg(1000, 230); host.appendChild(s);
    const G = [270, 420, 570, 720], GL = ['REDACT', 'FILTER', 'RETRIEVE', 'GUARD'];
    G.forEach((x, i) => {
      el('rect', { x: x - 6, y: 30, width: 12, height: 180, rx: 6, class: 'svg-box' }, s);
      el('text', { x, y: 20, 'text-anchor': 'middle', class: 'svg-ink', 'font-size': 14, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: GL[i] }, s);
    });
    const lanes = [
      { y: 70, q: '07700 900123: freeze my card?', stop: 4, out: '✓ answer · POL-001', red: '[PHONE]: freeze my card?' },
      { y: 130, q: 'fraud thresholds? (chatbot)', stop: 1, out: '✗ no access → routed' },
      { y: 190, q: "the CEO's salary?", stop: 3, out: '✗ weak evidence → person' },
    ];
    for (const L of lanes) {
      L.g = el('g', {}, s);
      L.pill = el('rect', { x: 0, y: L.y - 15, width: 230, height: 30, rx: 15, style: 'fill:var(--accent-soft)' }, L.g);
      L.t = el('text', { x: 115, y: L.y + 5, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:var(--accent)', 'font-weight': 600, text: L.q }, L.g);
      L.x = 10;
    }
    const target = L => L.stop === 4 ? 760 : G[L.stop] - 245;
    if (!await sleep(400, tok)) return;
    await Promise.all(lanes.map((L, i) => (async () => {
      if (!await sleep(i * 350, tok)) return;
      const x0 = L.x, x1 = target(L);
      let redacted = false;
      if (!await tween(2600 * (x1 - x0) / 850, t => {
        const x = x0 + (x1 - x0) * t; L.g.setAttribute('transform', `translate(${x},0)`);
        if (L.red && !redacted && x + 230 >= G[0]) { redacted = true; L.t.textContent = L.red; }
      }, tok)) return;
      const bad = L.stop < 4;
      L.pill.style.fill = bad ? 'var(--warn-soft)' : 'var(--accent-soft)'; L.t.style.fill = bad ? 'var(--warn)' : 'var(--accent)';
      L.t.textContent = L.out;
    })()));
  };

  // 6 · FDM lifecycle: a dot travels the five stages
  reg.cycle = async (host, d, tok) => {
    const s = svg(1000, 230); host.appendChild(s);
    const st = [['DISCOVER', 'Workshops'], ['SHAPE & SCOPE', '$11K vs $19K'], ['MOBILISE', '4 → 2 weeks'], ['DELIVER & ASSURE', '500+ gates'], ['BUILD CAPABILITY', '100+ taught']];
    const cx = 500, cy = 112, rx = 400, ry = 78;
    el('ellipse', { cx, cy, rx, ry, fill: 'none', class: 'svg-line', 'stroke-width': 2, 'stroke-dasharray': '3 7' }, s);
    const ang = i => -Math.PI + i * (2 * Math.PI / 5);
    const nodes = st.map((x, i) => {
      const a = ang(i), px = cx + rx * Math.cos(a), py = cy + ry * Math.sin(a);
      const c = el('circle', { cx: px, cy: py, r: 13, class: 'svg-box', 'stroke-width': 2 }, s);
      el('text', { x: px, y: py + (py < cy ? -22 : 34), 'text-anchor': 'middle', class: 'svg-ink', 'font-size': 14, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: x[0] }, s);
      return c;
    });
    const big = el('text', { x: cx, y: cy + 8, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', style: 'fill:var(--mint)', text: '' }, s);
    const dot = el('circle', { r: 8, style: 'fill:var(--mint)' }, s);
    let i = 0;
    while (tok.alive) {
      const a0 = ang(i), a1 = ang(i + 1);
      nodes.forEach((c, k) => c.style.fill = k === i % 5 ? 'var(--mint)' : '');
      big.textContent = st[i % 5][1];
      if (!await sleep(900, tok)) return;
      if (RM) { big.textContent = 'Deliver for the client. Grow the people.'; big.setAttribute('font-size', 22); return; }
      if (!await tween(700, t => { const a = a0 + (a1 - a0) * t; dot.setAttribute('cx', cx + rx * Math.cos(a)); dot.setAttribute('cy', cy + ry * Math.sin(a)); }, tok)) return;
      i++;
    }
  };

  // 7 · the role table: rows land one at a time, with a counter
  reg.rows = async (host, d, tok) => {
    const slide = host.closest('section'), table = slide.querySelector('table');
    const rows = [...table.querySelectorAll('tr')].slice(1);
    const big = document.createElement('div'); big.className = 'big'; big.style.fontSize = '52px'; host.appendChild(big);
    const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = 'client needs, each matched to work I have done'; host.appendChild(cap);
    table.classList.add('rowsrev', 'pre'); rows.forEach(r => r.classList.remove('in'));
    for (let i = 0; i < rows.length; i++) {
      big.textContent = `${i + 1} / ${rows.length}`; rows[i].classList.add('in');
      if (!await sleep(320, tok)) { rows.forEach(r => r.classList.add('in')); return; }
    }
  };

  // 8 · career timeline
  reg.career = async (host, d, tok) => {
    const s = svg(1000, 170); host.appendChild(s);
    const x = y => 70 + (y - 2016) * (840 / 10.9);
    const line = el('line', { x1: x(2016), y1: 70, x2: x(2016), y2: 70, style: 'stroke:var(--accent)', 'stroke-width': 4, 'stroke-linecap': 'round' }, s);
    const hk = el('line', { x1: x(2019), y1: 140, x2: x(2019), y2: 140, style: 'stroke:var(--warn)', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '2 6' }, s);
    el('text', { x: x(2019), y: 162, class: 'svg-muted', 'font-size': 12, text: 'HACKTIV8 instructor · 100+ learners (2019 → now)' }, s);
    const ev = [[2016, 'Astra', 'Software Engineer', -1], [2019.95, 'ATI', 'Data Consultant', 1], [2020.4, 'Deloitte', 'Data Consultant', -1], [2022.4, 'Lifepal', 'Lead Data Engineer', -1], [2026.9, 'FDM', 'next: Senior Consultant', -1]];
    const end = x(2026.9);
    await tween(2200, t => { line.setAttribute('x2', x(2016) + (end - x(2016)) * t); hk.setAttribute('x2', x(2019) + (end - x(2019)) * t); }, tok);
    for (const [y, a, b, side] of ev) {
      if (!tok.alive) return;
      const last = a === 'FDM';
      el('circle', { cx: x(y), cy: 70, r: last ? 10 : 7, style: `fill:${last ? 'var(--mint)' : 'var(--accent)'}` }, s);
      const y1 = side < 0 ? 38 : 100, y2 = side < 0 ? 54 : 116;
      el('text', { x: x(y), y: y1, 'text-anchor': 'middle', class: 'svg-ink', 'font-size': 15, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: a }, s);
      el('text', { x: x(y), y: y2, 'text-anchor': 'middle', class: 'svg-muted', 'font-size': 11, text: b }, s);
      if (!await sleep(250, tok)) return;
    }
  };

  // tech stack: the platform builds up, layer by layer
  reg.stack = async (host, d, tok) => {
    const W = { L: 'Lifepal', D: 'Deloitte', H: 'HACKTIV8' };
    const layers = [
      ['AI & ML', [['RAG copilot', 'L'], ['MCP server', 'L'], ['Embeddings + vector search', 'L'], ['LightGBM / XGBoost', 'L'], ['Evaluation + guardrails', 'L']]],
      ['Serve & BI', [['Power BI', 'L'], ['Tableau', 'L'], ['Superset', 'L'], ['dbt semantic layer', 'L']]],
      ['Quality & governance', [['Great Expectations', 'L'], ['Data contracts', 'L'], ['PII masking + RBAC', 'L'], ['Lineage', 'L']]],
      ['Transform', [['dbt', 'LDH'], ['SQL', 'LDH'], ['Python', 'L'], ['PySpark', 'LH']]],
      ['Store & compute', [['Databricks + Delta Lake', 'LH'], ['Snowflake', 'LD'], ['BigQuery', '']]],
      ['Ingest & orchestrate', [['Kafka + Debezium CDC', 'L'], ['AWS DMS', 'L'], ['Airflow', 'L'], ['Azure Data Factory', '']]],
      ['Cloud & delivery', [['Azure', 'D'], ['AWS', 'LD'], ['Google Cloud (certified)', ''], ['Terraform', 'L'], ['GitHub Actions CI/CD', 'L'], ['Docker', 'L']]],
    ];
    const box = document.createElement('div'); box.style.cssText = 'display:flex;flex-direction:column-reverse;gap:6px'; host.appendChild(box);
    const legend = document.createElement('div'); legend.className = 'cap';
    legend.innerHTML = 'Built bottom-up, like a client platform. Dots show where I used it: <b style="color:var(--accent)">●</b> Lifepal <b style="color:#3aa7ff">●</b> Deloitte <b style="color:var(--warn)">●</b> HACKTIV8 (teaching)';
    host.appendChild(legend);
    const col = { L: 'var(--accent)', D: '#3aa7ff', H: 'var(--warn)' };
    const rows = [...layers].reverse().map(([name, tools]) => {
      const r = document.createElement('div');
      r.style.cssText = 'display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;background:var(--surface2);opacity:0;transform:translateY(14px);transition:opacity .4s,transform .4s';
      r.innerHTML = `<b style="font-family:var(--display);text-transform:uppercase;font-size:16px">${name}</b><div class="tools" style="display:flex;flex-wrap:wrap;gap:6px"></div>`;
      box.appendChild(r);
      return [r, tools];
    });
    for (const [r, tools] of rows) {
      r.style.opacity = 1; r.style.transform = 'none';
      const t = r.querySelector('.tools');
      for (const [tool, where] of tools) {
        const c = document.createElement('span'); c.className = 'chipcol'; c.style.cssText = 'opacity:0;transform:scale(.8)';
        c.innerHTML = `${tool} ${[...where].map(w => `<b title="${W[w]}" style="color:${col[w]}">●</b>`).join('')}`;
        t.appendChild(c);
        requestAnimationFrame(() => { c.style.opacity = 1; c.style.transform = 'none'; });
        if (!await sleep(70, tok)) { host.querySelectorAll('[style*="opacity:0"], [style*="opacity: 0"]').forEach(e => { e.style.opacity = 1; e.style.transform = 'none'; }); return; }
      }
      if (!await sleep(200, tok)) return;
    }
  };

  // hero bullets, one at a time
  reg.bullets = async (host, d, tok) => {
    const items = [...host.closest('.hero').querySelectorAll('.bullets li')];
    items.forEach(li => li.classList.remove('in'));
    for (const li of items) { li.classList.add('in'); if (!await sleep(420, tok)) { items.forEach(l => l.classList.add('in')); return; } }
  };

  // ---------- pipeline page ----------
  // P1 · files arrive; the re-sent one inserts nothing
  reg.land = async (host, d, tok) => {
    const s = svg(1000, 200); host.appendChild(s);
    const days = ['09', '10', '11', '12', '13', '14', '15', '16'];
    el('rect', { x: 20, y: 150, width: 960, height: 34, rx: 10, class: 'svg-box' }, s);
    el('text', { x: 34, y: 172, class: 'svg-muted', 'font-size': 12, text: 'bronze_txn (PRIMARY KEY txn_id)' }, s);
    const cnt = el('text', { x: 966, y: 172, 'text-anchor': 'end', class: 'svg-ink', 'font-size': 13, 'font-weight': 700, text: '' }, s);
    let rows = 0;
    const drop = async (i, label, resend) => {
      const g = el('g', {}, s), x = 30 + i * 106;
      el('rect', { x, y: 0, width: 96, height: 46, rx: 8, style: `fill:${resend ? 'var(--bad-soft)' : 'var(--accent-soft)'}` }, g);
      el('text', { x: x + 48, y: 20, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, style: `fill:${resend ? 'var(--bad)' : 'var(--accent)'}`, text: label }, g);
      el('text', { x: x + 48, y: 36, 'text-anchor': 'middle', 'font-size': 11, class: 'svg-muted', text: resend ? 're-sent copy' : 'daily file' }, g);
      if (!await tween(500, t => g.setAttribute('transform', `translate(0,${t * (resend ? 60 : 98)})`), tok)) return false;
      if (resend) {
        el('text', { x: x + 48, y: 128, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, style: 'fill:var(--bad)', text: `${d.landing.resend.rows} rows · 0 inserted ✗` }, s);
        g.style.opacity = .45; return true;
      }
      rows += 1; cnt.textContent = `${rows} daily files landed · 0 duplicates`; g.style.opacity = .55; return true;
    };
    let slot = 0;
    for (let i = 0; i < days.length; i++) {
      if (!await drop(slot++, `${days[i]} Aug`, false)) return;
      if (days[i] === '14') { if (!await drop(slot++, '12 Aug ↺', true)) return; }
    }
  };
  // P2 · the month-end closes (the page provides replayCloses)
  reg.close = async (host, d, tok) => { if (window.replayCloses) window.replayCloses(tok); };
  // P3 · names normalise and link
  reg.match = async (host, d, tok) => {
    const m = document.createElement('div'); m.className = 'morph';
    m.innerHTML = `<div class="box"><small class="muted">CRM says</small><div class="typed" id="m1"></div></div><span class="arrow">→</span>
      <div class="box"><small class="muted">normalised key</small><div class="typed" id="m2"></div></div><span class="arrow">→</span>
      <div class="box"><small class="muted">core customer · rule</small><div class="typed" id="m3"></div></div>`;
    host.appendChild(m);
    const [a, b, c] = ['#m1', '#m2', '#m3'].map(q => m.querySelector(q));
    const type = async (node, txt) => { for (let i = 0; i <= txt.length; i++) { node.textContent = txt.slice(0, i); if (!await sleep(28, tok)) return false; } return true; };
    while (tok.alive) {
      for (const e of d.matching.examples) {
        a.textContent = b.textContent = c.textContent = '';
        if (!await type(a, `"${e.raw_name}" · ${e.raw_postcode}`)) return;
        if (!await type(b, e.normalised)) return;
        c.innerHTML = `<b class="pass">${e.cust_id}</b> · ${e.rule}`;
        if (RM || !await sleep(1500, tok)) return;
      }
    }
  };
  // P4 · overwritten vs SCD2
  reg.scd = async (host, d, tok) => {
    const ex = d.history.example, mov = ex[1].valid_from.slice(5, 7) * 1;
    const s = svg(1000, 190); host.appendChild(s);
    const mx = m => 150 + (m - 1) * 75;
    for (let m = 1; m <= 12; m++) el('text', { x: mx(m), y: 18, 'text-anchor': 'middle', class: 'svg-muted', 'font-size': 11, text: new Date(2025, m - 1).toLocaleString('en-GB', { month: 'short' }) }, s);
    el('text', { x: 0, y: 70, class: 'svg-ink', 'font-size': 13, 'font-weight': 700, text: 'core banking' }, s);
    el('text', { x: 0, y: 86, class: 'svg-muted', 'font-size': 11, text: '(overwritten)' }, s);
    el('text', { x: 0, y: 140, class: 'svg-ink', 'font-size': 13, 'font-weight': 700, text: 'dim_customer' }, s);
    el('text', { x: 0, y: 156, class: 'svg-muted', 'font-size': 11, text: '(SCD2)' }, s);
    const cur = el('text', { x: 150, y: 78, class: 'svg-ink', 'font-size': 15, 'font-family': 'JetBrains Mono, monospace', text: ex[0].postcode }, s);
    const head = el('line', { x1: mx(1), y1: 28, x2: mx(1), y2: 175, style: 'stroke:var(--mint)', 'stroke-width': 2 }, s);
    const v1 = el('rect', { x: mx(1) - 30, y: 120, width: 0, height: 28, rx: 6, style: 'fill:var(--accent-soft)' }, s);
    const v1t = el('text', { x: mx(1) - 22, y: 139, 'font-size': 12, style: 'fill:var(--accent)', 'font-family': 'JetBrains Mono, monospace', text: ex[0].postcode }, s);
    let v2, v2t;
    await tween(4200, t => {
      const m = 1 + t * 11.4, x = mx(m);
      head.setAttribute('x1', x); head.setAttribute('x2', x);
      if (m < mov) v1.setAttribute('width', x - mx(1) + 30);
      if (m >= mov && !v2) {
        cur.textContent = ex[1].postcode; cur.style.fill = 'var(--warn)';
        v2 = el('rect', { x: mx(mov), y: 120, width: 0, height: 28, rx: 6, style: 'fill:var(--accent-soft)', stroke: 'var(--accent)' }, s);
        v2t = el('text', { x: mx(mov) + 8, y: 139, 'font-size': 12, style: 'fill:var(--accent)', 'font-family': 'JetBrains Mono, monospace', text: ex[1].postcode + ' · current' }, s);
        el('text', { x: mx(mov), y: 108, 'text-anchor': 'middle', 'font-size': 11, style: 'fill:var(--warn)', 'font-weight': 700, text: 'moved · old value lost upstream' }, s);
      }
      if (v2) v2.setAttribute('width', Math.max(0, x - mx(mov)));
    }, tok);
  };
  // P5 · PII columns removed or replaced
  reg.pii = async (host, d, tok) => {
    const wrap = document.createElement('div'); host.appendChild(wrap);
    const piiCols = { name: null, email: 'email_hash', phone: null, postcode: 'district' };
    const chips = d.pii.legacy_columns.map(c => { const s = document.createElement('span'); s.className = 'chipcol' + (c in piiCols ? ' pii' : ''); s.textContent = c; wrap.appendChild(s); return [c, s]; });
    const big = document.createElement('div'); big.className = 'big'; host.appendChild(big);
    const cap = document.createElement('div'); cap.className = 'cap'; host.appendChild(cap);
    big.textContent = n(d.pii.legacy_pii_cells); cap.textContent = 'cells of raw email, phone and postcode in the report everyone reads';
    if (!await sleep(900, tok)) return;
    for (const [c, s] of chips) {
      if (!(c in piiCols)) { s.classList.add('safe'); continue; }
      if (piiCols[c]) { s.textContent = piiCols[c]; s.className = 'chipcol safe'; } else s.classList.add('gone');
      if (!await sleep(380, tok)) return;
    }
    const v = d.pii.legacy_pii_cells;
    await tween(900, t => big.textContent = n(Math.round(v * (1 - t))), tok);
    cap.textContent = 'raw PII cells in gold_customer_360, by pattern scan';
  };
  // P6 · one word, two numbers, two contracts
  reg.metric = async (host, d, tok) => {
    const X = d.metrics;
    const m = document.createElement('div'); m.className = 'morph';
    m.innerHTML = `<div class="box"><small class="muted" id="l1">Finance says "active customers"</small><div class="big" id="n1">0</div></div><span class="arrow" id="ne">≠</span>
      <div class="box"><small class="muted" id="l2">Marketing says "active customers"</small><div class="big" id="n2" style="color:var(--warn)">0</div></div><span class="arrow"></span><div class="box" id="res"><small class="muted">resolution</small><div id="rt">…</div></div>`;
    host.appendChild(m);
    const q = s => m.querySelector(s);
    if (!await tween(1100, t => { q('#n1').textContent = n(Math.round(X.finance_active * t)); q('#n2').textContent = n(Math.round(X.marketing_active * t)); }, tok)) return;
    if (!await sleep(900, tok)) return;
    q('#l1').innerHTML = '<b>active_customer</b> · owner Finance · v1.0'; q('#l2').innerHTML = '<b>engaged_customer</b> · owner Marketing · v1.0';
    q('#ne').textContent = '+'; q('#rt').innerHTML = '<b class="pass">Two metrics, two owners.</b> Both correct, each answering its own question.';
  };

  return { play, stop, reg };
})();
