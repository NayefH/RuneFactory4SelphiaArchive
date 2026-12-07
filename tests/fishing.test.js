import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import fishing from "../src/fishing-data.json" with { type: "json" };
import {
  createFishingGuide,
  fishingEntries,
  fishingProfiles,
  newFishingFilters,
  readFishingFilters,
  tableShare,
} from "../src/fishing.js";
import { setLanguage } from "../src/i18n.js";
import {
  fishingMedia,
  locationMedia,
  fishShadow,
} from "../src/fishing-visuals.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url)),
);
test("All 32 fish and six other catches resolve to existing RF4 items and images", () => {
  const entries = fishingEntries(data, newFishingFilters());
  assert.equal(entries.length, 38);
  assert.equal(entries.filter((e) => e.kind === "fish").length, 32);
  assert.equal(fishing.spots.length, 30);
  assert.equal(new Set(entries.map((e) => e.name)).size, 38);
  for (const entry of entries) {
    assert.ok(entry.item, entry.name);
    assert.ok(
      existsSync(new URL(`../public/${entry.item.image}`, import.meta.url)),
      entry.name,
    );
    assert.equal(entry.frequency, null);
    assert.equal(entry.share, null);
    assert.ok(entry.spots.length, entry.name);
  }
});

test("Versioned model shares sum to 100 and differ between Switch and 3DS", () => {
  for (const version of ["ns", "3ds"]) {
    for (let profile = 0; profile < fishingProfiles.length; profile++) {
      const shares = fishing.catches.map((c) =>
        tableShare(c.name, version, String(profile)),
      );
      assert.ok(shares.every((s) => s >= 0 && s <= 100));
      assert.ok(Math.abs(shares.reduce((a, b) => a + b, 0) - 100) < 1e-10);
    }
  }
  assert.notEqual(
    tableShare("Rainbow Trout", "ns", "0"),
    tableShare("Rainbow Trout", "3ds", "0"),
  );
  assert.equal(
    tableShare("Round Stone", "ns", "11"),
    (90 / Object.values(fishing.rates.ns).reduce((s, w) => s + w[11], 0)) * 100,
  );
  assert.equal(
    tableShare("Masu Trout", "ns", "16"),
    tableShare("Masu Trout", "ns", "1"),
  );
  assert.equal(tableShare("Masu Trout", "ns", "all"), null);
});

test("Spot and seasonal filters preserve fixed field locations and incidental catches", () => {
  const filters = { ...newFishingFilters(), spot: "spot-16", season: "3" };
  assert.deepEqual(
    fishingEntries(data, filters)
      .filter((e) => e.kind === "fish")
      .map((e) => e.name)
      .sort(),
    ["Rockfish", "Sand Flounder"],
  );
  const stone = fishingEntries(data, {
    ...newFishingFilters(),
    query: "Round Stone",
  });
  assert.deepEqual(
    stone[0].spots.map((s) => s.id),
    ["spot-8"],
  );
  const town = fishingEntries(data, {
    ...newFishingFilters(),
    spot: "spot-0",
    season: "3",
  });
  assert.ok(town.some((e) => e.name === "Pond Smelt"));
  assert.ok(!town.some((e) => e.name === "Masu Trout"));
  assert.equal(
    town.find((e) => e.name === "Can").spots[0].availableSeasons[0],
    3,
  );
});

test("Bilingual search, frequency sorting, and shared filter validation work", () => {
  setLanguage("de");
  assert.equal(
    fishingEntries(data, { ...newFishingFilters(), query: "Sandteich" }).filter(
      (e) => e.kind === "fish",
    ).length,
    2,
  );
  assert.equal(
    fishingEntries(data, { ...newFishingFilters(), query: "Rare Can" }).length,
    1,
  );
  const sorted = fishingEntries(data, {
    ...newFishingFilters(),
    view: "rates",
    profile: "11",
    sort: "frequency",
  });
  assert.ok(
    sorted.every((entry) => entry.share !== null && entry.weight !== null),
  );
  assert.ok(sorted.every((e, i) => !i || sorted[i - 1].share >= e.share));
  const filters = readFishingFilters(
    new URLSearchParams(
      "fish-spot=spot-16&fish-profile=16&fish-version=3ds&fish-sort=frequency&fish-season=3&fish-query=%3Cscript%3E",
    ),
  );
  assert.equal(filters.profile, "16");
  assert.equal(filters.spot, "spot-16");
  assert.ok(createFishingGuide(data, filters).includes("&lt;script&gt;"));
  assert.ok(!createFishingGuide(data, filters).includes("<script>"));
  assert.deepEqual(
    readFishingFilters(
      new URLSearchParams(
        "fish-spot=invalid&fish-profile=999&fish-version=rf5",
      ),
    ),
    newFishingFilters(),
  );
  for (const language of ["de", "en"]) {
    setLanguage(language);
    assert.equal(
      fishingEntries(data, {
        ...newFishingFilters(),
        query: "Sandteich",
      }).filter((e) => e.kind === "fish").length,
      2,
    );
    assert.equal(
      fishingEntries(data, { ...newFishingFilters(), query: "Seltene Dose" })
        .length,
      1,
    );
    const html = createFishingGuide(data, newFishingFilters());
    assert.ok(!html.includes("undefined"));
    assert.ok(html.includes('id="fishing-count"'));
  }
  setLanguage("de");
});

test("Location and profile views cannot combine unrelated waters or seasons", () => {
  const rates = { ...newFishingFilters(), view: "rates", profile: "11" };
  const unfiltered = fishingEntries(data, rates);
  const withHiddenLocation = fishingEntries(data, {
    ...rates,
    spot: "spot-16",
    season: "3",
  });
  assert.deepEqual(
    withHiddenLocation.map((entry) => entry.name),
    unfiltered.map((entry) => entry.name),
  );
  assert.ok(withHiddenLocation.some((entry) => entry.name === "Round Stone"));
  assert.ok(!createFishingGuide(data, rates).includes('id="fish-spot"'));
  assert.ok(
    !createFishingGuide(data, newFishingFilters()).includes(
      'id="fish-profile"',
    ),
  );
  assert.equal(
    readFishingFilters(new URLSearchParams("fish-profile=16")).view,
    "rates",
  );
  assert.equal(
    readFishingFilters(
      new URLSearchParams("fish-view=locations&fish-profile=16"),
    ).profile,
    "all",
  );
  assert.equal(
    readFishingFilters(new URLSearchParams("fish-view=rates")).profile,
    "0",
  );
});

test("Contradictory seasonal reports and general bycatch are explicit, not guaranteed spawns", () => {
  const filters = {
    ...newFishingFilters(),
    spot: "spot-1",
    season: "1",
    query: "Cherry Salmon",
  };
  const cherry = fishingEntries(data, filters);
  assert.equal(cherry.length, 1);
  assert.equal(cherry[0].seasonConflict, true);
  assert.deepEqual(cherry[0].spots[0].disputedSeasons, [1]);
  assert.ok(createFishingGuide(data, filters).includes("fishing-conflict"));
  const bycatch = fishingEntries(data, {
    ...newFishingFilters(),
    query: "Rare Can",
  })[0];
  assert.equal(bycatch.generalBycatch, true);
  assert.ok(bycatch.spots.every((spot) => spot.generalBycatch));
  assert.equal(
    fishingEntries(data, { ...newFishingFilters(), query: "Round Stone" })[0]
      .shadow,
    "faint",
  );
});

test("Fishing photos and region maps are local, correctly scoped, and shadows are labelled schematic", () => {
  for (const media of Object.values(fishingMedia))
    assert.ok(
      existsSync(new URL(`../public/${media.file}`, import.meta.url)),
      media.file,
    );
  assert.deepEqual(locationMedia("spot-5"), ["keeno", "east"]);
  assert.deepEqual(locationMedia("spot-1"), ["dragon", "town"]);
  assert.deepEqual(locationMedia("spot-4"), ["east"]);
  for (const spot of fishing.spots)
    assert.ok(locationMedia(spot.id).every((id) => fishingMedia[id]));
  assert.ok(fishShadow("faint").includes("is-faint"));
  assert.equal(fishShadow("unknown"), "");
  const html = createFishingGuide(data, newFishingFilters());
  assert.ok(html.includes('data-fishing-photo="dragon"'));
  assert.ok(html.includes("fishing-shadow-guide"));
});
