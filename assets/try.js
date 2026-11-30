// Try it: a visitor describes their problem and stack; the page returns a MECE diagnosis,
// an architecture on their cloud, the fix for each problem in their platform's dialect,
// a tailored plan and the value. A pasted CSV is checked in the browser (nothing is uploaded).
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const n = x => Number(x).toLocaleString('en-GB');
  const gbp = p => '£' + (p / 100).toLocaleString('en-GB', { maximumFractionDigits: 0 });

  // ---------- the MECE tree: three stages of the data's life, three problems each ----------
  // MECE: every client problem lands in exactly one solution type; the eight types cover data and AI consulting.
  const BRANCHES = [
    ['foundation', 'Foundation', 'can we get, keep and trust the data?'],
    ['value', 'Value', 'what does the business do with it?'],
    ['change', 'Change', 'what has to change around it?'],
  ];
  const SOL = {
    integrate: ['Integrate', 'foundation', 'ingestion, CDC, streaming, contracts', 'Is every row getting in, once and on time?'],
    store: ['Store', 'foundation', 'warehouse, lake or lakehouse, history', 'Is there one right place for it to live?'],
    trust: ['Trust', 'foundation', 'quality, matching, privacy, governance', 'Can people trust it and is it safe?'],
    report: ['Report', 'value', 'BI, semantic layer, metric contracts', 'Do they need to see what happened?'],
    predict: ['Predict', 'value', 'machine learning, forecasting, scoring', 'Do they need to know what will happen?'],
    generate: ['Generate', 'value', 'generative AI, RAG, agents', 'Do they need answers in plain language?'],
    modernise: ['Modernise', 'change', 'migration, cost, performance', 'Is the platform itself holding them back?'],
    organise: ['Organise', 'change', 'ownership, skills, roadmap', 'Is the organisation the bottleneck?'],
  };
  const SOL_ORDER = ['integrate', 'store', 'trust', 'report', 'predict', 'generate', 'modernise', 'organise'];
  const P = {
    dup: { s: 'integrate', name: 'Rows loaded twice', sym: 'A file is re-sent, or a job re-runs, and totals jump',
      re: /duplicat|re-?sent|resend|twice|double[- ]?count|re-?run|replay|loaded again/i, weeks: 0.5, val: ['rework', 'No manual clean-up after a re-send; totals stay right'],
      fix: 'Key the landing table on the business key and load with MERGE. A re-sent file then inserts nothing.',
      test: 'Load the same file twice. The row count doesn’t change.',
      ev: d => `In the sample bank: a re-sent file of ${d.landing.resend.rows} rows inserted ${d.landing.resend.inserted}; ${gbp(d.close.double_counted_pence_without_keys)} not double-counted.` },
    late: { s: 'integrate', name: 'Late or missing files', sym: 'Month-end numbers change after they’re published',
      re: /late|missing (file|day)|month[- ]?end|close|incomplete|reconcil|change after|restat|ledger/i, weeks: 1, val: ['risk', 'No month goes out short; Finance is told before, not after'],
      fix: 'Before publishing a period, check one file arrived for every business day and the total reconciles to the ledger. If not, hold it, alert the owner and publish automatically once complete.',
      test: 'Hold back one day’s file. The month is held; when the file lands, it publishes and reconciles.',
      ev: d => `In the sample bank: ${d.close.wrong_if_published_at_close} of 12 months would have gone out short; all 12 now reconcile.` },
    fresh: { s: 'integrate', name: 'Data arrives too slowly', sym: 'Reports are a day old; the overnight batch overruns',
      re: /slow|stale|delay|overnight|24 ?h|yesterday|real[- ]?time|latency|batch window|takes hours|refresh/i, weeks: 2, val: ['usable', 'Decisions on today’s data, not yesterday’s'],
      fix: 'Capture changes from the source database (CDC) into the lakehouse and build models incrementally, instead of reloading everything overnight.',
      test: 'Change a row at the source. It shows in the report within minutes.',
      ev: () => 'Real result, same approach: at Lifepal, reporting went from 24 hours to under 5 minutes with Kafka + Debezium CDC.' },
    identity: { s: 'trust', name: 'Same customer, different records', sym: '“SMITH, John” in one system, “john smith” in another',
      re: /match|spelling|same (customer|person|policyholder|client|patient|member)|appears? different|two systems|single (customer )?view|360|crm|entity|golden record|mdm|don.?t join|can.?t join|dedup.*customer/i, weeks: 2, val: ['usable', 'One view of each customer for service and marketing'],
      fix: 'Normalise names, dates and postcodes; match exactly first, then on initial + surname + date of birth + postcode only when one record fits. Ambiguous pairs go to a review queue, never a guess. Measure precision against a hand-checked sample.',
      test: 'Precision and recall on a labelled sample; no customer linked to two people.',
      ev: d => `In the sample bank: a plain join found ${d.matching.naive_exact_join} of ${d.matching.should_match}; the rules link all ${d.matching.matched}, 100% precise.` },
    history: { s: 'store', name: 'History overwritten', sym: 'Nobody can say what a record looked like last quarter',
      re: /histor|overwrit|as[- ]of|point[- ]in[- ]time|scd|slowly changing|audit|track(ing)? change|previous (address|value)/i, weeks: 1, val: ['risk', 'Answers for auditors and regulators about any past date'],
      fix: 'Keep every version with valid-from and valid-to dates (SCD Type 2), so “as of” questions have one answer.',
      test: 'Pick a customer who moved. The as-of query returns the old address before the move and the new one after.',
      ev: d => `In the sample bank: ${d.history.wrong_if_overwritten} customers would show the wrong address as of ${d.history.asof}; ${d.history.versions} versions kept.` },
    drift: { s: 'integrate', name: 'Sources change without warning', sym: 'A column is renamed upstream and a pipeline breaks or silently goes wrong',
      re: /schema|column (rename|change|added|dropped)|upstream change|contract|break(s|ing)? (the )?pipeline|silently/i, weeks: 1, val: ['rework', 'Breaks are caught at the door, not in the board pack'],
      fix: 'Agree a data contract with each source owner (columns, types, keys, freshness). Check it on arrival and quarantine what doesn’t match, with an alert to the owner.',
      test: 'Rename a column in a test file. It’s quarantined and the owner is told; nothing downstream changes.',
      ev: () => 'Real result, same approach: 500+ automated checks in CI at Lifepal; data-trust escalations down 60%.' },
    pii: { s: 'trust', name: 'Personal data where it shouldn’t be', sym: 'Emails and phone numbers sit in reports the whole company reads',
      re: /pii|personal|gdpr|email|phone|mask|privacy|dpo|sensitive|anonymi|pseudonym|confidential/i, weeks: 1, val: ['risk', 'Lower GDPR exposure; the DPO can sign off'],
      fix: 'Serve a gold layer without raw personal data: district instead of full postcode, a salted hash for joining, masking for the few who need more. Scan for personal-data patterns and fail the run if any get through.',
      test: 'The pattern scan finds 0 personal-data cells in gold; classification shows only expected columns as sensitive.',
      ev: d => `In the sample bank: ${n(d.pii.legacy_pii_cells)} personal-data cells in the shared report; ${d.pii.gold_pii_cells} in gold.` },
    metric: { s: 'report', name: 'One word, two numbers', sym: 'Finance and Marketing report different “active customers”',
      re: /definition|disagree|two numbers|different numbers|kpi|metric|single source|semantic|which number|active (customer|user)|conflict/i, weeks: 1, val: ['rework', 'Fewer “which number is right?” meetings'],
      fix: 'Write each metric down as a contract: name, definition, owner and version, in the semantic layer. If two teams need two meanings, publish two named metrics.',
      test: 'Every dashboard tile maps to one contract; the owner signs off a change before it ships.',
      ev: d => `In the sample bank: “active” was ${d.metrics.finance_active} or ${d.metrics.marketing_active}; now two named metrics, one owner each.` },
    ai: { s: 'generate', name: 'AI on data nobody can defend', sym: 'An assistant or model reads raw tables and can’t show its sources',
      re: /\bai\b|llm|chat ?bot|copilot|\brag\b|gpt|assistant|gen ?ai|openai|hallucin|agent/i, weeks: 3, val: ['usable', 'An assistant the business can trust and audit'],
      fix: 'Put the assistant on governed gold data and approved documents only: redact the question, filter by the user’s access group, cite every source, refuse when the evidence is weak, and evaluate before each release.',
      test: 'A release check: answers questions it should, refuses ones it shouldn’t, never cites a document the user can’t see.',
      ev: () => 'Real result, same approach: a production RAG copilot at Lifepal serving 1,000+ outcomes a day on governed data.' },
    warehouse: { s: 'store', name: 'No single place for reporting', sym: 'Reports are built from spreadsheets and extracts that never quite match',
      re: /spreadsheet|excel|extracts?|warehouse|data mart|star schema|reporting database|no single (place|version)|copy.?paste/i, weeks: 2, val: ['rework', 'One place to report from; no more stitching spreadsheets'],
      fix: 'Model the business as facts and dimensions (a star schema) in one warehouse, loaded by pipelines, with each table owned and tested.',
      test: 'Last month’s board pack is rebuilt from the warehouse and matches the finance ledger.',
      ev: () => 'Real result, same approach: at Deloitte, Snowflake and dbt warehouses cut manual processing by 50% across three business units.' },
    lake: { s: 'store', name: 'Large or messy data with nowhere to go', sym: 'Logs, files, documents or events pile up; the warehouse can’t hold them cheaply',
      re: /data lake|lakehouse|unstructured|logs?|documents|images|parquet|raw data|big data|terabyte|volume|clickstream|events pile/i, weeks: 2, val: ['usable', 'Keep everything cheaply; use it for analytics and AI later'],
      fix: 'Land raw data as-is in a lake on cheap storage, in an open table format (Delta or Iceberg), then refine it into curated tables. One copy serves BI, ML and AI.',
      test: 'A new source lands raw on day one and is queryable as a table without a custom pipeline.',
      ev: () => 'Real result, same approach: a Databricks and Delta Lake lakehouse at Lifepal, delivered at about $11K a month against a $19K forecast.' },
    predict: { s: 'predict', name: 'Decisions made on gut feel', sym: 'They want forecasts, churn, fraud or risk scores, not just last month’s numbers',
      re: /forecast|predict|churn|fraud|risk scor|propensity|recommend(ation)? engine|scoring|machine learning|ml|model drift/i, weeks: 3, val: ['usable', 'Earlier, better decisions: who will churn, what is fraud'],
      fix: 'Build features on governed gold data, train and track models in MLflow, deploy with monitoring for drift, and retrain on a schedule. Start with one decision that has a clear owner.',
      test: 'The model beats the current rule on a hold-out period, and drift alerts reach the owner.',
      ev: () => 'Real result, same approach: ML pipelines for risk and fraud at Lifepal, with drift monitoring and retraining.' },
    modernise: { s: 'modernise', name: 'Legacy platform, slow and costly', sym: 'Old SSIS, on-premises SQL Server or Hadoop; costs rise and every change takes weeks',
      re: /legacy|on[- ]?prem|ssis|hadoop|migrat|old (system|platform|stack)|expensive|cost(s|ly)? (rise|too high)|licen[cs]e|end of (life|support)|mainframe|takes weeks/i, weeks: 3, val: ['rework', 'Lower running cost; changes in days, not weeks'],
      fix: 'Inventory what exists and who uses it, then move one business domain at a time. Run old and new side by side until the numbers reconcile, then switch over and retire the old.',
      test: 'For each migrated domain, old and new produce the same totals for a full month before switch-over.',
      ev: () => 'Real result, same approach: a legacy ETL to cloud ELT migration at ATI, 20% cheaper with 30% faster queries.' },
    organise: { s: 'organise', name: 'Nobody owns the data', sym: 'No clear owners, a skills gap, or no data strategy everyone agrees on',
      re: /owner|ownership|strategy|skills? gap|training|operating model|culture|literacy|roadmap|nobody (owns|knows)|who is responsible|hire|upskill/i, weeks: 1, val: ['risk', 'Clear owners, so problems get fixed instead of passed around'],
      fix: 'Name an owner for each data domain and key metric, agree a roadmap tied to business outcomes, and pair the team with a training and mentoring plan so they can run it after handover.',
      test: 'Every gold table and metric has a named owner; the client’s team ships a change on their own before handover.',
      ev: () => 'Real result, same approach: at Lifepal, two engineers promoted to Senior and onboarding halved; 100+ learners taught at HACKTIV8.' },
  };
  const ORDER = ['dup', 'late', 'fresh', 'drift', 'warehouse', 'lake', 'history', 'identity', 'pii', 'metric', 'predict', 'ai', 'modernise', 'organise'];
  const pillarOf = k => SOL[P[k].s][1];

  // ---------- stack ----------
  const STACK = {
    cloud: [['azure', 'Azure'], ['aws', 'AWS'], ['gcp', 'Google Cloud'], ['onprem', 'On-premises']],
    platform: [['fabric', 'Microsoft Fabric'], ['databricks', 'Databricks'], ['synapse', 'Azure Synapse'], ['sqlserver', 'SQL Server / Azure SQL'], ['snowflake', 'Snowflake'], ['bigquery', 'BigQuery'], ['unsure', 'Not decided']],
    orch: [['adf', 'Data Factory'], ['airflow', 'Airflow'], ['ssis', 'SSIS'], ['dbt', 'dbt'], ['none', 'None / scripts']],
    bi: [['powerbi', 'Power BI'], ['tableau', 'Tableau'], ['qlik', 'Qlik'], ['looker', 'Looker'], ['excel', 'Excel']],
    gov: [['purview', 'Purview'], ['unity', 'Unity Catalog'], ['nogov', 'Nothing yet']],
  };
  const STACK_RE = { azure: /azure|microsoft|fabric|synapse|power ?bi/i, aws: /\baws\b|amazon|redshift|s3\b/i, gcp: /gcp|google cloud|bigquery|looker/i, onprem: /on[- ]?prem|sql server|\bssis\b/i,
    fabric: /fabric|onelake/i, databricks: /databricks|delta lake/i, synapse: /synapse/i, sqlserver: /sql server|azure sql|\bt-?sql\b|\bssis\b/i, snowflake: /snowflake/i, bigquery: /bigquery/i,
    adf: /data factory|\badf\b/i, airflow: /airflow|composer|mwaa/i, ssis: /\bssis\b/i, dbt: /\bdbt\b/i,
    powerbi: /power ?bi/i, tableau: /tableau/i, qlik: /qlik/i, looker: /looker/i, excel: /\bexcel\b|spreadsheet/i, purview: /purview/i, unity: /unity catalog/i };
  const dialectOf = (platform, cloud) => ({ fabric: 'spark', databricks: 'spark', synapse: 'tsql', sqlserver: 'tsql', snowflake: 'snowflake', bigquery: 'bigquery' }[platform]
    || ({ azure: 'spark', aws: 'spark', gcp: 'bigquery', onprem: 'tsql' }[cloud] || 'spark'));
  const DIALECT_NAME = { spark: 'Spark SQL on Delta (Fabric / Databricks)', tsql: 'T-SQL (Synapse / Azure SQL / SQL Server)', snowflake: 'Snowflake SQL', bigquery: 'BigQuery SQL' };

  // ---------- the fix, as code, per dialect ----------
  const CODE = {
    dup: {
      spark: `MERGE INTO bronze.txn AS b
USING staged_file AS f
  ON b.txn_id = f.txn_id
WHEN NOT MATCHED THEN INSERT *;   -- a re-sent file matches every row: 0 inserted`,
      tsql: `MERGE bronze.txn AS b
USING stage.txn_file AS f
  ON b.txn_id = f.txn_id
WHEN NOT MATCHED BY TARGET THEN
  INSERT (txn_id, acct_id, booked_date, amount)
  VALUES (f.txn_id, f.acct_id, f.booked_date, f.amount);`,
      snowflake: `MERGE INTO bronze.txn b
USING stage.txn_file f
  ON b.txn_id = f.txn_id
WHEN NOT MATCHED THEN
  INSERT (txn_id, acct_id, booked_date, amount)
  VALUES (f.txn_id, f.acct_id, f.booked_date, f.amount);`,
      bigquery: `MERGE \`bronze.txn\` b
USING \`stage.txn_file\` f
  ON b.txn_id = f.txn_id
WHEN NOT MATCHED THEN INSERT ROW;`,
    },
    late: {
      spark: `-- run on close day, and daily for held months (parameters from the pipeline)
SELECT COUNT(DISTINCT business_date) AS days_in,
       DAY(LAST_DAY(:month_start))   AS days_needed
FROM   ops.file_log
WHERE  business_date BETWEEN :month_start AND LAST_DAY(:month_start)
  AND  arrival_date <= :as_of;
-- days_in < days_needed, or total <> ledger  →  HOLD, alert Finance`,
      tsql: `DECLARE @days_in int = (
  SELECT COUNT(DISTINCT business_date) FROM ops.file_log
  WHERE business_date BETWEEN @month_start AND EOMONTH(@month_start)
    AND arrival_date <= @as_of);
IF @days_in < DAY(EOMONTH(@month_start))
  THROW 50001, 'Month held: files missing', 1;   -- the pipeline alerts and retries`,
      snowflake: `SELECT COUNT(DISTINCT business_date) AS days_in,
       DAY(LAST_DAY(:month_start))   AS days_needed
FROM   ops.file_log
WHERE  business_date BETWEEN :month_start AND LAST_DAY(:month_start)
  AND  arrival_date <= :as_of;
-- a Snowflake Task publishes only when days_in = days_needed and it reconciles`,
      bigquery: `SELECT COUNT(DISTINCT business_date) AS days_in,
       EXTRACT(DAY FROM LAST_DAY(@month_start)) AS days_needed
FROM   \`ops.file_log\`
WHERE  business_date BETWEEN @month_start AND LAST_DAY(@month_start)
  AND  arrival_date <= @as_of;`,
    },
    fresh: {
      spark: `# CDC events (Debezium → Event Hubs / Kafka) into Delta, applied in order
(spark.readStream.format("kafka").option("subscribe", "core.public.account").load()
  .selectExpr("from_json(CAST(value AS STRING), schema) AS e").select("e.*")
  .writeStream.foreachBatch(lambda df, _: upsert_latest(df, "silver.account"))
  .option("checkpointLocation", "Files/checkpoints/account").start())`,
      tsql: `-- turn on change data capture at the source, then load only what changed
EXEC sys.sp_cdc_enable_db;
EXEC sys.sp_cdc_enable_table @source_schema = 'dbo', @source_name = 'account', @role_name = NULL;
SELECT * FROM cdc.fn_cdc_get_net_changes_dbo_account(@from_lsn, @to_lsn, 'all');`,
      snowflake: `-- a stream records changes; a task applies them every minute
CREATE STREAM account_changes ON TABLE raw.account;
CREATE TASK apply_account WAREHOUSE = etl SCHEDULE = '1 MINUTE'
  WHEN SYSTEM$STREAM_HAS_DATA('account_changes')
AS MERGE INTO silver.account t USING account_changes s ON t.acct_id = s.acct_id
   WHEN MATCHED THEN UPDATE SET t.balance = s.balance
   WHEN NOT MATCHED THEN INSERT (acct_id, balance) VALUES (s.acct_id, s.balance);`,
      bigquery: `-- Datastream replicates the source database into BigQuery continuously;
-- models read the replica incrementally:
SELECT * FROM \`raw.account\`
WHERE _metadata_timestamp > @last_run;`,
    },
    identity: {
      spark: `WITH crm AS (
  SELECT crm_id, lower(trim(first_name)) f, lower(trim(last_name)) l, dob,
         upper(regexp_replace(postcode, '\\\\s', '')) pc FROM silver.crm),
core AS (
  SELECT cust_id, lower(first_name) f, lower(last_name) l, dob,
         upper(regexp_replace(postcode, '\\\\s', '')) pc FROM silver.customer)
SELECT crm_id, cust_id, 'exact' AS rule FROM crm JOIN core USING (f, l, dob, pc)
UNION ALL
SELECT crm_id, cust_id, 'initial + surname + dob + postcode' FROM (
  SELECT crm.crm_id, core.cust_id, COUNT(*) OVER (PARTITION BY crm.crm_id) n
  FROM crm JOIN core ON left(crm.f,1) = left(core.f,1) AND crm.l = core.l
                    AND crm.dob = core.dob AND crm.pc = core.pc) WHERE n = 1;
-- (exclude exact matches from the fallback; n > 1 goes to the review queue)`,
      tsql: `WITH crm AS (
  SELECT crm_id, LOWER(TRIM(first_name)) f, LOWER(TRIM(last_name)) l, dob,
         UPPER(REPLACE(postcode, ' ', '')) pc FROM silver.crm),
core AS (
  SELECT cust_id, LOWER(first_name) f, LOWER(last_name) l, dob,
         UPPER(REPLACE(postcode, ' ', '')) pc FROM silver.customer),
cand AS (
  SELECT crm.crm_id, core.cust_id,
         CASE WHEN crm.f = core.f THEN 'exact' ELSE 'fallback' END AS rule,
         COUNT(*) OVER (PARTITION BY crm.crm_id) AS n
  FROM crm JOIN core ON LEFT(crm.f,1) = LEFT(core.f,1) AND crm.l = core.l
                    AND crm.dob = core.dob AND crm.pc = core.pc)
SELECT crm_id, cust_id, rule FROM cand WHERE rule = 'exact' OR n = 1;`,
      snowflake: `WITH crm AS (
  SELECT crm_id, LOWER(TRIM(first_name)) f, LOWER(TRIM(last_name)) l, dob,
         UPPER(REPLACE(postcode, ' ', '')) pc FROM silver.crm),
core AS (
  SELECT cust_id, LOWER(first_name) f, LOWER(last_name) l, dob,
         UPPER(REPLACE(postcode, ' ', '')) pc FROM silver.customer)
SELECT crm.crm_id, core.cust_id,
       IFF(crm.f = core.f, 'exact', 'fallback') AS rule
FROM crm JOIN core ON LEFT(crm.f,1) = LEFT(core.f,1) AND crm.l = core.l
                  AND crm.dob = core.dob AND crm.pc = core.pc
QUALIFY rule = 'exact' OR COUNT(*) OVER (PARTITION BY crm.crm_id) = 1;`,
      bigquery: `WITH crm AS (
  SELECT crm_id, LOWER(TRIM(first_name)) f, LOWER(TRIM(last_name)) l, dob,
         UPPER(REPLACE(postcode, ' ', '')) pc FROM \`silver.crm\`),
core AS (
  SELECT cust_id, LOWER(first_name) f, LOWER(last_name) l, dob,
         UPPER(REPLACE(postcode, ' ', '')) pc FROM \`silver.customer\`)
SELECT crm.crm_id, core.cust_id, IF(crm.f = core.f, 'exact', 'fallback') AS rule
FROM crm JOIN core ON LEFT(crm.f,1) = LEFT(core.f,1) AND crm.l = core.l
                  AND crm.dob = core.dob AND crm.pc = core.pc
QUALIFY rule = 'exact' OR COUNT(*) OVER (PARTITION BY crm.crm_id) = 1;`,
    },
    history: {
      spark: `-- close the current version when something changed…
MERGE INTO silver.dim_customer d
USING changes c ON d.cust_id = c.cust_id AND d.is_current
WHEN MATCHED AND d.postcode <> c.postcode
  THEN UPDATE SET is_current = false, valid_to = c.changed_on;
-- …then open a new one
INSERT INTO silver.dim_customer
SELECT c.cust_id, c.postcode, c.changed_on, DATE'9999-12-31', true
FROM changes c LEFT ANTI JOIN silver.dim_customer d
  ON d.cust_id = c.cust_id AND d.is_current;`,
      tsql: `UPDATE d SET is_current = 0, valid_to = c.changed_on
FROM silver.dim_customer d JOIN stage.changes c
  ON d.cust_id = c.cust_id AND d.is_current = 1 AND d.postcode <> c.postcode;
INSERT INTO silver.dim_customer (cust_id, postcode, valid_from, valid_to, is_current)
SELECT c.cust_id, c.postcode, c.changed_on, '9999-12-31', 1
FROM stage.changes c
WHERE NOT EXISTS (SELECT 1 FROM silver.dim_customer d
                  WHERE d.cust_id = c.cust_id AND d.is_current = 1);`,
      snowflake: `MERGE INTO silver.dim_customer d
USING changes c ON d.cust_id = c.cust_id AND d.is_current
WHEN MATCHED AND d.postcode <> c.postcode
  THEN UPDATE SET is_current = FALSE, valid_to = c.changed_on;
INSERT INTO silver.dim_customer
SELECT c.cust_id, c.postcode, c.changed_on, '9999-12-31'::DATE, TRUE
FROM changes c
WHERE NOT EXISTS (SELECT 1 FROM silver.dim_customer d WHERE d.cust_id = c.cust_id AND d.is_current);`,
      bigquery: `MERGE \`silver.dim_customer\` d
USING \`stage.changes\` c ON d.cust_id = c.cust_id AND d.is_current
WHEN MATCHED AND d.postcode <> c.postcode
  THEN UPDATE SET is_current = FALSE, valid_to = c.changed_on;
INSERT INTO \`silver.dim_customer\`
SELECT c.cust_id, c.postcode, c.changed_on, DATE '9999-12-31', TRUE
FROM \`stage.changes\` c
WHERE NOT EXISTS (SELECT 1 FROM \`silver.dim_customer\` d WHERE d.cust_id = c.cust_id AND d.is_current);`,
    },
    drift: {
      spark: `-- the contract is the target schema; anything else is quarantined
expected = spark.table("contracts.txn_v1").schema
batch = spark.read.option("header", True).csv(path)
if [f.name for f in batch.schema] != [f.name for f in expected]:
    batch.write.mode("append").saveAsTable("quarantine.txn")
    raise Exception(f"contract txn_v1 broken by {path}")   # pipeline alerts the owner`,
      tsql: `-- compare the arriving columns with the contract before loading
IF EXISTS (SELECT name FROM sys.columns WHERE object_id = OBJECT_ID('stage.txn_file')
           EXCEPT SELECT column_name FROM ops.contract_txn_v1)
  THROW 50002, 'Contract txn_v1 broken: file quarantined', 1;`,
      snowflake: `-- schema of the staged file vs the contract
SELECT column_name FROM TABLE(INFER_SCHEMA(LOCATION => '@landing/txn/', FILE_FORMAT => 'csv'))
MINUS
SELECT column_name FROM ops.contract_txn_v1;   -- any row → quarantine and alert`,
      bigquery: `SELECT column_name FROM \`stage.INFORMATION_SCHEMA.COLUMNS\` WHERE table_name = 'txn_file'
EXCEPT DISTINCT
SELECT column_name FROM \`ops.contract_txn_v1\`;   -- any row → quarantine and alert`,
    },
    pii: {
      spark: `CREATE OR REPLACE TABLE gold.customer_360 AS
SELECT cust_id                                         AS customer_key,
       split(postcode, ' ')[0]                          AS district,      -- not the full postcode
       substr(sha2(concat(secret('kv', 'salt'), lower(email)), 256), 1, 16) AS email_hash,
       accounts, txns_90d, last_login
FROM silver.customer_current;   -- then a pattern scan fails the run on any email/phone/postcode`,
      tsql: `CREATE VIEW gold.customer_360 AS
SELECT cust_id AS customer_key,
       LEFT(postcode, CHARINDEX(' ', postcode + ' ') - 1) AS district,
       CONVERT(char(16), HASHBYTES('SHA2_256', CONCAT(@salt, LOWER(email))), 2) AS email_hash,
       accounts, txns_90d, last_login
FROM silver.customer_current;
-- for the few who need the raw value:
ALTER TABLE silver.customer ALTER COLUMN email ADD MASKED WITH (FUNCTION = 'email()');`,
      snowflake: `CREATE MASKING POLICY email_mask AS (v STRING) RETURNS STRING ->
  CASE WHEN IS_ROLE_IN_SESSION('PII_READER') THEN v ELSE SHA2(v) END;
ALTER TABLE silver.customer MODIFY COLUMN email SET MASKING POLICY email_mask;
CREATE VIEW gold.customer_360 AS
SELECT cust_id AS customer_key, SPLIT_PART(postcode, ' ', 1) AS district, accounts, txns_90d
FROM silver.customer_current;`,
      bigquery: `CREATE OR REPLACE VIEW \`gold.customer_360\` AS
SELECT cust_id AS customer_key,
       SPLIT(postcode, ' ')[OFFSET(0)] AS district,
       TO_HEX(SHA256(CONCAT(@salt, LOWER(email)))) AS email_hash,
       accounts, txns_90d
FROM \`silver.customer_current\`;
-- raw columns carry a policy tag; only the PII reader group can see them`,
    },
  };
  CODE.warehouse = {
    spark: `CREATE TABLE gold.dim_customer (customer_key BIGINT, segment STRING, district STRING, valid_from DATE, valid_to DATE);
CREATE TABLE gold.fact_transaction (date_key INT, customer_key BIGINT, account_key BIGINT, amount DECIMAL(18,2))
  PARTITIONED BY (date_key);   -- facts: what happened; dimensions: who, what, where, when`,
    tsql: `CREATE TABLE gold.dim_customer (customer_key int IDENTITY PRIMARY KEY, customer_id varchar(20), segment varchar(30), district varchar(8));
CREATE TABLE gold.fact_transaction (date_key int, customer_key int REFERENCES gold.dim_customer, amount decimal(18,2))
  WITH (DISTRIBUTION = HASH(customer_key), CLUSTERED COLUMNSTORE INDEX);   -- Synapse / Fabric Warehouse`,
    snowflake: `CREATE TABLE gold.dim_customer (customer_key NUMBER AUTOINCREMENT, customer_id STRING, segment STRING, district STRING);
CREATE TABLE gold.fact_transaction (date_key NUMBER, customer_key NUMBER, amount NUMBER(18,2))
  CLUSTER BY (date_key);   -- modelled and tested in dbt`,
    bigquery: `CREATE TABLE gold.dim_customer (customer_key INT64, customer_id STRING, segment STRING, district STRING);
CREATE TABLE gold.fact_transaction (txn_date DATE, customer_key INT64, amount NUMERIC)
  PARTITION BY txn_date CLUSTER BY customer_key;`,
  };
  CODE.lake = {
    spark: `# land every new file as-is, then query it as a Delta table (Auto Loader / Fabric)
(spark.readStream.format("cloudFiles").option("cloudFiles.format", "json")
  .load("abfss://landing@lake.dfs.core.windows.net/events/")
  .writeStream.option("checkpointLocation", "/chk/events").toTable("bronze.events"))`,
    tsql: `-- query raw Parquet in the lake without loading it first (Synapse serverless / Fabric)
SELECT TOP 100 * FROM OPENROWSET(
  BULK 'https://lake.dfs.core.windows.net/landing/events/*.parquet', FORMAT = 'PARQUET') AS rows;`,
    snowflake: `CREATE STAGE landing URL = 's3://lake/landing/' STORAGE_INTEGRATION = lake_int;
CREATE EXTERNAL TABLE bronze.events WITH LOCATION = @landing/events/ FILE_FORMAT = (TYPE = PARQUET);
-- or Iceberg tables, so other engines read the same files`,
    bigquery: `CREATE EXTERNAL TABLE bronze.events
WITH CONNECTION \`eu.lake\`
OPTIONS (format = 'PARQUET', uris = ['gs://lake/landing/events/*.parquet']);   -- BigLake`,
  };
  const ANY_CODE = {
    predict: `import mlflow, lightgbm as lgb
features = spark.table("gold.customer_features").toPandas()          # governed gold data only
with mlflow.start_run(run_name="churn-v1"):
    model = lgb.LGBMClassifier().fit(features[X], features["churned"])
    mlflow.log_metric("auc", auc(model, holdout))
    mlflow.sklearn.log_model(model, "model", registered_model_name="churn")
# serve it, monitor drift weekly, retrain when the drift alert fires`,
    modernise: `-- run old and new side by side; switch a domain over only when this is empty for a month
SELECT COALESCE(o.month, n.month) AS month, o.total AS legacy, n.total AS new_platform
FROM legacy.monthly_totals o FULL OUTER JOIN gold.monthly_totals n ON o.month = n.month
WHERE o.total IS NULL OR n.total IS NULL OR o.total <> n.total;`,
    organise: `# data products: every domain has an owner, a purpose and a promise
- name: customer_360
  owner: Head of Customer Analytics
  steward: data team, customer domain
  purpose: one view of each customer for service and marketing
  freshness: daily by 07:00
  quality_rules: [one row per customer, no raw personal data]`,
  };
  const METRIC_CODE = {
    powerbi: `// Owner: Finance · v1.0 · booked a transaction in the last 90 days
Active Customers (Finance) :=
CALCULATE ( DISTINCTCOUNT ( customer[customer_key] ), customer[txns_90d] > 0 )

// Owner: Marketing · v1.0 · logged in to the app in the last 30 days
Engaged Customers (Marketing) :=
VAR AsAt = MAX ( 'As At'[Date] )
RETURN CALCULATE ( DISTINCTCOUNT ( customer[customer_key] ), customer[last_login] >= AsAt - 29 )`,
    tableau: `// Certified data source, two calculated fields, each with an owner in its comment
// Active Customers (Finance) v1.0
COUNTD(IF [Txns 90d] > 0 THEN [Customer Key] END)
// Engaged Customers (Marketing) v1.0
COUNTD(IF [Last Login] >= DATEADD('day', -29, [As At]) THEN [Customer Key] END)`,
    looker: `measure: active_customers_finance {
  description: "Owner: Finance · v1.0 · a booked transaction in the last 90 days"
  type: count_distinct  sql: \${customer_key} ;;  filters: [txns_90d: ">0"]
}
measure: engaged_customers_marketing {
  description: "Owner: Marketing · v1.0 · logged in within 30 days"
  type: count_distinct  sql: \${customer_key} ;;  filters: [last_login_date: "30 days"]
}`,
    dbt: `metrics:
  - name: active_customers_finance
    description: "a customer with a booked transaction in the last 90 days"
    meta: { owner: Finance, version: 1.0 }
    type: simple
    type_params: { measure: customers_with_txn_90d }
  - name: engaged_customers_marketing
    meta: { owner: Marketing, version: 1.0 }
    type: simple
    type_params: { measure: customers_logged_in_30d }`,
  };
  const AI_CODE = {
    azure: `# Azure AI Search, security-trimmed by the caller's Entra ID groups; Azure OpenAI answers with citations
hits = search.search(redact(q), filter=" or ".join(f"access_groups/any(g: g eq '{g}')" for g in groups),
                     query_type="semantic", semantic_configuration_name="default", top=3)
if not hits or hits[0]["@search.reranker_score"] < 2.0:
    return "I don't know. I've passed this to a colleague."        # refuse on weak evidence
answer = aoai.chat.completions.create(model="gpt-4o-mini", temperature=0, messages=cite_only(hits, q))`,
    aws: `# Bedrock Knowledge Base with a metadata filter on the caller's groups
r = bedrock.retrieve(knowledgeBaseId=KB, retrievalQuery={"text": redact(q)},
    retrievalConfiguration={"vectorSearchConfiguration": {"numberOfResults": 3,
        "filter": {"in": {"key": "access_group", "value": groups}}}})
if not r["retrievalResults"] or r["retrievalResults"][0]["score"] < MIN_SCORE:
    return "I don't know. I've passed this to a colleague."`,
    gcp: `# Vertex AI Search with a filter on the caller's groups, then Gemini answers from the hits only
resp = search.search(SearchRequest(serving_config=CFG, query=redact(q), page_size=3,
                     filter=f'access_group: ANY({",".join(map(repr, groups))})'))
if not resp.results:
    return "I don't know. I've passed this to a colleague."`,
  };

  // ---------- architecture on their cloud, keeping what they already have ----------
  function architecture(st) {
    const cloud = st.cloud || 'azure';
    const base = {
      azure: { land: 'ADLS Gen2 / OneLake', orch: 'Data Factory or Fabric pipelines', compute: 'Microsoft Fabric or Azure Databricks (Delta)', gov: 'Microsoft Purview + Entra ID', secrets: 'Key Vault', bi: 'Power BI', ai: 'Azure OpenAI + Azure AI Search (AI Foundry)' },
      aws: { land: 'S3', orch: 'Step Functions or Airflow (MWAA)', compute: 'Databricks on AWS (Delta)', gov: 'Lake Formation + IAM', secrets: 'Secrets Manager', bi: 'QuickSight', ai: 'Bedrock + Knowledge Bases' },
      gcp: { land: 'Cloud Storage', orch: 'Cloud Composer (Airflow)', compute: 'BigQuery', gov: 'Dataplex + IAM', secrets: 'Secret Manager', bi: 'Looker', ai: 'Vertex AI + Vertex AI Search' },
      onprem: { land: 'File share → landing database', orch: 'SSIS or Airflow', compute: 'SQL Server', gov: 'Purview (scans on-premises SQL)', secrets: 'a vault, not config files', bi: 'Power BI Report Server', ai: 'Azure OpenAI via a private endpoint' },
    }[cloud];
    const keep = [];
    const name = (k, v) => (STACK[k].find(x => x[0] === v) || [, v])[1];
    if (st.platform && st.platform !== 'unsure') { base.compute = name('platform', st.platform) + ({ fabric: ' (Delta in OneLake)', databricks: ' (Delta, Unity Catalog)', snowflake: '', bigquery: '' }[st.platform] || ''); keep.push(name('platform', st.platform)); }
    if (st.orch && st.orch !== 'none') { base.orch = name('orch', st.orch) + (st.orch === 'dbt' ? ' for models, scheduled by ' + base.orch : ''); keep.push(name('orch', st.orch)); }
    if (st.bi) { base.bi = name('bi', st.bi); keep.push(name('bi', st.bi)); }
    if (st.gov && st.gov !== 'nogov') { base.gov = name('gov', st.gov) + (cloud === 'azure' ? ' + Entra ID' : ''); keep.push(name('gov', st.gov)); }
    return { rows: [['Land the files', base.land], ['Orchestrate and gate', base.orch], ['Bronze → silver → gold', base.compute], ['Lineage, classification, access', base.gov], ['Secrets', base.secrets], ['Reports and metric contracts', base.bi], ['AI assistant (next phase)', base.ai]], keep };
  }

  // ---------- state ----------
  const state = { problems: new Set(), stack: {} };
  let DATA = null;
  NX.load().then(d => { DATA = d; }).catch(() => {});

  // build the symptom picker (MECE) and the stack picker
  $('#symptoms').innerHTML = BRANCHES.map(([b, t, q]) => `<div class="branch"><div class="bh"><b>${t}</b><span>${q}</span></div>` +
    SOL_ORDER.filter(x => SOL[x][1] === b).map(x => `<div class="soltype"><b>${SOL[x][0]}</b><span>${SOL[x][2]}</span></div>` +
      ORDER.filter(k => P[k].s === x).map(k => `<label class="sym"><input type="checkbox" value="${k}"><span class="st"><b>${P[k].name}</b><small>${P[k].sym}</small></span></label>`).join('')).join('') + '</div>').join('');
  $('#stack').innerHTML = Object.entries({ cloud: 'Cloud', platform: 'Data platform', orch: 'Orchestration', bi: 'BI', gov: 'Governance' }).map(([k, t]) =>
    `<div class="pick"><div class="kicker">${t}</div><div class="chips" data-k="${k}">${STACK[k].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="false">${typeof TECH !== 'undefined' ? TECH.html(l, 15) : ''}${l}</button>`).join('')}</div></div>`).join('');

  const syncChecks = () => $$('#symptoms input').forEach(i => i.checked = state.problems.has(i.value));
  const syncChips = () => $$('#stack .chips').forEach(c => c.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', state.stack[c.dataset.k] === b.dataset.v)));
  $('#symptoms').addEventListener('change', e => { if (e.target.checked) state.problems.add(e.target.value); else state.problems.delete(e.target.value); });
  $('#stack').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.closest('.chips').dataset.k;
    state.stack[k] = state.stack[k] === b.dataset.v ? undefined : b.dataset.v; syncChips();
  });

  // free text → symptoms and stack
  function readText() {
    const t = $('#problem').value;
    const found = ORDER.filter(k => P[k].re.test(t));
    found.forEach(k => state.problems.add(k));
    for (const [k, opts] of Object.entries(STACK)) {
      const hit = opts.find(([v]) => STACK_RE[v] && STACK_RE[v].test(t));
      if (hit && !state.stack[k]) state.stack[k] = hit[0];
    }
    if (!state.stack.cloud && ['fabric', 'synapse'].includes(state.stack.platform)) state.stack.cloud = 'azure';
    syncChecks(); syncChips();
    return found;
  }
  $('#problem').addEventListener('input', () => { clearTimeout(readText.t); readText.t = setTimeout(readText, 400); });

  const EXAMPLES = {
    bank: 'Our month-end numbers change after we publish them, Finance and Marketing disagree on active customers, and the customer report still has emails in it. We are on Azure with Databricks, Data Factory and Power BI.',
    insurer: 'Claims data arrives in an overnight batch so reports are a day old. The same policyholder appears differently in two systems. We use Snowflake with dbt and Tableau on AWS.',
    retail: 'Files are sometimes re-sent and totals double. We want a GenAI assistant on our product and customer data but nobody trusts it. Google Cloud, BigQuery, Looker.',
  };
  $$('[data-example]').forEach(b => b.addEventListener('click', () => {
    $('#problem').value = EXAMPLES[b.dataset.example]; state.problems.clear(); state.stack = {}; readText();
  }));

  // ---------- results ----------
  $('#go').addEventListener('click', () => { readText(); render(); });
  function render() {
    const d = DATA;
    const out = $('#result');
    if (!state.problems.size) { out.hidden = false; out.innerHTML = `<div class="card"><p>Describe a problem above, or tick at least one symptom, then press <b>Diagnose</b>.</p></div>`; return; }
    const chosen = ORDER.filter(k => state.problems.has(k));
    const dialect = dialectOf(state.stack.platform, state.stack.cloud);
    const arch = architecture(state.stack);
    const cloud = state.stack.cloud || 'azure';
    const bi = state.stack.bi === 'tableau' ? 'tableau' : state.stack.bi === 'looker' ? 'looker' : state.stack.orch === 'dbt' && state.stack.bi !== 'powerbi' ? 'dbt' : 'powerbi';
    const aiCloud = cloud === 'aws' ? 'aws' : cloud === 'gcp' ? 'gcp' : 'azure';

    // 1 · diagnosis tree
    const solsOn = new Set(chosen.map(k => P[k].s));
    const flow = `<div class="flow">` + SOL_ORDER.map((x, n) => `<div class="fq ${solsOn.has(x) ? 'on' : ''}">
        <div class="fqn">${n + 1}</div><div class="fqq">${SOL[x][3]}</div><div class="fqa">${solsOn.has(x) ? 'Yes →' : 'No'}</div>
        <div class="fqs"><b>${SOL[x][0]}</b><span>${SOL[x][2]}</span></div></div>`).join('') + `</div>`;
    const tree = `<div class="tree">` + BRANCHES.map(([b, t, q]) => {
      const leaves = ORDER.filter(k => pillarOf(k) === b);
      const on = leaves.filter(k => state.problems.has(k)).length;
      return `<div class="tb ${on ? 'on' : ''}"><div class="tbh"><b>${t}</b><span>${q}</span><em>${on} of ${leaves.length}</em></div>` +
        SOL_ORDER.filter(x => SOL[x][1] === b).map(x => `<div class="tsol">${SOL[x][0]}</div>` +
          ORDER.filter(k => P[k].s === x).map(k => `<div class="tl ${state.problems.has(k) ? 'on' : ''}">${P[k].name}</div>`).join('')).join('') + `</div>`;
    }).join('') + `</div>`;

    // 2 · fixes
    const fixes = chosen.map((k, i) => {
      const p = P[k];
      const code = k === 'metric' ? METRIC_CODE[bi] : k === 'ai' ? AI_CODE[aiCloud] : ANY_CODE[k] || CODE[k][dialect];
      const lang = k === 'metric' ? { powerbi: 'Power BI DAX', tableau: 'Tableau', looker: 'LookML', dbt: 'dbt semantic layer' }[bi] : k === 'ai' || k === 'predict' ? 'Python' : k === 'modernise' ? 'SQL' : k === 'organise' ? 'YAML' : DIALECT_NAME[dialect];
      return `<article class="fix reveal"><div class="fixh"><span class="chip ${pillarOf(k) === 'foundation' ? 'warn' : pillarOf(k) === 'value' ? '' : 'bad'}">${SOL[p.s][0]}</span><h3>${i + 1}. ${p.name}</h3></div>
        <div class="fixg"><div><p><b>Fix.</b> ${p.fix}</p><p><b>How you’ll know.</b> ${p.test}</p><p class="ev">${d ? p.ev(d) : ''}</p></div>
        <div><div class="lang">${lang}</div><pre><code>${esc(code)}</code></pre></div></div></article>`;
    }).join('');

    // 3 · plan
    const build = chosen.reduce((a, k) => a + P[k].weeks, 0);
    const buildW = Math.max(2, Math.ceil(build));
    const total = 2 + 2 + 1 + buildW + 1;
    let w = 5;
    const bars = [['Discover', 0, 2, '#0078d4'], ['Assess & recommend', 2, 4, '#8661c5'], ['Mobilise', 4, 5, '#117865']];
    const fixBars = chosen.map(k => { const s = w; w += P[k].weeks * buildW / Math.max(build, 0.01); return [P[k].name, s, w, 'var(--accent)']; });
    const plan = [...bars, ...fixBars, ['Hand over', 5 + buildW, total, 'var(--warn)']];
    const gantt = `<div class="gantt" style="--weeks:${total}">` + plan.map(([t, a, b, c]) =>
      `<div class="gl">${esc(t)}</div><div class="gt"><i style="left:${a / total * 100}%;width:${(b - a) / total * 100}%;background:${c}"></i></div>`).join('') +
      `<div></div><div class="gw">${Array.from({ length: total }, (_, i) => `<span>W${i + 1}</span>`).join('')}</div></div>`;

    // 4 · value, MECE: risk / rework / usable
    const V = { risk: ['Less risk', 'var(--bad)'], rework: ['Less rework', 'var(--warn)'], usable: ['More usable data', 'var(--accent)'] };
    const value = `<div class="grid g3">` + Object.entries(V).map(([k, [t, c]]) => {
      const items = chosen.filter(x => P[x].val[0] === k);
      return `<div class="card" style="border-top:4px solid ${c}"><h3 style="color:${c}">${t}</h3>${items.length ? '<ul>' + items.map(x => `<li>${P[x].val[1]}</li>`).join('') + '</ul>' : '<p>Not in scope for these problems.</p>'}</div>`;
    }).join('') + `</div>`;

    // 6 · MVP stack from the periodic table (picks first, then the stack above, then defaults for the cloud)
    const M = typeof PT !== 'undefined' ? PT.mvp(state.stack, chosen) : null;
    const mvpHtml = M ? `<div class="mvp">${M.rows.map(r => `<div class="mvp-row">${PT.tile(r.k, r.name)}<div><b>${LAYER_NAMES[r.k]}</b><div class="muted">${r.why}${r.note ? ' · ' + r.note : ''}</div></div><div class="mvp-c">${r.c == null ? '–' : '$' + r.c.toLocaleString('en-US')}</div></div>`).join('')}
      <div class="mvp-total"><span>About <b>$${M.total.toLocaleString('en-US')}</b> a month in licences and services, for ${M.scaleLabel.replace(/^\w/, c => c.toLowerCase())}. People not included.</span></div></div>` : '';

    out.hidden = false;
    out.innerHTML = `
      <div class="rh reveal"><div class="kicker">1 · Diagnosis</div><h2>${chosen.length} problem${chosen.length > 1 ? 's' : ''} → ${solsOn.size} solution type${solsOn.size > 1 ? 's' : ''}</h2>
        <p class="muted">Eight questions, in order. Each problem lands in exactly one solution type (mutually exclusive), and the eight cover data and AI consulting (collectively exhaustive). Foundation comes first: value and change depend on it.</p></div>
      <div class="reveal">${flow}</div>
      <div class="reveal">${tree}</div>
      <div class="rh reveal"><div class="kicker">2 · Recommended architecture</div><h2>On ${esc((STACK.cloud.find(x => x[0] === cloud) || [, 'Azure'])[1])}${arch.keep.length ? ', keeping ' + esc(arch.keep.join(', ')) : ''}</h2>
        <p class="muted">Built on what you already run. No migration for its own sake.</p></div>
      <div class="tablewrap reveal"><table><tr><th>Layer</th><th>Use</th></tr>${arch.rows.map(([a, b]) => `<tr><td class="k">${a}</td><td>${b.split(/ \+ | or | and |, /).map(x => typeof TECH !== 'undefined' ? TECH.html(x, 16) : '').join('')}${esc(b)}</td></tr>`).join('')}</table></div>
      <div class="rh reveal"><div class="kicker">3 · The fixes, in your stack</div><h2>What to build, and how you’ll know it worked</h2></div>
      ${fixes}
      <div class="rh reveal"><div class="kicker">4 · Plan</div><h2>${total} weeks, with a sign-off at the end of each phase</h2></div>
      <div class="reveal">${gantt}</div>
      <div class="rh reveal"><div class="kicker">5 · Value</div><h2>What it’s worth, counted once</h2></div>
      <div class="reveal">${value}</div>
      ${M ? `<div class="rh reveal"><div class="kicker">6 · Your MVP stack</div><h2>One element per layer, and what it costs</h2><p class="muted">From the periodic table: your picks first, then what you run, then defaults for your cloud. Change the scale or click elements above to refine it. Ballparks from public list prices.</p></div><div class="reveal">${mvpHtml}</div>` : ''}
      <div class="cta reveal"><button class="button b-accent" id="copy" type="button">Copy as a brief</button><button class="button b-light" type="button" onclick="print()">Print / save as PDF</button><a class="button b-light" href="index.html#cases">See the pre-sales study case →</a></div>`;
    // reveal one block at a time
    const blocks = [...out.querySelectorAll('.reveal')];
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    blocks.forEach((b, i) => setTimeout(() => b.classList.add('in'), RM ? 0 : 140 * i));
    out.querySelectorAll('.tl.on').forEach((l, i) => { l.classList.remove('lit'); setTimeout(() => l.classList.add('lit'), RM ? 0 : 500 + 260 * i); });
    out.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    $('#copy').onclick = () => {
      const md = [`# Data diagnosis`, ``, `## Problems`, ...chosen.map(k => `- **${P[k].name}** (${SOL[P[k].s][0]}): ${P[k].fix}`), ``,
        `## Architecture`, ...arch.rows.map(([a, b]) => `- ${a}: ${b}`), ``, `## Plan: ${total} weeks`, ...plan.map(([t, a, b]) => `- W${Math.floor(a) + 1}–W${Math.ceil(b)}: ${t}`), ``,
        `## Value`, ...chosen.map(k => `- ${V[P[k].val[0]][0]}: ${P[k].val[1]}`), ``, ...(M ? [`## MVP stack (about $${M.total.toLocaleString('en-US')}/month)`, ...M.rows.map(r => `- ${LAYER_NAMES[r.k]}: ${r.name}${r.c != null ? ` ($${r.c.toLocaleString('en-US')}/month)` : ''}`), ``] : []), `Generated at rfim.github.io/FDM_firman/try.html`].join('\n');
      navigator.clipboard.writeText(md).then(() => { $('#copy').textContent = 'Copied ✓'; }, () => { $('#copy').textContent = 'Copy failed'; });
    };
  }

  // interface for the periodic table (assets/ptable.js)
  window.TRY = {
    setStack(k, v) { state.stack[k] = v; syncChips(); },
    hasResult: () => !$('#result').hidden && state.problems.size > 0,
    render: () => render(),
  };

  // ---------- check your own CSV, in the browser ----------
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim() !== ''));
  }
  const PII_RE = { email: /[^@\s]+@[^@\s]+\.[a-z]{2,}/i, 'UK phone': /(?:\+44\s?|0)7\d{3}\s?\d{6}\b/, postcode: /\b[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\b/i, card: /\b(?:\d[ -]?){13,16}\b/ };
  function sample() {
    const names = ['SMITH, John', 'john  smith', 'J. Smith', 'Amira Khan', 'KHAN, Amira', 'Tom Price', 'Grace Lee', 'grace lee'];
    const lines = ['txn_id,booked_date,customer_name,email,amount'];
    let id = 1001;
    for (let day = 1; day <= 20; day++) {
      if (day === 9 || day === 14) continue;                       // two missing days
      const dd = `2025-03-${String(day).padStart(2, '0')}`;
      const nm = names[day % names.length];
      lines.push(`T${id},${dd},"${nm}",${nm.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@example.com,${(day * 13.7).toFixed(2)}`);
      if (day === 5) lines.push(`T${id},${dd},"${nm}",${nm.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com,${(day * 13.7).toFixed(2)}`);   // re-sent row
      id++;
    }
    return lines.join('\n');
  }
  $('#sample').addEventListener('click', () => { $('#csv').value = sample(); });
  $('#file').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { $('#csv').value = String(r.result).slice(0, 2_000_000); }; r.readAsText(f); });
  $('#check').addEventListener('click', () => {
    const rows = parseCSV($('#csv').value);
    const box = $('#checks');
    if (rows.length < 2) { box.innerHTML = '<p class="muted">Paste a CSV with a header row and at least one data row.</p>'; return; }
    const [head, ...data] = rows;
    const col = i => data.map(r => (r[i] ?? '').trim());
    const keyI = Math.max(0, head.findIndex(h => /(^|_)id$|key/i.test(h)));
    const dateI = head.findIndex(h => /date|day|_at$|time/i.test(h));
    const nameI = head.findIndex(h => /name/i.test(h));
    const found = [];
    const keys = col(keyI), seen = new Set(); let dups = 0;
    keys.forEach(k => { if (seen.has(k)) dups++; else seen.add(k); });
    if (dups) found.push('dup');
    let gapText = 'no date column found';
    if (dateI >= 0) {
      const ds = [...new Set(col(dateI).map(x => x.slice(0, 10)).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort();
      if (ds.length > 1) {
        const a = new Date(ds[0]), b = new Date(ds[ds.length - 1]);
        const span = Math.round((b - a) / 864e5) + 1, missing = span - ds.length;
        const have = new Set(ds); const miss = [];
        for (let t = +a; t <= +b; t += 864e5) { const s = new Date(t).toISOString().slice(0, 10); if (!have.has(s)) miss.push(s); }
        gapText = missing ? `${missing} of ${span} days missing (${miss.slice(0, 4).join(', ')}${miss.length > 4 ? '…' : ''})` : `all ${span} days present`;
        if (missing) found.push('late');
      }
    }
    const pii = head.map((h, i) => { const hits = {}; col(i).forEach(v => { for (const [t, re] of Object.entries(PII_RE)) if (re.test(v)) hits[t] = (hits[t] || 0) + 1; }); return [h, hits]; }).filter(([, x]) => Object.keys(x).length);
    if (pii.length) found.push('pii');
    let nameText = 'no name column found';
    if (nameI >= 0) {
      const raw = col(nameI);
      const norm = v => { let s = v.toLowerCase().replace(/\s+/g, ' ').trim(); if (s.includes(',')) { const [l, f] = s.split(',', 2); s = `${f.trim()} ${l.trim()}`; } return s.replace(/\./g, ''); };
      const byNorm = {}; raw.forEach(v => { const k = norm(v); (byNorm[k] = byNorm[k] || new Set()).add(v); });
      const variants = Object.values(byNorm).filter(s => s.size > 1);
      nameText = variants.length ? `${variants.length} name${variants.length > 1 ? 's' : ''} written more than one way, e.g. ${[...variants[0]].map(x => `“${x}”`).join(' / ')}` : 'names are written consistently';
      if (variants.length) found.push('identity');
    }
    const nulls = head.map((h, i) => [h, col(i).filter(v => v === '').length]).filter(([, c]) => c);
    box.innerHTML = `<div class="tablewrap"><table>
      <tr><th>Check</th><th>Result</th><th>Points to</th></tr>
      <tr><td class="k">Rows · columns</td><td>${n(data.length)} rows · ${head.length} columns</td><td></td></tr>
      <tr><td class="k">Duplicate keys in “${esc(head[keyI])}”</td><td>${dups ? `<b class="bad">${dups} duplicate${dups > 1 ? 's' : ''}</b>` : 'none'}</td><td>${dups ? P.dup.name : ''}</td></tr>
      <tr><td class="k">Gaps in “${esc(head[dateI] ?? '–')}”</td><td>${found.includes('late') ? `<b class="bad">${gapText}</b>` : gapText}</td><td>${found.includes('late') ? P.late.name : ''}</td></tr>
      <tr><td class="k">Personal data</td><td>${pii.length ? pii.map(([h, x]) => `<b class="bad">${esc(h)}</b>: ${Object.entries(x).map(([t, c]) => `${c} ${t}`).join(', ')}`).join('<br>') : 'none found'}</td><td>${pii.length ? P.pii.name : ''}</td></tr>
      <tr><td class="k">Name variants in “${esc(head[nameI] ?? '–')}”</td><td>${found.includes('identity') ? `<b class="bad">${esc(nameText)}</b>` : esc(nameText)}</td><td>${found.includes('identity') ? P.identity.name : ''}</td></tr>
      <tr><td class="k">Empty cells</td><td>${nulls.length ? nulls.map(([h, c]) => `${esc(h)}: ${c}`).join(', ') : 'none'}</td><td></td></tr>
    </table></div>
    <p class="muted" style="font-size:14px">Checked in your browser. Nothing was uploaded.</p>
    ${found.length ? `<button class="button b-accent" id="addfound" type="button">Add ${found.length} finding${found.length > 1 ? 's' : ''} to the diagnosis</button>` : ''}`;
    const add = $('#addfound');
    if (add) add.onclick = () => { found.forEach(k => state.problems.add(k)); syncChecks(); render(); };
  });
})();
