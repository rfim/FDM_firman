// Brand icons for the tech named on the site.
// Microsoft: official Azure architecture icons (assets/icons/ms, from the Azure Architecture Center).
// Others: Simple Icons (CC0), drawn as a mask in the brand colour. Brands that aren't in either set
// (Purview, Fabric, AWS, dbt, Tableau, OpenAI…) get a small text badge in their colour.
// Trademarks belong to their owners; they are used here only to name the tools.
const TECH = (() => {
  const SI = 'https://cdn.jsdelivr.net/npm/simple-icons@16.39.0/icons/';
  const ms = f => ({ ms: f }), si = (s, c) => ({ si: s, c }), tb = (t, c) => ({ tb: t, c });
  // order matters: the first pattern that matches wins
  const RULES = [
    [/azure openai|\bgpt\b/i, ms('openai')], [/ai search|cognitive search/i, ms('ai-search')], [/ai foundry|ai studio/i, ms('ai-foundry')],
    [/azure ml\b|azure machine learning|machine learning/i, ms('machine-learning')],
    [/power ?bi|\bdax\b|direct lake/i, ms('power-bi')], [/purview/i, tb('Pv', '#8661c5')], [/entra/i, ms('entra')],
    [/key ?vault/i, ms('key-vault')], [/defender/i, ms('defender')],
    [/data factory|\badf\b|fabric pipelines/i, ms('data-factory')], [/fabric|onelake/i, tb('F', '#117865')],
    [/azure databricks/i, ms('databricks')], [/adls|data lake storage/i, ms('adls')], [/synapse/i, ms('synapse')],
    [/event hubs/i, ms('event-hubs')], [/sql server|azure sql|t-?sql|\bssis\b/i, ms('sql')], [/azure devops/i, ms('devops')],
    [/azure monitor/i, ms('monitor')], [/bicep|\bazure\b/i, ms('azure')],
    [/databricks/i, si('databricks', '#FF3621')], [/delta/i, tb('Δ', '#00ADD4')], [/pyspark|spark/i, si('apachespark', '#E25A1C')],
    [/snowflake/i, si('snowflake', '#29B5E8')], [/debezium/i, tb('Dz', '#91d443')], [/kafka/i, si('apachekafka', 'currentColor')],
    [/flink/i, si('apacheflink', '#E6526F')], [/airflow|composer|mwaa/i, si('apacheairflow', '#017CEE')], [/\bdbt\b/i, tb('dbt', '#FF694B')],
    [/great expectations/i, tb('GX', '#FF6310')], [/mlflow/i, si('mlflow', '#0194E2')], [/langchain|langgraph/i, si('langchain', 'currentColor')],
    [/scikit/i, si('scikitlearn', '#F7931E')], [/xgboost|lightgbm/i, tb('ML', '#3a7bd5')], [/pandas/i, si('pandas', 'currentColor')],
    [/python/i, si('python', '#3776AB')], [/jupyter/i, si('jupyter', '#F37626')], [/postgres/i, si('postgresql', '#4169E1')],
    [/github actions|ci\/cd/i, si('githubactions', '#2088FF')], [/github/i, si('github', 'currentColor')], [/docker/i, si('docker', '#2496ED')],
    [/kubernetes/i, si('kubernetes', '#326CE5')], [/terraform/i, si('terraform', '#844FBA')],
    [/bigquery/i, si('googlebigquery', '#669DF6')], [/google cloud|\bgcp\b|vertex/i, si('googlecloud', '#4285F4')], [/looker/i, si('looker', '#4285F4')],
    [/\baws\b|amazon|bedrock|redshift|\bs3\b|quicksight/i, tb('aws', '#FF9900')], [/tableau/i, tb('T', '#E97627')], [/qlik/i, si('qlik', '#009848')],
    [/openai|chatgpt/i, tb('AI', '#10a37f')], [/excel/i, tb('X', '#217346')], [/\bsql\b/i, tb('SQL', '#5c6bc0')],
  ];
  const find = name => (RULES.find(([re]) => re.test(name)) || [])[1];
  // HTML for the icon in front of a tool name (empty string when there's no brand to show)
  const html = (name, px = 16) => {
    const r = find(name); if (!r) return '';
    const sz = `width:${px}px;height:${px}px`;
    if (r.ms) return `<img class="ti" src="assets/icons/ms/${r.ms}.svg" alt="" style="${sz}">`;
    if (r.si) return `<span class="ti" aria-hidden="true" style="${sz};background:${r.c};-webkit-mask:url(${SI}${r.si}.svg) center/contain no-repeat;mask:url(${SI}${r.si}.svg) center/contain no-repeat"></span>`;
    return `<span class="ti tb" aria-hidden="true" style="${sz};--c:${r.c};font-size:${Math.max(7, px * (r.tb.length > 2 ? .42 : .55))}px">${r.tb}</span>`;
  };
  // put an icon in front of every [data-tech] element's text, once
  const decorate = (root = document) => root.querySelectorAll('[data-tech]:not([data-tech-done])').forEach(e => {
    e.insertAdjacentHTML('afterbegin', html(e.dataset.tech || e.textContent, +e.dataset.techSize || 16)); e.dataset.techDone = 1;
  });
  // the Microsoft icon file for an SVG <image> (Azure architecture animation)
  const msFile = name => { const r = find(name); return r && r.ms ? `assets/icons/ms/${r.ms}.svg` : null; };
  return { html, decorate, find, msFile };
})();
