import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCraftingContext,
  newCraftingPlan,
  simulateCrafting,
} from "../src/crafting-engine.js";
import {
  createMaterialSourceIndex,
  dropRatesFor,
  planRequirements,
  recipeRequirements,
} from "../src/material-sources.js";
import {
  planSupplyPanel,
  recipeSupplyPanel,
} from "../src/material-sources-view.js";
import { setLanguage } from "../src/i18n.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url)),
);
const context = createCraftingContext(data);
const item = (name) => context.byName.get(name);
const recipe = (name) => context.recipes.find((r) => r.name === name);

test("Rates match complete item names, preserve all slots and never sum or guess", () => {
  assert.deepEqual(
    dropRatesFor({ dropDetails: "Quality Fur (5%) , Fur (10%, 5%)" }, "Fur"),
    ["10%, 5%"],
  );
  assert.deepEqual(
    dropRatesFor({ dropDetails: "Fur (S) (14% / 1.5%)" }, "Fur (S)"),
    ["14% / 1.5%"],
  );
  assert.deepEqual(
    dropRatesFor(
      { dropDetails: "Ivory Tusk (14%), Ivory Tusk (5%), Cheap Waterpot (4%)" },
      "Ivory Tusk",
    ),
    ["14%", "5%"],
  );
  assert.deepEqual(dropRatesFor({ dropDetails: "Glue (0.1%)" }, "Glue"), [
    "0.1%",
  ]);
  assert.deepEqual(
    dropRatesFor(
      { dropDetails: "Double Steel , 10-Fold Steel - Read note." },
      "Double Steel",
    ),
    [],
  );
  assert.deepEqual(
    dropRatesFor({ dropDetails: "Thick Stick (0.4%)" }, "Stick"),
    [],
  );
});

test("Every recorded drop is indexed with its monster and location", () => {
  const index = createMaterialSourceIndex(data);
  const missingRates = [...index.monstersByDrop.values()]
    .flat()
    .filter((entry) => !entry.rates.length);
  assert.equal(missingRates.length, 2);
  assert.ok(
    missingRates.every((entry) => entry.monster.name === "Mineral Squeek"),
  );
  for (const monster of data.records.filter((r) => r.type === "monster")) {
    for (const name of monster.drops || []) {
      assert.ok(
        index.monstersByDrop.get(name).some((e) => e.monster.id === monster.id),
      );
    }
  }
  const orc = index.monstersByDrop
    .get("Cheap Cloth")
    .find((e) => e.monster.name === "Orc");
  assert.deepEqual(orc.rates, ["12%"]);
  assert.ok(orc.monster.location.includes("Yokmir Forest"));
  assert.deepEqual(
    index.monstersByDrop
      .get("Dungeon Seed")
      .find((e) => e.monster.name === "Magnuto").rates,
    ["100%"],
  );
  assert.deepEqual(
    index.monstersByDrop
      .get("Shining Seed")
      .find((e) => e.monster.name === "Weagle").rates,
    ["0.5%"],
  );
});

test("Recipe groups are alternatives and repeated requirements retain quantities", () => {
  const groups = recipeRequirements(context, recipe("Small Shield"));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].count, 1);
  assert.ok(groups[0].items.some((i) => i.name === "Iron"));
  const repeated = {
    ...recipe("Small Shield"),
    ingredientSlots: [
      { label: "Iron", options: ["Iron"] },
      { label: "Iron", options: ["Iron"] },
    ],
  };
  assert.equal(recipeRequirements(context, repeated)[0].count, 2);
  for (const r of context.recipes) {
    assert.equal(
      recipeRequirements(context, r).reduce((sum, g) => sum + g.count, 0),
      context.slotsFor(r).length,
      r.name,
    );
  }
});

test("Plan source list includes extras, upgrades, duplicates and distinct target levels", () => {
  const plan = newCraftingPlan(context, recipe("Broadsword").id);
  plan.materials[0] = { itemId: item("Iron").id, level: 1 };
  plan.materials[1] = { itemId: item("Iron").id, level: 1 };
  plan.upgrades[0] = { itemId: item("Iron").id, level: 1 };
  plan.upgrades[1] = { itemId: item("Iron").id, level: 10 };
  const result = simulateCrafting(context, plan);
  const entries = planRequirements(context, result);
  assert.equal(entries.length, 2);
  assert.equal(entries.find((e) => e.level === 1).count, 3);
  assert.deepEqual(
    [...entries.find((e) => e.level === 1).uses],
    ["required", "extra", "upgrade"],
  );
  assert.equal(entries.find((e) => e.level === 10).count, 1);
  assert.equal(
    entries.reduce((sum, e) => sum + e.count, 0),
    result.shoppingList.reduce((sum, e) => sum + e.count, 0),
  );
});

test("Both languages show inline locations and rates, with explicit missing-data and special-mechanic labels", () => {
  const plan = newCraftingPlan(context, recipe("Broadsword").id);
  plan.materials[1] = { itemId: item("Cheap Cloth").id, level: 1 };
  plan.upgrades[0] = { itemId: item("10-Fold Steel").id, level: 10 };
  for (const lang of ["de", "en"]) {
    setLanguage(lang);
    const html = planSupplyPanel(context, simulateCrafting(context, plan));
    assert.ok(html.includes('id="craft-supplies"'));
    assert.ok(html.includes("12%"));
    assert.ok(html.includes("Yokmir"));
    assert.ok(html.includes("Leon Karnak"));
    assert.ok(html.includes("Mineral Squeek"));
    assert.ok(
      html.includes(lang === "de" ? "Sondermechanik" : "Special mechanic"),
    );
    assert.ok(html.includes(lang === "de" ? "Unbekannt" : "Unknown"));
    assert.ok(!html.includes("undefined"));
    assert.ok(
      recipeSupplyPanel(context, recipe("Leather Boots")).includes(
        'class="supply-alternative"',
      ),
    );
  }
  setLanguage("de");
});
