"""Build a shipping checklist from the retained RF4 Wiki snapshot."""

import collections
import hashlib
import json
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data-sources" / "shipping"
WIKI = "https://therunefactory.fandom.com/wiki/Shipping_List_(RF4)"
REFERENCE_NAMES = {
    "Apple Tree Seed": "Apple Tree Seeds",
    "Grt. Autumn Grass": "Big Autumn Grass",
    "Ultra Ironleaf": "Super Ironleaf",
    "Ultra Moondrop": "Ultra Moondrop Flower",
    "Gold Doom Pumpkin": "Gldn. Doom Pumpkin",
    "King Gold Cabbage": "Golden King Cabbage",
    'Grape "Liqueur"': "Grape Liqueur",
    "Psn. Rainbow Trout": "Rainbow Trout",
    "Lover Snapper": "Throbby Snapper",
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def expanded_rows(table):
    spans = {}
    for row in table.select("tr"):
        cells = row.find_all(["td", "th"], recursive=False)
        if len(cells) == 1:
            spans.clear()
            continue
        values = {}
        for column, (text, remaining) in list(spans.items()):
            values[column] = text
            if remaining == 1:
                del spans[column]
            else:
                spans[column] = (text, remaining - 1)
        column = 0
        for cell in cells:
            while column in values:
                column += 1
            text = cell.get_text(" ", strip=True)
            for _ in range(int(cell.get("colspan", 1))):
                values[column] = text
                if int(cell.get("rowspan", 1)) > 1:
                    spans[column] = (text, int(cell["rowspan"]) - 1)
                column += 1
        yield [values.get(i, "") for i in range(max(values, default=-1) + 1)]


def category(table):
    if table <= 2:
        return "crops"
    if table == 3:
        return "medicine"
    if table <= 12:
        return "weapons"
    if table <= 16:
        return "armor"
    return {17: "accessories", 18: "food", 19: "fish"}.get(table, "other")


def build():
    wiki = read(SOURCE / "wiki-shipping.json")["parse"]
    soup = BeautifulSoup(wiki["text"]["*"], "html.parser")
    records = [
        r for r in read(ROOT / "public/data.json")["records"] if r["type"] == "item"
    ]
    by_name = {r["name"]: r for r in records}
    for record in records:
        for alias in record.get("aliases", []):
            by_name.setdefault(alias, record)
    by_name["Dried Curry"] = by_name["Dry Curry"]
    entries = []
    corrections = []
    occurrences = collections.Counter()
    for table_index, table in enumerate(soup.select("table")[:42]):
        header = None
        for row in expanded_rows(table):
            normalized = [value.lower() for value in row]
            name_label = "name" if "name" in normalized else "title"
            if all(value in normalized for value in [name_label, "buy", "sell"]):
                header = {
                    "name": normalized.index(name_label),
                    "sell": normalized.index("sell"),
                }
                continue
            if not header or len(row) <= max(header.values()):
                continue
            name = row[header["name"]]
            if not name:
                continue
            record = by_name.get(name)
            assert record, f"Unresolved shipping item: {name}"
            group = category(table_index)
            if name == "Grilled Shrimp" and any(
                e["canonicalName"] == record["name"] for e in entries
            ):
                corrections.append("Duplicate Grilled Shrimp row counted once")
                continue
            key = f"{group}:{record['name']}"
            occurrences[key] += 1
            occurrence = occurrences[key]
            identity = f"{key}:{occurrence}"
            entries.append(
                {
                    "id": "ship-" + hashlib.sha256(identity.encode()).hexdigest()[:16],
                    "name": name,
                    "canonicalName": record["name"],
                    "category": group,
                    "itemId": (
                        None
                        if name == "Gloves" and group == "accessories"
                        else record["id"]
                    ),
                    "image": record.get("image"),
                    **({"variant": occurrence} if name == "Mushroom" else {}),
                }
            )
    # Wiki shows only five ordinary mushrooms; the in-game shipping reference lists six.
    reference = read(SOURCE / "steam-reference.json")
    assert sum(e["name"] == "Mushroom" for e in reference) == 6
    mushroom = next(e for e in entries if e["name"] == "Mushroom")
    sixth = {
        **mushroom,
        "id": "ship-" + hashlib.sha256(b"crops:Mushroom:6").hexdigest()[:16],
        "variant": 6,
        "source": "https://steamcommunity.com/sharedfiles/filedetails/?id=2898950336",
    }
    insert_at = max(i for i, e in enumerate(entries) if e["name"] == "Mushroom") + 1
    entries.insert(insert_at, sixth)
    corrections.append("Sixth ordinary Mushroom added from in-game shipping reference")
    for entry in entries:
        aliases = [
            name
            for name, canonical_name in REFERENCE_NAMES.items()
            if canonical_name == entry["canonicalName"]
        ]
        if aliases:
            entry["aliases"] = aliases
    output = {
        "source": WIKI,
        "revision": wiki["revid"],
        "retrieved": "2026-12-03",
        "corrections": corrections,
        "entries": entries,
    }
    (ROOT / "src/shipping-data.json").write_text(
        json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"Shipping entries: {len(entries)}; categories: {dict(collections.Counter(e['category'] for e in entries))}"
    )

    def canonical(name):
        return by_name.get(REFERENCE_NAMES.get(name, name), {}).get("name", name)

    wiki_names = collections.Counter(e["canonicalName"] for e in entries)
    reference_names = collections.Counter(canonical(e["name"]) for e in reference)
    print("Only Wiki:", json.dumps(wiki_names - reference_names))
    print("Only reference:", json.dumps(reference_names - wiki_names))
    assert (
        wiki_names == reference_names
    ), "Shipping list differs from full in-game reference"


if __name__ == "__main__":
    build()
