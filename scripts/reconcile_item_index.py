"""Reconcile reviewed RF4 index entries, preserving names and conflicting evidence."""

import hashlib
import re
import unicodedata

INDEX_ALIASES = {
    "Heaven's Asunder": "Heaven Asunder",
    "Lolipop": "Lollipop",
    "Fist of Dark": "Fists of Dark",
    "Fist of Light": "Fists of Light",
    "Animals Puppets": "Animal Puppets",
    "Moondrop": "Moondrop Flower",
}


def key(value):
    return re.sub(r"[^\w+()]", "", unicodedata.normalize("NFKD", value).casefold())


def amount(value):
    digits = re.sub(r"[G,\s]", "", value)
    return int(digits) if digits.isdigit() else None


def reconcile_item_index(records, reference, parse_attributes):
    by_name = {
        record["name"]: record
        for record in records.values()
        if record["type"] == "item"
    }
    aliases_added, conflicts, filled = [], [], []
    for alias, name in INDEX_ALIASES.items():
        if name not in by_name:
            raise ValueError(f"Review missing canonical RF4 item: {name}")
        record = by_name[name]
        if alias not in record.setdefault("aliases", []):
            record["aliases"].append(alias)
            aliases_added.append({"alias": alias, "name": name})
    index = {}
    for record in by_name.values():
        for name in [
            record["name"],
            record.get("wikiTitle", ""),
            *record.get("aliases", []),
        ]:
            if name:
                index.setdefault(key(name), {})[record["id"]] = record
    matched, missing, ambiguous, unique = 0, [], [], set()
    for entry in reference["items"]:
        direct = by_name.get(entry["name"])
        candidates = {}
        if direct:
            candidates[direct["id"]] = direct
        else:
            for name in [entry["name"], entry.get("wikiTitle")]:
                if name:
                    candidates.update(index.get(key(name), {}))
        if len(candidates) != 1:
            (ambiguous if candidates else missing).append(
                {"name": entry["name"], "source": entry["source"]}
            )
            continue
        record = next(iter(candidates.values()))
        matched += 1
        unique.add(record["id"])
        evidence = {
            "name": entry["name"],
            "page": entry["sourcePage"],
            "source": entry["source"],
            "revision": entry["revision"],
        }
        if evidence not in record.setdefault("itemListSources", []):
            record["itemListSources"].append(evidence)
        if entry.get("columnCountMatchesHeader") is False:
            continue
        values = entry["values"]

        def merge(field, value, target, target_key=None):
            if value is None:
                return
            target_key = target_key or field
            previous = target.get(target_key)
            if previous is None:
                target[target_key] = value
                filled.append(
                    {
                        "name": record["name"],
                        "field": field,
                        "value": value,
                        "source": entry["source"],
                    }
                )
            elif previous != value:
                conflict = {
                    "name": record["name"],
                    "field": field,
                    "primary": previous,
                    "alternate": value,
                    "source": entry["source"],
                }
                if conflict not in conflicts:
                    conflicts.append(conflict)
                    record.setdefault("itemListConflicts", []).append(conflict)

        for label, field in [("Buy", "buy"), ("Sell", "sell")]:
            if label in values:
                merge(field, amount(values[label]), record)
        if entry["sourcePage"] == "Equipment (RF4)" and values.get("Abilities"):
            stats = record.setdefault("attributes", {}).setdefault("base", {})
            for stat, value in parse_attributes(values["Abilities"]).items():
                merge("base." + stat, value, stats, stat)

    outfits_added = []
    for entry in reference["outfits"]:
        name = entry["name"]
        if name in by_name:
            raise ValueError(f"Outfit collides with inventory item: {name}")
        obtained = entry["values"].get("Obtained")
        location, unlock = {
            "Beginning": ("Available from the start.", "Available from the start."),
            "Marriage": ("Marriage.", "Available during the wedding."),
        }.get(
            obtained,
            (
                "Clothing House, east of Selphia Castle Gates.",
                "Open the Clothing House by Order: Respected Prince(ess) rank and 800 Prince/Princess Points. Change clothes at a Wardrobe.",
            ),
        )
        record = {
            "id": "i" + hashlib.sha256(name.encode()).hexdigest()[:14],
            "name": name,
            "type": "item",
            "kind": "wardrobe",
            "category": "Outfits",
            "source": entry["source"],
            "revision": entry["revision"],
            "aliases": entry.get("aliases", []),
            "attributes": {},
            "attributeText": {},
            "buy": amount(entry["values"].get("Price", "")),
            "location": location,
            "unlock": unlock,
            "outfitVariants": entry.get("variants", []),
        }
        if record["outfitVariants"]:
            record["imageSource"] = record["outfitVariants"][0]["imageSource"]
            record["imageCredit"] = entry["source"]
        if name in ["Pajamas", "Swimsuit"]:
            for variant in record["outfitVariants"]:
                protagonist = variant["protagonist"]
                outfit = "Pajamas" if name == "Pajamas" else "Swimsuit"
                prefix = {
                    ("Frey", "Pajamas"): "e/ed",
                    ("Lest", "Pajamas"): "4/46",
                    ("Frey", "Swimsuit"): "5/5c",
                    ("Lest", "Swimsuit"): "6/6d",
                }[(protagonist, outfit)]
                filename = f"RF4_{protagonist}_{outfit}.png"
                variant["imageSource"] = (
                    f"https://static.wikitide.net/ranchstorywiki/{prefix}/{filename}"
                )
                variant["imagePage"] = (
                    f"https://ranchstory.miraheze.org/wiki/File:{filename}"
                )
            if record["outfitVariants"]:
                record["imageSource"] = record["outfitVariants"][0]["imageSource"]
                record["imageCredit"] = record["outfitVariants"][0]["imagePage"]
                record["imageCaption"] = (
                    "Rune Factory 4 character portrait showing this outfit."
                )
        records[name.casefold()] = record
        outfits_added.append(name)
    return {
        "source": reference["source"],
        "checkedAt": reference["retrievedAt"],
        "indexRevision": reference["indexRevision"],
        "referenceRows": len(reference["items"]),
        "matchedRows": matched,
        "matchedInventoryItems": len(unique),
        "missing": missing,
        "ambiguous": ambiguous,
        "aliasesAdded": aliases_added,
        "fieldsFilled": filled,
        "conflicts": conflicts,
        "outfitsAdded": outfits_added,
        "scope": reference["scope"],
    }
