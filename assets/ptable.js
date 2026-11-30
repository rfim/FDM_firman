// The periodic table of data tech, as part of the MVP generator on try.html.
// Click an element to put it in your stack (one per layer). The diagnosis then builds an MVP stack:
// your picks first, then what you chose above, then sensible defaults for your cloud, with a monthly cost.
const PT = (() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SI = 'https://cdn.jsdelivr.net/npm/simple-icons@16.39.0/icons/';
  const picks = {};                       // layer -> tool name
  let scale = 1;                          // 0 small, 1 medium, 2 large
  const toolOf = (k, name) => (TOOLS[k] || []).find(t => t[1] === name);
  const layerOf = name => LAYERS.find(k => toolOf(k, name));

  // icon: official Microsoft icon, else the Simple Icons mark in the group colour, else nothing (the symbol shows)
  function icon(k, t, px = 18) {
    const ms = typeof TECH !== 'undefined' && TECH.msFile(t[1]);
    if (ms) return `<img class="pt-ic" src="${ms}" alt="" style="width:${px}px;height:${px}px">`;
    if (t[4]) return `<span class="pt-ic" aria-hidden="true" style="width:${px}px;height:${px}px;background:${GROUP_HUE[k]};-webkit-mask:url(${SI}${t[4]}.svg) center/contain no-repeat;mask:url(${SI}${t[4]}.svg) center/contain no-repeat"></span>`;
    return '';
  }
  function tile(k, name, opts = {}) {
    const t = toolOf(k, name); if (!t) return '';
    const z = LAYERS.slice(0, LAYERS.indexOf(k)).reduce((a, l) => a + TOOLS[l].length, 0) + TOOLS[k].indexOf(t) + 1;
    return `<${opts.button ? 'button type="button"' : 'div'} class="el" data-k="${k}" data-name="${esc(name)}" style="--g:${GROUP_HUE[k]}" ${opts.button ? `aria-pressed="${picks[k] === name}"` : ''} title="${esc(name)}: ${esc(t[3])}">
      <span class="z">${z}</span>${icon(k, t)}<span class="sym">${esc(t[0])}</span><span class="nm">${esc(name)}</span></${opts.button ? 'button' : 'div'}>`;
  }

  function render() {
    $('#ptable').innerHTML = LAYERS.map((k, gi) => `<div class="pt-col" style="--g:${GROUP_HUE[k]}"><div class="pt-gh"><span>G${gi + 1}</span>${esc(LAYER_NAMES[k])}</div>
      ${TOOLS[k].map(t => tile(k, t[1], { button: true })).join('')}</div>`).join('');
    $('#pt-scale').innerHTML = SCALES.map(([v, l], i) => `<option value="${i}"${i === scale ? ' selected' : ''}>${esc(l)}</option>`).join('');
    update();
  }
  function update() {
    document.querySelectorAll('#ptable .el').forEach(b => b.setAttribute('aria-pressed', picks[b.dataset.k] === b.dataset.name));
    const chosen = LAYERS.filter(k => picks[k]);
    $('#pt-formula').innerHTML = chosen.length
      ? chosen.map(k => `<span style="color:${GROUP_HUE[k]}" title="${esc(LAYER_NAMES[k])}: ${esc(picks[k])}">${esc(toolOf(k, picks[k])[0])}</span>`).join('<i>·</i>')
      : '<span class="muted" style="font:500 15px Inter,sans-serif">Click elements to build your stack: one per layer.</span>';
  }
  function detail(k, name) {
    const t = toolOf(k, name); const c = COST[name];
    $('#pt-detail').innerHTML = `<div class="big" style="background:${GROUP_HUE[k]}"><span class="z">${esc(LAYER_NAMES[k])}</span><span class="sym">${esc(t[0])}</span></div>
      <div><h3>${icon(k, t, 20)} ${esc(name)}</h3><p>${esc(t[3])}</p>
      <p class="meta">${esc(t[2])} · runs on ${esc(t[5] === 'any' ? 'any cloud or on-premise' : t[5].replace(/\baz\b/, 'Azure').replace(/\baws\b/, 'AWS').replace(/\bgcp\b/, 'Google Cloud').replace(/\bonprem\b/, 'on-premise'))}${c ? ` · about $${c[scale].toLocaleString('en-US')}/month at ${SCALES[scale][0]} scale` : ''}</p></div>`;
  }

  // stack choices above ↔ the table
  const FROM_STACK = {
    cloud: { azure: 'Microsoft Azure', aws: 'AWS', gcp: 'Google Cloud', onprem: 'On-premise' },
    platform: { fabric: ['store', 'Microsoft Fabric'], databricks: ['store', 'Databricks'], synapse: ['store', 'Azure Synapse'], sqlserver: ['store', 'SQL Server DW'], snowflake: ['store', 'Snowflake'], bigquery: ['store', 'BigQuery'] },
    orch: { adf: ['ingest', 'Azure Data Factory'], airflow: ['orch', 'Apache Airflow'], ssis: ['ingest', 'SSIS'], dbt: ['transform', 'dbt'] },
    bi: { powerbi: ['serve', 'Power BI'], tableau: ['serve', 'Tableau'], looker: ['serve', 'Looker'], excel: ['serve', 'Excel'] },
    gov: { purview: ['gov', 'Microsoft Purview'], unity: ['gov', 'Unity Catalog'] },
  };
  const TO_STACK = {};
  for (const [sk, m] of Object.entries(FROM_STACK)) for (const [v, x] of Object.entries(m)) { const [k, n] = Array.isArray(x) ? x : ['cloud', x]; TO_STACK[k + '|' + n] = [sk, v]; }

  const DEFAULTS = {
    azure: { cloud: 'Microsoft Azure', ingest: 'Azure Data Factory', store: 'Microsoft Fabric', transform: 'Fabric notebooks', orch: 'Fabric Data Factory', serve: 'Power BI', ml: 'Azure Machine Learning', gov: 'Microsoft Purview' },
    aws: { cloud: 'AWS', ingest: 'AWS Glue', store: 'S3 data lake', transform: 'dbt', orch: 'Managed Airflow', serve: 'QuickSight', ml: 'SageMaker', gov: 'Lake Formation' },
    gcp: { cloud: 'Google Cloud', ingest: 'Datastream', store: 'BigQuery', transform: 'Dataform', orch: 'Managed Airflow', serve: 'Looker Studio', ml: 'Vertex AI', gov: 'Dataplex' },
    onprem: { cloud: 'On-premise', ingest: 'SSIS', store: 'SQL Server DW', transform: 'T-SQL stored procedures', orch: 'SQL Server Agent', serve: 'Power BI', ml: 'Notebooks', gov: 'OpenMetadata' },
  };
  // when the store changes, its natural partners follow
  const PARTNERS = { 'Databricks': { transform: 'Apache Spark', gov: 'Unity Catalog', ml: 'MLflow' }, 'Snowflake': { transform: 'dbt' }, 'BigQuery': { transform: 'Dataform' }, 'Microsoft Fabric': { transform: 'Fabric notebooks', orch: 'Fabric Data Factory' } };

  // the MVP stack: one element per layer, with where each choice came from and its monthly cost
  function mvp(stack, problems) {
    const cloud = stack.cloud || (picks.cloud && TO_STACK['cloud|' + picks.cloud]?.[1]) || 'azure';
    const base = { ...DEFAULTS[cloud] };
    const fromStack = {};
    for (const [sk, v] of Object.entries(stack)) { const x = v && FROM_STACK[sk]?.[v]; if (!x) continue; const [k, n] = Array.isArray(x) ? x : ['cloud', x]; fromStack[k] = n; }
    const store = picks.store || fromStack.store || base.store;
    Object.assign(base, PARTNERS[store] || {});
    const ingestName = picks.ingest || fromStack.ingest || base.ingest;
    // Azure Data Factory orchestrates as well as ingests, unless the store is Fabric (which has its own pipelines)
    const adfDoesOrch = ingestName === 'Azure Data Factory' && store !== 'Microsoft Fabric' && !picks.orch && !fromStack.orch;
    const layers = LAYERS.filter(k => k !== 'sources' && (k !== 'ml' || problems.includes('ai') || problems.includes('predict') || picks.ml) && !(k === 'orch' && adfDoesOrch));
    const rows = layers.map(k => {
      const name = picks[k] || fromStack[k] || base[k];
      const why = picks[k] ? 'your pick' : fromStack[k] ? 'what you run' : 'suggested for ' + ({ azure: 'Azure', aws: 'AWS', gcp: 'Google Cloud', onprem: 'on-premise' }[cloud]);
      let c = COST[name] ? COST[name][scale] : null, note = '';
      if (/^Fabric (notebooks|Data Factory)$/.test(name) && store === 'Microsoft Fabric') { c = 0; note = 'in the Fabric capacity'; }
      if (name === 'Unity Catalog' && store === 'Databricks') { c = 0; note = 'included with Databricks'; }
      if (k === 'ingest' && adfDoesOrch) note = 'also schedules and orchestrates the pipeline';
      return { k, name, why, c, note };
    });
    const total = rows.reduce((a, r) => a + (r.c || 0), 0);
    return { rows, total, scaleLabel: SCALES[scale][1] };
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('#ptable .el'); if (!b) return;
    const { k, name } = b.dataset;
    picks[k] = picks[k] === name ? undefined : name;
    if (picks[k] && k === 'store' && PARTNERS[name]) for (const [l, n] of Object.entries(PARTNERS[name])) if (!picks[l]) picks[l] = n;
    const map = TO_STACK[k + '|' + name];
    if (map && window.TRY) TRY.setStack(map[0], picks[k] ? map[1] : undefined);
    update(); detail(k, name);
  });
  document.addEventListener('change', e => { if (e.target.id === 'pt-scale') { scale = +e.target.value; if (window.TRY && TRY.hasResult()) TRY.render(); } });
  if (document.getElementById('ptable')) render();
  return { mvp, tile, picks, layerOf, toolOf, get scale() { return scale; } };
})();
