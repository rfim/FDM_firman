# Governance with Microsoft Purview and Entra ID

| Concern | Where it lives |
|---|---|
| Lineage, files → bronze → silver → gold → Power BI | Purview scans the Fabric workspace; Fabric notebooks and pipelines report lineage automatically |
| Classification | Purview built-in classifiers (Email Address, UK Phone Number, UK Postcode) on `bronze_txn`, `crm`, `core_snapshots`; `gold_customer_360` must scan clean, and `nb_05_gold` fails the run if it doesn't |
| Sensitivity labels | Bronze and silver labelled *Confidential – Personal*; gold labelled *Internal*; labels flow into Power BI and exports |
| Access | Entra ID groups: `nexus-engineers` (workspace Contributor), `nexus-finance` / `nexus-marketing` (Viewer on the semantic model), Power BI row-level security for region managers |
| Secrets | Key Vault with RBAC; notebooks read the salt through the workspace identity |
| Data owners | Each metric contract names its owner (Finance, Marketing) in the measure description and in the Purview glossary term |
| Monitoring | Defender for Cloud on the storage account and Key Vault; pipeline failures post to Teams |
