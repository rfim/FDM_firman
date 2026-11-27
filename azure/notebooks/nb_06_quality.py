# 6 · PROVE. The eight rules the local run checks, here as a gate: any failure fails the
# Data Factory pipeline before Power BI refreshes. Results land in a table Power BI reports on.
import datetime as dt
from pyspark.sql import functions as F

acc = spark.read.option("header", True).csv(f"{LANDING}/accounts.csv"); acc.createOrReplaceTempView("account")
RULES = {
    "txn_id unique": f"SELECT COUNT(*) - COUNT(DISTINCT txn_id) FROM {t('bronze_txn')}",
    "amount is not zero": f"SELECT COUNT(*) FROM {t('bronze_txn')} WHERE amount_pence = 0",
    "every transaction has an account": f"SELECT COUNT(*) FROM {t('bronze_txn')} b LEFT ANTI JOIN account a ON a.acct_id = b.acct_id",
    "every account has a customer": f"SELECT COUNT(*) FROM account a LEFT ANTI JOIN {t('dim_customer')} d ON d.cust_id = a.cust_id AND d.is_current",
    "booked within the year": f"SELECT COUNT(*) FROM {t('bronze_txn')} WHERE booked_date NOT BETWEEN DATE'2025-01-01' AND DATE'2025-12-31'",
    "arrival on or after booking": f"SELECT COUNT(*) FROM {t('bronze_txn')} WHERE arrival_date < booked_date",
    "one current version per customer": f"SELECT COUNT(*) FROM (SELECT cust_id FROM {t('dim_customer')} WHERE is_current GROUP BY cust_id HAVING COUNT(*) <> 1)",
    "gold grain: one row per customer": f"SELECT COUNT(*) - COUNT(DISTINCT customer_key) FROM {t('gold_customer_360')}",
}
now = dt.datetime.utcnow()
results = [(rule, int(spark.sql(sql).first()[0]), now) for rule, sql in RULES.items()]
spark.createDataFrame(results, "rule string, failures long, checked_at timestamp").write.format("delta").mode("append").saveAsTable(t("quality_results"))
failed = [r for r, n, _ in results if n]
print(f"{len(RULES) - len(failed)}/{len(RULES)} rules pass")
if failed:
    raise Exception(f"quality gate failed: {failed}")
