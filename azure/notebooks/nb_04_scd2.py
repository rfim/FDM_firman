# 4 · MODEL. Problem: core banking overwrites a customer's address in place.
# Fix: SCD Type 2 rebuilt from the month-end snapshots. A new version starts whenever the postcode changes.
from pyspark.sql import Window, functions as F

snaps = spark.read.option("header", True).csv(f"{LANDING}/core_snapshots.csv").select("snapshot_date", "cust_id", "postcode")
w = Window.partitionBy("cust_id").orderBy("snapshot_date")
changes = (snaps.withColumn("prev", F.lag("postcode").over(w))
           .where(F.col("prev").isNull() | (F.col("prev") != F.col("postcode"))))       # first sighting or a move
dim = (changes
       .withColumn("valid_from", F.when(F.col("prev").isNull(), F.lit("0001-01-01")).otherwise(F.col("snapshot_date")))
       .withColumn("valid_to", F.coalesce(F.lead("snapshot_date").over(w), F.lit("9999-12-31")))
       .withColumn("is_current", F.col("valid_to") == "9999-12-31")
       .select("cust_id", "postcode", F.split("postcode", " ")[0].alias("postcode_district"),
               F.to_date("valid_from").alias("valid_from"), F.to_date("valid_to").alias("valid_to"), "is_current"))
dim.write.format("delta").mode("overwrite").option("overwriteSchema", True).saveAsTable(t("dim_customer"))

# "where did this customer live on 30 June?" now has one answer
as_of = "2025-06-30"
print(spark.sql(f"""SELECT COUNT(*) AS customers_whose_address_was_different
    FROM {t('dim_customer')} h JOIN {t('dim_customer')} c ON c.cust_id = h.cust_id AND c.is_current
    WHERE DATE'{as_of}' >= h.valid_from AND DATE'{as_of}' < h.valid_to AND h.postcode <> c.postcode""").first()[0])
