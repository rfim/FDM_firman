# 3 · STANDARDISE. Problem: the CRM writes "SMITH, John", "john  smith", "J. Smith".
# Fix: normalised exact match on (first, last, dob, postcode); then a fallback on
# (initial, last, dob, postcode) that links only when exactly one core customer fits.
from pyspark.sql import Window, functions as F

def norm_postcode(col: str):
    """'sw1a9eq', 'SW1A  9EQ' -> 'SW1A9EQ' (same rule as nexus/pipeline.py)."""
    return F.upper(F.regexp_replace(F.col(col), r"\s+", ""))

snaps = spark.read.option("header", True).csv(f"{LANDING}/core_snapshots.csv")
latest = snaps.agg(F.max("snapshot_date")).first()[0]
core = (snaps.where(F.col("snapshot_date") == latest)
        .select("cust_id", F.lower("first_name").alias("first"), F.lower("last_name").alias("last"), "dob",
                norm_postcode("postcode").alias("postcode")))

crm_raw = spark.read.option("header", True).csv(f"{LANDING}/crm.csv")
name = F.lower(F.trim(F.regexp_replace("full_name", r"\s+", " ")))
crm = (crm_raw.withColumn("n", name)
       # "smith, john" -> (john, smith) ; "john smith" -> (john, smith) ; "j. smith" -> (j, smith)
       .withColumn("first", F.when(F.col("n").contains(","), F.trim(F.regexp_extract("n", r",(.*)$", 1)))
                             .otherwise(F.regexp_extract("n", r"^(\S+)", 1)))
       .withColumn("last", F.when(F.col("n").contains(","), F.trim(F.regexp_extract("n", r"^([^,]*)", 1)))
                            .otherwise(F.regexp_extract("n", r"^\S+ (.*)$", 1)))
       .withColumn("first", F.regexp_replace("first", r"\.$", ""))
       .select("crm_id", "first", "last", "dob", norm_postcode("postcode").alias("postcode")))

exact = crm.join(core, ["first", "last", "dob", "postcode"]).select("crm_id", "cust_id", F.lit("exact").alias("rule"))

rest = crm.join(exact.select("crm_id"), "crm_id", "left_anti").withColumn("initial", F.substring("first", 1, 1))
cands = core.withColumn("initial", F.substring("first", 1, 1))
w = Window.partitionBy("crm_id")
fallback = (rest.join(cands, ["initial", "last", "dob", "postcode"])
            .withColumn("n_candidates", F.count("*").over(w))
            .where("n_candidates = 1")                       # ambiguous -> data steward review, never a guess
            .select("crm_id", "cust_id", F.lit("initial + surname + dob + postcode").alias("rule")))

exact.unionByName(fallback).write.format("delta").mode("overwrite").saveAsTable(t("crm_link"))
print(spark.table(t("crm_link")).groupBy("rule").count().collect())
