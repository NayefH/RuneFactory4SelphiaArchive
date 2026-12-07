"""Build the RF4 fishing index from retained wiki and datamining snapshots."""

import json
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data-sources" / "fishing"


def read(name):
    return json.loads((SOURCE / name).read_text(encoding="utf-8"))


def cells(row):
    return [
        c.get_text(" ", strip=True) for c in row.find_all(["td", "th"], recursive=False)
    ]


def build():
    wiki = read("wiki-fishing.json")["parse"]
    tables = BeautifulSoup(wiki["text"]["*"], "html.parser").select("table")
    catches = []
    for row in tables[2].select("tr")[1:]:
        values = cells(row)
        assert len(values) == 16, values
        catches.append(
            {
                "name": values[1],
                "kind": "fish" if len(catches) < 32 else "item",
                "size": values[2],
                "frequency": values[3:],
            }
        )
    names = {c["name"] for c in catches}
    by_name = {catch["name"]: catch for catch in catches}
    for table in [tables[3], tables[4]]:
        for row in table.select("tr")[1:]:
            values = cells(row)
            assert values[1] in by_name, values
            by_name[values[1]]["shadow"] = values[4]

    def parse_names(text):
        # The wiki omits one comma in Dragon Lake's spring list.
        text = text.replace("Rainbow Trout Sardine", "Rainbow Trout, Sardine")
        result = [part.strip() for part in text.split(",") if part.strip()]
        assert set(result) <= names, set(result) - names
        return result

    spots = []
    for row in tables[5].select("tr")[1:]:
        values = cells(row)
        spots.append(
            {
                "id": f"spot-{len(spots)}",
                "name": values[0],
                "region": "Selphia",
                "seasons": [parse_names(v) for v in values[1:]],
                "map": "",
            }
        )
    for table, region in [
        (6, "Selphia Plains"),
        (7, "Sercerezo Hill"),
        (8, "Autumn Road / Silver Arch"),
    ]:
        for row in tables[table].select("tr")[1:]:
            name, fish, other, grid = cells(row)
            spots.append(
                {
                    "id": f"spot-{len(spots)}",
                    "name": name,
                    "region": region,
                    "catches": parse_names(fish) + parse_names(other),
                    "map": grid,
                }
            )
    rates = {}
    for version in ["ns", "3ds"]:
        rows = read(f"fish-rates-{version}.json")
        rates[version] = {}
        for row in rows[2:]:
            values = list(row.values())
            name = values[0].removesuffix("?")
            assert name in names, name
            rates[version][name] = [float(v) for v in values[1:17]]
    result = {
        "wikiRevision": wiki["revid"],
        "catches": catches,
        "spots": spots,
        "rates": rates,
    }
    (ROOT / "src" / "fishing-data.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(
        f"Fishing: {len(catches)} catches, {len(spots)} spots, two versioned rate tables"
    )


if __name__ == "__main__":
    build()
