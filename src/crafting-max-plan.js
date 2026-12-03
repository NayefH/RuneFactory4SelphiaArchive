import {
  newCraftingPlan,
  craftStats,
  materialRarity,
} from "./crafting-engine.js";

const steels = new Set(["Double Steel", "10-Fold Steel", "Object X"]);
export function rankedUpgradeMaterials(context, target) {
  if (!craftStats.includes(target)) return [];
  return context.items
    .filter(
      (item) =>
        !steels.has(item.name) &&
        Number.isFinite(item.attributes?.upgrade?.[target]) &&
        item.attributes.upgrade[target] > 0 &&
        !item.dataConflicts?.some((conflict) => conflict.field === "upgrade"),
    )
    .sort(
      (a, b) =>
        b.attributes.upgrade[target] - a.attributes.upgrade[target] ||
        (materialRarity(b) ?? -1) - (materialRarity(a) ?? -1) ||
        a.name.localeCompare(b.name),
    );
}

/** Maximize one recorded upgrade stat, excluding rarity/inheritance/special effects.
 * Nine slots imply at most seven ordinary uses with both steels. A material below
 * the top nine cannot beat an unused higher-valued material. Enumerate the two
 * steel anchors, then take the best remaining diminishing marginal gains.
 */
export function recommendedUpgradeSequence(context, target) {
  const pool = rankedUpgradeMaterials(context, target).slice(0, 9);
  const tenfold = context.byName.get("10-Fold Steel");
  const double = context.byName.get("Double Steel");
  if (!pool.length || !tenfold || !double) return { steps: [], total: 0 };
  let best = { steps: [], total: -Infinity };
  for (const first of pool)
    for (const second of pool) {
      const uses = new Map();
      const steps = [];
      const ordinary = (item) => {
        const count = uses.get(item.id) || 0;
        const factor = 1 / 2 ** count;
        steps.push({
          item,
          factor,
          delta: Math.trunc(item.attributes.upgrade[target] * factor),
          rule: count ? "repeated" : "normal",
        });
        uses.set(item.id, count + 1);
      };
      ordinary(first);
      steps.push({
        item: tenfold,
        factor: 8,
        delta: first.attributes.upgrade[target] * 8,
        rule: "steel",
      });
      ordinary(second);
      steps.push({
        item: double,
        factor: 2,
        delta: second.attributes.upgrade[target] * 2,
        rule: "steel",
      });
      for (let index = 0; index < 5; index++) {
        let candidate = pool[0],
          largest = -Infinity;
        for (const item of pool) {
          const gain = Math.trunc(
            item.attributes.upgrade[target] / 2 ** (uses.get(item.id) || 0),
          );
          if (gain > largest) {
            candidate = item;
            largest = gain;
          }
        }
        ordinary(candidate);
      }
      const total = steps.reduce((sum, step) => sum + step.delta, 0);
      if (total > best.total) best = { steps, total };
    }
  return best;
}

export function createMaxGuidePlan(context, kind) {
  const target = kind === "armor" ? "DEF" : "ATK";
  const name = kind === "armor" ? "Small Shield" : "Broadsword";
  const recipe = context.recipes.find((entry) => entry.name === name);
  const material = rankedUpgradeMaterials(context, target)[0];
  const sequence = recommendedUpgradeSequence(context, target);
  if (!recipe || !material || sequence.steps.length !== 9) return null;
  const plan = newCraftingPlan(context, recipe.id);
  const count = context.slotsFor(recipe).length;
  plan.skill = 99;
  // The Crafting wiki explicitly demonstrates DEF rarity for Small Shield.
  plan.rarityMode = kind === "armor" ? "DEF" : "unknown";
  plan.materials.forEach((slot, index) => {
    slot.level = 10;
    if (index < count) {
      const candidates = context.candidates(context.slotsFor(recipe)[index]);
      candidates.sort(
        (a, b) => (materialRarity(b) ?? -1) - (materialRarity(a) ?? -1),
      );
      slot.itemId = candidates[0]?.id || slot.itemId;
    }
    if (index >= count) {
      slot.itemId = material.id;
      slot.inherit = index < count + 3;
    }
  });
  plan.upgrades = sequence.steps.map(({ item }) => ({
    itemId: item.id,
    level: 10,
  }));
  return plan;
}
