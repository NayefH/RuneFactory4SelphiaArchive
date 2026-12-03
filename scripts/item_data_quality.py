"""Normalize RF4 item data without treating template placeholders as game values."""

from collections import Counter
import re

PLACEHOLDERS = {
    "",
    "-",
    "—",
    "–",
    "ー",
    "N/A",
    "WIP",
    "#",
    "#G",
    "STATS",
    "UPSTATS",
    "JPNAME",
    "JP NAME",
}
CATEGORY_NAMES = {
    "Accessory": "Accessoires",
    "Headgear": "Kopfbedeckungen",
    "Shield": "Schilde",
    "Shoes": "Schuhe",
    "Armor": "Rüstungen",
    "Short Sword": "Kurzschwerter",
    "Long Sword": "Langschwerter",
    "Spear": "Speere",
    "Dual Blade": "Doppelklingen",
    "Fist": "Handschuhe",
    "Staff": "Stäbe",
    "Hoe": "Hacken",
    "Waterpot": "Gießkannen",
    "Sickle": "Sicheln",
    "Pole": "Angeln",
    "Seed": "Seed",
    "Fruit": "Fruit",
    "Jewels": "Jewels",
    "Cloths and Skins": "Cloths and Skins",
    "Mushroom": "Mushrooms",
}
GENERIC_CATEGORIES = {"Gegner", "Material / Zutat"}


def is_placeholder(value):
    return isinstance(value, str) and value.strip().upper() in PLACEHOLDERS


def normalize_item_data(records):
    categories, removed = [], Counter()
    for record in records:
        if record["type"] != "item":
            continue
        for field in ["difficulty", "rarity", "jp", "effects"]:
            if field in record and is_placeholder(record[field]):
                record.pop(field)
                removed[field] += 1
        difficulty = record.get("difficulty")
        if isinstance(difficulty, str) and not re.fullmatch(
            r"\d+(?:\.\d+)?", difficulty.strip()
        ):
            record.pop("difficulty")
            removed["difficulty_non_numeric"] += 1
        for context, text in list(record.get("attributeText", {}).items()):
            if is_placeholder(text):
                record["attributeText"].pop(context)
                record.get("attributes", {}).pop(context, None)
                record.get("attributeSources", {}).pop(context, None)
                removed["attributeText." + context] += 1
        source_category = record.get("wikiCategory")
        target = CATEGORY_NAMES.get(source_category)
        if not target and record.get("category") in GENERIC_CATEGORIES:
            target = {"Dairy": "Dairy", "No Tool": "Kochen"}.get(source_category)
        if (
            target
            and not record.get("isMaterialGroup")
            and record["category"] != target
        ):
            categories.append(
                {
                    "name": record["name"],
                    "from": record["category"],
                    "to": target,
                    "source": record["source"],
                }
            )
            record["category"] = target
        record["aliases"] = sorted(set(record.get("aliases", [])) - {record["name"]})
        variant = re.fullmatch(r"Mushroom \((\d)\)", record["name"])
        if variant:
            record.update(inGameName="Mushroom", variantNumber=int(variant[1]))
    return {"categoryCorrections": categories, "removedPlaceholders": dict(removed)}


def has_numeric_attributes(record):
    return any(bool(values) for values in record.get("attributes", {}).values())
