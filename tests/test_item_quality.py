"""Regressions for reviewed RF4 imports; no network access or generated writes."""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

from item_data_quality import (  # noqa: E402
    has_numeric_attributes,
    is_placeholder,
    normalize_item_data,
)
from reconcile_item_index import INDEX_ALIASES, reconcile_item_index  # noqa: E402


class ItemQualityTests(unittest.TestCase):
    def test_template_placeholders_are_unknown_but_zero_is_known(self):
        for value in ["#", "#G", "UPSTATS", "STATS", "JP NAME", "JPNAME", "N/A"]:
            with self.subTest(value=value):
                self.assertTrue(is_placeholder(value))
        for value in [0, "0", "HP +0", "Makes attacks reach farther"]:
            with self.subTest(value=value):
                self.assertFalse(is_placeholder(value))

    def test_normalization_removes_placeholder_values_and_their_contexts(self):
        record = {
            "name": "Test item",
            "type": "item",
            "category": "Collectible",
            "difficulty": "#",
            "rarity": 0,
            "jp": "JPNAME",
            "effects": "UPSTATS",
            "attributes": {"upgrade": {}, "base": {"DEF": 0}},
            "attributeText": {"upgrade": "UPSTATS", "base": "DEF +0"},
            "attributeSources": {"upgrade": "template", "base": "source"},
        }
        normalize_item_data([record])
        for field in ["difficulty", "jp", "effects"]:
            self.assertNotIn(field, record)
        for field in ["attributes", "attributeText", "attributeSources"]:
            self.assertNotIn("upgrade", record[field])
        self.assertEqual(record["rarity"], 0)
        self.assertEqual(record["attributes"]["base"]["DEF"], 0)

    def test_numeric_coverage_does_not_count_empty_attribute_dicts(self):
        self.assertFalse(has_numeric_attributes({}))
        self.assertFalse(has_numeric_attributes({"attributes": {}}))
        self.assertFalse(
            has_numeric_attributes({"attributes": {"base": {}, "upgrade": {}}})
        )
        self.assertTrue(has_numeric_attributes({"attributes": {"base": {"DEF": 0}}}))
        self.assertTrue(
            has_numeric_attributes({"attributes": {"upgrade": {"DEF": -2}}})
        )

    def test_shared_axe_and_hammer_categories_keep_weapon_tool_distinction(self):
        records = [
            {
                "name": "Cheap Axe",
                "type": "item",
                "category": "Äxte (Werkzeug)",
                "wikiCategory": "Axe",
            },
            {
                "name": "Battle Axe",
                "type": "item",
                "category": "Äxte",
                "wikiCategory": "Axe",
            },
            {
                "name": "Cheap Hammer",
                "type": "item",
                "category": "Hämmer (Werkzeug)",
                "wikiCategory": "Hammer",
            },
            {
                "name": "Battle Hammer",
                "type": "item",
                "category": "Hämmer",
                "wikiCategory": "Hammer",
            },
        ]
        expected = [record["category"] for record in records]
        normalize_item_data(records)
        self.assertEqual([record["category"] for record in records], expected)

    def test_reviewed_index_aliases_resolve_without_renaming_inventory_items(self):
        records = {
            name: {"id": str(index), "name": name, "type": "item", "attributes": {}}
            for index, name in enumerate(INDEX_ALIASES.values())
        }
        reference = {
            "source": "https://example.com/Items_(RF4)",
            "retrievedAt": "2026-12-03",
            "indexRevision": 1,
            "scope": "RF4",
            "outfits": [],
            "items": [
                {
                    "name": alias,
                    "source": "https://example.com/RF4",
                    "revision": 1,
                    "values": {},
                    "sourcePage": "Equipment (RF4)",
                }
                for alias in INDEX_ALIASES
            ],
        }
        report = reconcile_item_index(records, reference, lambda _: {})
        self.assertEqual(report["referenceRows"], report["matchedRows"])
        self.assertEqual(report["missing"], [])
        self.assertEqual(report["ambiguous"], [])
        for alias, name in INDEX_ALIASES.items():
            self.assertEqual(records[name]["name"], name)
            self.assertIn(alias, records[name]["aliases"])


if __name__ == "__main__":
    unittest.main()
