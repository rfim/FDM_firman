"""Run the whole engagement on synthetic data and write assets/data/site.json.

    python3 run.py
"""
import datetime as dt
import json
import pathlib
import time

from nexus.generate import generate
from nexus.pipeline import run

t0 = time.perf_counter()
estate = generate()
result = run(estate)
result["meta"] = {
    "generated_at": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
    "seed": 7, "customers": len(estate.snapshots[max(estate.snapshots)]),
    "accounts": len(estate.accounts), "transactions": estate.truth["n_txns"],
    "crm_records": len(estate.crm), "files": len(estate.files),
    "total_ms": round((time.perf_counter() - t0) * 1000),
}
out = pathlib.Path(__file__).parent / "assets" / "data" / "site.json"
out.write_text(json.dumps(result, indent=1))
for row in result["scorecard"]:
    print(f"{'PASS' if row['pass'] else 'FAIL'}  {row['check']:<42} {row['before']:>32}  ->  {row['after']}")
print(f"quality rules: {result['quality_passed']}/{len(result['quality'])} · {result['meta']['total_ms']} ms · wrote {out}")
