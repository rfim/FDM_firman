"""The Microsoft Fabric / Azure artefacts stay valid and in step with the local pipeline.
(azure/run_local_spark.py runs the notebooks themselves on Spark; it needs Java, so it isn't part of this suite.)"""
import ast, json, pathlib, py_compile, re, unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
AZ = ROOT / "azure"


class TestAzure(unittest.TestCase):
    def test_python_compiles(self):
        files = list((AZ / "notebooks").glob("*.py")) + list((AZ / "ai").glob("*.py")) + [AZ / "export.py", AZ / "run_local_spark.py"]
        self.assertGreaterEqual(len(files), 10)
        for f in files:
            py_compile.compile(str(f), doraise=True)

    def test_json_parses(self):
        pl = json.loads((AZ / "pipelines" / "pl_nexus_daily.json").read_text())
        names = [a["name"] for a in pl["properties"]["activities"]]
        self.assertIn("nb_06_quality", names)
        self.assertIn("Refresh Power BI semantic model", names)
        idx = json.loads((AZ / "ai" / "search_index.json").read_text())
        self.assertTrue(any(f["name"] == "access_groups" and f["filterable"] for f in idx["fields"]))

    def test_same_quality_rules_as_local_run(self):
        def rule_names(path, var):
            tree = ast.parse(path.read_text())
            for node in ast.walk(tree):
                if isinstance(node, ast.Dict) and node.keys and all(isinstance(k, ast.Constant) for k in node.keys):
                    keys = [k.value for k in node.keys]
                    if "txn_id unique" in keys:
                        return keys
        self.assertEqual(rule_names(AZ / "notebooks" / "nb_06_quality.py", "RULES"),
                         rule_names(ROOT / "nexus" / "pipeline.py", None))

    def test_two_metric_contracts_in_power_bi(self):
        dax = (AZ / "powerbi" / "metric_contracts.dax").read_text()
        self.assertEqual(len(re.findall(r"^Active Customers \(Finance\) :=|^Engaged Customers \(Marketing\) :=", dax, re.M)), 2)


if __name__ == "__main__":
    unittest.main()
