# Shared settings. Runs unchanged on a Microsoft Fabric Lakehouse or Azure Databricks (Unity Catalog):
# both give a `spark` session and Delta tables. Run it first with %run ./nb_00_config
import os

PLATFORM = "fabric" if os.path.exists("/lakehouse/default") else "databricks"
LANDING = os.environ.get("NEXUS_LANDING") or (
    "Files/landing" if PLATFORM == "fabric" else "abfss://landing@<storage>.dfs.core.windows.net")
SCHEMA = "nexus"                       # Lakehouse schema / Unity Catalog schema
YEAR_END = "2025-12-31"
CLOSE_LAG_DAYS = 2                     # Finance closes two days after month-end

spark.sql(f"CREATE SCHEMA IF NOT EXISTS {SCHEMA}")
# SCD2 opens each customer at 0001-01-01; write such dates as-is (proleptic calendar), don't refuse them
spark.conf.set("spark.sql.parquet.datetimeRebaseModeInWrite", "CORRECTED")
spark.conf.set("spark.sql.parquet.int96RebaseModeInWrite", "CORRECTED")


def secret(name: str) -> str:
    """The salt for hashing emails lives in Azure Key Vault, never in code."""
    if PLATFORM == "fabric":
        import notebookutils
        return notebookutils.credentials.getSecret("https://<vault>.vault.azure.net/", name)
    return dbutils.secrets.get(scope="kv-nexus", key=name)  # Key Vault-backed secret scope


def t(name: str) -> str:
    return f"{SCHEMA}.{name}"
