# The engagement on Microsoft Azure

The same six fixes as the local run (`nexus/pipeline.py`), built for the Microsoft stack FDM's Data & AI clients use.

| Layer | Service | In this folder |
|---|---|---|
| Land files the client sends | ADLS Gen2, shortcut into **OneLake** | `export.py` writes the landing files |
| Orchestrate, hold the close | **Fabric Data Factory** (or Azure Data Factory) | `pipelines/pl_nexus_daily.json` |
| Bronze → silver → gold | Spark notebooks on **Microsoft Fabric** or **Azure Databricks**, Delta tables | `notebooks/nb_00`–`nb_06` |
| Report | **Power BI** (Direct Lake), metric contracts as DAX measures, row-level security | `powerbi/metric_contracts.dax` |
| Govern | **Microsoft Purview** lineage + classification, **Entra ID** groups, **Key Vault**, **Defender for Cloud** | `governance/purview.md` |
| AI | **Azure OpenAI** + **Azure AI Search** (security-trimmed hybrid RAG) in an **AI Foundry** project; release gate tracked in **MLflow** | `ai/` |
| Infrastructure | Bicep | `infra/main.bicep` |

## Run the notebooks without Azure

They run on a local Spark + Delta and must give the same numbers as the published run:

```bash
python3 azure/export.py
pip install pyspark==3.5.3 delta-spark==3.2.1      # Java 17 or 21
python3 azure/run_local_spark.py
```

## Run it on Fabric

1. Create a Lakehouse; upload `azure/landing/` to `Files/landing`.
2. Import the notebooks and attach them to the Lakehouse.
3. Import `pl_nexus_daily.json` as a pipeline; replace the `<...>` ids; set `new_files` and `close_month`.
4. Build a Direct Lake semantic model on `gold_customer_360` and add the measures from `metric_contracts.dax`.

On Azure Databricks the notebooks run unchanged; set `NEXUS_LANDING` to the `abfss://` path and create a Key Vault-backed secret scope called `kv-nexus`.

## What has and hasn't been run

- **Run:** the six notebooks, on local Spark 3.5 + Delta 3.2, through `run_local_spark.py`.
- **Not run:** the Data Factory pipeline, Power BI model, AI Search, Azure OpenAI and Bicep. These need an Azure subscription. They are written to the services' published schemas; the unit tests check they parse and match the local rules.
