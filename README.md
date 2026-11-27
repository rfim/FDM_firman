# NEXUS for FDM

An independent Data & AI consulting portfolio by R. Firman Insan Muhammad (Vim), for the **Senior Consultant, Data & AI Consulting** role at FDM Group.

**Live site:** https://rfim.github.io/FDM_firman/ · **The engagement:** [engagement.html](https://rfim.github.io/FDM_firman/engagement.html) · **The run, step by step:** [pipeline.html](https://rfim.github.io/FDM_firman/pipeline.html) · **Governed AI:** [ai.html](https://rfim.github.io/FDM_firman/ai.html) · **Try it on your problem:** [try.html](https://rfim.github.io/FDM_firman/try.html) · **The paper:** [paper.html](https://rfim.github.io/FDM_firman/paper.html) · **CV:** [cv.html](https://rfim.github.io/FDM_firman/cv.html)

A consultant joins a bank's data team on Monday. This repo plays out one engagement at **Northgate Bank**, a fictional UK retail bank, on synthetic data: what the client hands over, the six problems hiding in it, the pipeline that fixes them, and the 12 weeks around it. Every number on the site comes from the last run of the code here.

## How the deck is told

Consulting order, answer first: slide 1 is the executive summary (situation, complication, recommendation, value, plan), then the slides follow the same line:

1. **Situation**: the client, its sources and what each stakeholder needs
2. **Complication**: a MECE issue tree. Every problem sits in one of three stages of the data's life (arriving, joining, using), with the evidence from the run
3. **Objectives**: five measures agreed with the client, with the result
4. **Recommendation**: one governed platform on Microsoft Azure
5. **How it works**, **Value** (a MECE value tree: less risk, less rework, more usable customers), **Evidence**, **Governed AI**, **Plan**
6. **Try it**, then the **design process** run twice, at Lifepal (real) and at Northgate (the example), and **credentials**

## Try it on your own problem

[`try.html`](https://rfim.github.io/FDM_firman/try.html): describe what's going wrong and pick your stack (cloud, platform, orchestration, BI, governance). It returns the diagnosis on the same MECE tree, an architecture on your cloud that keeps what you already run, the fix for each problem with code in your dialect (Spark SQL on Delta, T-SQL, Snowflake, BigQuery; DAX, Tableau, LookML or dbt for metrics), a tailored plan and the value. You can also paste a CSV to check it for duplicate keys, missing days, personal data and name variants. Everything runs in the browser; nothing is uploaded.

## How the site works

The home page and the run page are one-screen slide decks, like PowerPoint: a 16:9 slide fills the window. Move with ← →, Space, the side arrows, a click on the slide, or a swipe; N opens the speaker notes, F goes full screen, − / + / 0 zoom. Every slide opens with an animation driven by the run's own numbers (`assets/anim.js`, `assets/strip.js`), then the explanation in short bullets. `paper.html` tells the same story as an academic paper, with equations, tables and references.

## The path

```
transaction files → bronze (keyed) → close (complete? reconciles?) → customers (matched, SCD2) → gold (no raw PII) → metric contracts
   generate.py        pipeline.py: land     prove                      standardise · model          serve                 explain
```

## The six planted problems

| Problem | What catches it |
|---|---|
| A transaction file re-sent after an upstream restart | bronze keyed on `txn_id`: the re-send inserts 0 rows |
| Three month-end files arrive after the close | completeness check holds the month; all 12 reconcile to the ledger |
| CRM writes "SMITH, John", "john  smith", "J. Smith" | normalised exact match, then a unique-only fallback; 100% precision vs the generator's truth |
| Core banking overwrites addresses in place | SCD Type 2 rebuilt from month-end snapshots; every move detected |
| The customer report carries email, phone and full postcode | gold customer 360 with district and a salted email hash; a pattern scan finds 0 PII cells |
| Finance and Marketing both report "active customers" | two named metric contracts, each with an owner and a version |

## Run it

Python 3.10+, standard library only:

```bash
python3 run.py                                  # the whole engagement; rewrites assets/data/site.json
python3 -m unittest discover -s tests -t . -v   # 15 tests: the planted problems, rules and the Azure artefacts
python3 -m http.server 8000                     # then open http://localhost:8000/
```

The engine is SQLite so it runs anywhere.

## On Microsoft Azure

[`azure/`](azure/) has the same engagement on the Microsoft stack: Spark notebooks for Microsoft Fabric or Azure Databricks on Delta, a Data Factory pipeline with the month-end close gate, Power BI metric contracts in DAX, Purview / Entra ID / Key Vault governance, Azure OpenAI + AI Search for the assistant, and Bicep. `python3 azure/run_local_spark.py` runs the notebooks on Spark and checks they match the published numbers.

## What's real

- **Real:** my Lifepal and Deloitte outcomes (from my CV), and all the code here, which runs end to end.
- **Synthetic:** Northgate Bank, its customers, accounts, transactions and policy documents.
- **The AI page** runs retrieval in the browser (TF-IDF and cosine similarity) with access filtering, PII redaction, citations and refusal. No LLM is called; the answer is the retrieved passage.

This is an independent application. It is not affiliated with or endorsed by FDM Group.
