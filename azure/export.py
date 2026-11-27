"""Export the synthetic estate as the files a client would hand over, ready to
upload to OneLake (Fabric Lakehouse Files) or ADLS Gen2.

    python3 azure/export.py            # writes azure/landing/

landing/
  txn/<file_id>              one daily transaction file each (the re-sent one included)
  file_manifest.csv          file_id, business_date, arrival_date (the order files arrive in)
  core_snapshots.csv         month-end core banking snapshots (overwritten in place at source)
  crm.csv, accounts.csv      CRM export and account list
  ledger.csv                 the general ledger's month-end net movement, for reconciliation
"""
import csv, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
from nexus.generate import generate

OUT = pathlib.Path(__file__).resolve().parent / "landing"


def write(path: pathlib.Path, rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)


def main() -> None:
    e = generate()
    for f in e.files:
        write(OUT / "txn" / f["file_id"], f["rows"])          # file_id is the file name, e.g. txn_20250101.csv
    write(OUT / "file_manifest.csv", [{k: f[k] for k in ("file_id", "business_date", "arrival_date")} for f in e.files])
    write(OUT / "core_snapshots.csv", [{"snapshot_date": d, **c} for d in sorted(e.snapshots) for c in e.snapshots[d]])
    write(OUT / "crm.csv", e.crm)
    write(OUT / "accounts.csv", e.accounts)
    write(OUT / "ledger.csv", [{"month": m, "net_pence": v} for m, v in sorted(e.ledger.items())])
    print(f"wrote {len(e.files)} transaction files and 5 reference files to {OUT}")


if __name__ == "__main__":
    main()
