import { t, locale } from "./i18n.js";
import { displayName, localizeText } from "./data-localization.js";
import { escapeHtml as esc } from "./html.js";
import { publicUrl } from "./public-url.js";
import { recipeRequirements, planRequirements } from "./material-sources.js";
import { acquisitionPanel } from "./recipe-acquisition.js";

function itemButton(item, image = true) {
  const name = displayName(item);
  return `<button type="button" class="supply-item" data-open="${esc(item.id)}">${image && item.image ? `<img src="${esc(publicUrl(item.image))}" alt="" loading="lazy">` : ""}<span><strong>${esc(name)}</strong>${name !== item.name ? `<small>${esc(item.name)}</small>` : ""}</span></button>`;
}

function sourcesForItem(context, item) {
  const drops = context.sourceIndex.monstersByDrop.get(item.name) || [];
  return `<div class="supply-obtaining"><strong>${t("Fundort / Erhalt", "Location / obtaining")}</strong><p>${esc(item.location ? localizeText(item.location) : t("Kein genauer Fundort in den erfassten RF4-Quellen angegeben.", "No precise location given in the recorded RF4 sources."))}</p>${item.source ? `<a href="${esc(item.source)}" target="_blank" rel="noreferrer">${t("Itemquelle", "Item source")}</a>` : ""}</div>
    ${drops.length ? `<div class="supply-monsters" role="table" aria-label="${esc(t("Monster und Dropraten", "Monsters and drop rates"))}"><div class="supply-drop-row supply-drop-head" role="row"><span role="columnheader">${t("Monster", "Monster")}</span><span role="columnheader">${t("Monster-Fundort", "Monster location")}</span><span role="columnheader">${t("Dropchance laut Wiki", "Wiki drop chance")}</span></div>${drops.map(({ monster, rates, recordedName }) => `<div class="supply-drop-row" role="row"><div role="cell">${itemButton(monster)}</div><div role="cell" class="supply-monster-location"><span class="supply-mobile-label">${t("Monster-Fundort", "Monster location")}</span>${esc(monster.location ? localizeText(monster.location) : t("Nicht erfasst", "Not recorded"))}</div><div role="cell" class="supply-drop-rate"><span class="supply-mobile-label">${t("Dropchance laut Wiki", "Wiki drop chance")}</span><strong>${rates.length ? esc(rates.join(" ; ")) : t("Unbekannt", "Unknown")}</strong>${recordedName !== item.name ? `<small>${t("Wiki-Eintrag", "Wiki entry")}: ${esc(recordedName)}</small>` : ""}${!rates.length && monster.name === "Mineral Squeek" ? `<p>${t("Sondermechanik: Ein Item pro Treffer. Die Verteilung auf Double Steel und 10-Fold Steel ist hier nicht belegt.", "Special mechanic: one item per hit. The split between Double Steel and 10-Fold Steel is not documented here.")}</p>` : ""}<a href="${esc(monster.source)}" target="_blank" rel="noreferrer">${t("Monsterquelle", "Monster source")}</a></div></div>`).join("")}</div>` : `<p class="supply-no-drops">${t("Kein Monsterdrop für dieses Item im erfassten Bestiarium belegt. Beachte die Angaben zum Erhalt oben.", "No monster drop for this item documented in the recorded bestiary. See obtaining information above.")}</p>`}`;
}

const sourceNote = () =>
  `<p class="supply-note">${t("Die Quoten werden aus den RF4-Monsterartikeln übernommen. Mehrere Werte bleiben getrennt: Sie können verschiedene Dropeinträge oder Varianten betreffen und werden nicht addiert. Zusätzliche Glücks- und Ausrüstungseffekte sind nicht eingerechnet. Unbekannt bedeutet nicht 0 %. Materiallevel im Plan sind Zielwerte; ein Drop garantiert dieses Level nicht.", "Rates are taken from RF4 monster articles. Multiple values remain separate: they may represent different drop entries or variants and are not added together. Extra luck and equipment effects are not included. Unknown does not mean 0%. Material levels in a plan are targets; a drop does not guarantee that level.")}</p>`;

export function recipeSupplyPanel(context, recipe) {
  const requirements = recipeRequirements(context, recipe);
  return `<section class="supply-panel recipe-supplies"><h3>${t("Materialien & Fundorte", "Materials & locations")}</h3><p>${t("Jede Zeile ist eine Rezeptanforderung. Bei Gruppen und Alternativen brauchst du nur die angegebene Anzahl passender Materialien.", "Each entry is a recipe requirement. For groups and alternatives, you only need the stated number of matching materials.")}</p>${requirements.map(({ label, count, items }) => `<div class="supply-requirement"><h4>${count.toLocaleString(locale())} × ${esc(localizeText(label))}</h4>${items.length === 1 ? `<article class="supply-card">${itemButton(items[0])}${sourcesForItem(context, items[0])}</article>` : `<p>${t("Wähle passende Materialien aus diesen Optionen:", "Choose matching materials from these options:")}</p>${items.map((item) => `<details class="supply-alternative"><summary>${esc(displayName(item))}${displayName(item) !== item.name ? ` · ${esc(item.name)}` : ""}</summary>${sourcesForItem(context, item)}</details>`).join("") || `<p>${t("Keine passende Zutat erfasst.", "No matching ingredient recorded.")}</p>`}`}</div>`).join("")}${sourceNote()}</section>`;
}

export function planSupplyPanel(context, result) {
  const uses = {
    required: t("Pflichtzutat", "Required ingredient"),
    extra: t("Zusatz", "Extra"),
    upgrade: t("Aufwertung", "Upgrade"),
  };
  const requirements = planRequirements(context, result);
  return `<section id="craft-supplies" class="supply-panel" aria-labelledby="craft-supplies-title"><h2 id="craft-supplies-title">${t("Deine Materialien & Fundorte", "Your materials & locations")}</h2><p>${t("Alles für den aktuellen Plan auf einer Seite: Pflichtzutaten, gewählte Zusätze und Aufwertungen. Gleiche Items mit gleichem Ziellevel werden zusammengezählt.", "Everything for the current plan on one page: required ingredients, selected extras and upgrades. Identical items at the same target level are counted together.")}</p><div class="supply-cards">${requirements.map(({ item, count, level, uses: roles }) => `<article class="supply-card">${itemButton(item)}<p class="supply-quantity"><strong>${count.toLocaleString(locale())} ×</strong> · ${t("Ziel-Itemlevel", "Target item level")} ${level} · ${[...roles].map((role) => uses[role]).join(" / ")}</p>${sourcesForItem(context, item)}</article>`).join("")}</div>${result.warnings.includes("missing-materials") ? `<p class="supply-missing">${t("Noch nicht alle Pflichtzutaten sind gewählt. Vervollständige zuerst die Materialplätze oben.", "Some required ingredients are not selected yet. Complete the ingredient slots above.")}</p>` : ""}${sourceNote()}</section>`;
}

/** Expanded on demand by the special tutorials, including recipes for crafted materials. */
export function tutorialMaterialSources(context, names) {
  const extraLocations = {
    "Glitta Augite": [
      t("Beim Fällen von Shining Trees.", "From chopping Shining Trees."),
      "Glitta_Augite",
    ],
    "Light Ore": [
      t(
        "Laut Itemartikel an Erzen bei hohem Mining-Level; keine feste Fundquote angegeben.",
        "According to the item article, from ores at high mining skill; no fixed rate is specified.",
      ),
      "Light_Ore",
    ],
    "Object X": [
      t(
        "Fehlgeschlagene Medizinmischung am Chemie-Set.",
        "Failed medicine mixing at the chemistry set.",
      ),
      "Object_X",
    ],
    "Scrap Metal+": [
      t(
        "Seltener Ausgang fehlgeschlagenen Schmiedens oder Craftings.",
        "A rare result of failed forging or crafting.",
      ),
      "Scrap_Metal%2B",
    ],
    "Rare Can": [
      t(
        "Beim Angeln. Angelstellen und versionierte Gewässerprofile stehen im Bereich Angeln.",
        "From fishing. Fishing spots and versioned water profiles are listed in the Fishing section.",
      ),
      "Fishing_(RF4)",
    ],
  };
  return [...new Set(names)]
    .map((name) => {
      const item = context.byName.get(name);
      if (!item) return "";
      const recipes = context.recipes.filter((recipe) => recipe.name === name);
      const extra = extraLocations[name];
      return `<article class="supply-card special-source-card">${itemButton(item)}${extra ? `<p><a href="https://therunefactory.fandom.com/wiki/${extra[1]}#Rune_Factory_4" target="_blank" rel="noreferrer">${t("RF4-Quelle", "RF4 source")}</a></p>` : ""}${sourcesForItem(context, { ...item, location: item.location || extra?.[0] })}${recipes.map((recipe) => `<details class="supply-alternative"><summary>${t("Herstellen", "Craft")}: ${esc(localizeText(recipe.station))} · ${t("Rezeptlevel", "Recipe level")} ${recipe.level}</summary>${acquisitionPanel(recipe.acquisition || [], esc)}${recipeSupplyPanel(context, recipe)}</details>`).join("")}</article>`;
    })
    .join("");
}
