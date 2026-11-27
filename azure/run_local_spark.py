"""Run the Fabric / Databricks notebooks on a local Spark + Delta, then check they
produce the same numbers as the published run (assets/data/site.json).

    pip install pyspark==3.5.3 delta-spark==3.2.1      # needs Java 17+
    python3 azure/export.py && python3 azure/run_local_spark.py

The notebooks are executed as written; only the parameter cells are set, as the Data Factory pipeline would.
"""
import csv, json, os, pathlib, re, shutil, sys, tempfile, time
from collections import defaultdict

HERE = pathlib.Path(__file__).resolve().parent
NB = HERE / "notebooks"
os.environ["NEXUS_LANDING"] = str(HERE / "landing")
os.environ["PYSPARK_PYTHON"] = os.environ["PYSPARK_DRIVER_PYTHON"] = sys.executable   # workers use this Python too

from delta import configure_spark_with_delta_pip
from pyspark.sql import SparkSession

wh = tempfile.mkdtemp(prefix="nexus-wh-")
spark = configure_spark_with_delta_pip(
    SparkSession.builder.appName("nexus-local").master("local[4]")
    .config("spark.sql.extensions", "io.delta.sql.DeltaSparkSessionExtension")
    .config("spark.sql.catalog.spark_catalog", "org.apache.spark.sql.delta.catalog.DeltaCatalog")
    .config("spark.sql.warehouse.dir", wh).config("spark.sql.shuffle.partitions", 4)
    .config("spark.ui.enabled", False)).getOrCreate()
spark.sparkContext.setLogLevel("ERROR")


class Exit(Exception):
    pass


class _Notebook:   # stands in for dbutils / notebookutils outside Azure
    @staticmethod
    def exit(v): raise Exit(v)


class _Secrets:
    @staticmethod
    def get(scope, key):
        sys.path.insert(0, str(HERE.parent)); from nexus.pipeline import SALT; return SALT


class dbutils:
    notebook, secrets = _Notebook, _Secrets


G = {"spark": spark, "dbutils": dbutils}


def run(name: str, **params) -> object:
    src = (NB / f"{name}.py").read_text()
    for k, v in params.items():
        src, n = re.subn(rf"^{k} = .*$", f"{k} = {v!r}", src, count=1, flags=re.M)
        assert n, f"{name} has no parameter {k}"
    t0 = time.time()
    try:
        exec(compile(src, name, "exec"), G)
        out = None
    except Exit as e:
        out = e.args[0]
    print(f"  {name} {params or ''} -> {out or 'ok'} ({time.time() - t0:.1f}s)")
    return out


manifest = list(csv.DictReader(open(HERE / "landing" / "file_manifest.csv")))
resend = [f["file_id"] for f in manifest if "resend" in f["file_id"]]
batches = defaultdict(list)
for f in manifest:
    if f["file_id"] not in resend:
        batches[f["arrival_date"][:7]].append(f["file_id"])

print("Landing files in arrival order (one batch per arrival month), then the re-sent file on its own:")
run("nb_00_config")
for m in sorted(batches):
    run("nb_01_bronze_land", file_ids=",".join(batches[m]))
run("nb_01_bronze_land", file_ids=",".join(resend))
resend_inserted = G["LAST_INSERTED"]

months = [m["month"] for m in csv.DictReader(open(HERE / "landing" / "ledger.csv"))]
at_close = {m: run("nb_02_close_gate", month=m) for m in months}                       # on close day
later = {m: run("nb_02_close_gate", month=m, as_of="2026-01-31") for m in months if at_close[m] == "HELD"}
for name in ("nb_03_match", "nb_04_scd2", "nb_05_gold", "nb_06_quality"):
    run(name)

site = json.loads((HERE.parent / "assets" / "data" / "site.json").read_text())
q = lambda sql: spark.sql(sql).first()[0]
checks = {
    "rows kept in bronze": (q("SELECT COUNT(*) FROM nexus.bronze_txn"), site["landing"]["rows_kept"]),
    "re-sent file rows inserted": (resend_inserted, 0),
    "months held on close day": (sum(v == "HELD" for v in at_close.values()), site["close"]["held_by_completeness"]),
    "months published, reconciled to ledger": (sum(v == "PUBLISHED" for v in {**at_close, **later}.values()), site["close"]["reconciled_after"]),
    "CRM records matched": (q("SELECT COUNT(*) FROM nexus.crm_link"), site["matching"]["matched"]),
    "address versions (SCD2)": (q("SELECT COUNT(*) FROM nexus.dim_customer"), site["history"]["versions"]),
    "gold rows": (q("SELECT COUNT(*) FROM nexus.gold_customer_360"), site["pii"]["gold_rows"]),
    "Finance active (90 days)": (q("SELECT COUNT(*) FROM nexus.gold_customer_360 WHERE txns_90d > 0"), site["metrics"]["finance_active"]),
    "Marketing engaged (30 days)": (q("SELECT COUNT(*) FROM nexus.gold_customer_360 WHERE last_login >= DATE'2025-12-02'"), site["metrics"]["marketing_active"]),
    "quality rules passing": (q("SELECT COUNT(*) FROM nexus.quality_results WHERE failures = 0"), site["quality_passed"]),
}
print("\nSpark on Delta vs the published local run:")
bad = 0
for k, (got, want) in checks.items():
    ok = got == want; bad += not ok
    print(f"  {'✓' if ok else '✗'} {k}: {got} (published {want})")
spark.stop(); shutil.rmtree(wh, ignore_errors=True)
sys.exit(1 if bad else 0)
