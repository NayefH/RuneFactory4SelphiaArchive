import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCatalog } from "../src/catalog.js";
import { createCraftingContext } from "../src/crafting-engine.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url), "utf8"),
);
const items = data.records.filter((record) => record.type === "item");
const itemByName = new Map(items.map((item) => [item.name, item]));
const placeholders = new Set([
  "#",
  "#G",
  "UPSTATS",
  "STATS",
  "JPNAME",
  "JP NAME",
  "N/A",
  "WIP",
]);

test("the reviewed item index is fully resolved and distinguishes wardrobe entries", () => {
  const report = data.audit.itemList;
  assert.equal(report.referenceRows, report.matchedRows);
  assert.deepEqual(report.missing, []);
  assert.deepEqual(report.ambiguous, []);
  assert.equal(
    data.audit.inventoryItems,
    items.filter((item) => item.kind !== "wardrobe").length,
  );
  assert.equal(
    data.audit.outfits,
    items.filter((item) => item.kind === "wardrobe").length,
  );
  assert.equal(
    data.audit.items,
    data.audit.inventoryItems + data.audit.outfits,
  );
});

test("template placeholders are absent and numeric coverage counts populated values", () => {
  for (const item of items) {
    for (const value of [
      item.difficulty,
      item.rarity,
      item.jp,
      item.effects,
      ...Object.values(item.attributeText || {}),
    ]) {
      assert.ok(
        !placeholders.has(String(value).trim().toUpperCase()),
        `${item.name}: ${value}`,
      );
    }
    for (const values of Object.values(item.attributes || {})) {
      assert.ok(
        Object.values(values).every(Number.isFinite),
        `${item.name} has nonnumeric attributes`,
      );
    }
  }
  const withValues = items.filter((item) =>
    Object.values(item.attributes || {}).some(
      (values) => Object.keys(values).length > 0,
    ),
  );
  assert.equal(data.audit.itemsWithAttributes, withValues.length);
});

test("the Emerald item and monster keep separate identities and locations", () => {
  const item = itemByName.get("Emerald");
  const monster = data.records.find(
    (record) => record.type === "monster" && record.name === "Emerald",
  );
  assert.ok(item && monster);
  assert.notEqual(item.id, monster.id);
  assert.equal(item.category, "Jewels");
  assert.notEqual(item.location, monster.location);
  assert.ok(!/^Rune Prana(?: -)? Floor 7$/i.test(item.location || ""));
});

test("reviewed wiki spelling variants find their canonical item through search", () => {
  const catalog = createCatalog(data);
  const aliases = {
    "Heaven's Asunder": "Heaven Asunder",
    Lolipop: "Lollipop",
    "Fist of Dark": "Fists of Dark",
    "Fist of Light": "Fists of Light",
    "Animals Puppets": "Animal Puppets",
    Moondrop: "Moondrop Flower",
  };
  const filters = {
    tab: "item",
    query: "",
    category: "",
    station: "",
    maxRecipeLevel: 99,
    sort: "name",
  };
  for (const [alias, name] of Object.entries(aliases)) {
    const item = itemByName.get(name);
    assert.ok(item, name);
    assert.ok(item.aliases.includes(alias), alias);
    assert.ok(
      catalog
        .select({ ...filters, query: alias }, new Set())
        .some((result) => result.id === item.id),
      alias,
    );
  }
});

test("unsigned resistance percentages and signed penalties survive item imports", () => {
  const boots = itemByName.get("Heavy Boots").attributes.base;
  assert.equal(boots["CRT RES%"], 10);
  assert.equal(boots["KNOCK RES%"], 25);
  assert.equal(boots["FTG RES%"], -30);
  const ring = itemByName.get("Fire Ring").attributes.base;
  assert.equal(ring["FIRE RES%"], 100);
  assert.equal(ring["WATER RES%"], -50);
});

test("status attacks and elemental labels do not invent general attack bonuses", () => {
  const spore = itemByName.get("Holy Spore").attributes.upgrade;
  assert.equal(spore["PSN ATK%"], 33);
  assert.equal(spore["SEAL ATK%"], 33);
  assert.equal(spore["M.ATK"], 10);
  assert.ok(!Object.hasOwn(spore, "ATK%"));
  const fur = itemByName.get("Fur (L)").attributes.upgrade;
  assert.equal(fur["SLP ATK%"], 3);
  assert.ok(!Object.hasOwn(fur, "ATK%"));
  const staff = itemByName.get("Algernon").attributes.base;
  assert.equal(staff["M.ATK"], 10800);
  assert.ok(
    !Object.keys(staff).some((key) => /^EARTH(?:\s+ATK)?%?$/.test(key)),
  );
});

test("historical recipe IDs still resolve in favorites and saved crafting plans", () => {
  const catalog = createCatalog(data);
  const context = createCraftingContext(data);
  assert.ok(Object.keys(data.idAliases).length > 0);
  for (const [historicalId, currentId] of Object.entries(data.idAliases)) {
    assert.equal(catalog.byId.get(historicalId)?.id, currentId, historicalId);
    assert.equal(
      context.recipesById.get(historicalId)?.id,
      currentId,
      historicalId,
    );
    assert.notEqual(historicalId, currentId);
  }
});

test("all recipe ingredient options refer to inventory items or explicit material groups", () => {
  const known = new Set(
    items.filter((item) => item.kind !== "wardrobe").map((item) => item.name),
  );
  const groups = new Set(Object.keys(data.materialGroups));
  for (const recipe of data.recipes) {
    const slots =
      recipe.ingredientSlots ||
      recipe.ingredients.map((name) => ({ options: [name] }));
    for (const slot of slots) {
      for (const name of slot.options) {
        assert.ok(
          known.has(name) || groups.has(name),
          `${recipe.name}: unresolved ingredient ${name}`,
        );
      }
    }
  }
});

test("outfits are wardrobe unlocks and never crafting ingredients", () => {
  const context = createCraftingContext(data);
  const outfits = items.filter((item) => item.kind === "wardrobe");
  assert.ok(outfits.length > 0);
  for (const outfit of outfits) {
    assert.equal(outfit.category, "Outfits");
    assert.ok(
      !Object.values(outfit.attributes || {}).some(
        (values) => Object.keys(values).length,
      ),
    );
    assert.ok(!context.byId.has(outfit.id));
    assert.ok(!context.byName.has(outfit.name));
    assert.deepEqual(context.candidates({ options: [outfit.name] }), []);
    assert.ok(!data.recipes.some((recipe) => recipe.name === outfit.name));
  }
});
