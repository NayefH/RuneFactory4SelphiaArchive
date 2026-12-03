import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  shippingEntries,
  shippingBackup,
  parseShippingBackup,
  loadShippingProgress,
  saveShippingProgress,
  shippingStorageKey,
  selectShippingEntries,
} from "../src/shipping.js";
import { displayName } from "../src/data-localization.js";
import { setLanguage } from "../src/i18n.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url)),
);
const byId = new Map(data.records.map((item) => [item.id, item]));
const filters = { query: "", category: "", status: "all", sort: "wiki" };
const fakeStorage = () => {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) || null,
    setItem: (key, value) => values.set(key, value),
  };
};

test("All 1078 shippable entries have stable distinct IDs and local images", () => {
  assert.equal(shippingEntries.length, 1078);
  assert.equal(shippingEntries.filter((entry) => !entry.itemId).length, 1);
  assert.equal(new Set(shippingEntries.map((e) => e.id)).size, 1078);
  assert.equal(
    shippingEntries.filter((e) => e.name === "Grilled Shrimp").length,
    1,
  );
  assert.equal(
    shippingEntries.filter((e) => e.category === "food").length,
    189,
  );
  assert.equal(shippingEntries.filter((e) => e.name === "Mushroom").length, 6);
  assert.deepEqual(
    shippingEntries.filter((e) => e.name === "Mushroom").map((e) => e.variant),
    [1, 2, 3, 4, 5, 6],
  );
  assert.deepEqual(
    shippingEntries.filter((e) => e.name === "Gloves").map((e) => e.category),
    ["weapons", "accessories"],
  );
  assert.equal(
    shippingEntries.find(
      (e) => e.name === "Gloves" && e.category === "accessories",
    ).itemId,
    null,
  );
  for (const entry of shippingEntries) {
    assert.ok(
      existsSync(new URL(`../public/${entry.image}`, import.meta.url)),
      entry.name,
    );
    if (entry.itemId) {
      assert.equal(byId.get(entry.itemId)?.type, "item", entry.name);
      assert.notEqual(byId.get(entry.itemId).kind, "wardrobe");
    }
  }
});

test("Checked items survive save, export and reload, while variants stay independent", () => {
  const storage = fakeStorage();
  const mushrooms = shippingEntries.filter((e) => e.name === "Mushroom");
  const checked = new Set([shippingEntries[0].id, mushrooms[3].id]);
  assert.equal(saveShippingProgress(checked, storage), true);
  const loaded = loadShippingProgress(storage);
  assert.deepEqual(loaded.checked, checked);
  assert.equal(loaded.saved, true);
  assert.equal(loaded.checked.has(mushrooms[2].id), false);
  assert.deepEqual(
    parseShippingBackup(shippingBackup(checked)).checked,
    checked,
  );
  checked.delete(mushrooms[3].id);
  saveShippingProgress(checked, storage);
  assert.equal(loadShippingProgress(storage).checked.size, 1);
});

test("Invalid or unavailable storage does not crash or claim persistence", () => {
  assert.equal(loadShippingProgress(undefined).saved, false);
  assert.equal(saveShippingProgress(new Set(), undefined), false);
  const unavailable = {
    getItem() {
      throw Error("disabled");
    },
    setItem() {
      throw Error("quota");
    },
  };
  assert.equal(loadShippingProgress(unavailable).invalid, true);
  assert.equal(saveShippingProgress(new Set(), unavailable), false);
  const broken = fakeStorage();
  broken.setItem(shippingStorageKey, "{broken");
  assert.equal(loadShippingProgress(broken).invalid, true);
});

test("Backup validation rejects unrelated files and handles duplicate or retired IDs", () => {
  for (const text of [
    "{}",
    "[]",
    "null",
    "not json",
    JSON.stringify({
      format: "selphia-shipping",
      game: "RF5",
      version: 1,
      checked: [],
    }),
  ])
    assert.throws(() => parseShippingBackup(text));
  const backup = JSON.parse(shippingBackup(new Set([shippingEntries[0].id])));
  backup.checked.push(shippingEntries[0].id, "retired-id");
  const parsed = parseShippingBackup(JSON.stringify(backup));
  assert.equal(parsed.checked.size, 1);
  assert.equal(parsed.skipped, 1);
  backup.checked = ["not-an-entry"];
  assert.throws(() => parseShippingBackup(JSON.stringify(backup)));
  backup.checked = [{}];
  assert.throws(() => parseShippingBackup(JSON.stringify(backup)));
  assert.throws(() => parseShippingBackup("x".repeat(1024 * 1024 + 1)));
  assert.equal(parseShippingBackup(shippingBackup(new Set())).checked.size, 0);
});

test("Search and status/category filters preserve the complete progress denominator", () => {
  const checked = new Set([shippingEntries[0].id]);
  for (const language of ["de", "en"]) {
    setLanguage(language);
    const entries = shippingEntries.map((e) => ({
      ...e,
      localizedName: displayName(byId.get(e.itemId) || e.canonicalName),
      germanName: displayName(byId.get(e.itemId) || e.canonicalName, "de"),
    }));
    assert.equal(
      selectShippingEntries(entries, checked, { ...filters, status: "shipped" })
        .length,
      1,
    );
    assert.equal(
      selectShippingEntries(entries, checked, {
        ...filters,
        status: "remaining",
      }).length,
      1077,
    );
    assert.equal(
      selectShippingEntries(entries, checked, { ...filters, category: "fish" })
        .length,
      32,
    );
    assert.equal(
      selectShippingEntries(entries, checked, {
        ...filters,
        query: "Eisen",
      }).some((e) => e.canonicalName === "Iron"),
      true,
    );
    assert.equal(
      selectShippingEntries(entries, checked, {
        ...filters,
        query: "Psn. Rainbow Trout",
      }).length,
      1,
    );
  }
  setLanguage("de");
});
