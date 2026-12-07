import { t, locale } from "./i18n.js";
import { displayName } from "./data-localization.js";
import { escapeHtml as esc } from "./html.js";
import { publicUrl } from "./public-url.js";
import { fishShadow, fishingVisualGuide } from "./fishing-visuals.js";
import {
  fishingEntries,
  fishingProfiles,
  fishingSources,
  fishingSpots,
  frequencyLabel,
  spotLabel,
  seasonNames,
} from "./fishing-data-access.js";
export {
  fishingEntries,
  fishingProfiles,
  fishingSources,
  newFishingFilters,
  readFishingFilters,
  tableShare,
} from "./fishing-data-access.js";

function locationRow(spot) {
  const season = spot.availableSeasons
    ? spot.availableSeasons.map((index) => seasonNames()[index]).join(" · ")
    : t("Ganzjährig · festes Gebietsprofil", "Year-round · fixed area profile");
  const coordinates = !spot.map
    ? ""
    : `${/^\d+$/.test(spot.map) ? t("Raum", "Room") : t("Kartenfeld", "Map cell")} ${spot.map}`;
  return `<li><strong>${esc(spotLabel(spot))}</strong>${spotLabel(spot) !== spot.name ? `<small>${esc(spot.name)}</small>` : ""}<small>${esc([season, coordinates].filter(Boolean).join(" · "))}</small>${spot.disputedSeasons?.length ? `<span class="fishing-conflict">${t("Widersprüchliche Wiki-Saisonangabe", "Conflicting wiki season entry")}: ${spot.disputedSeasons.map((index) => seasonNames()[index]).join(", ")}</span>` : ""}</li>`;
}

function locationDetails(entry) {
  if (entry.generalBycatch)
    return `<p class="fishing-bycatch">${t("Allgemeiner Beifang laut Wiki. Der Hinweis gilt für alle Angelstellen; eine einzelne Fundortbestätigung oder feste Quote ist damit nicht belegt.", "General bycatch according to the wiki. Its note applies to all spots; this does not verify each individual location or a fixed probability.")}</p>`;
  const first = entry.spots.slice(0, 2);
  const remaining = entry.spots.slice(2);
  return `<div class="fishing-locations"><span class="fishing-location-count">${entry.spots.length} ${t("Fundorte laut Wiki", "wiki-listed locations")}</span><ul class="fishing-location-list">${first.map(locationRow).join("")}</ul>${remaining.length ? `<details class="fishing-spots"><summary>${remaining.length} ${t("weitere Fundorte", "more locations")}</summary><ul class="fishing-location-list">${remaining.map(locationRow).join("")}</ul></details>` : ""}</div>`;
}

function rateDetails(entry) {
  const trend = entry.frequency?.includes("↑")
    ? t(
        "Bei schlechtem Wetter laut Wiki häufiger.",
        "More common in poor weather according to the wiki.",
      )
    : entry.frequency?.includes("↓")
      ? t(
          "Bei schlechtem Wetter laut Wiki seltener.",
          "Less common in poor weather according to the wiki.",
        )
      : "";
  return `<div class="fishing-rate"><span>${t("Wiki-Grundhäufigkeit · Version nicht angegeben", "Wiki baseline frequency · version unspecified")}</span><strong>${entry.frequency ? frequencyLabel(entry.frequency) : t("Nicht angegeben", "Not specified")}</strong>${trend ? `<small>${trend}</small>` : ""}${entry.profileConflict ? `<p class="fishing-conflict">${t("Wiki-Matrix und Spieldaten widersprechen sich zur Verfügbarkeit. Die Quellen werden hier getrennt gezeigt.", "The wiki matrix and game data disagree on availability. Both sources are shown separately.")}</p>` : ""}<details class="fishing-model"><summary>${t("Spieldaten vergleichen", "Compare game data")} · ${t("Gewicht", "Weight")} ${entry.weight?.toLocaleString(locale()) ?? "—"}</summary><p>${t("Gewicht", "Weight")}: <strong>${entry.weight?.toLocaleString(locale()) ?? "—"}</strong></p><p>${t("Berechneter Tabellenanteil", "Calculated table share")}: ${entry.share === null ? "—" : entry.share.toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " %"}</p><p>${t("Gewicht ÷ Summe der Spalte × 100. Dies ist ein Vergleichsmodell, keine belegte Fangwahrscheinlichkeit. Gewicht 0 schließt besondere Fangmechaniken nicht aus.", "Weight ÷ column total × 100. This is a comparison model, not a verified catch probability. Zero weight does not rule out special catch mechanics.")}</p>${entry.kind === "item" ? `<p>${t("Die Zuordnung einiger Nicht-Fisch-Einträge ist laut Datenauswertung unsicher.", "The datamining analysis flags some non-fish identifications as uncertain.")}</p>` : ""}</details></div>`;
}

export function fishingResults(data, filters) {
  const entries = fishingEntries(data, filters);
  const rateView = filters.view === "rates";
  return {
    count: entries.length,
    html: entries.length
      ? entries
          .map((entry) => {
            const name = displayName(entry.item || entry);
            const shadow =
              entry.shadow === "faint"
                ? t("Blasser Schatten", "Faint shadow")
                : entry.shadow === "normal"
                  ? t("Normaler Schatten", "Normal shadow")
                  : "";
            return `<article class="fishing-card"><button type="button" class="fishing-item" data-open="${esc(entry.item?.id)}" aria-label="${esc(name)}"><img src="${esc(publicUrl(entry.item?.image))}" alt="" loading="lazy" decoding="async"><span><strong>${esc(name)}</strong>${name !== entry.name ? `<small>${esc(entry.name)}</small>` : ""}</span></button><div class="fishing-facts"><span>${entry.kind === "fish" ? t("Fisch", "Fish") : t("Weiterer Fang", "Other catch")}</span>${entry.size !== "-" ? `<span>${esc(entry.size)} cm</span>` : ""}${shadow ? `<span class="fishing-shadow-label">${fishShadow(entry.shadow)}${shadow}</span>` : ""}</div>${rateView ? rateDetails(entry) : locationDetails(entry)}</article>`;
          })
          .join("")
      : `<div class="empty"><p>${t("Keine Fänge für diese Auswahl.", "No catches match your selection.")}</p><button type="button" data-fishing-reset>${t("Filter zurücksetzen", "Reset filters")}</button></div>`,
  };
}

function select(key, label, options, filters, disabled = false) {
  return `<label for="fish-${key}">${label}<select id="fish-${key}" data-fishing-filter="${key}" ${disabled ? "disabled" : ""}>${options.map(([value, name]) => `<option value="${esc(value)}" ${String(filters[key]) === String(value) ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
}

function sourcesPanel() {
  return `<details class="fishing-explanation"><summary>${t("Datenprüfung, Fangchancen & Quellen", "Data review, catch chances & sources")}</summary><p>${t("Die Wiki-Ortslisten sind Beobachtungslisten und teilweise unvollständig. Widersprüche zwischen Selphias Saisonlisten und der allgemeinen Wiki-Matrix werden an den betroffenen Fundorten markiert. Nicht gelistet bedeutet deshalb nicht sicher unmöglich. Can, Boot und Rare Can stammen aus einem allgemeinen Beifang-Hinweis, nicht aus 30 einzelnen Ortsnachweisen.", "The wiki spot lists are observations and are partly incomplete. Conflicts between Selphia's seasonal lists and the general wiki matrix are flagged at affected locations. Not listed therefore does not prove impossible. Can, Boot and Rare Can come from a general bycatch note, not 30 individual location records.")}</p><p>${t("Die Häufigkeitsmatrix gibt keine Spielversion an. Die getrennten Spieldaten für 3DS und Switch unterscheiden sich unter anderem bei Lamp Squid, Blowfish und Rainbow Trout. Ihr Normalisierungsmodell ersetzt keine Messung der tatsächlichen Fangchance. Angel, Aufladung und Angelfertigkeit sind darin nicht rekonstruiert. Für andere RF4-Special-Plattformen sind hier keine eigenen Tabellen belegt.", "The frequency matrix does not specify a game version. Separate 3DS and Switch data differ for Lamp Squid, Blowfish and Rainbow Trout, among others. Normalizing them does not measure actual catch probability. Rod, charge and fishing skill are not reconstructed. No separate tables for other RF4 Special platforms are verified here.")}</p><p>${t("Idra 1F teilt laut Datenauswertung das Frühlings-Schlechtwetterprofil. Welche Wetterlagen genau dazugehören, bleibt ungesichert. Blasse Schatten sind ein Wiki-Hinweis; Wetter und Licht können ihre Erkennbarkeit beeinflussen. Deutsche Ortsnamen sind Fanübersetzungen.", "According to the datamining analysis, Idra 1F shares the spring poor-weather profile. Its precise weather coverage remains uncertain. Faint shadows are a wiki observation; weather and lighting affect visibility. German place names are fan translations.")}</p><p><a href="${fishingSources.wiki}" target="_blank" rel="noreferrer">Rune Factory Wiki · Fishing (RF4)</a> · <a href="${fishingSources.rates}" target="_blank" rel="noreferrer">Omnigamer · Fish Rates NS / 3DS</a> · <a href="${fishingSources.explanation}" target="_blank" rel="noreferrer">${t("Einordnung der Profile", "Profile interpretation")}</a></p><p>${t("Datenabgleich: 7. Dezember 2026 · Wiki-Revision 103489 und beide Spieldatentabellen unverändert gegenüber dem letzten Import.", "Reviewed December 7, 2026 · Wiki revision 103489 and both game-data tables unchanged since the previous import.")}</p></details>`;
}

export function createFishingGuide(data, filters) {
  const rates = filters.view === "rates";
  const result = fishingResults(data, filters);
  const fieldSpot =
    filters.spot !== "all" &&
    !fishingSpots.find((spot) => spot.id === filters.spot)?.seasons;
  const profile = fishingProfiles[Number(filters.profile)];
  return `<div class="fishing-guide"><div class="guide-heading"><span class="eyebrow">Rune Factory 4</span><h1>${t("Fische & Angelstellen", "Fish & fishing spots")}</h1><p>${t("Finde deinen Fang und die passenden Angelstellen. Vergleiche bei Bedarf die Häufigkeiten der Quellen.", "Find your catch and its fishing spots. Compare source frequency data when needed.")}</p><div class="fishing-totals"><span>32 ${t("Fischarten", "fish species")}</span><span>6 ${t("weitere Fänge", "other catches")}</span><span>30 ${t("Angelstellen", "fishing spots")}</span></div></div><div class="fishing-mode" role="group" aria-label="${t("Ansicht", "View")}"><button type="button" id="fish-view-locations" data-fishing-view="locations" aria-pressed="${!rates}">${t("Fundorte finden", "Find locations")}</button><button type="button" id="fish-view-rates" data-fishing-view="rates" aria-pressed="${rates}">${t("Häufigkeiten vergleichen", "Compare frequencies")}</button></div><div class="fishing-controls"><label class="fishing-search" for="fish-query">${rates ? t("Fang suchen", "Search catch") : t("Fang oder Ort suchen", "Search catch or location")}<input type="search" id="fish-query" placeholder="${rates ? t("z. B. Taimen oder Seltene Dose …", "e.g. Taimen or Rare Can …") : t("z. B. Taimen oder Yokmir …", "e.g. Taimen or Yokmir …")}" value="${esc(filters.query)}"></label>${
    rates
      ? select(
          "profile",
          t("Gewässerprofil", "Water profile"),
          fishingProfiles.map((p, index) => [index, t(p[0], p[1])]),
          filters,
        )
      : select(
          "spot",
          t("Angelstelle", "Fishing spot"),
          [
            ["all", t("Alle Angelstellen", "All fishing spots")],
            ...fishingSpots.map((spot) => [spot.id, spotLabel(spot)]),
          ],
          filters,
        )
  }${
    rates
      ? select(
          "version",
          t("Spieldaten-Version", "Game-data version"),
          [
            ["ns", "RF4 Special · Nintendo Switch"],
            ["3ds", "RF4 · Nintendo 3DS"],
          ],
          filters,
        )
      : select(
          "season",
          t("Jahreszeit · nur Selphia", "Season · Selphia only"),
          [
            ["all", t("Alle Jahreszeiten", "All seasons")],
            ...seasonNames().map((name, index) => [index, name]),
          ],
          filters,
          fieldSpot,
        )
  }${select(
    "kind",
    t("Fänge", "Catches"),
    [
      ["all", t("Alle Fänge", "All catches")],
      ["fish", t("Nur Fische", "Fish only")],
      ["item", t("Weitere Items", "Other items")],
    ],
    filters,
  )}${select("sort", t("Sortierung", "Sort order"), [["name", t("Name", "Name")], rates ? ["frequency", t("Tabellengewicht absteigend", "Table weight: high to low")] : ["locations", t("Meiste Fundorte zuerst", "Most locations first")]], filters)}</div><p class="fishing-context" id="fishing-context">${
    rates
      ? `${esc(profile ? t(profile[0], profile[1]) : "")} · ${filters.version === "ns" ? "Nintendo Switch" : "Nintendo 3DS"}. ${t("Wiki-Häufigkeit und Spieldaten sind getrennte Quellen. Tabellenanteile sind keine belegten Fangprozente.", "Wiki frequency and game data are separate sources. Table shares are not verified catch percentages.")}`
      : t(
          "Jahreszeiten filtern nur Selphia. Feld- und Dungeon-Gewässer bleiben ganzjährig. Die Liste zeigt Wiki-Fundorte; widersprüchliche Saisonangaben sind markiert.",
          "Seasons filter Selphia only. Field and dungeon waters remain available year-round. The list shows wiki locations; conflicting seasonal entries are flagged.",
        )
  }</p>${fishingVisualGuide(filters)}<div class="fishing-result-heading"><p id="fishing-count" role="status">${result.count} ${t("Fänge", "catches")}</p><button type="button" data-fishing-reset>${t("Filter zurücksetzen", "Reset filters")}</button></div><div id="fishing-results" class="fishing-results">${result.html}</div>${sourcesPanel()}</div>`;
}
