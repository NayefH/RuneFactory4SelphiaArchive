import { t, locale } from "./i18n.js";
import { displayName } from "./data-localization.js";
import { escapeHtml as esc } from "./html.js";
import { publicUrl } from "./public-url.js";
import { attributeLabel } from "./attributes.js";
import { craftStats, materialRarity } from "./crafting-engine.js";
import { maxGuideSources } from "./crafting-rules.js";
import {
  rankedUpgradeMaterials,
  recommendedUpgradeSequence,
} from "./crafting-max-plan.js";

const number = (value) => value.toLocaleString(locale());
const link = (key, label) =>
  `<a href="${maxGuideSources[key]}" target="_blank" rel="noreferrer">${label} ↗</a>`;
const steps = (rows) =>
  `<ol class="craft-max-steps">${rows.map(([title, body]) => `<li><strong>${title}</strong><p>${body}</p></li>`).join("")}</ol>`;
function recipeLinks(context, names) {
  return names
    .map((name) => {
      const recipe = context.recipes.find((entry) => entry.name === name);
      return recipe
        ? `<button type="button" class="guide-link" data-craft-recipe="${recipe.id}">${esc(name)} · ${t("Rezept", "Recipe")} ${recipe.level} ↗</button>`
        : "";
    })
    .filter(Boolean)
    .join(" · ");
}

export function createMaxStatsGuide(context, selected = "ATK", plan) {
  const target = craftStats.includes(selected) ? selected : "ATK";
  const materials = rankedUpgradeMaterials(context, target);
  const sequence = recommendedUpgradeSequence(context, target);
  const canApply =
    !plan || context.isEquipment(context.recipesById.get(plan.recipeId));
  const card = (item) =>
    `<button type="button" class="craft-max-material" data-open="${item.id}"><span class="craft-max-material-image">${item.image ? `<img src="${esc(publicUrl(item.image))}" alt="" loading="lazy">` : "◇"}</span><span><strong>${esc(displayName(item))}</strong>${displayName(item) !== item.name ? `<small>${esc(item.name)}</small>` : ""}<small>${esc(target)} +${number(item.attributes.upgrade[target])}</small><small>${t("Seltenheit", "Rarity")}: ${materialRarity(item) ?? t("unbekannt", "unknown")}</small></span></button>`;
  return `<section class="craft-max-guide" id="craft-max-guide" aria-labelledby="craft-max-title">
    <header class="craft-max-heading"><span class="craft-kicker">${t("ENDSPIEL-GUIDE · CRAFTING & FORGING", "ENDGAME GUIDE · CRAFTING & FORGING")}</span><h2 id="craft-max-title">${t("Maximale Werte gezielt planen", "Plan for maximum stats")}</h2><p>${t("Maximiere zuerst die belegten Boni und wähle dann dein Ziel: ATK, M.ATK, DEF oder einen anderen Statuswert. Das höchste Ergebnis hängt von Basisitem, Vererbung und Spezialeffekten ab.", "First maximize the documented bonuses, then choose a target: ATK, M.ATK, DEF or another stat. The highest result depends on the base item, inheritance and special effects.")}</p></header>
    <nav class="craft-max-nav" aria-label="${t("Maximalwerte-Guide", "Maximum-stats guide")}"><a href="#max-crafting">${t("Ausrüstung · Crafting", "Equipment · Crafting")}</a><a href="#max-forging">${t("Waffen · Forging", "Weapons · Forging")}</a><a href="#max-upgrades">${t("Materialien & Aufwertungen", "Materials & upgrades")}</a></nav>
    <div class="craft-max-summary"><div><strong>150 / 150</strong><span>${t("Materiallevel: 6 + 9 Plätze, alle Stufe 10", "Material levels: 6 + 9 slots, all level 10")}</span></div><div><strong>200 / 225</strong><span>${t("Seltenheit: höchste Bonusstufe ab 200", "Rarity: highest bonus tier starts at 200")}</span></div><div><strong>9</strong><span>${t("Aufwertungen: Ausrüstungslevel 1 → 10", "Upgrades: equipment level 1 → 10")}</span></div></div>
    <p class="craft-max-note">${t("Vorbereitung: passende Lizenz und Werkbank, Rezeptzutaten und genügend RP. Die zusätzlichen Level-/Seltenheitsboni setzen laut ergänzender RF4-Mechanikquelle Fertigkeitslevel 50 voraus. Rezeptlevel, Materiallevel und Seltenheit sind verschiedene Werte.", "Prepare the license, workstation, recipe ingredients and enough RP. The supplementary RF4 mechanics source places the level/rarity bonuses at skill 50. Recipe level, material level and rarity are separate values.")} ${link("skill", "Kirbye2006 · RF4")}</p>
    <article class="craft-max-section" id="max-crafting"><h3>${t("Crafting: Rüstung, Schild, Kopfbedeckung, Schuhe & Accessoire", "Crafting: armor, shield, headgear, shoes & accessory")}</h3>
      ${steps([
        [
          t("Basis und Fähigkeiten wählen", "Choose a base and abilities"),
          t(
            "Starte mit passenden Grundwerten. Bei Schuhen und Accessoires zählen auch die Fähigkeiten; eine reine DEF-Rangliste reicht nicht.",
            "Start with suitable base stats. Shoes and accessories also have abilities; a DEF ranking alone is insufficient.",
          ),
        ],
        [
          t("Herstellung vorbereiten", "Prepare creation"),
          t(
            "Fülle bis zu sechs gültige Zutatenplätze mit Materialien auf Stufe 10. Plane bis zu drei vererbte Materialien. Bei zu vielen Kandidaten bzw. vier oder mehr Pflichtzutaten ist die Vererbung teilweise zufällig: von Barrett prüfen lassen.",
            "Fill up to six valid ingredient slots with level-10 materials. Plan up to three inherited materials. Too many candidates, or four or more required ingredients, involve random inheritance: check with Barrett.",
          ),
        ],
        [
          t(
            "Boni und neun Upgrades verbinden",
            "Combine bonuses and nine upgrades",
          ),
          t(
            "150 Materiallevel geben normalerweise DEF +350 und M.DEF +350. Ab Seltenheit 200 sind DEF +800 oder bei bestimmten Typen stattdessen M.DEF +780 belegt. Prüfe das Bonusziel am konkreten Item; die Wiki-Liste ordnet die Ausnahmen nicht vollständig zu.",
            "150 material levels normally add DEF +350 and M.DEF +350. Rarity 200 grants DEF +800, or M.DEF +780 instead for certain types. Check the destination on the actual item; the wiki does not fully identify the exceptions.",
          ),
        ],
      ])}
      <p>${t("Basisbeispiele zum Nachschlagen; fünf Pflichtzutaten begrenzen freie Zusätze:", "Base examples to inspect; five required ingredients leave limited extra slots:")}</p><p>${recipeLinks(context, ["Four Dragons' Vest", "Crown", "Fairy Boots", "Prism Shield"])}</p>
      <p class="craft-max-sources">${link("crafting", "Crafting (RF4)")} · ${link("upgrading", "Upgrading Items (RF4)")}</p>
    </article>
    <article class="craft-max-section" id="max-forging"><h3>${t("Forging: physische Waffen & Magiestäbe", "Forging: physical weapons & magic staves")}</h3>
      ${steps([
        [
          t("ATK oder M.ATK als Ziel festlegen", "Choose ATK or M.ATK"),
          t(
            "Wähle ein Rezept mit hohen passenden Grundwerten. Für einen anderen Waffentyp kann Light Ore eine Grundwertübertragung ermöglichen; dabei werden auch Waffentyp und Schildwirkung relevant.",
            "Choose a recipe with high relevant base stats. Light Ore can enable base-stat transfer across weapon types; weapon class and shield effectiveness also matter.",
          ),
        ],
        [
          t("Herstellungsboni ausschöpfen", "Reach the creation bonuses"),
          t(
            "Sechs Stufe-10-Zutaten plus neun Stufe-10-Upgrades ergeben 150: ATK +700 und M.ATK +650. Die höchste Seltenheitsstufe beginnt bei 200: ATK +2000 für Waffen bzw. M.ATK +1800 für Stäbe.",
            "Six level-10 ingredients plus nine level-10 upgrades total 150: ATK +700 and M.ATK +650. The top rarity tier starts at 200: ATK +2000 for weapons, or M.ATK +1800 for staves.",
          ),
        ],
        [
          t("Vor dem Aufwerten kontrollieren", "Check before upgrading"),
          t(
            "Vererbung, Element und benötigte RP prüfen. Das fertige Herstellungsitem bleibt Level 1; danach stehen neun Upgrades zur Verfügung. Hohe Rezeptlevel allein erhöhen keinen Materialbonus.",
            "Check inheritance, element and required RP. Creation leaves the item at level 1, with nine upgrades available. A high recipe level alone does not increase material bonuses.",
          ),
        ],
      ])}
      <p>${recipeLinks(context, ["Splash Star", "Sorcerer's Wand"])}</p><p class="craft-max-sources">${link("forging", "Forging (RF4)")} · ${link("upgrading", "Upgrading Items (RF4)")}</p>
    </article>
    <article class="craft-max-section" id="max-upgrades"><h3>${t("Deine neun Aufwertungen nach Zielwert", "Your nine upgrades by target stat")}</h3>
      <p>${t("Normale Wiederholungen wirken mit 100 %, 50 %, 25 % usw. 10-Fold Steel ergänzt einmalig 8×, Double Steel 2× des vollen vorherigen Materialeffekts. Beide brauchen direkt davor ein normales Material; nicht unmittelbar miteinander verketten.", "Ordinary repeats contribute 100%, 50%, 25%, etc. 10-Fold Steel adds 8× and Double Steel 2× the full preceding material effect, once each. Each needs an ordinary material immediately before it; do not chain the steels directly.")}</p>
      <div class="craft-max-targets"><label for="max-target">${t("Welchen direkten Upgradebonus möchtest du steigern?", "Which direct upgrade bonus do you want to increase?")}<select id="max-target">${craftStats.map((key) => `<option value="${key}" ${key === target ? "selected" : ""}>${esc(attributeLabel(key))} · ${key}</option>`).join("")}</select></label></div>
      <div class="craft-max-materials">${materials.slice(0, 3).map(card).join("")}</div>
      ${sequence.steps.length ? `<div class="craft-max-sequence" tabindex="0" role="region" aria-label="${t("Aufwertungsfolge", "Upgrade sequence")}"><table><caption>${t("Beispiel aus den erfassten Materialwerten", "Example from the recorded material stats")} · ${esc(target)} +${number(sequence.total)}</caption><thead><tr><th>${t("Stufe", "Level")}</th><th>${t("Material", "Material")}</th><th>${t("Effektfaktor", "Effect factor")}</th><th>${esc(target)}</th></tr></thead><tbody>${sequence.steps.map((step, index) => `<tr><td>${index + 2}</td><td><button class="guide-link" type="button" data-open="${step.item.id}">${esc(displayName(step.item))}</button></td><td>${number(step.factor)}×${step.rule === "steel" ? ` ${t("zusätzlich", "extra")}` : ""}</td><td>+${number(step.delta)}</td></tr>`).join("")}</tbody></table></div><div class="craft-actions"><button type="button" data-max-apply ${canApply ? "" : "disabled"}>${t("Diese neun Upgrades in meinen Plan übernehmen", "Apply these nine upgrades to my plan")}</button><button type="button" data-max-example="weapon">${t("Übungsbuild: Broadsword · ATK", "Practice build: Broadsword · ATK")}</button><button type="button" data-max-example="armor">${t("Übungsbuild: Small Shield · DEF", "Practice build: Small Shield · DEF")}</button></div>` : `<p>${t("Für dieses Ziel fehlen geprüfte Materialien.", "Reviewed materials are missing for this target.")}</p>`}
      <p class="craft-max-note">${t("Die Folge optimiert nur den direkten gewählten Upgradewert aus erfassten Boni ohne Quellenkonflikt. Negative Nebenwerte bleiben wirksam. Level, Seltenheit, Vererbung, Resistenzen und Spezialeffekte sind zusätzliche Ziele. ATK ist nicht STR; die Charakter-Schadensformel wird nicht berechnet. Übungsbuilds setzen Materialien auf Stufe 10 und ersetzen den aktuellen Plan.", "The sequence targets only the selected direct upgrade stat from recorded bonuses without source conflicts. Negative secondary stats still apply. Levels, rarity, inheritance, resistances and special effects are separate goals. ATK is not STR; character damage is not calculated. Practice builds assume level-10 materials and replace the current plan.")}</p>
      <details class="craft-max-limitations"><summary>${t("Seltenheitsbudget und Spezialeffekte abwägen", "Balance the rarity budget and special effects")}</summary><p>${t("225 ist die theoretische Obergrenze; für den Topbonus darfst du 25 Punkte verlieren. Light Ore (13), Waffenmaterial (gewöhnlich 0), 10-Fold Steel (10) und Double Steel (5) erlauben zusammen selbst mit sonstigen 15er-Materialien höchstens 193. Ohne Double Steel sind es 203. Eine starke Vererbung kann also den höchsten Seltenheitsbonus kosten.", "225 is the theoretical ceiling; you may lose 25 points and still reach the top tier. Light Ore (13), weapon material (usually 0), 10-Fold Steel (10) and Double Steel (5) cap the total at 193 even with rarity-15 materials elsewhere. Without Double Steel it is 203. Powerful inheritance can therefore cost the top rarity bonus.")}</p><p>${t("Object X kehrt nachfolgende Vorzeichen um und kann auch positive Boni verschlechtern. Übertragene Waffenwerte, Accessoire-Fähigkeiten, Stabzauber und Reichweite sind nicht vollständig im Simulator modelliert. Ein angezeigter Teilwert ist deshalb kein bewiesenes globales Spielmaximum.", "Object X reverses later signs and can also worsen positive bonuses. Weapon-stat transfer, accessory abilities, staff spells and range are not fully modelled by the simulator. A displayed partial value is therefore not a proven global game maximum.")}</p></details>
      <p class="craft-max-sources">${link("upgrading", "Upgrading Items (RF4)")} · ${link("forging", "Forging (RF4)")}</p>
    </article>
  </section>`;
}
