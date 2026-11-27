# 1 · LAND. Problem: a transaction file re-sent after an upstream restart.
# Fix: bronze is keyed on txn_id and loaded with MERGE, so a re-sent file inserts 0 rows.
# Data Factory calls this for each arriving file (parameter: file_ids, comma-separated; usually one).
from delta.tables import DeltaTable
from pyspark.sql import functions as F

file_ids = "txn_20250812_resend.csv"       # parameter cell: set by the pipeline

ids = [f.strip() for f in file_ids.split(",") if f.strip()]
manifest = (spark.read.option("header", True).csv(f"{LANDING}/file_manifest.csv").where(F.col("file_id").isin(ids))
            .select("file_id", F.to_date("business_date").alias("business_date"), F.to_date("arrival_date").alias("arrival_date")))
rows = (spark.read.option("header", True).csv([f"{LANDING}/txn/{f}" for f in ids])
        .withColumn("file_id", F.regexp_extract(F.input_file_name(), r"([^/]+)$", 1))
        .withColumn("amount_pence", F.col("amount_pence").cast("long"))
        .withColumn("booked_date", F.to_date("booked_date"))
        .join(manifest.select("file_id", "arrival_date"), "file_id")
        .select("txn_id", "acct_id", "booked_date", "amount_pence", "file_id", "arrival_date")
        .dropDuplicates(["txn_id"]))                # within one batch, keep a txn once

spark.sql(f"""CREATE TABLE IF NOT EXISTS {t('bronze_txn')} (txn_id STRING NOT NULL, acct_id STRING NOT NULL,
    booked_date DATE, amount_pence BIGINT, file_id STRING, arrival_date DATE) USING DELTA""")
spark.sql(f"""CREATE TABLE IF NOT EXISTS {t('file_log')} (file_id STRING, business_date DATE, arrival_date DATE,
    rows BIGINT, inserted BIGINT) USING DELTA""")

before = spark.table(t("bronze_txn")).count()
(DeltaTable.forName(spark, t("bronze_txn")).alias("b")
 .merge(rows.alias("f"), "b.txn_id = f.txn_id")
 .whenNotMatchedInsertAll()                 # matched = already landed: do nothing
 .execute())

# how many rows this run really added (a MERGE that inserts nothing writes no commit, so count, don't read history)
inserted = spark.table(t("bronze_txn")).count() - before
per_file = rows.groupBy("file_id").agg(F.count("*").alias("rows"))
(manifest.join(per_file, "file_id")
 .withColumn("inserted", F.lit(inserted if len(ids) == 1 else None).cast("long"))   # exact per file when run per file
 .select("file_id", "business_date", "arrival_date", "rows", "inserted")
 .write.format("delta").mode("append").saveAsTable(t("file_log")))
LAST_INSERTED = inserted
print(f"{len(ids)} file(s): {rows.count()} rows delivered, {inserted} inserted")
