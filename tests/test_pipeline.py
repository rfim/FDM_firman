"""Each planted problem is caught. Run: python3 -m unittest -v"""
import json
import pathlib
import unittest

from nexus.generate import generate
from nexus.pipeline import norm_name, norm_postcode, pii_cells, run

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Normalise(unittest.TestCase):
    def test_names(self):
        self.assertEqual(norm_name("SMITH, John"), ("john", "smith"))
        self.assertEqual(norm_name("  john   smith "), ("john", "smith"))
        self.assertEqual(norm_name("J. Smith"), ("j", "smith"))

    def test_postcode(self):
        self.assertEqual(norm_postcode("sw1a1aa"), "SW1A1AA")
        self.assertEqual(norm_postcode("SW1A 1AA"), "SW1A1AA")

    def test_pii_scan(self):
        self.assertEqual(pii_cells([{"a": "x@y.com", "b": "07123456789", "c": "N12 8AB", "d": "N12"}]), 3)


class PlantedProblems(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.estate = generate()
        cls.r = run(cls.estate)

    def test_1_resent_file_inserts_nothing(self):
        L = self.r["landing"]
        self.assertEqual(L["resend"]["inserted"], 0)
        self.assertEqual(L["rows_kept"], self.estate.truth["n_txns"])
        self.assertEqual(L["duplicates_ignored"], self.estate.truth["redelivered_rows"])

    def test_2_late_files_hold_the_close_and_everything_reconciles(self):
        C = self.r["close"]
        held = {m["month"] for m in C["months"] if m["held"]}
        late = {d[:7] for d in self.estate.truth["late_files"]}
        self.assertEqual(held, late)
        self.assertEqual(C["reconciled_after"], 12)
        for m in C["months"]:
            if not m["held"]:
                self.assertEqual(m["at_close"], m["ledger"], m["month"])

    def test_3_crm_matching_is_complete_and_exact(self):
        M = self.r["matching"]
        self.assertEqual(M["precision"], 1.0)
        self.assertEqual(M["recall"], 1.0)
        self.assertGreater(M["matched_fallback"], 0)
        self.assertLess(M["naive_exact_join"], M["matched"])

    def test_4_history_survives_overwrites(self):
        H = self.r["history"]
        self.assertEqual(H["movers_detected"], H["movers_true"])
        self.assertEqual(H["versions"], H["customers"] + H["movers_true"])
        self.assertGreater(H["wrong_if_overwritten"], 0)

    def test_5_no_raw_pii_in_gold(self):
        P = self.r["pii"]
        self.assertGreater(P["legacy_pii_cells"], 0)
        self.assertEqual(P["gold_pii_cells"], 0)
        for col in ("email", "phone", "postcode", "name"):
            self.assertNotIn(col, P["gold_columns"])

    def test_6_two_metrics_two_owners(self):
        X = self.r["metrics"]
        self.assertNotEqual(X["finance_active"], X["marketing_active"])
        self.assertEqual({c["owner"] for c in X["contracts"]}, {"Finance", "Marketing"})

    def test_quality_rules_all_pass(self):
        self.assertEqual([q for q in self.r["quality"] if q["failures"]], [])

    def test_published_numbers_match_this_run(self):
        site = json.loads((ROOT / "assets/data/site.json").read_text())
        self.assertEqual(site["scorecard"], self.r["scorecard"])
        self.assertEqual(site["close"]["months"], self.r["close"]["months"])


if __name__ == "__main__":
    unittest.main()
