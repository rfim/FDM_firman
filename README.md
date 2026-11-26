# NEXUS for FDM

An independent Data & AI consulting portfolio by R. Firman Insan Muhammad (Vim), for the **Senior Consultant, Data & AI Consulting** role at FDM Group.

**Live site:** https://rfim.github.io/FDM_firman/ · **The engagement:** [engagement.html](https://rfim.github.io/FDM_firman/engagement.html) · **The run, step by step:** [pipeline.html](https://rfim.github.io/FDM_firman/pipeline.html) · **Governed AI:** [ai.html](https://rfim.github.io/FDM_firman/ai.html) · **The paper:** [paper.html](https://rfim.github.io/FDM_firman/paper.html) · **CV:** [cv.html](https://rfim.github.io/FDM_firman/cv.html)

A consultant joins a bank's data team on Monday. This repo plays out one engagement at **Northgate Bank**, a fictional UK retail bank, on synthetic data: what the client hands over, the six problems hiding in it, the pipeline that fixes them, and the 12 weeks around it. Every number on the site comes from the last run of the code here.

## How the site works

The home page and the run page are horizontal slides (← → keys, the pill bar, or swipe). Every slide opens with an animation driven by the run's own numbers (`assets/anim.js`, `assets/strip.js`), then the explanation in short bullets. `paper.html` tells the same story as an academic paper, with equations, tables and references.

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
python3 -m unittest discover -s tests -t . -v   # 11 tests, one per planted problem plus rules
python3 -m http.server 8000                     # then open http://localhost:8000/
```

The engine is SQLite so it runs anywhere. On a client the same rules would be dbt models, snapshots and tests on Snowflake or Databricks.

## What's real

- **Real:** my Lifepal and Deloitte outcomes (from my CV), and all the code here, which runs end to end.
- **Synthetic:** Northgate Bank, its customers, accounts, transactions and policy documents.
- **The AI page** runs retrieval in the browser (TF-IDF and cosine similarity) with access filtering, PII redaction, citations and refusal. No LLM is called; the answer is the retrieved passage.

This is an independent application. It is not affiliated with or endorsed by FDM Group.
