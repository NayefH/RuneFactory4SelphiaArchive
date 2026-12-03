import fishing from "./fishing-data.json" with { type: "json" };
import { t, locale } from "./i18n.js";
import { displayName, localizeText } from "./data-localization.js";
import { normalizeSearch } from "./catalog.js";
import { escapeHtml as esc } from "./html.js";
import { publicUrl } from "./public-url.js";

export const fishingSources = {
  wiki: "https://therunefactory.fandom.com/wiki/Fishing_(RF4)",
  rates:
    "https://docs.google.com/spreadsheets/d/1UPdNZGUyHLMOTYWqz5KJYCnR0ZnsMENifPi4UAVZeV8/edit",
  explanation:
    "https://gamefaqs.gamespot.com/boards/258612-rune-factory-4-special/78486979?page=5",
};

// Sheet columns B–Q. The frequency index refers to the wiki's A–M matrix.
export const fishingProfiles = [
  ["Frühlingsgewässer · klar", "Spring waters · clear", 0],
  ["Frühlingsgewässer · Regen", "Spring waters · rain", 0],
  ["Sommergewässer · klar", "Summer waters · clear", 1],
  ["Sommergewässer · Regen", "Summer waters · rain", 1],
  ["Herbstgewässer · klar", "Autumn waters · clear", 2],
  ["Herbstgewässer · Regen", "Autumn waters · rain", 2],
  ["Wintergewässer · klar", "Winter waters · clear", 3],
  ["Wintergewässer · Niederschlag", "Winter waters · precipitation", 3],
  ["Sercerezo · Sandteich", "Sercerezo · Sand Pond", 4],
  ["Idra-Höhle · B2", "Idra Cave · B2", 10],
  ["Idra-Höhle · B1", "Idra Cave · B1", 9],
  ["Yokmir-Wald · Wasserfall", "Yokmir Forest · waterfall", 5],
  ["Yokmir-Wald · Teich", "Yokmir Forest · pond", 6],
  ["Wasserruinen", "Water Ruins", 7],
  ["Maya-Straße", "Maya Road", 11],
  ["Sechs-Gebiet · Höhle", "Sechs Territory · cave", 12],
  ["Idra-Höhle · 1F", "Idra Cave · 1F", 8, 1],
];

export function newFishingFilters() {
  return {
    query: "",
    spot: "all",
    season: "all",
    profile: "all",
    version: "ns",
    kind: "all",
    sort: "name",
  };
}

export function readFishingFilters(params) {
  const filters = newFishingFilters();
  filters.query = params.get("fish-query") || "";
  for (const key of ["spot", "season", "profile", "version", "kind", "sort"]) {
    const value = params.get(`fish-${key}`);
    const allowed = {
      spot: ["all", ...fishing.spots.map((s) => s.id)],
      season: ["all", "0", "1", "2", "3"],
      profile: ["all", ...fishingProfiles.map((_, i) => String(i))],
      version: ["ns", "3ds"],
      kind: ["all", "fish", "item"],
      sort: ["name", "frequency"],
    };
    if (allowed[key].includes(value)) filters[key] = value;
  }
  return filters;
}

function occurrences(name, filters) {
  return fishing.spots.flatMap((spot) => {
    if (filters.spot !== "all" && filters.spot !== spot.id) return [];
    const seasons =
      spot.seasons?.flatMap((names, i) => (names.includes(name) ? [i] : [])) ||
      [];
    // The wiki explicitly lists these three incidental catches separately from spot lists.
    const incidental = ["Can", "Boot", "Rare Can"].includes(name);
    if (spot.seasons) {
      const selected =
        filters.season === "all"
          ? seasons
          : seasons.filter((s) => s === Number(filters.season));
      return selected.length || incidental
        ? [
            {
              ...spot,
              availableSeasons: incidental
                ? filters.season === "all"
                  ? [0, 1, 2, 3]
                  : [+filters.season]
                : selected,
            },
          ]
        : [];
    }
    return spot.catches.includes(name) || incidental ? [spot] : [];
  });
}

const frequencyRank = (text) =>
  ({ "◎": 4, 〇: 3, "△": 2, "▲": 1 })[text?.trim()[0]] || 0;
function frequencyLabel(value) {
  return [
    t("Nicht verzeichnet", "Not listed"),
    t("Selten", "Rare"),
    t("Weniger häufig", "Less common"),
    t("Häufig", "Common"),
    t("Sehr häufig", "Very common"),
  ][frequencyRank(value)];
}

/** A normalized table share is a comparison model, never a measured catch probability. */
export function tableShare(name, version, profile) {
  if (profile === "all") return null;
  const selected = fishingProfiles[Number(profile)];
  if (!selected || !fishing.rates[version]?.[name]) return null;
  const index = selected[3] ?? Number(profile);
  const total = Object.values(fishing.rates[version]).reduce(
    (sum, weights) => sum + weights[index],
    0,
  );
  return total ? (fishing.rates[version][name][index] / total) * 100 : null;
}

export function fishingEntries(data, filters) {
  const items = new Map(
    data.records.filter((r) => r.type === "item").map((r) => [r.name, r]),
  );
  const query = normalizeSearch(filters.query).trim();
  const entries = fishing.catches
    .map((catchData) => {
      const item = items.get(catchData.name);
      const spots = occurrences(catchData.name, filters);
      const profile = fishingProfiles[Number(filters.profile)];
      const frequency =
        filters.profile === "all" ? null : catchData.frequency[profile?.[2]];
      return {
        ...catchData,
        item,
        spots,
        frequency,
        share: tableShare(catchData.name, filters.version, filters.profile),
      };
    })
    .filter(
      (entry) =>
        (filters.kind === "all" || entry.kind === filters.kind) &&
        entry.spots.length &&
        (filters.profile === "all" ||
          entry.kind === "item" ||
          entry.share > 0) &&
        (!query ||
          normalizeSearch(
            [
              entry.name,
              displayName(entry.item || entry, "de"),
              ...entry.spots.map(
                (s) =>
                  `${s.name} ${germanSpotLabel(s)} ${s.region} ${localizeText(s.region, "de")}`,
              ),
            ].join(" "),
          ).includes(query)),
    );
  return entries.sort((a, b) =>
    filters.sort === "frequency" && filters.profile !== "all"
      ? b.share - a.share || a.name.localeCompare(b.name, locale())
      : displayName(a.item || a).localeCompare(
          displayName(b.item || b),
          locale(),
        ),
  );
}

const spotTranslations = [
  "Selphia · Schlosstor",
  "Selphia · Drachensee",
  "Selphia · Wohnviertel",
  "Selphia · Melodiestraße",
  "Sommerquelle",
  "Keeno-See",
  "Selphia-Ebene West · Seerosenbereich",
  "Selphia-Ebene West · Seerosenbereich 2",
  "Yokmir-Wald · Wasserfall",
  "Yokmir-Wald · Seerosenbereich",
  "Wasserruinen · rechter Flügel",
  "Wasserruinen · linker Flügel / Chimäre",
  "Frühlingsquelle",
  "Sercerezo-See",
  "Sercerezo-Hügel · Seerosenbereich",
  "Sercerezo-Hügel · Seerosenbereich 2",
  "Sercerezo-Hügel · Sandteich",
  "Idra-Höhle · 1F",
  "Idra-Höhle · B1",
  "Idra-Höhle · B2",
  "Herbstquelle",
  "Herbstfluss",
  "Herbststraße · Seerosenbereich",
  "Herbststraße · Seerosenbereich 2",
  "Winterquelle",
  "Silbersee",
  "Silbersee · Seerosenbereich",
  "Silbersee · Seerosenbereich 2",
  "Maya-Straße",
  "Sechs-Gebiet",
];
function germanSpotLabel(spot) {
  return spotTranslations[Number(spot.id.slice(5))] || spot.name;
}
function spotLabel(spot) {
  return t(germanSpotLabel(spot), spot.name);
}
const seasonNames = () => [
  t("Frühling", "Spring"),
  t("Sommer", "Summer"),
  t("Herbst", "Autumn"),
  t("Winter", "Winter"),
];

export function fishingResults(data, filters) {
  const entries = fishingEntries(data, filters);
  return {
    count: entries.length,
    html: entries.length
      ? entries
          .map((entry) => {
            const name = displayName(entry.item || entry);
            const rate =
              entry.share === null
                ? t("Gewässerprofil wählen", "Choose a water profile")
                : entry.share === 0
                  ? t(
                      "Kein normales Tabellengewicht",
                      "No regular table weight",
                    )
                  : `${entry.share.toLocaleString(locale(), { maximumFractionDigits: 2, minimumFractionDigits: 2 })} % ${t("Tabellenanteil", "table share")}`;
            return `<article class="fishing-card">
      <div class="fishing-catch"><button class="fishing-item" data-open="${esc(entry.item?.id)}" aria-label="${esc(name)}"><img src="${esc(publicUrl(entry.item?.image))}" alt="${esc(name)}" loading="lazy"><span><strong>${esc(name)}</strong>${name !== entry.name ? `<small>${esc(entry.name)}</small>` : ""}</span></button><span class="fishing-kind">${entry.kind === "fish" ? t("Fisch", "Fish") : t("Weiterer Fang", "Other catch")} ${entry.size !== "-" ? `· ${esc(entry.size)} cm` : ""}</span></div>
      <div class="fishing-rate"><strong>${rate}</strong>${entry.frequency ? `<span>${t("Wiki-Häufigkeit", "Wiki frequency")}: ${frequencyLabel(entry.frequency)} ${entry.frequency.includes("↑") ? t("· bei schlechtem Wetter häufiger", "· more common in poor weather") : entry.frequency.includes("↓") ? t("· bei schlechtem Wetter seltener", "· less common in poor weather") : ""}</span>` : ""}</div>
      <details class="fishing-spots"><summary>${entry.spots.length} ${t("verzeichnete Angelstellen", "listed fishing spots")}</summary><ul>${entry.spots.map((spot) => `<li><strong>${esc(spotLabel(spot))}</strong>${spotLabel(spot) !== spot.name ? `<small>${esc(spot.name)}</small>` : ""}${spot.map ? ` · ${t("Kartenfeld", "Map cell")} ${esc(spot.map)}` : ""}<small>${spot.availableSeasons ? spot.availableSeasons.map((i) => seasonNames()[i]).join(" · ") : t("Ganzjährig · festes Gebietsprofil", "Year-round · fixed area profile")}</small></li>`).join("")}</ul></details>
    </article>`;
          })
          .join("")
      : `<p class="empty">${t("Keine Fänge für diese Auswahl. Ändere die Filter oder den Suchbegriff.", "No catches match. Change the filters or search term.")}</p>`,
  };
}

function select(key, label, options, filters) {
  return `<label for="fish-${key}">${label}<select id="fish-${key}" data-fishing-filter="${key}">${options.map(([value, name]) => `<option value="${esc(value)}" ${String(filters[key]) === String(value) ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
}

export function createFishingGuide(data, filters) {
  const result = fishingResults(data, filters);
  return `<div class="fishing-guide"><div class="guide-heading"><div><span class="eyebrow">Rune Factory 4</span><h1>${t("Angeln", "Fishing")}</h1><p>${t("32 Fische, 6 weitere Fänge und 30 Angelstellen. Suche deinen Fang und vergleiche die Gewässer.", "32 fish, 6 other catches and 30 fishing spots. Find your catch and compare waters.")}</p></div></div>
    <div class="fishing-controls"><label class="fishing-search" for="fish-query">${t("Fang oder Ort suchen", "Search catch or location")}<input type="search" id="fish-query" placeholder="${t("z. B. Taimen, seltene Dose, Yokmir …", "e.g. Taimen, Rare Can, Yokmir …")}" value="${esc(filters.query)}"></label>
    ${select("spot", t("Angelstelle (Wiki-Liste)", "Fishing spot (wiki list)"), [["all", t("Alle Angelstellen", "All fishing spots")], ...fishing.spots.map((s) => [s.id, spotLabel(s)])], filters)}
    ${select("season", t("Jahreszeit in Selphia", "Season in Selphia"), [["all", t("Alle Jahreszeiten", "All seasons")], ...seasonNames().map((s, i) => [i, s])], filters)}
    ${select(
      "kind",
      t("Fänge", "Catches"),
      [
        ["all", t("Alle Fänge", "All catches")],
        ["fish", t("Fische", "Fish")],
        ["item", t("Weitere Items", "Other items")],
      ],
      filters,
    )}
    ${select("profile", t("Häufigkeit im Gewässerprofil", "Frequency by water profile"), [["all", t("Alle Profile · keine Quote", "All profiles · no rate")], ...fishingProfiles.map((p, i) => [i, t(p[0], p[1])])], filters)}
    ${select(
      "version",
      t("Spieldaten-Version", "Game data version"),
      [
        ["ns", "RF4 Special · Nintendo Switch"],
        ["3ds", "RF4 · Nintendo 3DS"],
      ],
      filters,
    )}
    ${select(
      "sort",
      t("Sortierung", "Sort order"),
      [
        ["name", t("Name", "Name")],
        [
          "frequency",
          t("Tabellenanteil absteigend", "Table share: high to low"),
        ],
      ],
      filters,
    )}</div>
    <div class="fishing-explanation"><strong>${t("Wie wahrscheinlich ist der Fang?", "How likely is the catch?")}</strong><p>${t("Das Wiki nennt Häufigkeitsstufen, keine vollständigen Fangprozente. Wähle ein Gewässerprofil, um zusätzlich berechnete Tabellenanteile zu sehen: Gewicht des Fangs ÷ Summe aller Gewichte × 100. Diese Modellwerte sind keine garantierten Fangchancen. Angel, Aufladung, Angelfertigkeit und weitere Spielregeln können das Ergebnis beeinflussen. Bei Gewicht 0 sind zusätzliche Fangmechaniken nicht ausgeschlossen.", "The wiki provides frequency tiers rather than complete catch percentages. Select a water profile to see calculated table shares: catch weight ÷ total weight × 100. These model values are not guaranteed catch probabilities. Rod, charge, fishing skill and other game rules may affect results. A zero weight does not rule out additional catch mechanics.")}</p>
    <details><summary>${t("Fundorte, Profile und Quellen", "Locations, profiles and sources")}</summary><p>${t("Angelstellen zeigen die im Wiki einzeln verzeichneten Fänge; diese Beobachtungslisten sind keine vollständigen Beutetabellen und können vom allgemeinen Gewässerprofil abweichen. Die beiden Filter arbeiten unabhängig. Saisonfilter betreffen nur Selphia, Außenregionen behalten ihr festes Profil. Dosen und Stiefel sind laut Wiki zusätzliche Fänge an allen Angelstellen. Häufigkeitsstufen stammen aus der versionsunabhängigen Wiki-Tabelle; Zahlenwerte aus getrennten 3DS- und Switch-Tabellen. Idra 1F nutzt laut Datenauswertung das Frühlings-Regenprofil. Die genaue Abgrenzung von schlechtem Wetter ist nicht abschließend belegt. Die Zuordnung einiger Nicht-Fisch-Einträge ist laut Autor unsicher. Deutsche Ortsnamen sind Fanübersetzungen. Für PC, PlayStation und Xbox sind hier keine eigenen Fangtabellen belegt.", "Spots show catches individually reported by the wiki; these observations are not complete loot tables and may differ from general water profiles. The two filters work independently. Season filters affect Selphia only; outdoor regions retain their fixed profile. Cans and boots are additional catches at all spots according to the wiki. Frequency tiers come from the version-neutral wiki matrix; numerical weights use separate 3DS and Switch tables. According to the datamining analysis, Idra 1F uses spring rain rates. The precise scope of poor weather is not conclusively established. The author flags some non-fish item identifications as uncertain. German place names are fan translations. No separate PC, PlayStation or Xbox fishing tables are verified here.")}</p><p><a href="${fishingSources.wiki}" target="_blank" rel="noreferrer">Rune Factory Wiki · Fishing (RF4)</a> · <a href="${fishingSources.rates}" target="_blank" rel="noreferrer">Omnigamer · Fish Rates NS / 3DS</a> · <a href="${fishingSources.explanation}" target="_blank" rel="noreferrer">${t("Auswertung der Angelprofile", "Fishing profile analysis")}</a></p></details></div>
    <p id="fishing-count" role="status">${result.count} ${t("Fänge", "catches")}</p><div id="fishing-results" class="fishing-results">${result.html}</div></div>`;
}
