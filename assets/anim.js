// Animations shown first on each slide. Each one reads the run's numbers from
// site.json (NX.data), restarts when its slide becomes active, and stops when
// it leaves. With reduced motion, each one renders its final state at once.
const ANIM = (() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const reg = {};
  const SLOW = 1.8;   // presentation pace: every pause and tween runs 1.8× longer
  const sleep = (ms, tok) => new Promise(r => setTimeout(r, RM ? 0 : ms * SLOW)).then(() => tok.alive);
  const tween = (ms, fn, tok) => new Promise(res => {
    if (RM) { fn(1); return res(tok.alive); }
    const t0 = performance.now();
    const step = now => {
      if (!tok.alive) return res(false);
      const t = Math.min(1, (now - t0) / (ms * SLOW)); fn(1 - Math.pow(1 - t, 3));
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

  // ---------- consulting storyline ----------
  // Assess: a MECE map of data and AI consulting. Eight questions in order; each lands in one solution type.
  reg.framework = async (host, d, tok) => {
    const P = [['FOUNDATION', 'can we get, keep and trust the data?', 'var(--warn)', [['Integrate', 'Is every row getting in, once and on time?', 'ingestion · CDC · streaming'], ['Store', 'Is there one right place for it to live?', 'warehouse · lake · lakehouse'], ['Trust', 'Can people trust it, and is it safe?', 'quality · matching · privacy']]],
               ['VALUE', 'what does the business do with it?', 'var(--accent)', [['Report', 'Do they need to see what happened?', 'BI · semantic layer'], ['Predict', 'Do they need to know what will happen?', 'machine learning'], ['Generate', 'Do they need answers in plain language?', 'generative AI · RAG · agents']]],
               ['CHANGE', 'what has to change around it?', '#3aa7ff', [['Modernise', 'Is the platform holding them back?', 'migration · cost'], ['Organise', 'Is the organisation the bottleneck?', 'ownership · skills · roadmap']]]];
    const g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px'; host.appendChild(g);
    let n = 0; const items = [];
    for (const [t, q, c, sols] of P) {
      const col = document.createElement('div'); col.className = 'rise';
      col.innerHTML = `<div style="border-top:6px solid ${c};border-radius:14px;background:var(--surface2);padding:12px 14px;height:100%">
        <div style="font:800 24px var(--display);color:${c}">${t}</div><div class="muted" style="font-size:14px;margin-bottom:6px">${q}</div></div>`;
      const box = col.firstElementChild;
      for (const [name, ques, sub] of sols) {
        n++;
        const r = document.createElement('div'); r.className = 'rise';
        r.style.cssText += ';display:grid;grid-template-columns:30px 1fr;gap:10px;align-items:start;padding:9px 0;border-top:1px solid var(--line)';
        r.innerHTML = `<div style="width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:${c};color:#fff;font:800 15px var(--display)">${n}</div>
          <div><div style="font-size:15px;font-weight:600;line-height:1.3">${ques}</div><div style="font:800 18px var(--display);text-transform:uppercase;margin-top:2px">→ ${name}</div><div class="muted" style="font-size:12.5px">${sub}</div></div>`;
        box.appendChild(r); items.push(r);
      }
      g.appendChild(col); items.unshift(col);
    }
    const cols = [...g.children];
    for (const c of cols) { c.classList.add('in'); if (!await sleep(350, tok)) break; }
    for (const r of items.filter(x => !cols.includes(x))) { r.classList.add('in'); if (!await sleep(420, tok)) { items.forEach(x => x.classList.add('in')); return; } }
    const foot = document.createElement('div'); foot.className = 'rise';
    foot.style.cssText += ';margin-top:12px;padding:10px 14px;border-radius:12px;background:var(--accent-soft);font-size:15px';
    foot.innerHTML = '<b>MECE:</b> each problem lands in exactly one solution type, and the eight cover data and AI consulting. Foundation first: value and change depend on it.';
    host.appendChild(foot); await sleep(100, tok); foot.classList.add('in');
  };

  // On site: how I work inside a client team, from code to handover. Practices from the CV.
  reg.onsite = async (host, d, tok) => {
    const S = [['Version control & review', 'every change in Git, reviewed by a second pair of eyes', '#8e9aa6'],
               ['CI with quality gates', '500+ automated data checks run in CI at Lifepal; a failure blocks the release', 'var(--accent)'],
               ['Contracts at the door', 'data contracts with each source; a breaking change is caught on arrival', '#3aa7ff'],
               ['Monitoring & SLAs', 'freshness and SLA monitoring, lineage you can audit', 'var(--warn)'],
               ['Incidents', 'blameless post-mortems; fix the cause, not the person', 'var(--bad)'],
               ['Handover', 'playbooks and pairing: onboarding from four weeks to two', '#8661c5']];
    const row = document.createElement('div'); row.style.cssText = 'display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:stretch'; host.appendChild(row);
    const els = S.map(([t, s, c], i) => {
      const e = document.createElement('div'); e.className = 'rise';
      e.innerHTML = `<div style="height:100%;border-radius:14px;background:var(--surface2);padding:12px;border-top:6px solid ${c};position:relative">
        <div style="font:800 32px/1 var(--display);color:${c}">${i + 1}</div><div style="font:800 18px/1.1 var(--display);text-transform:uppercase;margin:6px 0">${t}</div>
        <div class="muted" style="font-size:13.5px;line-height:1.4">${s}</div>${i < 5 ? '<div style="position:absolute;right:-12px;top:22px;font-size:18px;color:var(--muted)">›</div>' : ''}</div>`;
      row.appendChild(e); return e;
    });
    for (const e of els) { e.classList.add('in'); if (!await sleep(500, tok)) { els.forEach(x => x.classList.add('in')); return; } }
    const foot = document.createElement('div'); foot.className = 'rise';
    foot.style.cssText += ';margin-top:12px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;font-size:14.5px';
    foot.innerHTML = ['<b>Week one:</b> who decides what, follow the numbers end to end, agree what “done” means.',
      '<b>Every week:</b> a short update to the client lead, risks in the open, decisions written down.',
      '<b>Before I leave:</b> the team ships a change without me, and the runbook is rehearsed.']
      .map(x => `<div style="border-radius:12px;padding:10px 12px;background:var(--accent-soft)">${x}</div>`).join('');
    host.appendChild(foot); await sleep(150, tok); foot.classList.add('in');
  };


  // cards that rise in one at a time (agenda, mentorship, client work)
  const cardsIn = async (host, tok, cols, cards, ms = 550) => {
    const g = document.createElement('div'); g.style.cssText = `display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));gap:14px`; host.appendChild(g);
    const els = cards.map(html => { const c = document.createElement('div'); c.className = 'rise'; c.innerHTML = html; g.appendChild(c); return c; });
    for (const c of els) { c.classList.add('in'); if (!await sleep(ms, tok)) { els.forEach(x => x.classList.add('in')); return els; } }
    return els;
  };
  const count = async (els, tok) => { for (const e of els) { const v = +e.dataset.v; if (!await tween(800, k => e.textContent = Math.round(v * k) + (e.dataset.s || ''), tok)) { els.forEach(x => x.textContent = x.dataset.v + (x.dataset.s || '')); return; } } };

  // Landing: headline, an about card and a photo card with two numbers, then a strip of names and tools
  reg.landing = async (host, d, tok) => {
    host.parentElement.classList.add('bare');
    const ic = n => typeof TECH !== 'undefined' ? TECH.html(n, 18) : '';
    const strip = ['Azure Databricks', 'Azure Data Factory', 'Power BI', 'Snowflake', 'Apache Spark', 'Apache Kafka', 'dbt', 'Python', 'Azure OpenAI', 'Apache Airflow']
      .map(n => `<span class="ld-tool">${ic(n)}${n.replace(/^Azure (?=Databricks|Data Factory)/, '').replace('Apache ', '')}</span>`).join('');
    host.innerHTML = `
      <div class="ld-kick rise"><span>↳</span> Hi, I'm Firman, but you can call me Vim · Senior Consultant, Data &amp; AI</div>
      <h1 class="ld-h rise">Your next data &amp; AI <span class="ld-tile">↳</span> decision<br><span class="ld-g">starts with the real problem</span></h1>
      <p class="ld-sub rise">I'm a data and AI consultant in London. For ten years I've brought data together from different places, shaped it around what the business needs, and made it trustworthy enough to run AI on.</p>
      <div class="ld-row">
        <div class="ld-dark rise">
          <div class="ld-kick light"><span>↳</span> About me</div>
          <div class="ld-dh">Data first.<br><span class="ld-g">Then AI.</span></div>
          <p>Two years at Deloitte with financial services clients, then four leading data at Lifepal, an insurtech. I like solving the messy part: why the numbers don't match, and how to make them something the business can decide with.</p>
          <div class="ld-btns"><button class="ld-btn lime" type="button" data-voice-toggle data-label="keep" aria-pressed="false">▶ Hear me walk you through it</button><a class="ld-btn" href="cv.html">See my CV ↳</a></div>
          <a class="ld-mini" href="#built"><span class="ld-mlogo"><img src="assets/lifepal.png" alt="Lifepal"></span><span><b>Reporting from 24 hours to under 5 minutes</b><em>See details ↳</em></span></a>
        </div>
        <div class="ld-photo rise">
          <img src="assets/vim.jpg" alt="R. Firman Insan Muhammad (Vim)">
          <div class="ld-name"><b>R. Firman Insan Muhammad</b><span>Call me Vim · London</span></div>
          <div class="ld-stats">
            <div class="ld-stat pop"><div class="ld-n"><span class="cv" data-v="10" data-s="+">0+</span></div><div class="ld-l">years in data</div><div class="ld-pill">↑ Deloitte · Lifepal</div></div>
            <div class="ld-stat pop"><div class="ld-n"><span class="cv" data-v="100" data-s="+">0+</span></div><div class="ld-l">learners taught</div><div class="ld-pill">↑ 2 engineers promoted</div></div>
          </div>
        </div>
      </div>
      <div class="ld-marquee rise" aria-label="Tools I use"><div class="ld-track">${strip}${strip}</div></div>`;
    const steps = [...host.querySelectorAll('.rise')];
    for (const e of steps) { e.classList.add('in'); if (!await sleep(260, tok)) { steps.forEach(x => x.classList.add('in')); break; } }
    host.querySelectorAll('.pop').forEach((e, i) => setTimeout(() => e.classList.add('in'), RM ? 0 : 250 * i));
    await count([...host.querySelectorAll('.cv')], tok);
  };

  // Introduction: one sentence, the journey so far (with logos), four numbers
  reg.hello = async (host, d, tok) => {
    host.parentElement.classList.add('bare');
    host.innerHTML = `
      <p class="hi-lede rise">I bring data together from different places, shape it around what the business needs, and keep making it better. Lately that means data platforms, governance, and AI that people can actually trust.</p>
      <div class="hi-path">
        <svg class="hi-line" viewBox="0 0 1000 8" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="4" x2="1000" y2="4" /></svg>
        ${[
          ['2016', 'Astra', 'Software engineer', 'Python pipelines and SQL models', ''],
          ['2019', 'ATI', 'Data consultant', 'Legacy ETL to cloud ELT', ''],
          ['2020', 'Deloitte', 'Data consultant', 'Financial services clients, incl. a national bank', 'assets/deloitte.png'],
          ['2022', 'Lifepal', 'Lead data engineer', 'Leading data at an insurtech', 'assets/lifepal.png'],
          ['next', 'FDM', 'Senior consultant, Data & AI', 'Hopefully', 'assets/fdm-logo.svg'],
        ].map(([y, org, role, what, logo], i) => `<div class="hi-stop rise${i === 4 ? ' next' : ''}">
            <div class="hi-dot"></div><div class="hi-year">${y}</div>
            <div class="hi-card">${logo ? `<span class="hi-logo${i === 4 ? ' dark' : ''}"><img src="${logo}" alt="${org}"></span>` : `<span class="hi-org">${org}</span>`}
              <b>${role}</b><span>${what}</span></div></div>`).join('')}
      </div>
      <div class="hi-stats">
        ${[[10, '+', 'years in data'], [null, '24h → 5m', 'reporting at Lifepal'], [2, '', 'engineers promoted to Senior'], [100, '+', 'learners taught since 2019']]
          .map(([v, s, l]) => `<div class="hi-stat rise"><div class="hi-n">${v === null ? s : `<span class="cv" data-v="${v}" data-s="${s}">0${s}</span>`}</div><div class="hi-l">${l}</div></div>`).join('')}
        <div class="hi-tag rise">London · UK right to work</div>
      </div>`;
    const lede = host.querySelector('.hi-lede'), stops = [...host.querySelectorAll('.hi-stop')], stats = [...host.querySelectorAll('.hi-stat, .hi-tag')];
    const line = host.querySelector('.hi-line line');
    lede.classList.add('in');
    if (!await sleep(500, tok)) return show();
    line.style.strokeDasharray = 1000; line.style.strokeDashoffset = 1000;
    for (let i = 0; i < stops.length; i++) {
      tween(450, k => line.style.strokeDashoffset = 1000 - (i + k) * 250, tok);
      stops[i].classList.add('in');
      if (!await sleep(520, tok)) return show();
    }
    for (const s of stats) { s.classList.add('in'); if (!await sleep(220, tok)) return show(); }
    await count([...host.querySelectorAll('.cv')], tok);
    function show() { [lede, ...stops, ...stats].forEach(e => e.classList.add('in')); line.style.strokeDashoffset = 0; host.querySelectorAll('.cv').forEach(e => e.textContent = e.dataset.v + (e.dataset.s || '')); }
  };

  // Agenda: the three parts of the role
  reg.agenda = async (host, d, tok) => {
    const P = [['1', 'MVP and pre-sales', ['Assess the client’s problem (a MECE map)', 'Generate the solution and an MVP', 'A worked study case: a national bank'], '#assess', 'var(--accent)'],
               ['2', 'Managing the team', ['Mentoring and growing engineers', 'Hiring and assessment', 'Teaching 100+ learners since 2019'], '#mentor', '#3aa7ff'],
               ['3', 'On site with the client', ['Where I’ve done it: Deloitte, ATI, Lifepal', 'How I work: DevOps, CI and quality gates', 'Monitoring, incidents and handover'], '#adhoc', 'var(--warn)']];
    await cardsIn(host, tok, 3, P.map(([n, t, br, h, c]) => `<a href="${h}" style="display:block;height:100%;text-decoration:none;color:inherit;border-radius:16px;padding:18px;background:var(--surface2);border-top:6px solid ${c}">
      <div style="font:800 64px/1 var(--display);color:${c}">${n}</div><div style="font:800 28px/1.05 var(--display);text-transform:uppercase;margin:8px 0 10px">${t}</div>
      ${br.map(b => `<div style="display:flex;gap:8px;align-items:baseline;padding:6px 0;border-top:1px solid var(--line);font-size:15.5px"><span style="color:${c};font-weight:800">↳</span>${b}</div>`).join('')}
      <div style="margin-top:12px;font-weight:700;color:${c}">Go to part ${n} →</div></a>`), 700);
  };

  // Mentorship: real numbers from the CV
  reg.mentor = async (host, d, tok) => {
    const card = (t, sub, col, rows) => `<div style="border-radius:16px;padding:16px;background:var(--surface2);border-top:6px solid ${col};height:100%">
      <div style="font:800 24px var(--display);text-transform:uppercase;color:${col}">${t}</div><div class="muted" style="font-size:13px;margin-bottom:10px">${sub}</div>
      ${rows.map(([v, s, what]) => `<div style="margin-top:12px"><div style="font:800 40px/1 var(--display)">${v === null ? '' : `<span class="cv" data-v="${v}" data-s="${s}">0${s}</span>`}${v === null ? s : ''}</div><div style="font-size:15px;font-weight:600">${what}</div></div>`).join('')}</div>`;
    const els = await cardsIn(host, tok, 3, [
      card('Lifepal team', 'Lead Data Engineer · full people responsibility', 'var(--accent)', [[null, '3–5', 'engineers led, hired through CV screening, interviews and assessments I designed'], [2, '', 'promoted to Senior'], [null, '4 → 2', 'weeks to onboard, with playbooks and pairing']]),
      card('HACKTIV8', 'Data Engineering Instructor · since 2019', '#3aa7ff', [[100, '+', 'career-switchers and engineers trained, assessed and mentored into data roles'], [null, 'Curriculum', 'Databricks, Spark, dbt, dimensional modelling'], [null, 'Paths', 'skills matrices, assessments, progression']]),
      card('Kelas Semanggi', 'open-source teaching initiative · maintainer', 'var(--warn)', [[null, 'Open', 'learning material anyone can use and improve'], [null, 'Give back', 'the same habit as returning patterns to the team at Deloitte']]),
    ], 650);
    if (els) await count([...host.querySelectorAll('.cv')], tok);
  };

  // Ad-hoc client work: dropping in, across the private sector
  reg.adhoc = async (host, d, tok) => {
    const c = (yrs, org, sector, col, lines) => `<div style="border-radius:14px;padding:14px;background:var(--surface2);border-left:6px solid ${col};height:100%">
      <div style="font:600 12px var(--mono);color:var(--muted)">${yrs}</div><div style="font:800 22px var(--display);text-transform:uppercase">${org}</div>
      <div style="font-size:12.5px;color:${col};font-weight:700;margin-bottom:6px">${sector}</div><ul style="margin:0;padding-left:18px;font-size:14px;line-height:1.4">${lines.map(l => `<li>${l}</li>`).join('')}</ul></div>`;
    await cardsIn(host, tok, 4, [
      c('2016–2019', 'Astra', 'Private · automotive group', '#8e9aa6', ['Python pipelines and SQL models for large operational workloads']),
      c('2019–2020', 'ATI', 'Private · consulting', 'var(--warn)', ['Advised on and delivered a legacy ETL → cloud ELT migration', '−20% cost, +30% faster queries']),
      c('2020–2022', 'Deloitte', 'Private · financial services clients', '#3aa7ff', ['Requirements workshops with client teams', 'Solution designs and delivery plans', 'Presented to client stakeholders; manual work −50%']),
      c('2022–now', 'Lifepal', 'Private · regulated insurtech', 'var(--accent)', ['Discovery with Finance, Marketing, Product', 'SLA monitoring, blameless post-mortems', 'Self-serve data: ad-hoc requests −60%']),
    ], 600);
    const s = document.createElement('div'); s.className = 'rise';
    s.style.cssText += ';margin-top:14px;display:grid;grid-template-columns:1fr 1fr;gap:14px';
    s.innerHTML = `<div style="border-radius:14px;padding:12px 14px;background:var(--accent-soft)"><b>Private sector:</b> banking, insurance, consulting and a large industrial group.</div>
      <div style="border-radius:14px;padding:12px 14px;background:var(--surface2)"><b>Public sector:</b> not yet. What carries over: GDPR and audit trails, access control, data contracts, and explaining data to non-technical owners.</div>`;
    host.appendChild(s); await sleep(200, tok); s.classList.add('in');
  };


  // Executive summary: situation, complication, recommendation, value, plan, one row at a time
  reg.summary = async (host, d, tok) => {
    const src = host.closest('section').querySelector('ul.exec');
    host.parentElement.style.background = 'transparent'; host.parentElement.style.border = '0'; host.parentElement.style.padding = '0';
    const rows = [...src.querySelectorAll('li')].map(li => {
      const r = document.createElement('div'); r.className = 'exec-row';
      r.innerHTML = li.innerHTML; host.appendChild(r); return r;
    });
    for (const r of rows) { r.classList.add('in'); if (!await sleep(650, tok)) { rows.forEach(x => x.classList.add('in')); return; } }
  };

  // Design process: the same five stages, at Lifepal (insurtech) and at a national bank (Deloitte Consulting). CV facts only.
  reg.process = async (host, d, tok) => {
    const stages = ['Discover', 'Shape & scope', 'Mobilise', 'Deliver & assure', 'Build capability'];
    const lanes = [
      ['LIFEPAL', 'insurtech · from my CV', 'var(--warn)', [
        'Discovery with Finance, Marketing and Product: trusted KPIs, faster reporting, lower cost',
        'Phased Databricks + Delta roadmap; options to leadership; $11K/month vs $19K forecast',
        'Team shape, standards, data contracts; onboarding 4 → 2 weeks',
        'Reporting 24h → <5 min; 500+ checks in CI; governed RAG copilot',
        'Hired and mentored 3–5 engineers; two promoted to Senior']],
      ['NATIONAL BANK', 'Deloitte Consulting · from my CV', '#3aa7ff', [
        'Facilitated requirements workshops with client teams',
        'Shaped solution designs and delivery plans with engagement leads',
        'Worked alongside client analysts and IT teams',
        'Azure and AWS data platforms with dbt and Snowflake; manual processing −50% across three business units',
        'Gave reusable patterns back to the team: dimensional modelling, ELT templates']],
    ];
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:150px repeat(5,minmax(0,1fr));gap:8px;align-items:stretch';
    host.appendChild(grid);
    grid.insertAdjacentHTML('beforeend', '<div></div>' + stages.map((t, i) =>
      `<div class="pst" style="font:800 17px var(--display);text-transform:uppercase;padding:8px 10px;border-radius:10px;background:var(--surface2);opacity:.45;transition:all .7s">${i + 1} · ${t}</div>`).join(''));
    const cells = lanes.map(([name, sub, col, items]) => {
      grid.insertAdjacentHTML('beforeend', `<div style="padding:8px 4px"><div style="font:800 22px var(--display);color:${col}">${name}</div><div class="muted" style="font-size:12.5px;line-height:1.3">${sub}</div></div>`);
      return items.map(t => {
        const c = document.createElement('div');
        c.style.cssText = `border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.35;background:var(--surface);border:1px solid var(--line);border-top:4px solid ${col};opacity:0;transform:translateY(12px);transition:opacity .8s,transform .8s`;
        c.textContent = t; grid.appendChild(c); return c;
      });
    });
    const heads = [...grid.querySelectorAll('.pst')];
    for (let i = 0; i < 5; i++) {
      heads.forEach((h, k) => { h.style.opacity = k <= i ? 1 : .45; h.style.background = k === i ? 'var(--accent)' : 'var(--surface2)'; h.style.color = k === i ? 'var(--on-accent)' : ''; });
      for (const lane of cells) { lane[i].style.opacity = 1; lane[i].style.transform = 'none'; if (!await sleep(500, tok)) { cells.flat().forEach(c => { c.style.opacity = 1; c.style.transform = 'none'; }); return; } }
      if (!await sleep(350, tok)) return;
    }
    heads.forEach(h => { h.style.opacity = 1; h.style.background = 'var(--surface2)'; h.style.color = ''; });
  };


  const gbp = p => '£' + (p / 100).toLocaleString('en-GB', { maximumFractionDigits: 0 });
  const fadeIn = (node, ms = 500) => { node.setAttribute('opacity', 0); return tween(ms, k => node.setAttribute('opacity', k), { alive: true }); };

  // Situation: the client, its four sources and what each stakeholder needs
  reg.client = async (host, d, tok) => {
    const s = svg(1200, 440); host.appendChild(s);
    const bank = el('g', { opacity: 0 }, s);
    el('rect', { x: 470, y: 150, width: 260, height: 130, rx: 18, style: 'fill:var(--accent)' }, bank);
    el('text', { x: 600, y: 200, 'text-anchor': 'middle', 'font-size': 30, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', style: 'fill:var(--on-accent)', text: 'NATIONAL BANK' }, bank);
    el('text', { x: 600, y: 228, 'text-anchor': 'middle', 'font-size': 14, style: 'fill:var(--on-accent)', text: `${n(d.meta.customers)} customers · ${n(d.meta.accounts)} accounts` }, bank);
    el('text', { x: 600, y: 252, 'text-anchor': 'middle', 'font-size': 14, style: 'fill:var(--on-accent)', text: `${n(d.meta.transactions)} transactions a year` }, bank);
    await tween(600, k => bank.setAttribute('opacity', k), tok);
    const srcs = [['Core banking', 'overwrites addresses'], ['CRM', 'names typed by hand'], ['Daily transaction files', 'sometimes late or re-sent'], ['General ledger', 'the number Finance trusts']];
    const who = [['CFO', 'Close every month on time, and right'], ['CMO', 'One view of each customer'], ['DPO', 'No personal data in shared reports'], ['Board', 'An AI assistant it can defend']];
    const box = (x, y, t, sub, col, right) => {
      const g = el('g', { opacity: 0 }, s);
      el('rect', { x, y, width: 330, height: 62, rx: 12, class: 'svg-box' }, g);
      el('rect', { x: right ? x + 325 : x, y, width: 5, height: 62, rx: 2, style: `fill:${col}` }, g);
      el('text', { x: x + 18, y: y + 26, class: 'svg-ink', 'font-size': 18, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: t.toUpperCase() }, g);
      el('text', { x: x + 18, y: y + 47, class: 'svg-muted', 'font-size': 14, text: sub }, g);
      return g;
    };
    const wire = (x1, y1, x2, y2) => { const p = el('path', { d: `M${x1} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`, fill: 'none', class: 'svg-line', 'stroke-width': 2 }, s); const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return [p, L]; };
    el('text', { x: 20, y: 30, class: 'svg-muted', 'font-size': 13, 'font-weight': 700, 'letter-spacing': '.08em', text: 'WHAT THEY HAND OVER' }, s);
    el('text', { x: 1180, y: 30, 'text-anchor': 'end', class: 'svg-muted', 'font-size': 13, 'font-weight': 700, 'letter-spacing': '.08em', text: 'WHAT EACH OF THEM NEEDS' }, s);
    for (let i = 0; i < 4; i++) {
      const y = 50 + i * 96;
      const a = box(20, y, srcs[i][0], srcs[i][1], 'var(--warn)', false);
      const [p, L] = wire(350, y + 31, 470, 215);
      await tween(500, k => { a.setAttribute('opacity', k); p.style.strokeDashoffset = L * (1 - k); }, tok);
      if (!tok.alive) return;
    }
    for (let i = 0; i < 4; i++) {
      const y = 50 + i * 96;
      const b = box(850, y, who[i][0], who[i][1], 'var(--accent)', true);
      const [p, L] = wire(730, 215, 850, y + 31);
      await tween(500, k => { b.setAttribute('opacity', k); p.style.strokeDashoffset = L * (1 - k); }, tok);
      if (!tok.alive) return;
    }
  };

  // Complication: the MECE issue tree. Key question → three stages of the data's life → six problems
  reg.tree = async (host, d, tok) => {
    const s = svg(1200, 470); host.appendChild(s);
    const root = el('g', { opacity: 0 }, s);
    el('rect', { x: 20, y: 185, width: 250, height: 100, rx: 14, style: 'fill:var(--accent)' }, root);
    ['Why can’t the bank', 'trust or safely use', 'its numbers?'].forEach((t, i) => el('text', { x: 145, y: 220 + i * 22, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', style: 'fill:var(--on-accent)', text: t.toUpperCase() }, root));
    await tween(500, k => root.setAttribute('opacity', k), tok);
    const br = [
      ['ARRIVING', 'is every row in, once?', [['Re-sent file', `${d.landing.duplicates_ignored} rows, ${gbp(d.close.double_counted_pence_without_keys)} double-counted`], ['Late files', `${d.close.wrong_if_published_at_close} of 12 months short at close`]]],
      ['JOINING', 'does it line up over people and time?', [['Two systems, many spellings', `${d.matching.naive_exact_join} of ${d.matching.should_match} found by a plain join`], ['History overwritten', `${d.history.wrong_if_overwritten} customers wrong as of ${d.history.asof}`]]],
      ['USING', 'is it safe and meant one way?', [['Personal data in reports', `${n(d.pii.legacy_pii_cells)} PII cells in the shared report`], ['One word, two numbers', `“active” = ${d.metrics.finance_active} or ${d.metrics.marketing_active}`]]],
    ];
    const line = (x1, y1, x2, y2) => { const p = el('path', { d: `M${x1} ${y1} H${(x1 + x2) / 2} V${y2} H${x2}`, fill: 'none', class: 'svg-line', 'stroke-width': 2 }, s); const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return [p, L]; };
    el('text', { x: 330, y: 22, class: 'svg-muted', 'font-size': 12.5, 'font-weight': 700, 'letter-spacing': '.08em', text: 'THREE STAGES · NO OVERLAP, NO GAPS' }, s);
    el('text', { x: 690, y: 22, class: 'svg-muted', 'font-size': 12.5, 'font-weight': 700, 'letter-spacing': '.08em', text: 'SIX PROBLEMS · EVIDENCE FROM THE RUN' }, s);
    for (let b = 0; b < 3; b++) {
      const by = 50 + b * 145;
      const [p, L] = line(270, 235, 330, by + 55);
      const g = el('g', { opacity: 0 }, s);
      el('rect', { x: 330, y: by + 15, width: 290, height: 80, rx: 12, class: 'svg-box' }, g);
      el('text', { x: 348, y: by + 48, class: 'svg-ink', 'font-size': 22, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: br[b][0] }, g);
      el('text', { x: 348, y: by + 72, class: 'svg-muted', 'font-size': 14, text: br[b][1] }, g);
      await tween(500, k => { p.style.strokeDashoffset = L * (1 - k); g.setAttribute('opacity', k); }, tok);
      if (!tok.alive) return;
      for (let l = 0; l < 2; l++) {
        const ly = by + l * 62;
        const [p2, L2] = line(620, by + 55, 690, ly + 26);
        const g2 = el('g', { opacity: 0 }, s);
        const card = el('rect', { x: 690, y: ly, width: 490, height: 54, rx: 10, style: 'fill:var(--bad-soft)' }, g2);
        el('rect', { x: 690, y: ly, width: 5, height: 54, rx: 2, style: 'fill:var(--bad)' }, g2);
        el('text', { x: 708, y: ly + 22, 'font-size': 16, 'font-weight': 800, style: 'fill:var(--bad)', text: br[b][2][l][0] }, g2);
        el('text', { x: 708, y: ly + 42, 'font-size': 14, style: 'fill:var(--bad)', 'font-family': 'JetBrains Mono, monospace', text: br[b][2][l][1] }, g2);
        await tween(450, k => { p2.style.strokeDashoffset = L2 * (1 - k); g2.setAttribute('opacity', k); }, tok);
        if (!tok.alive) return;
      }
    }
  };

  // Value: MECE value tree. Risk down, cost down, revenue and decisions up
  reg.value = async (host, d, tok) => {
    const short = d.close.months.filter(m => m.naive_published_wrong).reduce((a, m) => a + (m.ledger - m.at_close), 0);
    const cols = [
      ['LESS RISK', 'var(--bad)', [
        [d.close.wrong_if_published_at_close, '', 'months stopped from going out short', `${gbp(short)} understated`],
        [d.pii.legacy_pii_cells, '', 'personal-data cells taken out of the shared report', 'now 0'],
        [d.history.wrong_if_overwritten, '', 'customers whose past address is now right', 'for KYC and regulator questions']]],
      ['LESS REWORK', 'var(--warn)', [
        [d.landing.duplicates_ignored, '', 'duplicate rows ignored, no manual clean-up', `${gbp(d.close.double_counted_pence_without_keys)} not double-counted`],
        [d.quality_passed, '/8', 'quality rules checked on every run', 'a failure stops the refresh'],
        [2, '', 'named metrics end the "which number?" meetings', 'Finance and Marketing each own one']]],
      ['MORE USABLE CUSTOMERS', 'var(--accent)', [
        [d.matching.matched - d.matching.naive_exact_join, '', 'more CRM customers linked to their accounts', `${d.matching.naive_exact_join} → ${d.matching.matched}, no wrong links`],
        [d.metrics.both, '', 'customers both active and engaged', 'a clean target list for Marketing'],
        [d.pii.gold_rows, '', 'customers in a gold table AI can use', 'governed, no raw PII']]],
    ];
    const wrap = document.createElement('div'); wrap.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:14px'; host.appendChild(wrap);
    const all = [];
    cols.forEach(([h, col, items]) => {
      const c = document.createElement('div'); c.style.cssText = `border-radius:14px;background:var(--surface2);padding:14px;border-top:5px solid ${col}`;
      c.innerHTML = `<div style="font:800 20px var(--display);letter-spacing:.03em;color:${col}">${h}</div>`;
      items.forEach(([v, suf, what, sub]) => {
        const r = document.createElement('div'); r.style.cssText = 'margin-top:12px;opacity:0;transform:translateY(10px);transition:opacity .7s,transform .7s';
        r.innerHTML = `<div style="font:800 40px/1 var(--display)"><span class="vv">0</span>${suf}</div><div style="font-size:15px;font-weight:600;margin-top:4px">${what}</div><div class="muted" style="font-size:13px">${sub}</div>`;
        c.appendChild(r); all.push([r, v]);
      });
      wrap.appendChild(c);
    });
    for (const [r, v] of all) {
      r.style.opacity = 1; r.style.transform = 'none';
      const vv = r.querySelector('.vv');
      if (!await tween(700, k => vv.textContent = n(Math.round(v * k)), tok)) { all.forEach(([r2, v2]) => { r2.style.opacity = 1; r2.style.transform = 'none'; r2.querySelector('.vv').textContent = n(v2); }); return; }
      if (!await sleep(120, tok)) return;
    }
  };

  // Plan: 12 weeks, five phases, a sign-off at the end of each
  reg.plan = async (host, d, tok) => {
    const s = svg(1200, 330); host.appendChild(s);
    const X = w => 230 + w * 78;
    for (let w = 0; w <= 12; w++) el('line', { x1: X(w), y1: 40, x2: X(w), y2: 300, class: 'svg-line', 'stroke-width': 1 }, s);
    for (let w = 1; w <= 12; w++) el('text', { x: X(w) - 39, y: 30, 'text-anchor': 'middle', class: 'svg-muted', 'font-size': 12, 'font-weight': 700, text: 'W' + w }, s);
    const ph = [
      ['Discover', 0, 2, 'stakeholders · sources · success measures', '#0078d4'],
      ['Assess & recommend', 2, 4, 'profile the estate · target architecture · signed scope', '#8661c5'],
      ['Mobilise', 4, 5, 'team · standards · CI · first pipeline', '#117865'],
      ['Build & prove', 5, 11, 'close gate · matching · SCD2 · gold · metric contracts', 'var(--accent)'],
      ['Hand over', 11, 12, 'runbook · pairing · close-out', 'var(--warn)'],
    ];
    for (let i = 0; i < ph.length; i++) {
      const [t, a, b, sub, col] = ph[i], y = 48 + i * 50;
      el('text', { x: 20, y: y + 26, class: 'svg-ink', 'font-size': 17, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: t.toUpperCase() }, s);
      const r = el('rect', { x: X(a), y: y + 6, width: 0, height: 32, rx: 8, style: `fill:${col}` }, s);
      const lab = el('text', { x: X(a) + 10, y: y + 27, 'font-size': 13, 'font-weight': 600, style: 'fill:#fff', opacity: 0, text: sub }, s);
      if (!await tween(700, k => r.setAttribute('width', (X(b) - X(a)) * k), tok)) return;
      if (X(b) - X(a) < 300) { lab.setAttribute('x', X(b) + 10); lab.setAttribute('class', 'svg-muted'); lab.style.fill = ''; }
      lab.setAttribute('opacity', 1);
      const m = el('path', { d: `M${X(b)} ${y + 2} l7 7 l-7 7 l-7 -7 z`, style: 'fill:var(--ink)' }, s);
      if (!await sleep(250, tok)) return;
    }
    el('text', { x: 20, y: 318, class: 'svg-muted', 'font-size': 13, text: '◆ = sign-off with the client before the next phase starts' }, s);
  };

  // Try it: a visitor types a problem and a stack; the diagnosis appears
  reg.tryit = async (host, d, tok) => {
    host.innerHTML = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
      <div style="border-radius:14px;background:var(--surface2);padding:16px">
        <div class="kicker">Your problem</div><div class="ty1" style="font:15px var(--mono);min-height:46px"></div>
        <div class="kicker" style="margin-top:12px">Your stack</div><div class="ty2" style="display:flex;gap:6px;flex-wrap:wrap;min-height:34px"></div></div>
      <div class="out" style="border-radius:14px;background:var(--surface2);padding:16px"><div class="kicker">Diagnosis</div></div></div>`;
    const t1 = host.querySelector('.ty1'), t2 = host.querySelector('.ty2'), out = host.querySelector('.out');
    const msg = 'Month-end numbers change after we publish, and Finance and Marketing disagree on active customers.';
    for (let i = 0; i <= msg.length; i += 2) { t1.textContent = msg.slice(0, i); if (!await sleep(22, tok)) return; }
    for (const c of ['Azure', 'Databricks', 'Data Factory', 'Power BI']) { const sp = document.createElement('span'); sp.className = 'chipcol'; sp.innerHTML = (typeof TECH !== 'undefined' ? TECH.html(c, 14) : '') + c; t2.appendChild(sp); if (!await sleep(280, tok)) return; }
    for (const [b, p, f] of [['Arriving', 'Late files', 'close gate in Data Factory, hold until complete'], ['Using', 'One word, two numbers', 'two DAX measures, each with an owner']]) {
      const r = document.createElement('div'); r.style.cssText = 'margin-top:10px;opacity:0;transition:opacity .7s';
      r.innerHTML = `<span class="chipcol pii">${b}</span> <b>${p}</b><div class="muted" style="font-size:14px">→ ${f}</div>`;
      out.appendChild(r); await sleep(30, tok); r.style.opacity = 1;
      if (!await sleep(700, tok)) return;
    }
  };

  // 0 · the flagship: the engagement on Microsoft Azure. Sources → Data Factory → OneLake
  // (bronze, silver, gold on Delta) → Power BI, the AI assistant and the fraud model.
  // Purview sweeps lineage over the top; Entra ID locks each door. Rows carry the six problems
  // and get fixed where the real pipeline fixes them. Counters come from the last run.
  reg.azure = async (host, d, tok) => {
    const s = svg(1200, 560); host.appendChild(s);
    const C = { az: '#0078d4', fab: '#117865', pbi: '#e8b400', pur: '#8661c5', ok: 'var(--accent)', warn: 'var(--warn)', bad: 'var(--bad)' };
    const defs = el('defs', {}, s);
    const glow = el('filter', { id: 'azglow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: 3, result: 'b' }, glow);
    const fm = el('feMerge', {}, glow); el('feMergeNode', { in: 'b' }, fm); el('feMergeNode', { in: 'SourceGraphic' }, fm);
    const beamG = el('linearGradient', { id: 'azbeam', x1: 0, x2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': C.pur, 'stop-opacity': 0 }, beamG);
    el('stop', { offset: 1, 'stop-color': C.pur, 'stop-opacity': .35 }, beamG);

    const layer = () => el('g', {}, s);
    const Lwire = layer(), Lnode = layer(), Lpart = layer(), Lfx = layer();
    const nodes = [];
    const node = (x, y, w, h, title, sub, col, parent = Lnode) => {
      const g = el('g', { opacity: 0, transform: `translate(${x} ${y + 12})` }, parent);
      el('rect', { width: w, height: h, rx: 12, class: 'svg-box' }, g);
      el('rect', { width: w, height: 5, rx: 2.5, fill: col }, g);
      el('text', { x: 12, y: 26, class: 'svg-ink', 'font-size': 15, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', 'letter-spacing': '.02em', text: title.toUpperCase() }, g);
      if (sub) el('text', { x: 12, y: 44, class: 'svg-muted', 'font-size': 11.5, text: sub }, g);
      const icon = typeof TECH !== 'undefined' && TECH.msFile(title);
      if (icon) el('image', { href: icon, x: w - 34, y: 12, width: 24, height: 24 }, g);
      const n = { g, x, y, w, h, col, pulse() {
        const r = el('rect', { x: x - 2, y: y - 2, width: w + 4, height: h + 4, rx: 14, fill: 'none', stroke: col, 'stroke-width': 2, opacity: .9 }, Lfx);
        tween(500, k => { r.setAttribute('opacity', .9 * (1 - k)); }, tok).then(() => r.remove());
      } };
      nodes.push(n); return n;
    };

    // governance lane
    const gov = [['Microsoft Purview', 'lineage · classification', C.pur], ['Entra ID', 'groups · row-level security', C.az],
                 ['Key Vault', 'hash salt · no keys in code', C.az], ['Defender for Cloud', 'storage · vault', C.az]];
    gov.forEach(([t, sub, c], i) => node(20 + i * 295, 14, 275, 50, t, sub, c));
    // sources
    const srcNames = [['Core banking', 'month-end snapshots'], ['CRM export', 'names as typed'], ['Daily txn files', 'SFTP batch'], ['General ledger', 'month-end totals']];
    const src = srcNames.map(([t, sub], i) => node(20, 118 + i * 94, 160, 64, t, sub, '#7a7d74'));
    const adf = node(214, 228, 150, 120, 'Data Factory', 'pipeline · close gate', C.az);
    // OneLake
    const lake = el('g', { opacity: 0 }, Lnode);
    el('rect', { x: 398, y: 100, width: 404, height: 402, rx: 16, fill: 'none', stroke: C.fab, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, lake);
    el('text', { x: 414, y: 124, fill: C.fab, 'font-size': 15, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: 'ONELAKE · FABRIC LAKEHOUSE (DELTA)' }, lake);
    el('text', { x: 414, y: 490, class: 'svg-muted', 'font-size': 11.5, text: 'Spark notebooks on Fabric or Azure Databricks' }, lake);
    const med = [['Bronze', 'MERGE on txn_id', '#b07a3a'], ['Silver', 'matched · SCD2', '#8e9aa6'], ['Gold', '360 view · no PII', '#d4a017']]
      .map(([t, sub, c], i) => node(414 + i * 128, 138, 116, 330, t, sub, c));
    const medCount = med.map((m, i) => el('text', { x: m.x + 58, y: 450, 'text-anchor': 'middle', class: 'svg-ink', 'font-size': 20, 'font-weight': 800, 'font-family': 'Barlow Condensed, sans-serif', text: '0', opacity: 0 }, Lnode));
    // consumers
    const pbi = node(850, 108, 330, 120, 'Power BI', 'Direct Lake · two metric contracts', C.pbi);
    const ai = node(850, 244, 330, 120, 'Azure OpenAI + AI Search', 'AI Foundry · security-trimmed RAG', C.az);
    const ml = node(850, 380, 330, 120, 'Azure ML · MLflow', 'fraud model on gold features', C.az);
    const cons = [pbi, ai, ml];
    // Power BI mini chart, chat line, gauge
    const bars = [0, 1, 2, 3, 4, 5].map(i => el('rect', { x: 1030 + i * 22, y: 208, width: 14, height: 0, rx: 3, fill: C.pbi }, Lnode));
    const chat = el('text', { x: 862, y: 346, class: 'svg-ink', 'font-size': 12.5, 'font-family': 'JetBrains Mono, monospace', text: '' }, Lnode);
    el('path', { d: 'M1110 480 a 40 40 0 0 1 80 0', fill: 'none', class: 'svg-line', 'stroke-width': 8 }, Lnode);
    const needle = el('line', { x1: 1150, y1: 480, x2: 1118, y2: 480, stroke: C.bad, 'stroke-width': 3, 'stroke-linecap': 'round' }, Lnode);
    const gaugeTxt = el('text', { x: 862, y: 482, class: 'svg-muted', 'font-size': 12, text: '' }, Lnode);
    // counters
    const foot = el('text', { x: 600, y: 548, 'text-anchor': 'middle', class: 'svg-muted', 'font-size': 13, 'font-family': 'JetBrains Mono, monospace', text: '' }, s);

    // 1 · the platform appears, left to right
    const order = [...gov, null].length && [...nodes];
    for (const n of order) {
      tween(600, k => { n.g.setAttribute('opacity', k); n.g.setAttribute('transform', `translate(${n.x} ${n.y + 12 * (1 - k)})`); }, tok);
      if (n === adf) tween(700, k => lake.setAttribute('opacity', k), tok);
      if (!await sleep(110, tok)) return;
    }
    medCount.forEach(t => t.setAttribute('opacity', 1));

    // 2 · wires draw
    const lanes = [200, 260, 320, 380];
    const route = (si, lane, ci) => {
      const sy = src[si].y + 32, cy = cons[ci].y + 60;
      return `M180 ${sy} C200 ${sy} 196 288 214 288 L364 288 C384 288 386 ${lane} 414 ${lane} L786 ${lane} C820 ${lane} 818 ${cy} 850 ${cy}`;
    };
    const wires = [];
    src.forEach((_, si) => wires.push(`M180 ${src[si].y + 32} C200 ${src[si].y + 32} 196 288 214 288`));
    lanes.forEach(l => wires.push(`M364 288 C384 288 386 ${l} 414 ${l}`));
    cons.forEach(c => wires.push(`M786 ${c.y > 300 ? 380 : c.y > 200 ? 320 : 260} C820 ${c.y > 300 ? 380 : c.y > 200 ? 320 : 260} 818 ${c.y + 60} 850 ${c.y + 60}`));
    const drawn = wires.map(dd => { const p = el('path', { d: dd, fill: 'none', class: 'svg-line', 'stroke-width': 2 }, Lwire); const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return [p, L]; });
    await tween(900, k => drawn.forEach(([p, L]) => p.style.strokeDashoffset = L * (1 - k)), tok);
    if (!tok.alive) return;

    // 3 · Purview sweeps lineage across the platform
    const beam = el('rect', { x: -80, y: 70, width: 80, height: 440, fill: 'url(#azbeam)' }, Lfx);
    const lin = el('path', { d: 'M100 84 L1180 84', stroke: C.pur, 'stroke-width': 2, 'stroke-dasharray': '2 6', fill: 'none', opacity: .8 }, Lwire);
    lin.style.strokeDasharray = '1080'; lin.style.strokeDashoffset = 1080;
    const dots = [100, 289, 600, 1015].map(x => el('circle', { cx: x, cy: 84, r: 0, fill: C.pur }, Lwire));
    await tween(1600, k => {
      const x = -80 + k * 1300; beam.setAttribute('x', x); lin.style.strokeDashoffset = 1080 * (1 - k);
      dots.forEach(dt => dt.setAttribute('r', x > +dt.getAttribute('cx') ? 4 : 0));
      nodes.forEach(n => { if (!n._lit && x > n.x) { n._lit = 1; n.pulse(); } });
    }, tok);
    beam.remove(); if (!tok.alive) return;
    // Entra ID locks on each consumer
    cons.forEach(c => {
      const g = el('g', { transform: `translate(${c.x + c.w - 62} ${c.y + 16})`, opacity: 0 }, Lfx);
      el('rect', { x: 0, y: 8, width: 16, height: 12, rx: 2, fill: C.az }, g);
      el('path', { d: 'M3 8 V5 a5 5 0 0 1 10 0 V8', fill: 'none', stroke: C.az, 'stroke-width': 2 }, g);
      tween(400, k => g.setAttribute('opacity', k), tok);
    });

    // 4 · rows flow; each problem is caught where the real pipeline catches it
    const kinds = ['ok', 'ok', 'dup', 'ok', 'late', 'ok', 'name', 'ok', 'pii', 'ok', 'ok', 'scd'];
    const colour = { ok: C.ok, dup: C.bad, late: C.warn, name: C.warn, pii: C.bad, scd: C.warn };
    const flash = (x, y, txt, col) => {
      const g = el('g', { opacity: 0 }, Lfx);
      const tw = txt.length * 6.6 + 16;
      el('rect', { x: x - tw / 2, y: y - 15, width: tw, height: 22, rx: 11, fill: 'var(--surface)', stroke: col, 'stroke-width': 1.5 }, g);
      el('text', { x, y: y + 1, 'text-anchor': 'middle', 'font-size': 11.5, 'font-weight': 700, fill: col, text: txt }, g);
      tween(300, k => g.setAttribute('opacity', k), tok).then(() => sleep(900, tok)).then(a => a && tween(400, k => g.setAttribute('opacity', 1 - k), tok)).then(() => g.remove());
    };
    const counts = [0, 0, 0];
    const caps = [d.landing.rows_kept, d.landing.rows_kept, d.pii.gold_rows];
    const tick = i => { counts[i]++; medCount[i].textContent = n(Math.min(caps[i], Math.round(counts[i] * caps[i] / 40))); };
    let nk = 0, delivered = 0, qa = 0;
    const lines = ['> answer · cited POL-001', '> no access · routed', "> I don't know · to a person"];
    const parts = [];
    const spawn = () => {
      const kind = kinds[nk++ % kinds.length];
      const si = kind === 'name' || kind === 'scd' ? (kind === 'name' ? 1 : 0) : kind === 'ok' ? nk % 4 : 2;
      const ci = nk % 3, lane = lanes[nk % 4];
      const p = el('path', { d: route(si, lane, ci), fill: 'none', stroke: 'none' }, Lpart);
      const L = p.getTotalLength();
      const c = el('circle', { r: 6, fill: colour[kind], filter: 'url(#azglow)' }, Lpart);
      parts.push({ p, L, c, at: 0, kind, ci, held: 0, done: {} });
    };
    let last = 0;
    const frame = now => {
      if (!tok.alive) return;
      if (now - last > 420 * SLOW) { last = now; spawn(); }
      for (const q of parts) {
        if (q.dead) continue;
        if (q.held > now) continue;
        q.at += 2.4 / SLOW * (q.at > 560 && q.at < 1000 ? 0.8 : 1);
        const pt = q.p.getPointAtLength(Math.min(q.at, q.L));
        q.c.setAttribute('cx', pt.x); q.c.setAttribute('cy', pt.y);
        const x = pt.x;
        if (x >= 364 && !q.done.gate) { q.done.gate = 1;
          if (q.kind === 'late') { q.held = now + 1500 * SLOW; flash(289, 220, 'month HELD · then published', C.warn); setTimeout(() => tok.alive && (q.c.style.fill = C.ok), 1500 * SLOW); } }
        if (x >= 420 && !q.done.b) { q.done.b = 1;
          if (q.kind === 'dup') { q.dead = 1; q.c.remove(); q.p.remove(); flash(472, 160, 're-sent · 0 inserted', C.bad); med[0].pulse(); continue; }
          tick(0); }
        if (x >= 548 && !q.done.s) { q.done.s = 1; tick(1);
          if (q.kind === 'name') { q.c.style.fill = C.ok; flash(600, 160, 'SMITH, John → matched', C.ok); med[1].pulse(); }
          if (q.kind === 'scd') { q.c.style.fill = C.ok; flash(600, 160, 'moved · new version', C.ok); med[1].pulse(); } }
        if (x >= 676 && !q.done.g) { q.done.g = 1; tick(2);
          if (q.kind === 'pii') { q.c.style.fill = C.ok; flash(728, 160, 'email → hash · PII 0', C.ok); med[2].pulse(); } }
        if (q.at >= q.L) {
          q.dead = 1; q.c.remove(); q.p.remove(); delivered++;
          const c = cons[q.ci]; c.pulse();
          if (q.ci === 0) bars.forEach((b, i) => { const h = 10 + ((delivered * (i + 3)) % 9) * 3; b.setAttribute('y', 208 - h); b.setAttribute('height', h); });
          if (q.ci === 1) { const t = lines[(delivered / 3 | 0) % 3]; let i = 0; const ty = () => { if (!tok.alive || i > t.length) return; chat.textContent = t.slice(0, i++); setTimeout(ty, 28 * SLOW); }; ty(); }
          if (q.ci === 2) { const a = Math.PI * (0.15 + ((delivered * 37) % 70) / 100); needle.setAttribute('x2', 1150 - 32 * Math.cos(a)); needle.setAttribute('y2', 480 - 32 * Math.sin(a)); gaugeTxt.textContent = `fraud score · drift checked · run ${delivered}`; }
          qa = Math.min(d.quality_passed, qa + 1);
          foot.textContent = `kept ${n(d.landing.rows_kept)} rows · ${d.landing.duplicates_ignored} duplicates ignored · ${d.close.reconciled_after}/12 months reconcile · ${d.matching.matched}/${d.matching.should_match} CRM matched · PII cells ${d.pii.gold_pii_cells} · rules ${qa}/${d.quality_passed}`;
        }
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].dead) parts.splice(i, 1);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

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
    const note = (x, txt, col) => { const t = el('text', { x, y: 52, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: col, text: txt }, s); setTimeout(() => t.remove(), 1100 * SLOW); };
    const frame = now => {
      if (!tok.alive) return;
      if (now - last > 330 * SLOW) {
        last = now; const kind = kinds[k++ % kinds.length];
        parts.push({ x: -10, kind, held: 0, c: el('circle', { cx: -10, cy: 70, r: 7, style: `fill:${kind === 'ok' ? 'var(--accent)' : kind === 'late' || kind === 'name' ? 'var(--warn)' : 'var(--bad)'}` }, s) });
      }
      for (const p of parts) {
        if (p.dead) continue;
        if (p.held > now) continue;
        p.x += 3.2 / SLOW;
        if (p.kind === 'dup' && p.x >= X[0]) { p.dead = 1; p.c.remove(); note(X[0], 're-sent ✗', 'var(--bad)'); continue; }
        if (p.kind === 'name' && p.x >= X[1]) { p.kind = 'ok'; p.c.style.fill = 'var(--accent)'; note(X[1], 'matched ✓', 'var(--accent)'); }
        if (p.kind === 'pii' && p.x >= X[2]) { p.kind = 'ok'; p.c.style.fill = 'var(--accent)'; note(X[2], 'PII masked', 'var(--accent)'); }
        if (p.kind === 'late' && p.x >= X[3]) { p.held = now + 1200 * SLOW; p.kind = 'ok'; note(X[3], 'held, then published', 'var(--warn)'); setTimeout(() => tok.alive && (p.c.style.fill = 'var(--accent)'), 1200 * SLOW); }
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
    const cap = document.createElement('div'); cap.className = 'cap'; cap.textContent = host.closest('[data-anim]').dataset.cap || 'client needs, each matched to work I have done'; host.appendChild(cap);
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
    const W = { L: 'Lifepal', D: 'Deloitte', H: 'HACKTIV8', N: 'built in this repo' };
    const layers = [
      ['AI & ML', [['Azure OpenAI', 'N'], ['Azure AI Search (RAG)', 'N'], ['AI Foundry', 'N'], ['RAG copilot + guardrails', 'L'], ['MCP server', 'L'], ['MLflow + drift monitoring', 'L']]],
      ['Serve & BI', [['Power BI', 'LN'], ['DAX metric contracts', 'N'], ['Direct Lake', 'N']]],
      ['Governance & security', [['Microsoft Purview', 'N'], ['Entra ID + RLS', 'N'], ['Key Vault', 'N'], ['Great Expectations', 'L'], ['PII masking + RBAC', 'L']]],
      ['Transform', [['PySpark', 'LHN'], ['SQL', 'LDH'], ['dbt', 'LDH'], ['Python', 'LN']]],
      ['Lakehouse', [['Azure Databricks + Delta Lake', 'LHN'], ['Microsoft Fabric / OneLake', 'N'], ['ADLS Gen2', 'N'], ['Snowflake', 'LD']]],
      ['Ingest & orchestrate', [['Azure Data Factory', 'N'], ['Fabric pipelines', 'N'], ['Kafka + Debezium CDC', 'L'], ['Airflow', 'L']]],
      ['Cloud & delivery', [['Azure', 'DN'], ['Bicep', 'N'], ['GitHub Actions CI/CD', 'L'], ['Docker', 'L'], ['AWS', 'LD'], ['Google Cloud (certified)', '']]],
    ];
    const box = document.createElement('div'); box.style.cssText = 'display:flex;flex-direction:column-reverse;gap:6px'; host.appendChild(box);
    const legend = document.createElement('div'); legend.className = 'cap';
    legend.innerHTML = 'Built bottom-up, like a client platform. Dots show where: <b style="color:var(--accent)">●</b> Lifepal <b style="color:#3aa7ff">●</b> Deloitte <b style="color:var(--warn)">●</b> HACKTIV8 (teaching) <b style="color:#8661c5">●</b> built in this repo for the Azure version';
    host.appendChild(legend);
    const col = { L: 'var(--accent)', D: '#3aa7ff', H: 'var(--warn)', N: '#8661c5' };
    const rows = [...layers].reverse().map(([name, tools]) => {
      const r = document.createElement('div');
      r.style.cssText = 'display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;padding:8px 10px;border-radius:12px;background:var(--surface2);opacity:0;transform:translateY(14px);transition:opacity .75s,transform .75s';
      r.innerHTML = `<b style="font-family:var(--display);text-transform:uppercase;font-size:16px">${name}</b><div class="tools" style="display:flex;flex-wrap:wrap;gap:6px"></div>`;
      box.appendChild(r);
      return [r, tools];
    });
    for (const [r, tools] of rows) {
      r.style.opacity = 1; r.style.transform = 'none';
      const t = r.querySelector('.tools');
      for (const [tool, where] of tools) {
        const c = document.createElement('span'); c.className = 'chipcol'; c.style.cssText = 'opacity:0;transform:scale(.8)';
        c.innerHTML = `${typeof TECH !== 'undefined' ? TECH.html(tool, 15) : ''}${tool} ${[...where].map(w => `<b title="${W[w]}" style="color:${col[w]}">●</b>`).join('')}`;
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
