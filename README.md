# Selphia Archiv – Rune Factory 4 Datenbank

**Items finden, Rezepte nachschlagen, Gegner kennenlernen und Boni vergleichen.**
Das Selphia Archiv ist ein zweisprachiges, durchsuchbares Fanprojekt von
**Nayef Hajjaj** für **Rune Factory 4 (RF4)**. Die Website bündelt Spielwerte,
Materialien, Herstellung und bekannte Rezeptfundorte in einer für Desktop und
Smartphone angepassten Oberfläche.

Oben rechts lässt sich die gesamte Website zwischen **Deutsch** und **English**
umschalten. Die Auswahl wird im Browser gespeichert und über `?lang=de` bzw.
`?lang=en` in geteilten Links mitgegeben. Suchbegriffe, Filter und Merkliste bleiben
beim Sprachwechsel erhalten; die Suche versteht Begriffe aus beiden Sprachen.

**[Website öffnen](https://nayefh.github.io/RuneFactory4SelphiaArchive/)** ·
[Items & Materialien](https://nayefh.github.io/RuneFactory4SelphiaArchive/?tab=item) ·
[Rezepte](https://nayefh.github.io/RuneFactory4SelphiaArchive/?tab=recipe) ·
[Bestiarium](https://nayefh.github.io/RuneFactory4SelphiaArchive/?tab=monster)

![Lest, Frey und die Figuren aus Rune Factory 4 Special](public/design/rf4-home.png)

## Was bietet das Archiv?

- **Abhakbare Shipping-Liste:** 1.078 versendbare Einträge mit Bildern, Suche,
  Kategorien und Filtern für offene oder bereits versendete Items. Häkchen werden
  automatisch lokal im Browser gespeichert. JSON-Export und -Import ermöglichen
  Sicherung und Übertragung auf andere Geräte; Import ergänzt vorhandene Häkchen.
  Pilzvarianten und die beiden unterschiedlichen Gloves-Einträge zählen getrennt.
  Ein doppelter Wiki-Eintrag wurde bereinigt, eine fehlende Pilzvariante anhand
  einer vollständigen Spiel-Liste ergänzt. Direktlink: `?tab=shipping`.
- **Angeln:** 32 Fischarten und sechs weitere Fänge mit Bildern, Itemdetails und
  30 im Wiki gelisteten Angelstellen. Getrennte Ansichten für Fundortsuche und
  Häufigkeitsvergleich verhindern, dass Angaben verschiedener Gewässer vermischt
  werden. Fundortvorschau, Schattenmerkmale, aufklappbare weitere Orte und
  Kennzeichnung widersprüchlicher Saisonangaben erleichtern den Vergleich.
  Spielaufnahmen von Angelorten, Regionskarten und vergrößerte Fischschatten
  lassen sich in einer Bildansicht öffnen. Schematische Schattenhelligkeit ist
  ausdrücklich von echten Screenshots unterschieden.
  Häufigkeiten aus dem Wiki und getrennte
  Spieldaten für 3DS und Switch; berechnete Tabellenanteile sind ausdrücklich keine
  garantierten Fangprozente. Filter lassen sich als Link teilen: `?tab=fishing`.
  Quellen: [Fishing (RF4)](<https://therunefactory.fandom.com/wiki/Fishing_(RF4)>)
  und [Omnigamers RF4-Spieldaten](https://docs.google.com/spreadsheets/d/1UPdNZGUyHLMOTYWqz5KJYCnR0ZnsMENifPi4UAVZeV8/edit).
- **Animationen:** Nach einem Klick gleitet der geänderte Inhaltsbereich sanft
  von links nach rechts an seinen Platz (24 px, 360 ms). Anime.js 5 nutzt dafür
  die native Web Animation API des Browsers mit 60 fps als Ziel. Es läuft höchstens
  ein Übergang gleichzeitig; Karten und Scrollen lösen keine Einzelanimationen aus.
  Schnelle weitere Klicks starten denselben Übergang nicht erneut.
  `prefers-reduced-motion` wird berücksichtigt; Inhalte bleiben
  auch ohne Bewegung sichtbar und bedienbar. Die tatsächliche Bildrate hängt von
  Gerät, Display und Browser ab. Das Animationsmodul wird separat geladen.
- **Item-Datenbank:** deutsche oder englische Namen, Bilder, Preise, Attribute und
  Verwendung in Rezepten. Deutsche Fanübersetzungen sind mit **DE*** gekennzeichnet;
  der englische Originalname bleibt zum Nachschlagen sichtbar.
- **Rezepte und Herstellung:** Zutaten, Mengen, Materialgruppen, Werkbänke und
  Rezeptlevel; belegte Rezeptfundorte mit Quellen und Zugangshinweisen.
  **Materialien & Fundorte** zeigt direkt beim Rezept, bei Ausrüstung und im
  Crafting-Plan, wo Materialien erhältlich sind, welche Monster sie droppen,
  wo diese Monster vorkommen und welche Dropraten ihre RF4-Wiki-Artikel nennen.
  Zusätze und Aufwertungen werden im Plan mitgezählt; unterschiedliche Ziellevel
  bleiben getrennt. Materialgruppen zeigen wählbare Alternativen. Mehrere
  Dropwerte werden nicht addiert, fehlende Quoten als unbekannt ausgewiesen.
  Direkteinstieg: `?tab=crafting#craft-supplies`.
  Rezepte über Level 80 ohne anderen erfassten Rezeptfundort sind in Liste,
  Merkliste und Verknüpfungen golden als **Sharance Maze · Rezeptbrot+** markiert.
  Die Details erklären die aus Level und Fundorten abgeleitete Kennzeichnung
  mit Quellenlink; Herstellung ohne gelerntes Rezept bleibt möglich.
- **Bestiarium:** Gegner und Bosse mit Fundorten, Beute, Kampfwerten und weiteren
  verfügbaren Angaben zum Zähmen und zur Produktion.
- **Boni vergleichen:** nach einzelnen Attributen wie ATK, DEF, STR oder INT
  sortieren; Ausrüstungswerte, Upgrade-Boni, Essens- und Koch-Effekte unterscheiden.
- **Spezial-Tutorials:** acht Beispiele für kombinierte Accessoire-Fähigkeiten,
  Reichweiten-Upgrades, Object X + Mealy Apple, Scrap Metal+, Light Ore,
  Fiersomes Stabzauber und Loot-Farming. Mit Schritten, Materialplan-Übernahme
  und aufklappbaren Fundorten, Dropraten und Rezepten. Herstellung, Vererbung
  und Aufwertungen werden unterschieden; nicht berechnete Spezialeffekte sind
  gekennzeichnet. Direktlink: `?tab=crafting#craft-specials`.
- **Maximalwerte-Guide für Crafting und Forging:** getrennte Anleitungen für
  Ausrüstung und Waffen, mit Level-150-Ziel, Seltenheitsschwelle 200, Vererbung,
  Barrett-Kontrolle und den Grenzen von Light Ore und Spezialeffekten.
  Ein Zielwertwähler zeigt geeignete Materialien und berechnet neun Upgrades
  inklusive Double Steel, 10-Fold Steel und Wiederholungsabschlägen. Die Folge
  lässt sich in den bestehenden Plan übernehmen; zwei Übungsbuilds demonstrieren
  Waffen-ATK und Schild-DEF mit Stufe-10-Materialien.
  Die Materialfolge optimiert den direkten gewählten Upgradebonus im erfassten
  Modell, keine vollständige Schadensformel oder alle Spielwerte zugleich.
  Fehlende Seltenheit, zufällige Vererbung und nicht modellierte Spezialeffekte
  bleiben erkennbar. Für Ausrüstung muss das bestätigte Seltenheitsbonus-Ziel
  gewählt werden; die Wiki-Quellen nennen DEF und M.DEF als mögliche Fälle.
  Direkteinstieg: **Crafting → Maximalwerte-Guide** (`?tab=crafting#craft-max-guide`).
  Quellen: [Crafting (RF4)](<https://therunefactory.fandom.com/wiki/Crafting_(RF4)>),
  [Forging (RF4)](<https://therunefactory.fandom.com/wiki/Forging_(RF4)>) und
  [Upgrading Items (RF4)](<https://therunefactory.fandom.com/wiki/Upgrading_Items_(RF4)>).
- **Suche und Filter:** Namen, Zutaten, Beute und Fundorte durchsuchen sowie nach
  Kategorie, Werkbank und maximalem Rezeptlevel filtern.
- **Sinnvoll sortieren:** Items nach Kategorie, Kauf- und Verkaufspreis oder
  Upgrade-Schwierigkeit ordnen; Rezepte nach auf- oder absteigendem Rezeptlevel.
  Fehlende Zahlenwerte stehen immer am Ende. Der verwendete Wert wird direkt
  beim Eintrag angezeigt, die Namenssortierung berücksichtigt Zahlen und Sprache.
- **Merkliste:** Items, Rezepte und Gegner per Stern im verwendeten Browser speichern.
- **Crafting & Simulator:** zweisprachige Erklärung von Rezepten, Vererbung,
  Aufwertungen und Materialboni. Zutaten und Mengen für alle Werkbänke planen;
  für Waffen und Ausrüstung sieben Kampfwerte mit neun Aufwertungen, Materiallevel,
  Double Steel, 10-Fold Steel und Object X berechnen. Fehlende Werte und nicht
  simulierte Spezialeffekte werden angezeigt. Pläne bleiben lokal im Browser
  gespeichert und lassen sich als JSON herunterladen. Direktlink: `?tab=crafting`.
  Ein grafischer Materialkatalog zeigt Bilder, Boni, Seltenheit und Schwierigkeit;
  Suche, Kategorie- und Bonusfilter helfen bei der Auswahl. Pflichtplätze bieten
  nur passende Zutaten an. Bildkacheln lassen sich auch per Tastatur auswählen.
- **Bosse rekrutieren:** 26 Bosse mit den im Rune Factory Wiki genannten
  Zähmungsitems, direkten Item- und Rezeptlinks, Anbauanleitung für Riesenpflanzen
  und Hinweisen zu nicht rekrutierbaren Bossen. Direktlink: `?tab=bosses`.
- **Karte & Orte:** acht lokal eingebundene Spielkarten für Selphia, die östliche
  und westliche Ebene, Sercerezo, Maya und Sechs. Interaktive Ortsmarkierungen,
  eine Gebietsübersicht und Verweise ins Bestiarium. Originalbeschriftungen sind
  Englisch bzw. Chinesisch; Legenden und Ortsbeschreibungen sind zweisprachig.
  Quellen: Neoseeker / Zoelius sowie 果果 (Guoguo), Bilibili Rune Factory Wiki.
  Direktlink: `?tab=map`.
- **Charaktere & Geschenke:** 31 Figuren, davon 25 mit regulären Geschenkvorlieben.
  Je sechs Bachelors und Bachelorettes sind gesondert markiert. Die filterbaren,
  durchsuchbaren Karten unterscheiden geliebte, gemochte, ungeliebte und verhasste
  Items. Konkrete Geschenkbeispiele sind mit Datenbank und RF4-Quellen verknüpft;
  die Listen sind keine vollständige Aufzählung aller Items. Direktlink:
  `?tab=characters`.
  30 lokal gespeicherte Originalporträts aus RF4 ergänzen die Karten, mit
  vergrößerbarer Ansicht und Bildnachweisen. Für die Nebenfigur Yang Fan gibt es
  kein eigenes Spielporträt; dies ist direkt auf seiner Karte gekennzeichnet.

Der aktuelle Datenstand umfasst **1.089 Inventareinträge und Materialien, 15 gesondert
gekennzeichnete Kleidungsformen, 664 Rezeptvarianten und 178 Gegner**. Für **28 Rezepte** sind besondere Fundorte dokumentiert. Diese
Zahlen beschreiben den importierten Bestand; Quellenlücken bleiben ausdrücklich
gekennzeichnet.

## Abgleich mit der RF4-Itemliste

Am **3. Dezember 2026** wurden alle direkt verlinkten Inventar-Unterlisten von
[Items (RF4)](<https://therunefactory.fandom.com/wiki/Items_(RF4)>) geprüft:
**1.064 Listeneinträge einschließlich Mehrfachnennungen sind zugeordnet; kein
Inventargegenstand dieser Referenz fehlt.** Das ist ein Abgleich mit dieser
Wiki-Referenz und keine Garantie, dass jede Spielinformation im Wiki vorhanden ist.

Sechs zusätzliche Wiki-Schreibweisen sind als Suchnamen hinterlegt. Korrigiert
wurden unter anderem die Verwechslung von Item und Gegner **Emerald**, 28
Kategoriezuordnungen und Rezeptzutaten-Verknüpfungen. 49 belegte Preis- oder
Attributwerte wurden ergänzt; widersprüchliche Quellenwerte bleiben mit beiden
Angaben und Quellenlink sichtbar. Vorlagenplatzhalter wie `UPSTATS`, `JPNAME` und
`#` gelten als unbekannt und werden nicht als Spielwerte angezeigt.

Die zusätzlich verlinkten **Outfits** erscheinen als Kleidung zur Änderung des
Aussehens, mit Preis, Freischaltung und belegten Frey-/Lest-Ansichten. Sie sind
keine Inventarausrüstung und stehen nicht als Herstellungsmaterial zur Verfügung.
Nummern bei `Mushroom (1)` bis `Mushroom (6)` kennzeichnen erfasste Wertevarianten;
der englische Spielname lautet jeweils `Mushroom`.

Der [ausführliche Prüfbericht](https://nayefh.github.io/RuneFactory4SelphiaArchive/item-list-audit.json)
nennt Quellen, Revisionen, Ergänzungen und offene Quellenwidersprüche. Zum
erneuten Abgleich dienen `python scripts/audit-item-list.py` (gespeicherte
Snapshots) bzw. `python scripts/audit-item-list.py --refresh` (aktuelle Wiki-Antworten).

## So suchst du

Wähle auf der Startseite den Bereich **Items**, **Rezepte** oder **Gegner** und gib
einen Namen oder Fundort ein. Mit `/` springst du direkt in das Suchfeld.

Für Items und Rezepte lässt sich die **Kategorie schon vor der Suche** auswählen.
Die Direkteinstiege für **Waffen**, **Rezepte** und **Ausrüstung & Accessoires**
öffnen auch ohne Suchbegriff eine vorgefilterte Liste. Dort grenzen sichtbare
Schaltflächen mit Eintragszahlen die Auswahl nach Bereich und Typ weiter ein,
zum Beispiel **Waffen → Kurzschwerter** oder **Ausrüstung → Accessoires**.
Die Auswahl bleibt beim Sprachwechsel und in geteilten Links erhalten.

| Gesucht                  | Beispiel                                                           |
| ------------------------ | ------------------------------------------------------------------ |
| Ein Item                 | `Iron` oder die gekennzeichnete Suchhilfe `Eisen`                  |
| Ein Gegner               | `Wooly`                                                            |
| Ein Rezept               | `Pineapple Juice`                                                  |
| Rezepte aus einem Gebiet | Im Rezeptbereich nach `Rune Prana` suchen                          |
| Ein bestimmter Bonus     | Unter **Items → Boni vergleichen** Bonusart und Attribut auswählen |

Details öffnen sich beim Anklicken eines Eintrags. Zutaten und verwandte Rezepte
sind miteinander verknüpft. Ein direkter Link inklusive Suchbegriff und Filtern
lässt sich aus der Adresszeile teilen.

## Quellen und deutsche Namen

Die Daten basieren auf dem [Rune Factory Wiki](https://therunefactory.fandom.com/wiki/Rune_Factory_4)
und der [RF4-Itemliste von Ranch Story](<https://ranchstory.miraheze.org/wiki/Item_List_(Rune_Factory_4)>).
Ergänzende Bild- und Fundortquellen sind bei den jeweiligen Einträgen verlinkt.
Es werden ausschließlich Daten für Rune Factory 4 verwendet.

Im deutschen Modus werden lesbare Fanübersetzungen mit dem englischen Originalnamen
angezeigt. Mit **DE\*** markierte deutsche Begriffe sind nicht als offizielle
Lokalisierung verifiziert. Eigennamen bleiben erhalten. Im englischen Modus werden
die Originalnamen verwendet. Fehlende Werte sind unbekannt und bedeuten nicht
automatisch null.

**English:** Selphia Archive is a searchable **Rune Factory 4 / RF4 database** by
**Nayef Hajjaj**, with items, crafting and cooking recipes, recipe chest locations,
monster drops, equipment stats, upgrade bonuses and favorites. Use the language
selector in the top right to switch the entire site between German and English.
The choice is remembered, and names in both languages remain searchable. German
game terms are unofficial fan translations, with English originals available.

## GitHub Pages einrichten

1. Im Repository `NayefH/RuneFactory4SelphiaArchive` unter **Settings → Pages**
   bei **Build and deployment → Source** die Option **GitHub Actions** auswählen.
2. Die vorbereiteten Dateien auf den Branch `main` hochladen:

   ```powershell
   git add .
   git commit -m "Configure GitHub Pages deployment"
   git push origin main
   ```

3. Im Tab **Actions** den Workflow **Deploy to GitHub Pages** öffnen.
   Nach einem erfolgreichen Lauf ist die Website erreichbar unter:
   <https://nayefh.github.io/RuneFactory4SelphiaArchive/>

Weitere Änderungen auf `main` werden automatisch gebaut und veröffentlicht.
Über **Actions → Deploy to GitHub Pages → Run workflow** lässt sich der Vorgang
auch manuell starten. GitHub Pages veröffentlicht die Website öffentlich.

## Lokal entwickeln und prüfen

```powershell
npm ci
npm run dev
node --test tests/*.test.js
```

Build und Vorschau für den GitHub-Projektpfad:

```powershell
npm run build:pages
npm run preview -- --mode pages
```

`vite.config.js` setzt im Modus `pages` den Projektpfad. `src/public-url.js`
verwendet diesen Pfad auch für Daten, Bilder und Downloads. `.env.pages`
enthält die öffentliche GitHub-Pages-Adresse für die Metadaten.

`npm run build` verwendet weiterhin den Wurzelpfad und die in `.env`
konfigurierte Sites-Adresse. Die beiden Umgebungsdateien enthalten ausschließlich
öffentliche Website-Adressen, keine Zugangsdaten.

Die Datenquellen und Bildnachweise sind in der Website unter **Quellen & Lizenz**
und in den einzelnen Detailansichten verlinkt. Spielgrafiken gehören den jeweiligen
Rechteinhabern; es handelt sich um ein inoffizielles Fanprojekt.

## Auffindbarkeit

Die Startseite wird beim Build bereits als HTML mit Projektbeschreibung und
Bereichslinks ausgegeben. Autorenangaben, strukturierte Daten und Vorschautexte
für geteilte Links werden für die jeweilige Hosting-Adresse erzeugt.

Die öffentliche [Sitemap](https://nayefh.github.io/RuneFactory4SelphiaArchive/sitemap.xml)
enthält die kanonische Startseite. Sie kann nach Bestätigung der Website in der
[Google Search Console](https://search.google.com/search-console/) eingereicht
werden. Aufnahme und Platzierung in Suchmaschinen sind nicht garantiert.

GitHub-Themen des Projekts: `rune-factory-4`, `rune-factory`, `rf4`, `game-database`,
`crafting`, `recipes`, `bestiary`, `german`, `github-pages`.
