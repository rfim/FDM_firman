"""Synthetic data for a fictional UK national bank (the pre-sales study case).

Everything here is made up. The generator writes what a client's estate
typically hands a consultant on day one: a core-banking customer table that
is overwritten in place (only month-end snapshots survive), a CRM export
keyed differently, account records, and daily transaction files delivered
by an upstream batch. Six problems are planted on purpose; each one is
caught by the pipeline and asserted in tests.
"""
from __future__ import annotations

import datetime as dt
import random
from dataclasses import dataclass, field

SEED = 7
YEAR = 2025

FIRST = ["James", "Olivia", "Amelia", "Noah", "Isla", "Oliver", "Ava", "George", "Mia", "Arthur",
         "Grace", "Leo", "Freya", "Harry", "Lily", "Jack", "Emily", "Oscar", "Sophia", "Charlie",
         "Priya", "Mohammed", "Aisha", "Wei", "Chloe", "Daniel", "Hannah", "Samuel", "Zara", "Ethan"]
LAST = ["Smith", "Jones", "Taylor", "Brown", "Williams", "Wilson", "Johnson", "Davies", "Patel",
        "Robinson", "Wright", "Thompson", "Evans", "Walker", "White", "Roberts", "Green", "Hall",
        "Khan", "Lewis", "Clarke", "Hughes", "Ahmed", "Wood", "Turner", "Martin", "Cooper", "Hill"]
OUTWARD = ["N12", "SW1A", "E14", "M1", "B2", "LS1", "BS8", "EH3", "CF10", "NE1", "G2", "L1", "SE1", "W2"]
ACCOUNT_TYPES = ["current", "savings", "credit_card"]


@dataclass
class Estate:
    """What the client hands over, plus the ground truth used by tests."""
    snapshots: dict[str, list[dict]]            # month-end -> core customers as they were
    crm: list[dict]
    accounts: list[dict]
    files: list[dict]                           # transaction files, each with arrival date
    ledger: dict[str, int]                      # month -> true month-end net movement (pence)
    legacy_report: list[dict]                   # the client's existing "customer report"
    truth: dict = field(default_factory=dict)


def _postcode(rng: random.Random) -> str:
    return f"{rng.choice(OUTWARD)} {rng.randint(1, 9)}{rng.choice('ABDEFGHJLNPQRSTUWXYZ')}{rng.choice('ABDEFGHJLNPQRSTUWXYZ')}"


def _month_ends(year: int) -> list[dt.date]:
    out = []
    for m in range(1, 13):
        nxt = dt.date(year + (m == 12), m % 12 + 1, 1)
        out.append(nxt - dt.timedelta(days=1))
    return out


def generate(n_customers: int = 600, seed: int = SEED, year: int = YEAR) -> Estate:
    rng = random.Random(seed)
    month_ends = _month_ends(year)

    # --- Core banking customers (the system of record) -------------------
    core = []
    for i in range(1, n_customers + 1):
        first, last = rng.choice(FIRST), rng.choice(LAST)
        dob = dt.date(rng.randint(1950, 2003), rng.randint(1, 12), rng.randint(1, 28))
        core.append({
            "cust_id": f"C{i:05d}", "first_name": first, "last_name": last,
            "dob": dob.isoformat(), "postcode": _postcode(rng),
            "email": f"{first.lower()}.{last.lower()}{i}@example.com",
            "phone": f"07{rng.randint(100000000, 999999999)}",
        })

    # Problem 4 · history overwritten: ~10% move house during the year. The
    # core table is updated in place, so only month-end snapshots keep history.
    movers = {}
    for c in rng.sample(core, k=n_customers // 10):
        movers[c["cust_id"]] = (rng.randint(2, 11), _postcode(rng))  # month index it changes
    snapshots: dict[str, list[dict]] = {}
    for mi, me in enumerate(month_ends):
        rows = []
        for c in core:
            row = dict(c)
            if c["cust_id"] in movers and mi >= movers[c["cust_id"]][0]:
                row["postcode"] = movers[c["cust_id"]][1]
            rows.append(row)
        snapshots[me.isoformat()] = rows
    final_core = snapshots[month_ends[-1].isoformat()]

    # --- CRM export (Problem 1 · same person, different shape) -----------
    crm, crm_truth = [], {}
    in_crm = rng.sample(final_core, k=int(n_customers * 0.8))
    for j, c in enumerate(in_crm, start=1):
        style = rng.random()
        if style < 0.35:
            name = f"{c['last_name'].upper()}, {c['first_name']}"
        elif style < 0.55:
            name = f"  {c['first_name'].lower()}   {c['last_name'].lower()} "
        elif style < 0.62:
            name = f"{c['first_name'][0]}. {c['last_name']}"         # initial only: needs fallback rule
        else:
            name = f"{c['first_name']} {c['last_name']}"
        pc = c["postcode"].replace(" ", "").lower() if rng.random() < 0.5 else c["postcode"]
        last_login = dt.date(year, 12, 31) - dt.timedelta(days=int(rng.expovariate(1 / 45)))
        crm_id = f"CRM-{j:06d}"
        crm.append({"crm_id": crm_id, "full_name": name, "dob": c["dob"], "postcode": pc,
                    "email": c["email"], "phone": c["phone"], "last_login": last_login.isoformat()})
        crm_truth[crm_id] = c["cust_id"]
    n_prospects = n_customers // 20                                    # CRM-only prospects, no accounts
    for k in range(n_prospects):
        first, last = rng.choice(FIRST), rng.choice(LAST)
        crm.append({"crm_id": f"CRM-P{k:05d}", "full_name": f"{first} {last}",
                    "dob": dt.date(rng.randint(1950, 2003), rng.randint(1, 12), rng.randint(1, 28)).isoformat(),
                    "postcode": _postcode(rng), "email": f"prospect{k}@example.com",
                    "phone": f"07{rng.randint(100000000, 999999999)}", "last_login": dt.date(year, 12, rng.randint(1, 31)).isoformat()})
    rng.shuffle(crm)

    # --- Accounts --------------------------------------------------------
    accounts = []
    for c in core:
        for _ in range(rng.choice([1, 1, 1, 2, 2, 3])):
            accounts.append({"acct_id": f"A{len(accounts) + 1:06d}", "cust_id": c["cust_id"],
                             "type": rng.choice(ACCOUNT_TYPES)})
    dormant = set(a["acct_id"] for a in rng.sample(accounts, k=len(accounts) // 4))

    # --- Transactions, delivered as one file per business day ------------
    by_day: dict[dt.date, list[dict]] = {}
    txn_seq = 0
    day = dt.date(year, 1, 1)
    while day.year == year:
        rows = []
        for a in accounts:
            # dormant accounts stop transacting in the autumn
            if a["acct_id"] in dormant and day.month >= 9:
                continue
            if rng.random() < 0.045:
                txn_seq += 1
                amt = rng.randint(-25000, -300) if rng.random() < 0.7 else rng.randint(1000, 180000)
                rows.append({"txn_id": f"T{txn_seq:08d}", "acct_id": a["acct_id"],
                             "booked_date": day.isoformat(), "amount_pence": amt})
        by_day[day] = rows
        day += dt.timedelta(days=1)

    ledger: dict[str, int] = {}
    for d, rows in by_day.items():
        ledger[d.strftime("%Y-%m")] = ledger.get(d.strftime("%Y-%m"), 0) + sum(r["amount_pence"] for r in rows)

    # Problem 2 · late files: three month-end files arrive after the close.
    late = {dt.date(year, 3, 31): 9, dt.date(year, 6, 30): 4, dt.date(year, 10, 31): 15}
    # Problem 3 · a file re-delivered after an upstream restart.
    redelivered = dt.date(year, 8, 12)
    files = []
    for d, rows in by_day.items():
        arrival = d + dt.timedelta(days=late.get(d, 1))
        files.append({"file_id": f"txn_{d:%Y%m%d}.csv", "business_date": d.isoformat(),
                      "arrival_date": arrival.isoformat(), "rows": rows})
        if d == redelivered:
            files.append({"file_id": f"txn_{d:%Y%m%d}_resend.csv", "business_date": d.isoformat(),
                          "arrival_date": (d + dt.timedelta(days=2)).isoformat(), "rows": [dict(r) for r in rows]})
    files.sort(key=lambda f: (f["arrival_date"], f["file_id"]))

    # Problem 5 · the existing customer report carries raw PII to every reader.
    acct_count = {}
    for a in accounts:
        acct_count[a["cust_id"]] = acct_count.get(a["cust_id"], 0) + 1
    legacy_report = [{"cust_id": c["cust_id"], "name": f"{c['first_name']} {c['last_name']}",
                      "email": c["email"], "phone": c["phone"], "postcode": c["postcode"],
                      "accounts": acct_count.get(c["cust_id"], 0)} for c in final_core]

    truth = {
        "crm_to_core": crm_truth,
        "n_prospects": n_prospects,
        "movers": {k: v[1] for k, v in movers.items()},
        "late_files": {d.isoformat(): days for d, days in late.items()},
        "redelivered": redelivered.isoformat(),
        "redelivered_rows": len(by_day[redelivered]),
        "n_txns": txn_seq,
    }
    return Estate(snapshots, crm, accounts, files, ledger, legacy_report, truth)
