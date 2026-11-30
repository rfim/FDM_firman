# Vim · Data & AI portfolio for FDM

An independent Data & AI consulting portfolio by R. Firman Insan Muhammad (Vim), for the **Senior Consultant, Data & AI Consulting** role at FDM Group.

**Live site:** https://rfim.github.io/FDM_firman/ · **The engagement:** [engagement.html](https://rfim.github.io/FDM_firman/engagement.html) · **The run, step by step:** [pipeline.html](https://rfim.github.io/FDM_firman/pipeline.html) · **Governed AI:** [ai.html](https://rfim.github.io/FDM_firman/ai.html) · **Try it on your problem:** [try.html](https://rfim.github.io/FDM_firman/try.html) · **The paper:** [paper.html](https://rfim.github.io/FDM_firman/paper.html) · **CV:** [cv.html](https://rfim.github.io/FDM_firman/cv.html)

The deck follows the three parts of the role: **MVP and pre-sales**, **managing the team**, and **working on site with the client**. Part 1 includes a pre-sales study case: a national bank, built from my fintech and insurtech work, on synthetic data so every step and number can be shown. Every number in the study case comes from the last run of the code here.

## How the deck is told

1. **Introduction**, then an **agenda** of the three parts
2. **Part 1 · MVP and pre-sales**
   - **Assess**: a MECE map of data and AI consulting. Eight questions in three pillars (Foundation: Integrate, Store, Trust · Value: Report, Predict, Generate · Change: Modernise, Organise). Each problem lands in exactly one solution type.
   - **Solution**: the MVP generator (below)
   - **Study case**: the bank, its problems, objectives, a recommendation on Microsoft Azure, how it works, value, evidence, governed AI and a 12-week plan
3. **Part 2 · Managing the team**: mentoring, hiring, growing people (Lifepal, HACKTIV8, Kelas Semanggi)
4. **Part 3 · On site with the client**: where (Astra, ATI, Deloitte, Lifepal; private sector, and what carries over to public sector) and how (version control and review, CI quality gates, data contracts, monitoring, post-mortems, handover)
5. **Credentials**: the same design process at Lifepal and at a national bank at Deloitte (CV facts only), results, tech stack with brand icons, the role line by line, contact

## Voice-over

The deck has a voice-over in my own voice (generated with ElevenLabs from my script). Press **V**, **▶ Voice**, or **Hear me walk you through it** on slide 1: each slide plays its part of the recording with captions, then moves on. The recording is `assets/voice/vim-voiceover.mp3`; `assets/voice/segments.json` maps each slide to its start and end (aligned to pauses in the recording). The CV page has a small player for the 25-second intro and the full walkthrough.

## The MVP generator

[`try.html`](https://rfim.github.io/FDM_firman/try.html): a prospect describes the problem and picks their stack, or builds it from the **periodic table of data tech** (129 tools in 9 layers, from my [Nexus Decision Atlas](https://github.com/rfim/nexus-decision-atlas)). It returns:

1. the diagnosis: the eight-question flowchart and the MECE tree
2. an architecture on their cloud that keeps what they already run
3. the fix for each problem, with code in their dialect (Spark SQL on Delta, T-SQL, Snowflake, BigQuery; DAX, Tableau, LookML or dbt for metrics; Python, SQL or YAML where the dialect doesn't matter)
4. a plan sized to the fixes
5. the value (less risk, less rework, more usable data)
6. an **MVP stack**: one element per layer, with a monthly cost at small, medium or large scale

A pasted CSV can be checked in the browser for duplicate keys, missing days, personal data and name variants. Nothing is uploaded.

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
- **Synthetic:** the study-case bank, its customers, accounts, transactions and policy documents.
- **The AI page** runs retrieval in the browser (TF-IDF and cosine similarity) with access filtering, PII redaction, citations and refusal. No LLM is called; the answer is the retrieved passage.

Brand icons: Microsoft's official Azure architecture icons, and [Simple Icons](https://simpleicons.org) (CC0). Trademarks belong to their owners and are used only to name the tools.

This is an independent application. It is not affiliated with or endorsed by FDM Group.
