import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCraftingContext,
  craftStats,
  newCraftingPlan,
  simulateCrafting,
} from "../src/crafting-engine.js";
import { rarityTiers, maxGuideSources } from "../src/crafting-rules.js";
import {
  createMaxGuidePlan,
  rankedUpgradeMaterials,
  recommendedUpgradeSequence,
} from "../src/crafting-max-plan.js";
import { createMaxStatsGuide } from "../src/crafting-max-guide.js";
import { setLanguage } from "../src/i18n.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url)),
);
const context = createCraftingContext(data);
const types = [
  ["weapon", "Kurzschwerter", "Schmiede"],
  ["staff", "Stäbe", "Schmiede"],
  ["armor", "Schilde", "Fertigungstisch"],
];
const fixture = createCraftingContext({
  materialGroups: { Minerals: "Erze" },
  records: [
    ...types.map(([name, category]) => ({
      id: name,
      name,
      category,
      type: "item",
      rarity: 0,
      attributes: { base: { ATK: 5, "M.ATK": 5, DEF: 5, "M.DEF": 5 } },
    })),
    ...Array.from({ length: 16 }, (_, rarity) => ({
      id: `ore-${rarity}`,
      name: `Ore ${rarity}`,
      type: "item",
      category: "Minerals",
      rarity,
      attributes: { upgrade: { DEF: 1 } },
    })),
  ],
  recipes: types.map(([name, category, station]) => ({
    id: `${name}-recipe`,
    name,
    category,
    station,
    level: 1,
    ingredients: ["Minerals"],
    ingredientSlots: [{ label: "Minerals", options: ["Minerals"] }],
  })),
});

function rarityPlan(kind, rarity, mode = "unknown") {
  const plan = newCraftingPlan(fixture, `${kind}-recipe`);
  plan.skill = 50;
  plan.rarityMode = mode;
  for (const slot of [...plan.materials, ...plan.upgrades]) {
    const contribution = Math.min(15, rarity);
    rarity -= contribution;
    slot.itemId = `ore-${contribution}`;
    slot.level = 10;
    slot.inherit = false;
  }
  assert.equal(rarity, 0, "Fixture total must fit the fifteen material slots");
  return plan;
}

test("forging rarity thresholds use 50 and 70 with the documented ATK bonuses", () => {
  const expectations = [
    [49, 25, 10],
    [50, 50, 40],
    [69, 50, 40],
    [70, 70, 80],
  ];
  for (const [total, tier, value] of expectations) {
    const result = simulateCrafting(fixture, rarityPlan("weapon", total));
    assert.equal(result.totalRarity, total);
    assert.equal(result.rarityTier, tier);
    assert.equal(result.rarityBonus.ATK, value);
  }
});

test("200 and 225 rarity reach the same top bonus for weapons and staves", () => {
  for (const rarity of [200, 225]) {
    const weapon = simulateCrafting(fixture, rarityPlan("weapon", rarity));
    const staff = simulateCrafting(fixture, rarityPlan("staff", rarity));
    assert.equal(weapon.rarityTier, 200);
    assert.equal(weapon.rarityBonus.ATK, 2000);
    assert.equal(staff.rarityTier, 200);
    assert.equal(staff.rarityBonus["M.ATK"], 1800);
    assert.equal(staff.rarityBonus.ATK, 0);
  }
});

test("all eight documented staff rarity tiers contribute M.ATK", () => {
  for (const [rarity, , , bonus] of rarityTiers) {
    const result = simulateCrafting(fixture, rarityPlan("staff", rarity));
    assert.equal(result.rarityBonus["M.ATK"], bonus, `rarity ${rarity}`);
    assert.ok(!result.warnings.includes("staff-rarity"));
  }
});

test("unknown armor rarity is partial, while explicit DEF and top M.DEF are calculated", () => {
  const unknown = simulateCrafting(fixture, rarityPlan("armor", 200));
  assert.equal(unknown.rarityBonus.DEF, 0);
  assert.equal(unknown.rarityBonus["M.DEF"], 0);
  assert.ok(unknown.warnings.includes("armor-rarity"));
  const physical = simulateCrafting(fixture, rarityPlan("armor", 200, "DEF"));
  assert.equal(physical.rarityBonus.DEF, 800);
  assert.equal(physical.rarityBonus["M.DEF"], 0);
  const magical = simulateCrafting(fixture, rarityPlan("armor", 200, "M.DEF"));
  assert.equal(magical.rarityBonus["M.DEF"], 780);
  assert.equal(magical.rarityBonus.DEF, 0);
  const undocumented = simulateCrafting(
    fixture,
    rarityPlan("armor", 175, "M.DEF"),
  );
  assert.equal(undocumented.rarityBonus["M.DEF"], 0);
  assert.ok(undocumented.warnings.includes("armor-rarity"));
});

test("maximum level bonuses require material levels totaling 150 and skill 50", () => {
  const weaponPlan = rarityPlan("weapon", 200);
  const weapon = simulateCrafting(fixture, weaponPlan);
  assert.equal(weapon.totalLevel, 150);
  assert.equal(weapon.levelBonus.ATK, 700);
  assert.equal(weapon.levelBonus["M.ATK"], 650);
  const armor = simulateCrafting(fixture, rarityPlan("armor", 200, "DEF"));
  assert.equal(armor.levelBonus.DEF, 350);
  assert.equal(armor.levelBonus["M.DEF"], 350);
  weaponPlan.skill = 49;
  const locked = simulateCrafting(fixture, weaponPlan);
  assert.equal(locked.levelTier, 0);
  assert.equal(locked.rarityTier, 0);
});

test("recommendations for all seven targets match the simulator's nine upgrades", () => {
  const recipe = context.recipes.find((entry) => entry.name === "Broadsword");
  for (const target of craftStats) {
    const recommendation = recommendedUpgradeSequence(context, target);
    assert.equal(recommendation.steps.length, 9, target);
    assert.equal(
      recommendation.steps.filter(({ item }) => item.name === "10-Fold Steel")
        .length,
      1,
    );
    assert.equal(
      recommendation.steps.filter(({ item }) => item.name === "Double Steel")
        .length,
      1,
    );
    const plan = newCraftingPlan(context, recipe.id);
    plan.upgrades = recommendation.steps.map(({ item }) => ({
      itemId: item.id,
      level: 10,
    }));
    const result = simulateCrafting(context, plan);
    assert.equal(result.upgrades[target], recommendation.total, target);
    assert.ok(!result.warnings.includes("steel-inactive"), target);
    assert.deepEqual(
      result.steps.map((step) => step.delta[target]),
      recommendation.steps.map((step) => step.delta),
      target,
    );
    assert.equal(result.equipmentLevel, 10);
  }
});

test("material recommendations omit upgrade-value conflicts but retain unrelated price discrepancies", () => {
  const prototype = {
    type: "item",
    category: "Minerals",
    attributes: { upgrade: { ATK: 100 } },
  };
  const ranked = rankedUpgradeMaterials(
    {
      items: [
        {
          ...prototype,
          id: "uncertain",
          name: "Uncertain",
          dataConflicts: [{ field: "upgrade" }],
        },
        {
          ...prototype,
          id: "priced",
          name: "Price conflict",
          dataConflicts: [{ field: "sell" }],
        },
        { ...prototype, id: "known", name: "Known" },
      ],
    },
    "ATK",
  );
  assert.deepEqual(ranked.map((item) => item.id).sort(), ["known", "priced"]);
  assert.deepEqual(rankedUpgradeMaterials(context, "not-a-stat"), []);
});

test("practice builds fill fifteen level-10 slots and preserve explicit Small Shield rarity scope", () => {
  for (const kind of ["weapon", "armor"]) {
    const plan = createMaxGuidePlan(context, kind);
    assert.ok(plan);
    const result = simulateCrafting(context, plan);
    assert.equal(result.totalLevel, 150);
    assert.equal(result.steps.length, 9);
    assert.equal(result.equipmentLevel, 10);
    assert.ok(!result.warnings.includes("missing-materials"));
    assert.ok(!result.warnings.includes("steel-inactive"));
    assert.equal(
      result.plan.materials.filter((slot) => slot.inherit).length,
      3,
    );
    assert.equal(
      result.recipe.name,
      kind === "armor" ? "Small Shield" : "Broadsword",
    );
    if (kind === "armor") assert.equal(result.plan.rarityMode, "DEF");
  }
});

test("the bilingual guide exposes separate crafting/forging steps, sources and target controls", () => {
  try {
    for (const language of ["de", "en"]) {
      setLanguage(language);
      const html = createMaxStatsGuide(context, "M.DEF");
      for (const source of Object.values(maxGuideSources))
        assert.ok(html.includes(source));
      assert.ok(html.includes('id="max-crafting"'));
      assert.ok(html.includes('id="max-forging"'));
      assert.ok(html.includes('id="max-upgrades"'));
      assert.ok(html.includes('id="max-target"'));
      assert.ok(html.includes('value="M.DEF" selected'));
      assert.ok(
        html.includes(
          language === "de"
            ? "kein bewiesenes globales Spielmaximum"
            : "not a proven global game maximum",
        ),
      );
      for (const name of [
        "Four Dragons' Vest",
        "Crown",
        "Fairy Boots",
        "Prism Shield",
        "Splash Star",
        "Sorcerer's Wand",
      ]) {
        const recipe = context.recipes.find((entry) => entry.name === name);
        assert.ok(recipe, name);
        assert.ok(html.includes(`data-craft-recipe="${recipe.id}"`), name);
      }
    }
  } finally {
    setLanguage("de");
  }
});
