"""The pipeline: land, standardise, model, prove, serve.

Plain Python and SQL on SQLite, so it runs anywhere with no installs. On a
client it would be the same SQL in dbt on Snowflake or Databricks; the rules
are the point, not the engine.
"""
from __future__ import annotations

import calendar
import datetime as dt
import hashlib
import re
import sqlite3
import time
from collections import defaultdict

from .generate import Estate

SALT = "nexus-fdm"          # in production: a secret from the vault, rotated
YEAR_END = "2025-12-31"
EMAIL_RE = re.compile(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", re.I)
PHONE_RE = re.compile(r"\b07\d{9}\b")
FULL_POSTCODE_RE = re.compile(r"\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b", re.I)


# ---------------------------------------------------------------- helpers
def norm_postcode(pc: str) -> str:
    return re.sub(r"\s+", "", pc).upper()


def norm_name(full: str) -> tuple[str, str]:
    """'SMITH, John' / '  john   smith ' / 'John Smith' -> ('john', 'smith')."""
    s = re.sub(r"\s+", " ", full).strip().lower()
    if "," in s:
        last, first = [p.strip() for p in s.split(",", 1)]
    else:
        first, _, last = s.partition(" ")
    return first.rstrip("."), last


def pii_cells(rows: list[dict]) -> int:
    n = 0
    for r in rows:
        for v in r.values():
            if isinstance(v, str) and (EMAIL_RE.search(v) or PHONE_RE.search(v) or FULL_POSTCODE_RE.search(v)):
                n += 1
    return n


def month_end(ym: str) -> dt.date:
    y, m = map(int, ym.split("-"))
    return dt.date(y, m, calendar.monthrange(y, m)[1])


class Timer:
    def __init__(self):
        self.steps = []

    def __call__(self, name):
        timer = self

        class _T:
            def __enter__(self):
                self.t = time.perf_counter()

            def __exit__(self, *a):
                timer.steps.append({"step": name, "ms": round((time.perf_counter() - self.t) * 1000, 1)})
        return _T()


# ---------------------------------------------------------------- the run
def run(estate: Estate) -> dict:
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    t = Timer()
    out: dict = {}

    # 1 · LAND -------------------------------------------------------------
    with t("land: transaction files by arrival"):
        db.executescript("""
            CREATE TABLE bronze_txn (txn_id TEXT PRIMARY KEY, acct_id TEXT NOT NULL, booked_date TEXT NOT NULL,
                                     amount_pence INTEGER NOT NULL, file_id TEXT, arrival_date TEXT);
            CREATE TABLE file_log (file_id TEXT, business_date TEXT, arrival_date TEXT, rows INTEGER, inserted INTEGER);
        """)
        naive_rows = 0
        for f in estate.files:                                   # already sorted by arrival
            before = db.total_changes
            # keyed on txn_id: a re-sent file inserts nothing
            db.executemany("INSERT OR IGNORE INTO bronze_txn VALUES (?,?,?,?,?,?)",
                           [(r["txn_id"], r["acct_id"], r["booked_date"], r["amount_pence"],
                             f["file_id"], f["arrival_date"]) for r in f["rows"]])
            inserted = db.total_changes - before
            naive_rows += len(f["rows"])
            db.execute("INSERT INTO file_log VALUES (?,?,?,?,?)",
                       (f["file_id"], f["business_date"], f["arrival_date"], len(f["rows"]), inserted))
        kept = db.execute("SELECT COUNT(*) FROM bronze_txn").fetchone()[0]
        resend = db.execute("SELECT file_id, rows, inserted FROM file_log WHERE file_id LIKE '%resend%'").fetchone()
        out["landing"] = {"files": len(estate.files), "rows_delivered": naive_rows, "rows_kept": kept,
                          "duplicates_ignored": naive_rows - kept,
                          "resend": {"file_id": resend["file_id"], "rows": resend["rows"], "inserted": resend["inserted"]}}

    # 2 · PROVE THE MONTH-END CLOSE ---------------------------------------
    with t("close: completeness + reconciliation per month"):
        months = []
        for ym in sorted(estate.ledger):
            me = month_end(ym)
            close = (me + dt.timedelta(days=2)).isoformat()
            days_in_month = me.day
            arrived_days = db.execute(
                "SELECT COUNT(DISTINCT business_date) FROM file_log WHERE substr(business_date,1,7)=? AND arrival_date<=?",
                (ym, close)).fetchone()[0]
            at_close = db.execute(
                "SELECT COALESCE(SUM(amount_pence),0) FROM bronze_txn WHERE substr(booked_date,1,7)=? AND arrival_date<=?",
                (ym, close)).fetchone()[0]
            final = db.execute("SELECT COALESCE(SUM(amount_pence),0) FROM bronze_txn WHERE substr(booked_date,1,7)=?",
                               (ym,)).fetchone()[0]
            complete_on = db.execute(
                "SELECT MAX(arrival_date) FROM file_log WHERE substr(business_date,1,7)=?", (ym,)).fetchone()[0]
            months.append({
                "month": ym, "ledger": estate.ledger[ym], "at_close": at_close, "final": final,
                "files_at_close": arrived_days, "days": days_in_month,
                "naive_published_wrong": at_close != estate.ledger[ym],
                "held": arrived_days < days_in_month,
                "published_on": complete_on if arrived_days < days_in_month else close,
                "reconciles": final == estate.ledger[ym],
            })
        # what a load-everything-as-delivered close would have published for August (re-sent file)
        resend_bd = estate.truth["redelivered"]
        dup_sum = sum(r["amount_pence"] for f in estate.files if f["file_id"].endswith("_resend.csv") for r in f["rows"])
        out["close"] = {
            "months": months,
            "wrong_if_published_at_close": sum(m["naive_published_wrong"] for m in months),
            "held_by_completeness": sum(m["held"] for m in months),
            "reconciled_after": sum(m["reconciles"] for m in months),
            "double_counted_pence_without_keys": dup_sum,
            "resend_business_date": resend_bd,
        }

    # 3 · STANDARDISE CUSTOMERS: entity resolution -------------------------
    with t("standardise: match CRM to core banking"):
        final_core = estate.snapshots[max(estate.snapshots)]
        exact, fallback = {}, defaultdict(list)
        for c in final_core:
            f, l = c["first_name"].lower(), c["last_name"].lower()
            pc = norm_postcode(c["postcode"])
            exact[(f, l, c["dob"], pc)] = c["cust_id"]
            fallback[(f[0], l, c["dob"], pc)].append(c["cust_id"])
        naive_index = {(f"{c['first_name']} {c['last_name']}", c["postcode"]): c["cust_id"] for c in final_core}

        links, n_exact, n_fallback, n_ambiguous, n_naive = {}, 0, 0, 0, 0
        examples = []
        for r in estate.crm:
            if (r["full_name"], r["postcode"]) in naive_index:
                n_naive += 1
            f, l = norm_name(r["full_name"])
            pc = norm_postcode(r["postcode"])
            rule = None
            if (f, l, r["dob"], pc) in exact:
                links[r["crm_id"]], rule = exact[(f, l, r["dob"], pc)], "exact"
                n_exact += 1
            elif f and (cands := fallback.get((f[0], l, r["dob"], pc))):
                if len(cands) == 1:
                    links[r["crm_id"]], rule = cands[0], "initial + surname + dob + postcode"
                    n_fallback += 1
                else:
                    n_ambiguous += 1
                    rule = "ambiguous: sent to review"
            if len(examples) < 6 and r["crm_id"] in estate.truth["crm_to_core"] and (
                    "," in r["full_name"] or r["full_name"] != r["full_name"].strip() or "." in r["full_name"]
                    or " " not in r["postcode"]) and rule:
                if not any(e["rule"] == rule and e["raw_name"].count(",") == r["full_name"].count(",") for e in examples):
                    examples.append({"raw_name": r["full_name"], "raw_postcode": r["postcode"],
                                     "normalised": f"{f} {l} · {pc}", "rule": rule, "cust_id": links.get(r["crm_id"])})
        truth = estate.truth["crm_to_core"]
        correct = sum(1 for k, v in links.items() if truth.get(k) == v)
        out["matching"] = {
            "crm_records": len(estate.crm), "should_match": len(truth), "prospects": estate.truth["n_prospects"],
            "naive_exact_join": n_naive, "matched_exact": n_exact, "matched_fallback": n_fallback,
            "ambiguous_to_review": n_ambiguous, "matched": len(links), "correct": correct,
            "precision": round(correct / max(len(links), 1), 4), "recall": round(correct / len(truth), 4),
            "examples": examples,
        }
        db.execute("CREATE TABLE crm_link (crm_id TEXT PRIMARY KEY, cust_id TEXT)")
        db.executemany("INSERT INTO crm_link VALUES (?,?)", links.items())

    # 4 · MODEL: SCD Type 2 from month-end snapshots -----------------------
    with t("model: customer history (SCD2)"):
        db.execute("""CREATE TABLE dim_customer (cust_id TEXT, postcode TEXT, postcode_district TEXT,
                      valid_from TEXT, valid_to TEXT, is_current INTEGER)""")
        current: dict[str, dict] = {}
        for snap_date in sorted(estate.snapshots):
            for c in estate.snapshots[snap_date]:
                cur = current.get(c["cust_id"])
                if cur is None or cur["postcode"] != c["postcode"]:
                    if cur is not None:
                        cur["valid_to"] = snap_date
                        db.execute("INSERT INTO dim_customer VALUES (?,?,?,?,?,0)",
                                   (c["cust_id"], cur["postcode"], cur["postcode"].split()[0], cur["valid_from"], snap_date))
                    current[c["cust_id"]] = {"postcode": c["postcode"], "valid_from": "0001-01-01" if cur is None else snap_date}
        for cid, cur in current.items():
            db.execute("INSERT INTO dim_customer VALUES (?,?,?,?,'9999-12-31',1)",
                       (cid, cur["postcode"], cur["postcode"].split()[0], cur["valid_from"]))
        movers = db.execute("SELECT COUNT(*) FROM (SELECT cust_id FROM dim_customer GROUP BY cust_id HAVING COUNT(*)>1)").fetchone()[0]
        asof = "2025-06-30"
        wrong_asof = db.execute("""
            SELECT COUNT(*) FROM dim_customer h JOIN dim_customer c ON c.cust_id=h.cust_id AND c.is_current=1
            WHERE h.valid_from <= ? AND ? < h.valid_to AND h.postcode <> c.postcode""", (asof, asof)).fetchone()[0]
        ex_id = db.execute("SELECT cust_id FROM dim_customer GROUP BY cust_id HAVING COUNT(*)>1 ORDER BY cust_id LIMIT 1").fetchone()[0]
        example = [dict(r) for r in db.execute(
            "SELECT cust_id, postcode, valid_from, valid_to, is_current FROM dim_customer WHERE cust_id=? ORDER BY valid_from", (ex_id,))]
        out["history"] = {"customers": len(current), "versions": db.execute("SELECT COUNT(*) FROM dim_customer").fetchone()[0],
                          "movers_detected": movers, "movers_true": len(estate.truth["movers"]),
                          "asof": asof, "wrong_if_overwritten": wrong_asof, "example": example}

    # 5 · SERVE: gold customer 360, no raw PII ------------------------------
    with t("serve: gold customer 360 (no raw PII)"):
        db.execute("CREATE TABLE account (acct_id TEXT PRIMARY KEY, cust_id TEXT, type TEXT)")
        db.executemany("INSERT INTO account VALUES (:acct_id, :cust_id, :type)", estate.accounts)
        db.execute("CREATE TABLE crm (crm_id TEXT PRIMARY KEY, email TEXT, last_login TEXT)")
        db.executemany("INSERT INTO crm VALUES (:crm_id, :email, :last_login)", estate.crm)
        db.create_function("email_hash", 1, lambda e: hashlib.sha256((SALT + (e or "").lower()).encode()).hexdigest()[:16])
        cutoff_90 = (dt.date.fromisoformat(YEAR_END) - dt.timedelta(days=89)).isoformat()
        cutoff_30 = (dt.date.fromisoformat(YEAR_END) - dt.timedelta(days=29)).isoformat()
        db.executescript(f"""
            CREATE TABLE gold_customer_360 AS
            SELECT d.cust_id                                    AS customer_key,
                   d.postcode_district                          AS district,
                   COUNT(DISTINCT a.acct_id)                    AS accounts,
                   (SELECT COUNT(*) FROM bronze_txn t JOIN account a2 ON a2.acct_id=t.acct_id
                     WHERE a2.cust_id=d.cust_id AND t.booked_date >= '{cutoff_90}')  AS txns_90d,
                   (SELECT MAX(c.last_login) FROM crm_link l JOIN crm c ON c.crm_id=l.crm_id
                     WHERE l.cust_id=d.cust_id)                 AS last_login,
                   (SELECT email_hash(c.email) FROM crm_link l JOIN crm c ON c.crm_id=l.crm_id
                     WHERE l.cust_id=d.cust_id LIMIT 1)         AS email_hash
            FROM dim_customer d LEFT JOIN account a ON a.cust_id=d.cust_id
            WHERE d.is_current=1 GROUP BY d.cust_id, d.postcode_district;
        """)
        gold_rows = [dict(r) for r in db.execute("SELECT * FROM gold_customer_360")]
        out["pii"] = {"legacy_report_rows": len(estate.legacy_report),
                      "legacy_pii_cells": pii_cells(estate.legacy_report),
                      "gold_rows": len(gold_rows), "gold_pii_cells": pii_cells(gold_rows),
                      "gold_columns": list(gold_rows[0].keys()),
                      "legacy_columns": list(estate.legacy_report[0].keys())}

    # 6 · EXPLAIN: one meaning per metric -----------------------------------
    with t("explain: metric contracts"):
        fin = db.execute("SELECT COUNT(*) FROM gold_customer_360 WHERE txns_90d > 0").fetchone()[0]
        mkt = db.execute("SELECT COUNT(*) FROM gold_customer_360 WHERE last_login >= ?", (cutoff_30,)).fetchone()[0]
        both = db.execute("SELECT COUNT(*) FROM gold_customer_360 WHERE txns_90d > 0 AND last_login >= ?", (cutoff_30,)).fetchone()[0]
        out["metrics"] = {
            "as_at": YEAR_END, "customers": len(gold_rows),
            "finance_active": fin, "marketing_active": mkt, "both": both,
            "contracts": [
                {"name": "active_customer", "owner": "Finance", "version": "1.0",
                 "definition": "a customer with at least one booked transaction in the last 90 days", "value": fin},
                {"name": "engaged_customer", "owner": "Marketing", "version": "1.0",
                 "definition": "a customer who logged in to the app in the last 30 days", "value": mkt},
            ],
        }

    # 7 · QUALITY RULES on silver ------------------------------------------
    with t("prove: quality rules"):
        rules = {
            "txn_id unique": "SELECT COUNT(*) - COUNT(DISTINCT txn_id) FROM bronze_txn",
            "amount is not zero": "SELECT COUNT(*) FROM bronze_txn WHERE amount_pence = 0",
            "every transaction has an account": "SELECT COUNT(*) FROM bronze_txn t LEFT JOIN account a ON a.acct_id=t.acct_id WHERE a.acct_id IS NULL",
            "every account has a customer": "SELECT COUNT(*) FROM account a LEFT JOIN dim_customer d ON d.cust_id=a.cust_id AND d.is_current=1 WHERE d.cust_id IS NULL",
            "booked within the year": "SELECT COUNT(*) FROM bronze_txn WHERE booked_date NOT BETWEEN '2025-01-01' AND '2025-12-31'",
            "arrival on or after booking": "SELECT COUNT(*) FROM bronze_txn WHERE arrival_date < booked_date",
            "one current version per customer": "SELECT COUNT(*) FROM (SELECT cust_id FROM dim_customer WHERE is_current=1 GROUP BY cust_id HAVING COUNT(*)<>1)",
            "gold grain: one row per customer": "SELECT COUNT(*) - COUNT(DISTINCT customer_key) FROM gold_customer_360",
        }
        out["quality"] = [{"rule": k, "failures": db.execute(q).fetchone()[0]} for k, q in rules.items()]

    # Scorecard: the client's estate as found vs after -------------------
    L, C, M, H, P, X = out["landing"], out["close"], out["matching"], out["history"], out["pii"], out["metrics"]
    out["scorecard"] = [
        {"check": "Each transaction counted once", "before": f"{L['duplicates_ignored']} rows double-counted", "after": "0", "pass": L["rows_kept"] == estate.truth["n_txns"]},
        {"check": "No month-end number published incomplete", "before": f"{C['wrong_if_published_at_close']} months wrong at close", "after": f"{C['held_by_completeness']} held, 0 wrong", "pass": C["reconciled_after"] == len(C["months"])},
        {"check": "CRM records linked to a customer", "before": f"{M['naive_exact_join']} of {M['should_match']}", "after": f"{M['matched']} of {M['should_match']}", "pass": M["precision"] == 1.0},
        {"check": "Address answerable as of a date", "before": f"{H['wrong_if_overwritten']} wrong as of {H['asof']}", "after": f"{H['versions']} versions kept", "pass": H["movers_detected"] == H["movers_true"]},
        {"check": "No raw PII in reporting tables", "before": f"{P['legacy_pii_cells']} PII cells", "after": f"{P['gold_pii_cells']}", "pass": P["gold_pii_cells"] == 0},
        {"check": "One meaning per metric", "before": f"'active' = {X['finance_active']} or {X['marketing_active']}", "after": "2 contracts, named owners", "pass": True},
    ]
    out["steps"] = t.steps
    out["quality_passed"] = sum(1 for q in out["quality"] if q["failures"] == 0)
    db.close()
    return out
