# 5 · SERVE. Problem: the customer report everyone uses carries email, phone and full postcode.
# Fix: gold customer 360 with postcode district and a salted email hash. The salt comes from Key Vault.
# Purview scans this table; the pattern scan below fails the run if a PII-looking value gets through.
from pyspark.sql import functions as F

salt = secret("email-hash-salt")
cut90 = F.date_sub(F.lit(YEAR_END).cast("date"), 89)

txn90 = (spark.table(t("bronze_txn")).where(F.col("booked_date") >= cut90)
         .join(spark.read.option("header", True).csv(f"{LANDING}/accounts.csv"), "acct_id")
         .groupBy("cust_id").agg(F.count("*").alias("txns_90d")))
crm = spark.read.option("header", True).csv(f"{LANDING}/crm.csv")
crm_side = (spark.table(t("crm_link")).join(crm, "crm_id")
            .groupBy("cust_id").agg(F.max("last_login").cast("date").alias("last_login"),
                                    F.substring(F.sha2(F.concat(F.lit(salt), F.lower(F.first("email"))), 256), 1, 16)
                                    .alias("email_hash")))
accounts = spark.read.option("header", True).csv(f"{LANDING}/accounts.csv").groupBy("cust_id").agg(F.countDistinct("acct_id").alias("accounts"))

gold = (spark.table(t("dim_customer")).where("is_current")
        .select(F.col("cust_id").alias("customer_key"), F.col("postcode_district").alias("district"))
        .join(accounts.withColumnRenamed("cust_id", "customer_key"), "customer_key", "left")
        .join(txn90.withColumnRenamed("cust_id", "customer_key"), "customer_key", "left")
        .join(crm_side.withColumnRenamed("cust_id", "customer_key"), "customer_key", "left")
        .fillna({"txns_90d": 0, "accounts": 0}))
gold.write.format("delta").mode("overwrite").option("overwriteSchema", True).saveAsTable(t("gold_customer_360"))

# fail closed: any value that looks like an email, a UK mobile or a full postcode stops the pipeline
PII = r"[^@\s]+@[^@\s]+\.[a-z]{2,}|(?:\+44|0)7\d{9}|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}"
hits = gold.select([F.sum(F.col(c).cast("string").rlike(PII).cast("int")).alias(c) for c in gold.columns]).first()
bad = {c: v for c, v in hits.asDict().items() if v}
assert not bad, f"PII found in gold: {bad}"
print("gold_customer_360: 0 PII cells")
