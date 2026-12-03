const qualifiedDropNames = {
  "Dungeon Seed": "Dungeon Seed Lv.1",
  "Shining Seed": "Shining Seed / Twinkle Seed (RF4S)",
};

export function recordedDropName(monster, name) {
  const qualified = qualifiedDropNames[name];
  return qualified && monster.dropDetails?.includes(qualified)
    ? qualified
    : name;
}

/** Keep the wiki's per-entry rates intact: multiple values are not additive. */
export function dropRatesFor(monster, name) {
  const literal = recordedDropName(monster, name).replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );
  const pattern = new RegExp(
    `(?:^|,\\s*)${literal}\\s*\\((\\d+(?:\\.\\d+)?%?(?:\\s*[,/]\\s*\\d+(?:\\.\\d+)?%?)*%)\\)`,
    "g",
  );
  return [...(monster.dropDetails || "").matchAll(pattern)].map(
    (match) => match[1],
  );
}

export function createMaterialSourceIndex(data) {
  const monstersByDrop = new Map();
  for (const monster of data.records.filter(
    (record) => record.type === "monster",
  )) {
    for (const name of new Set(monster.drops || [])) {
      const entries = monstersByDrop.get(name) || [];
      entries.push({
        monster,
        rates: dropRatesFor(monster, name),
        recordedName: recordedDropName(monster, name),
      });
      monstersByDrop.set(name, entries);
    }
  }
  return { monstersByDrop };
}

/** Preserve every recipe slot. A group represents alternatives, not extra requirements. */
export function recipeRequirements(context, recipe) {
  const groups = new Map();
  for (const slot of context.slotsFor(recipe)) {
    const key = JSON.stringify(slot.options);
    const previous = groups.get(key);
    if (previous) previous.count++;
    else
      groups.set(key, {
        label: slot.label,
        count: 1,
        items: context.candidates(slot),
      });
  }
  return [...groups.values()];
}

/** Aggregate chosen ingredients, extras and upgrades, retaining their item levels. */
export function planRequirements(context, result) {
  const entries = new Map();
  const required = context.slotsFor(result.recipe).length;
  for (const [kind, slots] of [
    ["material", result.plan.materials],
    ["upgrade", result.plan.upgrades],
  ]) {
    slots.forEach((slot, index) => {
      const item = context.byId.get(slot.itemId);
      if (!item) return;
      const key = `${item.id}:${slot.level}`;
      let entry = entries.get(key);
      if (!entry) {
        entry = { item, count: 0, level: slot.level, uses: new Set() };
        entries.set(key, entry);
      }
      entry.count += result.plan.batch;
      entry.uses.add(
        kind === "upgrade"
          ? "upgrade"
          : index < required
            ? "required"
            : "extra",
      );
    });
  }
  return [...entries.values()];
}
