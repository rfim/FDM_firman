# Voice-over script

One clip per slide. Generate each in ElevenLabs, export as MP3, and save it to `assets/voice/` with the file name shown. The deck plays a slide's clip when you reach it (press **V** or the **Voice** button), then moves on when the clip ends. A slide without a clip stays silent.

Total: about 6–7 minutes.

**Making the clips in ElevenLabs**

1. Clone your voice once: upload a clean recording of you speaking (a few minutes, quiet room, no music).
2. In Text to Speech, pick your cloned voice, paste one slide's text, generate, and download it as MP3.
3. Rename the file to the name shown (for example `intro.mp3`) and put it in `assets/voice/`.
4. Commit and push. The deck finds the clips by name; no code changes needed.

Tip: keep each clip as its own generation, so you can redo one slide without redoing the rest.

---

### 1 · Introduction → `intro.mp3`

Hi, I'm Vim. I'm a data and AI consultant based in London.

For about ten years I've been bringing data together from different places, shaping it around what the business needs, and making it trustworthy enough to run AI on.

Two years at Deloitte with financial services clients, then four years leading data at Lifepal, an insurtech.

Let me show you how I'd approach this role.

### 2 · Agenda → `agenda.mp3`

I've split this into the three parts of the role, as I understand it.

First, MVP and pre-sales: assessing a client's problem, and shaping the solution. Second, managing the team. And third, working on site with the client.

### 3 · Assess → `assess.mp3`

Pre-sales starts with the client's problem, not the tool.

I go through eight questions, in order. Three about the foundation: is the data getting in, is there one right place for it, and can people trust it. Three about value: reporting, prediction, or generative AI. And two about change: is it the platform, or the organisation, that's holding them back.

Most AI projects I've seen turn out to be foundation problems first.

### 4 · Solution → `try.mp3`

From that assessment, I can generate a first answer.

A prospect describes their problem and their stack, or picks tools from this periodic table of data tech. They get a diagnosis, the fix in their own SQL dialect, an MVP stack with a rough monthly cost, and a plan.

It's all on the site, if you'd like to try it.

### 5 · Study case → `cases.mp3`

Here's a worked study case: a UK national bank, built from what I've seen in fintech and insurtech. The data is synthetic, so I can show every step.

The bank wants trusted numbers and an AI assistant, and the plan gets there in twelve weeks, on Azure.

### 6 · The bank → `client.mp3`

The bank hands over four sources: core banking, a CRM, daily transaction files, and the general ledger.

And four people want different things. The CFO wants the month to close right. Marketing wants one view of each customer. The data protection officer wants personal data out of shared reports. And the board wants AI it can defend.

### 7 · The problem → `problems.mp3`

So why can't they trust their numbers?

It splits cleanly into three stages: data arriving, data joining up, and data being used. Two problems in each, and each one shows up in the run. For example, three of the twelve months would have gone out short.

### 8 · Objectives → `objectives.mp3`

So we agree five things we can measure.

Every month closes right. Every row is counted once. One customer, one record. No personal data in shared reports. And one number per question.

Each one has a before, a target, and a result.

### 9 · Recommendation → `azure.mp3`

My recommendation is one governed platform on Microsoft Azure.

Data Factory brings the files in, and holds a month until it's complete. Spark notebooks on Fabric or Databricks build the bronze, silver and gold layers. Purview tracks lineage. Entra ID and Key Vault control access. And Power BI, the AI assistant and the fraud model only read the gold layer.

The notebooks are in the repo, and they run.

### 10 · How it works → `path.mp3`

Under the hood there are five stages, each with one job and one test: land, standardise, model, prove, and explain.

### 11 · Value → `value.mp3`

So what's it worth? Less risk, less rework, and more usable customer data.

Three short months stopped before they went out. Four hundred more customers linked to their accounts. And personal data taken out of the shared report.

The amounts are small because the bank is small. The rules are the same at any size.

### 12 · Evidence → `run.mp3`

And this is the evidence. Every number on these slides comes from the last run of the code, and every quality rule passes.

### 13 · Governed AI → `ai.mp3`

Once the foundation is right, AI is the next phase.

The assistant checks four things before it answers. It masks personal data, filters by who's asking, cites its source, and refuses when the evidence is weak.

### 14 · Plan → `plan.mp3`

The plan is twelve weeks, in five phases, with a sign-off at the end of each: discover, assess and recommend, mobilise, build and prove, and hand over to the client's own team.

### 15 · Managing the team → `mentor.mp3`

The second part of the role is managing the team.

At Lifepal I lead three to five engineers, with full people responsibility. Two of them were promoted to Senior, and we halved onboarding, from four weeks to two.

I've also taught data engineering to over a hundred people at HACKTIV8, since 2019.

### 16 · On site: where → `adhoc.mp3`

Third, working on site with clients.

I've done that at Deloitte with financial services clients, at ATI on a migration, and at Lifepal with Finance, Marketing and Product. All private sector so far. For the public sector, the data protection and audit side carries straight over.

### 17 · On site: how I work → `onsite.mp3`

And this is how I work inside a client team.

Everything in version control, and reviewed. Quality checks in CI, so a failing rule blocks the release. Contracts with each source. Monitoring and SLAs. Blameless post-mortems when something breaks.

And before I leave, the client's team can ship a change without me.

### 18 · Design process → `fdm.mp3`

Here's the same design process at two real clients: Lifepal on top, and a national bank at Deloitte underneath.

Discover. Shape and scope. Mobilise. Deliver and assure. And build capability.

### 19 · Results → `built.mp3`

A few results I'm proud of.

At Deloitte, manual processing cut in half across three business units. At Lifepal, a lakehouse delivered under budget, reporting from a day down to five minutes, and a governed AI copilot in production.

### 20 · Tech stack → `stack.mp3`

These are the tools I work with, and where I've used them.

On the Microsoft side, Azure Databricks, Data Factory and Power BI are hands-on. Fabric, Purview and Azure OpenAI are built into this portfolio.

### 21 · The role → `role.mp3`

And here's the role, line by line, against what I've actually done.

### 22 · Contact → `me.mp3`

That's me. Thanks for watching.

My CV and the code are linked here, and I'd be very happy to go deeper on any part of it.
