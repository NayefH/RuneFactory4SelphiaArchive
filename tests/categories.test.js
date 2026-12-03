import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCatalog } from "../src/catalog.js";
import {
  categoryGroup,
  categoryGroups,
  categoriesFor,
  canonicalCategory,
} from "../src/categories.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url)),
);
const catalog = createCatalog(data);
const filters = { tab: "item", query: "", sort: "name", maxRecipeLevel: 99 };

test("category groups account for every item and recipe exactly once", () => {
  for (const tab of ["item", "recipe"]) {
    const records = catalog.list(tab, new Set());
    const groups = categoryGroups(records);
    assert.equal(
      groups.reduce((sum, group) => sum + group.count, 0),
      records.length,
    );
    for (const group of groups) {
      const selected = catalog.select(
        { ...filters, tab, group: group.id },
        new Set(),
      );
      assert.equal(selected.length, group.count);
      assert.equal(
        categoriesFor(records, group.id).reduce(
          (sum, category) => sum + category.count,
          0,
        ),
        group.count,
      );
    }
  }
});

test("normalized weapon categories include Plant Sword and exclude farm tools", () => {
  const weapons = catalog.select({ ...filters, group: "weapons" }, new Set());
  assert.ok(
    weapons.some(
      (record) =>
        record.name === "Plant Sword" && record.category === "Kurzschwerter",
    ),
  );
  assert.ok(
    weapons.every((record) => categoryGroup(record.category) === "weapons"),
  );
  assert.ok(!weapons.some((record) => record.category.includes("Werkzeug")));
  const swords = catalog.select(
    { ...filters, group: "weapons", category: "Kurzschwerter" },
    new Set(),
  );
  assert.equal(
    swords.length,
    data.records.filter(
      (record) => canonicalCategory(record.category) === "Kurzschwerter",
    ).length,
  );
});

test("English category aliases remain compatible independently of normalized live records", () => {
  assert.equal(canonicalCategory("Short Sword"), "Kurzschwerter");
  assert.equal(categoryGroup("Short Sword"), "weapons");
  const fixture = createCatalog({
    records: [
      {
        id: "english",
        name: "English sword",
        type: "item",
        category: "Short Sword",
      },
      {
        id: "german",
        name: "German sword",
        type: "item",
        category: "Kurzschwerter",
      },
      {
        id: "tool",
        name: "Farm axe",
        type: "item",
        category: "Äxte (Werkzeug)",
      },
    ],
    recipes: [],
    materialGroups: {},
  });
  const selected = fixture.select(
    { ...filters, group: "weapons", category: "Kurzschwerter" },
    new Set(),
  );
  assert.deepEqual(selected.map((record) => record.id).sort(), [
    "english",
    "german",
  ]);
});

test("accessory filter includes all accessories without other equipment", () => {
  for (const tab of ["item", "recipe"]) {
    const selected = catalog.select(
      { ...filters, tab, group: "equipment", category: "Accessoires" },
      new Set(),
    );
    assert.ok(selected.length > 0);
    assert.ok(
      selected.every((record) =>
        ["Accessoires", "Accessories"].includes(record.category),
      ),
    );
  }
});

test("recipe category combines with station, level and bilingual search", () => {
  const result = catalog.select(
    {
      ...filters,
      tab: "recipe",
      group: "weapons",
      category: "Kurzschwerter",
      station: "Schmiede",
      maxRecipeLevel: 20,
      query: "Wasserschwert",
    },
    new Set(),
  );
  assert.ok(result.length > 0);
  assert.ok(
    result.every(
      (record) => record.level <= 20 && record.station === "Schmiede",
    ),
  );
  assert.equal(
    catalog.select(
      { ...filters, tab: "recipe", group: "weapons", category: "Kochen" },
      new Set(),
    ).length,
    0,
  );
});
