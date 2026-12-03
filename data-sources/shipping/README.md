# RF4 shipping checklist sources

Primary source: https://therunefactory.fandom.com/wiki/Shipping_List_(RF4)

`wiki-shipping.json` preserves the MediaWiki parse response, revision 131764,
retrieved 2026-12-03. The generator expands rowspans (including mushrooms) and
reads the food table's lowercase `title` / `sell` headers as well as ordinary
`Name` / `Sell` tables. Empty prices do not exclude an entry.

`steam-reference.json` preserves factual item names and types from Kiku's
in-game RF4 Special shipping checklist, retrieved 2026-12-03:
https://steamcommunity.com/sharedfiles/filedetails/?id=2898950336

The wiki includes Grilled Shrimp twice and only five ordinary Mushroom rows.
The duplicate is counted once; the sixth mushroom is supplemented from the
in-game reference. The resulting 1,078 entries match that reference after
normalizing documented spelling and localization differences. The generator
asserts equality of the complete item-name multisets, including repeated names.

Gloves in the weapons and accessory tables are distinct entries. The accessory
row is deliberately not linked to the archive's weapon record of the same name.
All six ordinary mushrooms have independent checklist IDs. Their displayed
numbers identify checklist rows, not distinct in-game names or inferred effects.
Category assignments follow the Wiki's tables and may differ from the game's
category grouping. The UI offers Wiki order rather than claiming in-game order.

Run `python scripts/build-shipping-data.py` (BeautifulSoup required) to rebuild
`src/shipping-data.json`. Identity hashes use category, canonical name, and
same-name occurrence; changes in prices, translations, or filters do not alter IDs.
