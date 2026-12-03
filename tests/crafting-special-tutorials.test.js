import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createCraftingContext,
  simulateCrafting,
} from "../src/crafting-engine.js";
import {
  specialTutorialPlans,
  createSpecialTutorialPlan,
  createSpecialCraftingTutorials,
  specialTutorialSources,
} from "../src/crafting-special-tutorials.js";
import { setLanguage } from "../src/i18n.js";

const data = JSON.parse(
  readFileSync(new URL("../public/data.json", import.meta.url)),
);
const context = createCraftingContext(data);
const names = (slots) =>
  slots
    .filter((slot) => slot.itemId)
    .map((slot) => context.byId.get(slot.itemId).name);

test("All eight tutorials use real recipes and valid material plans without lost ingredients", () => {
  assert.equal(specialTutorialPlans.length, 8);
  for (const tutorial of specialTutorialPlans) {
    const plan = createSpecialTutorialPlan(context, tutorial.id);
    const result = simulateCrafting(context, plan);
    assert.equal(result.recipe.name, tutorial.base);
    assert.ok(!result.warnings.includes("missing-materials"));
    assert.ok(plan.materials.filter((slot) => slot.itemId).length <= 6);
    assert.deepEqual(names(result.plan.upgrades), tutorial.upgrades);
    assert.deepEqual(
      names(result.plan.materials).slice(
        context.slotsFor(result.recipe).length,
      ),
      tutorial.extras,
    );
    assert.ok(result.shoppingList.length > 0);
    assert.equal(
      result.shoppingList.reduce((sum, e) => sum + e.count, 0),
      names(result.plan.materials).length + tutorial.upgrades.length,
    );
  }
  assert.equal(createSpecialTutorialPlan(context, "not-a-tutorial"), null);
  assert.equal(specialTutorialSources(context, "not-a-tutorial"), "");
});

test("Accessories inherit three abilities during creation, with no later accessory upgrades", () => {
  for (const id of ["travel", "battle"]) {
    const plan = createSpecialTutorialPlan(context, id);
    assert.equal(names(plan.materials).length, 5);
    assert.equal(plan.materials.filter((slot) => slot.inherit).length, 3);
    assert.equal(names(plan.upgrades).length, 0);
  }
  const loot = createSpecialTutorialPlan(context, "loot");
  assert.ok(!names(loot.materials).includes("Happy Ring"));
  assert.deepEqual(names(loot.upgrades), ["Rare Can", "4-Leaf Clover"]);
});

test("Object X reverses the apple while unmodelled weapon and staff effects remain explicit", () => {
  const apple = simulateCrafting(
    context,
    createSpecialTutorialPlan(context, "apple"),
  );
  assert.equal(apple.upgrades.STR, 100);
  assert.equal(apple.upgrades.VIT, 150);
  assert.equal(apple.upgrades.INT, 100);
  const light = simulateCrafting(
    context,
    createSpecialTutorialPlan(context, "light"),
  );
  assert.ok(light.warnings.includes("weapon-override"));
  assert.ok(
    light.totals.ATK < context.byName.get("Legion").attributes.base.ATK,
  );
  assert.ok(
    simulateCrafting(
      context,
      createSpecialTutorialPlan(context, "staff"),
    ).warnings.includes("staff-charges"),
  );
  assert.ok(
    simulateCrafting(
      context,
      createSpecialTutorialPlan(context, "squeek"),
    ).warnings.includes("one-damage"),
  );
  const reach = simulateCrafting(
    context,
    createSpecialTutorialPlan(context, "reach"),
  );
  assert.ok(!reach.warnings.includes("steel-inactive"));
});

test("Bilingual tutorials link actual items and load source/recipe panels on demand", () => {
  for (const language of ["de", "en"]) {
    setLanguage(language);
    const html = createSpecialCraftingTutorials(context);
    assert.equal((html.match(/data-special-plan=/g) || []).length, 8);
    assert.equal((html.match(/data-special-sources=/g) || []).length, 8);
    assert.ok(html.includes('id="craft-specials"'));
    assert.ok(html.includes("Staff_Charges_(RF4)"));
    assert.ok(!html.includes("undefined"));
    const travel = specialTutorialSources(context, "travel");
    assert.ok(travel.includes("80"));
    assert.ok(travel.includes("recipe-supplies"));
    const squeek = specialTutorialSources(context, "squeek");
    assert.ok(squeek.includes("Leon Karnak"));
    assert.ok(squeek.includes("Scrap_Metal%2B"));
    const apple = specialTutorialSources(context, "apple");
    assert.ok(apple.includes("Typhoon"));
    assert.ok(apple.includes("Object_X"));
  }
  setLanguage("de");
});
