# 2 · PROVE. Problem: month-end files that arrive after the close.
# Fix: a month is published only when every business day has a file AND it reconciles to the ledger.
# Returns HELD or PUBLISHED to the Data Factory pipeline, which alerts Finance in Teams when held.
import calendar, datetime as dt
from pyspark.sql import functions as F

month = "2025-03"                            # parameter cell
as_of = ""                                   # parameter: blank = close day; the pipeline re-runs held months daily

y, m = map(int, month.split("-"))
month_end = dt.date(y, m, calendar.monthrange(y, m)[1])
close = month_end + dt.timedelta(days=CLOSE_LAG_DAYS)
seen_by = dt.date.fromisoformat(as_of) if as_of else close

days_arrived = (spark.table(t("file_log"))
                .where((F.date_format("business_date", "yyyy-MM") == month) & (F.col("arrival_date") <= F.lit(seen_by)))
                .select("business_date").distinct().count())
net = (spark.table(t("bronze_txn")).where((F.date_format("booked_date", "yyyy-MM") == month) & (F.col("arrival_date") <= F.lit(seen_by)))
       .agg(F.coalesce(F.sum("amount_pence"), F.lit(0))).first()[0])
ledger = (spark.read.option("header", True).csv(f"{LANDING}/ledger.csv")
          .where(F.col("month") == month).select(F.col("net_pence").cast("long")).first()[0])

complete, reconciles = days_arrived == month_end.day, net == ledger
status = "PUBLISHED" if complete and reconciles else "HELD"
spark.createDataFrame([(month, days_arrived, month_end.day, net, ledger, status, dt.datetime.utcnow())],
                      "month string, days_arrived int, days int, net_pence long, ledger_pence long, status string, checked_at timestamp") \
    .write.format("delta").mode("append").saveAsTable(t("close_status"))

result = f"{status}: {days_arrived}/{month_end.day} days, net {net} vs ledger {ledger}"
print(result)
try:
    import notebookutils; notebookutils.notebook.exit(status)       # Fabric
except ImportError:
    dbutils.notebook.exit(status)                                   # Databricks
