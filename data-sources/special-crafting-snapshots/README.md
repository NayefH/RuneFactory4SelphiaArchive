# RF4 special crafting tutorial evidence

The JSON files are public MediaWiki parse responses retrieved 2026-12-03.
Only RF4 sections are used when an article covers several games.

| Snapshot                    | Revision         | Used for                                                    |
| --------------------------- | ---------------- | ----------------------------------------------------------- |
| Category_Accessory_RF4.json | 133297           | Accessory ability effects and four-ability limit            |
| Scrap_Metalplus.json        | 101210           | Failed crafting/forging, one damage, Punching Bag exception |
| Mealy_Apple.json            | 133471           | Actual upgrade penalties, including −10.01% resistances     |
| Glitta_Augite.json          | 101208           | Weapon range effect and Shining Tree acquisition            |
| Light_Ore.json              | 102691           | Obtaining from ores at high mining skill                    |
| Staff_Charges_RF4.json      | 102041           | Firewyrm Scale's three Fiersome charge attacks              |
| Object_X.json               | See JSON `revid` | Failed medicine mixing and subsequent-effect reversal       |

Creation inheritance, stat overrides, steel order, Object X and uncertain loot
stacking use the existing `../max-stats-snapshots/Upgrading_Items_RF4.json`,
revision 111500. Recipes and material/monster locations use the archive's sourced
RF4 catalog; Mineral Squeek's four HP and per-hit drops are recorded there.

The eight concrete example combinations are tutorial plans derived from these
rules, not claims that the wiki supplies these exact named builds. They do not
create new in-game item names. The material-plan button does not claim the
simulator implements special effects: weapon overrides, staff spells, range,
accessory abilities, resistances and the one-damage mechanic remain excluded.
The simulator explicitly warns for Light Ore overrides, staff charge changes
and Scrap Metal+ to prevent its ATK output being read as their final effect.

Crafted prerequisites can be expanded into their recipes and sourced material
locations on the same page. This is loaded on demand, avoiding hundreds of
hidden sourcing cards in every initial crafting-page render.
