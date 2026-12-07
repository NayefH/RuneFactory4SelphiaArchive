import fishing from "./fishing-data.json" with { type: "json" };
import { t, locale } from "./i18n.js";
import { displayName, localizeText } from "./data-localization.js";
import { normalizeSearch } from "./catalog.js";

export const fishingSpots = fishing.spots;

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
    view: "locations",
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
  for (const key of [
    "view",
    "spot",
    "season",
    "profile",
    "version",
    "kind",
    "sort",
  ]) {
    const value = params.get(`fish-${key}`);
    const allowed = {
      view: ["locations", "rates"],
      spot: ["all", ...fishing.spots.map((s) => s.id)],
      season: ["all", "0", "1", "2", "3"],
      profile: ["all", ...fishingProfiles.map((_, i) => String(i))],
      version: ["ns", "3ds"],
      kind: ["all", "fish", "item"],
      sort: ["name", "frequency", "locations"],
    };
    if (allowed[key].includes(value)) filters[key] = value;
  }
  if (!params.has("fish-view") && filters.profile !== "all")
    filters.view = "rates";
  if (filters.view === "rates" && filters.profile === "all")
    filters.profile = "0";
  if (filters.view === "locations") filters.profile = "all";
  if (filters.view === "locations" && filters.sort === "frequency")
    filters.sort = "name";
  if (filters.view === "rates" && filters.sort === "locations")
    filters.sort = "name";
  return filters;
}

function occurrences(catchData, filters) {
  const { name } = catchData;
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
              generalBycatch: incidental,
              disputedSeasons:
                catchData.kind === "fish"
                  ? selected.filter(
                      (season) =>
                        frequencyRank(catchData.frequency[season]) === 0,
                    )
                  : [],
            },
          ]
        : [];
    }
    return spot.catches.includes(name) || incidental
      ? [{ ...spot, generalBycatch: incidental, disputedSeasons: [] }]
      : [];
  });
}

const frequencyRank = (text) =>
  ({ "◎": 4, 〇: 3, "△": 2, "▲": 1 })[text?.trim()[0]] || 0;
export function frequencyLabel(value) {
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
  const rateView = filters.view === "rates";
  const items = new Map(
    data.records.filter((r) => r.type === "item").map((r) => [r.name, r]),
  );
  const query = normalizeSearch(filters.query).trim();
  const entries = fishing.catches
    .map((catchData) => {
      const item = items.get(catchData.name);
      const spots = occurrences(
        catchData,
        rateView ? { ...filters, spot: "all", season: "all" } : filters,
      );
      const profile = fishingProfiles[Number(filters.profile)];
      const frequency = rateView
        ? catchData.frequency[profile?.[2]] || null
        : null;
      const share = rateView
        ? tableShare(catchData.name, filters.version, filters.profile)
        : null;
      const column = profile?.[3] ?? Number(filters.profile);
      const weight = rateView
        ? (fishing.rates[filters.version]?.[catchData.name]?.[column] ?? null)
        : null;
      return {
        ...catchData,
        item,
        spots,
        frequency,
        share,
        weight,
        generalBycatch: ["Can", "Boot", "Rare Can"].includes(catchData.name),
        seasonConflict: spots.some((spot) => spot.disputedSeasons?.length),
        profileConflict:
          rateView &&
          catchData.kind === "fish" &&
          weight > 0 !== frequencyRank(frequency) > 0,
      };
    })
    .filter(
      (entry) =>
        (filters.kind === "all" || entry.kind === filters.kind) &&
        entry.spots.length &&
        (!rateView ||
          entry.kind === "item" ||
          entry.weight > 0 ||
          frequencyRank(entry.frequency) > 0) &&
        (!query ||
          normalizeSearch(
            [
              entry.name,
              displayName(entry.item || entry, "de"),
              ...(rateView ? [] : entry.spots).map(
                (s) =>
                  `${s.name} ${germanSpotLabel(s)} ${s.region} ${localizeText(s.region, "de")}`,
              ),
            ].join(" "),
          ).includes(query)),
    );
  return entries.sort((a, b) =>
    filters.sort === "frequency" && rateView
      ? b.share - a.share || a.name.localeCompare(b.name, locale())
      : filters.sort === "locations" && !rateView
        ? b.spots.length - a.spots.length ||
          a.name.localeCompare(b.name, locale())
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
export function spotLabel(spot) {
  return t(germanSpotLabel(spot), spot.name);
}
export const seasonNames = () => [
  t("Frühling", "Spring"),
  t("Sommer", "Summer"),
  t("Herbst", "Autumn"),
  t("Winter", "Winter"),
];
