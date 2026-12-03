# RF4 fishing sources

- `wiki-fishing.json`: retained MediaWiki parse response for
  https://therunefactory.fandom.com/wiki/Fishing_(RF4), retrieved 2026-12-03.
  Contains revision ID, frequency matrix and the individual spot lists.
- `fish-rates-ns.json` / `fish-rates-3ds.json`: cell values from Omnigamer's
  **Fish Rates NS** and **Fish Rates 3DS** sheets, retrieved 2026-12-03:
  https://docs.google.com/spreadsheets/d/1UPdNZGUyHLMOTYWqz5KJYCnR0ZnsMENifPi4UAVZeV8/edit
- Profile interpretation and version differences are discussed by the original
  researcher at https://gamefaqs.gamespot.com/boards/258612-rune-factory-4-special/78486979?page=5
  and `?page=2`. Some non-fish identifications remain uncertain, as noted on `?page=1`.

Run `python scripts/build-fishing-data.py` (BeautifulSoup required) to rebuild
`src/fishing-data.json`. Only the identified columns B–Q are used. Unidentified
locations and level-rate columns are deliberately excluded from the interface.
The separate Idra 1F profile references the same weights as spring rain.

Numerical table shares are calculated as `weight / sum(column weights) * 100`.
They describe a normalized model of the extracted appearance table, not a
verified final catch probability. Rod charge, skill, special item selection and
other modifiers are not reconstructed here. A zero table weight must not be
interpreted as impossibility via all fishing mechanics.

The wiki's individual spot lists and broad frequency matrix sometimes disagree.
Both are preserved as separate evidence rather than filling gaps by inference.
Its missing comma in `Rainbow Trout Sardine` is corrected by the generator.
Town lists depend on season; field lists do not change with calendar season.
