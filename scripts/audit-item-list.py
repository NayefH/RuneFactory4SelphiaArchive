"""Audit the RF4 item-index branches against the website's imported catalog.

Snapshots are public MediaWiki API responses. No navigation-template links or
other games' item lists are used as inventory entries. Re-run after importing
corrections; --refresh replaces the audited snapshots with live responses.
"""

import argparse
import concurrent.futures
import datetime
import json
import re
import subprocess
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import quote, urlencode, unquote

from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parent.parent
SNAPSHOTS = ROOT / "data-sources/item-list-snapshots"
INDEX = "Items (RF4)"
PAGES = [
    "Equipment (RF4)",
    "Consumables (RF4)",
    "Crops (RF4)",
    "Other Items (RF4)",
    "Outfits (RF4)",
]
CATEGORIES = [
    "Accessory (RF4)",
    "Armor (RF4)",
    "Headgear (RF4)",
    "Shield (RF4)",
    "Shoes (RF4)",
]
API = "https://therunefactory.fandom.com/api.php?"


def wiki_url(title):
    return "https://therunefactory.fandom.com/wiki/" + quote(title.replace(" ", "_"))


def normalize(value):
    value = unicodedata.normalize("NFKD", value).casefold()
    # Keep Greek suffixes and parentheses: No Rot α/β and Fur (S)/Furs differ.
    return re.sub(r"[^\w+()]", "", value)


def text(element):
    return re.sub(r"\s+", " ", element.get_text(" ", strip=True)).strip()


def snapshot(title, category=False, refresh=False):
    filename = (
        ("Category_" if category else "")
        + title.replace(" ", "_").replace("(", "").replace(")", "")
        + ".json"
    )
    path = SNAPSHOTS / filename
    if path.exists() and not refresh:
        return json.loads(path.read_text(encoding="utf8"))
    if category:
        params = dict(
            action="query",
            list="categorymembers",
            cmtitle="Category:" + title,
            cmlimit="max",
            cmtype="page",
            format="json",
        )
    else:
        params = dict(
            action="parse",
            page=title,
            prop="text|links|categories|revid",
            format="json",
            redirects="1",
        )
    response = subprocess.run(
        ["curl.exe", "--noproxy", "*", "--fail", "-sS", API + urlencode(params)],
        check=True,
        capture_output=True,
    )
    data = json.loads(response.stdout)
    if "error" in data:
        raise ValueError(f"Wiki failed for {title}: {data['error']}")
    if "continue" in data:
        raise ValueError(
            f"Category {title} needs pagination before audit can be complete"
        )
    path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf8")
    return data


def content(parsed):
    soup = BeautifulSoup(parsed["text"]["*"], "html.parser")
    # Fandom navboxes also have 'wikitable'; their NPC and location links are not items.
    for element in soup.select(
        "table.f_navbox-subgroup,.mw-editsection,.reference,.toc"
    ):
        element.decompose()
    return soup


def links(cell):
    return [
        {"name": text(link), "title": link.get("title"), "href": link["href"]}
        for link in cell.select('a[href^="/wiki/"]')
        if not link["href"].startswith(("/wiki/File:", "/wiki/Category:"))
        and "image" not in link.get("class", [])
    ]


def image_details(image):
    return {
        "imageSource": image.get("data-src") or image.get("src"),
        "imageName": image.get("data-image-name") or image.get("alt"),
        "imagePage": wiki_url(
            "File:" + (image.get("data-image-name") or image.get("alt", ""))
        ),
    }


def table_entries(title, obj):
    parsed = obj["parse"]
    soup = content(parsed)
    entries = []
    outfits = []
    for number, table in enumerate(soup.find_all("table")):
        if table.find_parent("table"):
            continue
        heading = table.find_previous(["h2", "h3", "h4"])
        category = text(heading).replace("[ ]", "").strip() if heading else title
        header = None
        name_index = None
        rows = [
            row for row in table.find_all("tr") if row.find_parent("table") == table
        ]
        if title == "Outfits (RF4)" and number == 0:
            for offset in range(0, len(rows), 4):
                names = [
                    text(cell)
                    for cell in rows[offset].find_all(["td", "th"], recursive=False)
                    if text(cell)
                ]
                costs = [
                    text(cell)
                    for cell in rows[offset + 1].find_all(["td", "th"], recursive=False)
                    if text(cell) != "Cost"
                ]
                obtained = [
                    text(cell)
                    for cell in rows[offset + 3].find_all(["td", "th"], recursive=False)
                ]
                images = rows[offset].find_all("img")
                for position, (name, price, location) in enumerate(
                    zip(names, costs, obtained)
                ):
                    variant = {"protagonist": "Frey", "name": name}
                    if position < len(images):
                        variant.update(image_details(images[position]))
                    outfits.append(
                        dict(
                            name=name,
                            wikiTitle=None,
                            category="Outfits",
                            source=wiki_url(title),
                            sourcePage=title,
                            revision=parsed.get("revid"),
                            values={"Price": price, "Obtained": location},
                            links=[],
                            kind="wardrobe",
                            table=number,
                            variants=[variant],
                        )
                    )
            continue
        for row in rows:
            cells = row.find_all(["th", "td"], recursive=False)
            values = [text(cell) for cell in cells]
            if not cells:
                continue
            if len(cells) == 1:
                category = values[0].replace("[ ]", "").strip()
                continue
            if all(cell.name == "th" for cell in cells):
                header = values
                name_index = next(
                    (
                        values.index(key)
                        for key in ["Item Name", "Name", "Item"]
                        if key in values
                    ),
                    None,
                )
                # Material tables label the item column 'Crystal', 'Scale', etc.
                if name_index is None and (
                    "Upgrade Effect" in values or "Upgrade Info" in values
                ):
                    name_index = 1
                continue
            if header is None or name_index is None or len(cells) <= name_index:
                continue
            cell = cells[name_index]
            name = text(cell)
            if not name or name in ["Name", "Item Name", "N/A", "-", "Image"]:
                continue
            item_links = links(cell)
            wiki_title = (
                item_links[-1].get("title") or item_links[-1]["name"]
                if item_links
                else None
            )
            row_values = {
                header[index] or "Image": value
                for index, value in enumerate(values)
                if index < len(header)
            }
            image = cells[0].find("img")
            record = dict(
                name=name,
                wikiTitle=wiki_title,
                category=category,
                source=wiki_url(title),
                sourcePage=title,
                revision=parsed.get("revid"),
                values=row_values,
                links=item_links,
                table=number,
                kind="wardrobe" if title == "Outfits (RF4)" else "inventory",
                rawValues=values,
                headers=header,
                columnCountMatchesHeader=len(cells) == len(header),
            )
            if title == "Outfits (RF4)":
                record["variants"] = []
                for column, protagonist in [("Male", "Lest"), ("Female", "Frey")]:
                    if column in header and len(cells) > header.index(column):
                        found_images = cells[header.index(column)].find_all("img")
                        unique_images = {
                            image.get("data-image-name") or image.get("alt"): image
                            for image in found_images
                        }
                        for item_image in unique_images.values():
                            record["variants"].append(
                                {
                                    "protagonist": protagonist,
                                    "name": name,
                                    **image_details(item_image),
                                }
                            )
            if image:
                record["imageSource"] = image.get("data-src") or image.get("src")
            (outfits if title == "Outfits (RF4)" else entries).append(record)
    return entries, outfits


def merge_outfits(rows):
    # The source gives different labels for the male screenshot table. Preserve
    # each label on its documented protagonist instead of inventing new outfits.
    alternate_labels = {
        "Bathing Suit": "Swimsuit",
        "Chipsqueek Body Suit": "Chipsqueek Costume",
        "Dark Wings": "Midnight Wings",
        "Wooly Body Suit": "Wooly Costume",
    }
    outfits = {}
    for row in rows:
        canonical = alternate_labels.get(row["name"], row["name"])
        if canonical not in outfits:
            outfits[canonical] = {
                **row,
                "name": canonical,
                "aliases": [],
                "variants": [],
                "location": "Clothing House, östlich außerhalb der Selphia Castle Gates.",
                "unlock": "Clothing House per Order öffnen: Titel Respected Prince(ess), 800 Prince/Princess Points. Wechseln auch über eine Wardrobe möglich.",
            }
        item = outfits[canonical]
        if row["name"] != canonical and row["name"] not in item["aliases"]:
            item["aliases"].append(row["name"])
        item["variants"].extend(row.get("variants", []))
        for key, value in row["values"].items():
            if key not in ["Name", "Male", "Female"]:
                item["values"].setdefault(key, value)
        if item["values"].get("Obtained") == "Beginning":
            item["location"] = "Zu Spielbeginn verfügbar."
            item["unlock"] = "Zu Spielbeginn verfügbar."
        elif item["values"].get("Obtained") == "Marriage":
            item["location"] = "Heirat."
            item["unlock"] = "Bei der Heirat."
    return list(outfits.values())


def audit(reference, catalog):
    by_name = defaultdict(list)
    records = [record for record in catalog["records"] if record["type"] == "item"]
    for record in records:
        names = [
            record["name"],
            record.get("wikiTitle", ""),
            *record.get("aliases", []),
        ]
        for name in names:
            if name and record not in by_name[normalize(name)]:
                by_name[normalize(name)].append(record)
    missing, matches, ambiguous = [], [], []
    coverage = defaultdict(lambda: Counter(rows=0, matched=0, missing=0, ambiguous=0))
    for entry in reference["items"]:
        candidates = {}
        for name in [entry["name"], entry.get("wikiTitle")]:
            if name:
                for record in by_name.get(normalize(name), []):
                    candidates[record["id"]] = record
        page = entry["sourcePage"]
        coverage[page]["rows"] += 1
        compact = {
            key: entry.get(key)
            for key in ["name", "wikiTitle", "sourcePage", "category", "source"]
        }
        if not candidates:
            missing.append(compact)
            coverage[page]["missing"] += 1
        elif len(candidates) > 1:
            ambiguous.append(
                {
                    **compact,
                    "matches": [
                        {"id": record["id"], "name": record["name"]}
                        for record in candidates.values()
                    ],
                }
            )
            coverage[page]["ambiguous"] += 1
        else:
            record = next(iter(candidates.values()))
            matches.append(
                {
                    **compact,
                    "catalogName": record["name"],
                    "id": record["id"],
                    "match": (
                        "exact_name"
                        if entry["name"] == record["name"]
                        else "alias_or_wiki_title"
                    ),
                }
            )
            coverage[page]["matched"] += 1
    duplicates = [
        {
            "normalizedName": key,
            "records": [
                {"id": record["id"], "name": record["name"]} for record in entries
            ],
        }
        for key, entries in by_name.items()
        if len(entries) > 1
    ]
    unique_missing = list(
        {
            normalize(entry["wikiTitle"] or entry["name"]): entry for entry in missing
        }.values()
    )
    return dict(
        source=reference["source"],
        auditedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),
        sourceRetrievedAt=reference["retrievedAt"],
        catalogItems=len(records),
        referenceRows=len(reference["items"]),
        matchedRows=len(matches),
        missingRows=len(missing),
        missingUniqueItems=len(unique_missing),
        missing=missing,
        uniqueMissing=unique_missing,
        namingMatches=[entry for entry in matches if entry["match"] != "exact_name"],
        ambiguous=ambiguous,
        duplicates=duplicates,
        perPageCoverage=dict(coverage),
        outfits={
            "rows": len(reference["outfits"]),
            "sourceRows": len(reference.get("outfitRows", [])),
            "note": "Wardrobe appearances are reviewed separately; they are not inventory equipment.",
        },
    )


def main():
    sys.stdout.reconfigure(encoding="utf8")
    parser = argparse.ArgumentParser()
    parser.add_argument("--refresh", action="store_true")
    args = parser.parse_args()
    SNAPSHOTS.mkdir(exist_ok=True)
    tasks = [
        (INDEX, False),
        *[(page, False) for page in PAGES],
        *[(category, True) for category in CATEGORIES],
    ]

    def fetch(task):
        title, category = task
        return title, category, snapshot(title, category, args.refresh)

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        snapshots = list(executor.map(fetch, tasks))
    reference = dict(
        source=wiki_url(INDEX),
        retrievedAt=max(
            datetime.datetime.fromtimestamp(
                path.stat().st_mtime, datetime.timezone.utc
            ).isoformat()
            for path in SNAPSHOTS.glob("*.json")
        ),
        items=[],
        outfits=[],
        sublists=[],
    )
    for title, category, obj in snapshots:
        if title == INDEX:
            reference["indexRevision"] = obj["parse"].get("revid")
        elif category:
            for member in obj["query"]["categorymembers"]:
                reference["items"].append(
                    dict(
                        name=member["title"],
                        wikiTitle=member["title"],
                        source=wiki_url("Category:" + title),
                        sourcePage="Category:" + title,
                        category=title,
                        values={},
                        links=[],
                        revision=None,
                        pageId=member["pageid"],
                        kind="inventory",
                    )
                )
        else:
            items, outfits = table_entries(title, obj)
            reference["items"].extend(items)
            reference["outfits"].extend(outfits)
        reference["sublists"].append(
            dict(
                title=("Category:" if category else "") + title,
                source=wiki_url(("Category:" if category else "") + title),
                revision=obj.get("parse", {}).get("revid"),
                snapshot=str(
                    (
                        SNAPSHOTS
                        / (
                            ("Category_" if category else "")
                            + title.replace(" ", "_").replace("(", "").replace(")", "")
                            + ".json"
                        )
                    ).relative_to(ROOT)
                ).replace("\\", "/"),
            )
        )
    reference["scope"] = (
        "Direct RF4 item-index branches; categories and content tables. Navigation templates excluded. Wardrobe outfits separated from inventory."
    )
    reference["outfitRows"] = reference["outfits"]
    reference["outfits"] = merge_outfits(reference["outfitRows"])
    assert normalize("Fur (S)") != normalize("Furs")
    assert normalize("No Rot α") != normalize("No Rot β")
    assert len(reference["outfits"]) == 15, "Review changed outfit source layout"
    (ROOT / "data-sources/item-list-reference.json").write_text(
        json.dumps(reference, ensure_ascii=False, indent=2), encoding="utf8"
    )
    catalog = json.loads((ROOT / "public/data.json").read_text(encoding="utf8"))
    result = audit(reference, catalog)
    (ROOT / "data-sources/item-list-comparison.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf8"
    )
    print(
        json.dumps(
            {
                key: value
                for key, value in result.items()
                if key
                not in [
                    "missing",
                    "uniqueMissing",
                    "namingMatches",
                    "ambiguous",
                    "duplicates",
                ]
            },
            ensure_ascii=False,
        )
    )
    print("MISSING", json.dumps(result["uniqueMissing"], ensure_ascii=False))


if __name__ == "__main__":
    main()
