import { t } from "./i18n.js";
import { displayName } from "./data-localization.js";
import { escapeHtml as esc } from "./html.js";
import { publicUrl } from "./public-url.js";
import { newCraftingPlan } from "./crafting-engine.js";
import { tutorialMaterialSources } from "./material-sources-view.js";

const wiki = "https://therunefactory.fandom.com/wiki/";
const sources = {
  inheritance: `${wiki}Upgrading_Items_(RF4)#Inheriting_Abilities`,
  upgrades: `${wiki}Upgrading_Items_(RF4)#When_Upgrading`,
  accessories: `${wiki}Category:Accessory_(RF4)#Extra_Effects`,
  light: `${wiki}Upgrading_Items_(RF4)#Light_Ore`,
  range: `${wiki}Glitta_Augite#Rune_Factory_4`,
  apple: `${wiki}Mealy_Apple#Rune_Factory_4`,
  scrap: `${wiki}Scrap_Metal%2B#Rune_Factory_4`,
  staff: `${wiki}Staff_Charges_(RF4)`,
  loot: `${wiki}Upgrading_Items_(RF4)#Happy_Ring,_4-Leaf_Clover,_and_Rare_Can`,
};

/** These are material plans; special abilities are documented, not numerically simulated. */
export const specialTutorialPlans = [
  {
    id: "travel",
    base: "Happy Ring",
    extras: ["Heart Pendant", "Star Pendant", "Anette's Necklace"],
    upgrades: [],
    sources: ["inheritance", "accessories"],
  },
  {
    id: "battle",
    base: "Happy Ring",
    extras: ["Magic Charm", "Art of Magic", "Talisman"],
    upgrades: [],
    sources: ["inheritance", "accessories"],
  },
  {
    id: "reach",
    base: "Broadsword",
    extras: [],
    upgrades: [
      "Glitta Augite",
      "10-Fold Steel",
      "Raccoon Leaf",
      "Double Steel",
    ],
    sources: ["upgrades", "range"],
  },
  {
    id: "apple",
    base: "Cheap Bracelet",
    extras: [],
    upgrades: ["Object X", "Mealy Apple"],
    sources: ["upgrades", "apple"],
  },
  {
    id: "squeek",
    base: "Broadsword",
    extras: [],
    upgrades: ["Scrap Metal+"],
    sources: ["scrap"],
  },
  {
    id: "light",
    base: "Short Dagger",
    extras: ["Light Ore", "Legion"],
    upgrades: [],
    sources: ["light"],
  },
  {
    id: "staff",
    base: "Rod",
    extras: [],
    upgrades: ["Firewyrm Scale"],
    sources: ["staff"],
  },
  {
    id: "loot",
    base: "Broadsword",
    extras: [],
    upgrades: ["Rare Can", "4-Leaf Clover"],
    equipment: ["Happy Ring"],
    sources: ["loot"],
  },
];

function tutorialText(id) {
  const text = {
    travel: {
      title: t(
        "Ein Accessoire für Training und Reisen",
        "One accessory for training and travel",
      ),
      phase: t(
        "Herstellen · Fähigkeiten vererben",
        "Creation · ability inheritance",
      ),
      outcome: t(
        "Happy Ring mit Beute-Effekt, mehr Fertigkeits-EXP, mehr normalen EXP und höherem Bewegungstempo.",
        "A Happy Ring combining its loot effect with increased skill EXP, normal EXP and movement speed.",
      ),
      steps: [
        t(
          "Fertige zuerst Heart Pendant, Star Pendant und Anette's Necklace separat an. Ihre Rezepte und Zutaten stehen unter Fundorte & Rezepte.",
          "First craft Heart Pendant, Star Pendant and Anette's Necklace separately. Find their recipes and ingredients under Locations & recipes.",
        ),
        t(
          "Wähle am Fertigungstisch das Happy-Ring-Rezept: Silver + 4-Leaf Clover.",
          "At the crafting table, select Happy Ring: Silver + 4-Leaf Clover.",
        ),
        t(
          "Lege die drei fertigen Accessoires zusätzlich in die Herstellungsplätze. Das belegt insgesamt fünf der sechs Plätze.",
          "Add all three finished accessories to the creation slots. This uses five of the six slots.",
        ),
        t(
          "Lass Barrett prüfen, ob alle drei Accessoires als vererbte Materialien genannt werden. Lege anschließend den neuen Ring an.",
          "Ask Barrett to confirm all three accessories as inherited materials, then equip the new ring.",
        ),
      ],
      caution: t(
        "Diese Fähigkeiten werden beim Herstellen vererbt. Die drei Accessoires nachträglich als Upgrade zu verbrauchen erzeugt diese Kombination nicht. Angeborene Kampfwerte werden dadurch nicht als Grundwerte kopiert.",
        "These abilities are inherited during creation. Consuming the three accessories as later upgrades does not create this combination. Their base combat stats are not copied as base stats.",
      ),
    },
    battle: {
      title: t(
        "Magie, Nahkampf und Schutz verbinden",
        "Combine magic, melee and protection",
      ),
      phase: t(
        "Herstellen · Fähigkeiten vererben",
        "Creation · ability inheritance",
      ),
      outcome: t(
        "Happy Ring mit Magic Charm, Art of Magic und Talisman: vielseitige Angriffe plus besondere Schutzwirkungen.",
        "A Happy Ring with Magic Charm, Art of Magic and Talisman for flexible attacks and special defensive effects.",
      ),
      steps: [
        t(
          "Stelle Magic Charm, Art of Magic und Talisman vorab her. Besonders Art of Magic ist ein spätes Rezept mit Level 92.",
          "Prepare Magic Charm, Art of Magic and Talisman first. Art of Magic is a late-game level-92 recipe.",
        ),
        t(
          "Erstelle Happy Ring mit seinen beiden Pflichtzutaten und den drei fertigen Accessoires als Zusätzen.",
          "Create Happy Ring with its two required ingredients and the three finished accessories as extras.",
        ),
        t(
          "Prüfe die drei vererbten Accessoires bei Barrett. Magic Charm lässt Waffen- und Magieangriffe den höheren Wert aus ATK und M.ATK nutzen.",
          "Check all three inherited accessories with Barrett. Magic Charm makes weapon and magic attacks use whichever is higher, ATK or M.ATK.",
        ),
        t(
          "Art of Magic halbiert nicht-elementare Angriffe. Talisman kehrt bestimmte Statuseffekte um; Schlaf und Versiegelung sind davon ausgenommen.",
          "Art of Magic halves non-elemental attacks. Talisman reverses certain status effects; sleep and seal are exceptions.",
        ),
      ],
      caution: t(
        "Art of Magic ist keine Halbierung jeder Schadensart. Talisman ist keine vollständige Statusimmunität. Accessoire-Grundwerte werden nicht übertragen; entscheidend sind die vererbten Fähigkeiten.",
        "Art of Magic does not halve every damage type. Talisman is not complete status immunity. Accessory base stats are not transferred; this setup inherits abilities.",
      ),
    },
    reach: {
      title: t(
        "Eine Waffe mit großer Reichweite",
        "A weapon with extended reach",
      ),
      phase: t("Aufwerten · Reihenfolge beachten", "Upgrading · order matters"),
      outcome: t(
        "Eine bestehende Waffe erreicht Gegner aus größerer Entfernung. Ihr Name bleibt erhalten.",
        "An existing weapon reaches enemies farther away while retaining its name.",
      ),
      steps: [
        t(
          "Fertige zum Ausprobieren ein Broadsword an. Nutze eine frische Waffe mit freien Aufwertungsplätzen.",
          "For a first test, forge a Broadsword. Use a fresh weapon with free upgrade slots.",
        ),
        t(
          "Aufwertung 1: Glitta Augite. Der Wiki-Grundeffekt ist mehr Waffenreichweite; Glitta Augite erhältst du beim Fällen von Shining Trees.",
          "Upgrade 1: Glitta Augite. Its documented base effect extends weapon range; obtain it by chopping Shining Trees.",
        ),
        t(
          "Aufwertung 2: unmittelbar danach 10-Fold Steel. Aufwertung 3: Raccoon Leaf. Aufwertung 4: unmittelbar danach Double Steel.",
          "Upgrade 2: immediately follow with 10-Fold Steel. Upgrade 3: Raccoon Leaf. Upgrade 4: immediately follow with Double Steel.",
        ),
        t(
          "Teste die Trefferentfernung an Gegnern. Die tatsächliche Reichweite hängt von der Waffe und den Reichweitenregeln ab.",
          "Test hit distance against enemies. Actual reach depends on the weapon and the game's range rules.",
        ),
      ],
      caution: t(
        "Beide Stähle wirken jeweils einmal. Setze sie direkt hinter das gewünschte Material, nicht direkt hintereinander. Der Simulator berechnet keine Reichweite und keine verlässliche Endreichweiten-Prozentzahl.",
        "Each steel works once. Place it directly after the intended material, not directly after the other steel. The simulator does not calculate range or a reliable final range percentage.",
      ),
    },
    apple: {
      title: t(
        "Mealy-Apple-Mali in Schutz umwandeln",
        "Turn Mealy Apple's penalties into protection",
      ),
      phase: t("Aufwerten · Object X zuerst", "Upgrading · Object X first"),
      outcome: t(
        "Ein Accessoire erhält positive STR-, VIT- und INT-Beiträge sowie umgekehrte Elementresistenz-Mali.",
        "An accessory gains positive STR, VIT and INT contributions plus reversed elemental-resistance penalties.",
      ),
      steps: [
        t(
          "Fertige ein Cheap Bracelet an. Besorge Object X aus einer fehlgeschlagenen Mischung und Mealy Apple von Typhoon.",
          "Craft a Cheap Bracelet. Obtain Object X from failed mixing and Mealy Apple from Typhoon.",
        ),
        t(
          "Werte das Accessoire zuerst mit Object X auf. Es dreht die Vorzeichen der nachfolgenden Upgrade-Effekte um.",
          "Upgrade the accessory with Object X first. It reverses the signs of subsequent upgrade effects.",
        ),
        t(
          "Werte direkt danach mit Mealy Apple auf. Beim ersten Apfel werden aus STR −100, VIT −150 und INT −100 positive Beiträge.",
          "Immediately upgrade with Mealy Apple. For the first apple, STR −100, VIT −150 and INT −100 become positive contributions.",
        ),
        t(
          "Prüfe die Elementresistenzen im Spiel. Der Einzelartikel nennt je −10,01 % vor der Umkehr; der allgemeine Upgrade-Guide rundet auf −10 %.",
          "Check elemental resistances in-game. The item article lists −10.01% each before reversal; the general upgrade guide rounds to −10%.",
        ),
      ],
      caution: t(
        "Object X bleibt für weitere Aufwertungen wirksam. Positive Materialien können dadurch negativ werden. Ein weiteres Object X schaltet die Umkehr um; ein Stahl-Schritt beendet sie. Der Simulator zeigt hier nur die sieben Kampfwerte, nicht die Resistenzen.",
        "Object X remains active for later upgrades, potentially turning positive materials negative. Another Object X toggles reversal; a steel step ends it. The simulator displays the seven combat stats, not resistances.",
      ),
    },
    squeek: {
      title: t(
        "Eine Ein-Schaden-Waffe für Mineral Squeeks",
        "A one-damage weapon for Mineral Squeeks",
      ),
      phase: t("Aufwerten · Spezialeffekt", "Upgrading · special effect"),
      outcome: t(
        "Eine separate Farmwaffe verursacht pro Treffer genau 1 Schaden und erlaubt vier Treffer auf einen Mineral Squeek mit 4 HP.",
        "A dedicated farming weapon deals exactly 1 damage per hit, allowing four hits on a Mineral Squeek with 4 HP.",
      ),
      steps: [
        t(
          "Fertige ein separates Broadsword an. Nimm eine Waffe, die du ausschließlich zum Farmen verwenden möchtest.",
          "Forge a separate Broadsword intended for farming.",
        ),
        t(
          "Besorge Scrap Metal+ durch fehlgeschlagenes Schmieden oder Crafting. Gewöhnliches Scrap Metal erzeugt diesen Effekt nicht.",
          "Obtain Scrap Metal+ from failed forging or crafting. Ordinary Scrap Metal does not provide this effect.",
        ),
        t(
          "Werte die Waffe einmal mit Scrap Metal+ auf. Ihre angezeigten ATK müssen dadurch nicht auf 1 fallen; der Effekt wirkt im Kampf.",
          "Upgrade the weapon once with Scrap Metal+. Its displayed ATK need not fall to 1; the effect applies in combat.",
        ),
        t(
          "Suche Mineral Squeeks in Leon Karnak. Sie lassen pro Treffer ein Item fallen; vier Einzeltreffer ermöglichen bis zu vier Drops.",
          "Find Mineral Squeeks in Leon Karnak. They drop an item per hit; four individual hits allow up to four drops.",
        ),
      ],
      caution: t(
        "Teste an echten Gegnern: Laut Wiki zeigt der Punching Bag diesen Effekt nicht. Die Verteilung zwischen Double Steel und 10-Fold Steel ist damit nicht garantiert. Der Simulator berechnet die Ein-Schaden-Regel nicht.",
        "Test against actual enemies: the wiki says the Punching Bag does not show this effect. This does not guarantee the split between Double Steel and 10-Fold Steel. The simulator does not calculate the one-damage rule.",
      ),
    },
    light: {
      title: t(
        "Waffenwerte mit Light Ore übertragen",
        "Transfer weapon stats with Light Ore",
      ),
      phase: t("Herstellen · Werte überschreiben", "Creation · stat override"),
      outcome: t(
        "Ein Short Dagger erhält beim Herstellen die Grundwerte einer klassenfremden Legion als Spenderwaffe.",
        "A Short Dagger receives the base stats of a Legion from another weapon class during creation.",
      ),
      steps: [
        t(
          "Bereite eine Legion als fertige Spenderwaffe sowie Light Ore vor. Light Ore wird laut Einzelartikel bei hohem Mining-Level an Erzen gefunden.",
          "Prepare a finished Legion as the donor weapon and Light Ore. Its item article reports Light Ore from ores at high mining skill.",
        ),
        t(
          "Wähle Short Dagger an der Schmiede. Fülle seine beiden Minerals-Pflichtplätze mit passenden Materialien.",
          "Select Short Dagger at the forge and fill both required Minerals slots with matching materials.",
        ),
        t(
          "Füge Legion und Light Ore in zwei freie Herstellungsplätze ein. Die Kombination gehört in die Herstellung, nicht in zwei spätere Aufwertungen.",
          "Add Legion and Light Ore to two free creation slots. This combination belongs in creation, not two later upgrades.",
        ),
        t(
          "Lass Barrett das überschriebene Ergebnis prüfen. Kontrolliere Werte, Reichweite und Schildwirkung anschließend im Spiel.",
          "Ask Barrett to inspect the overridden result, then check stats, range and shield behavior in-game.",
        ),
      ],
      caution: t(
        "Übernommen werden die Grundwerte der Spenderwaffe, nicht sämtliche bereits vorhandenen Upgrades. Bei derselben Waffenklasse ist Light Ore unnötig. Es ermöglicht keinen klassenübergreifenden Rüstungs-Transfer. Der Simulator führt diesen Override nicht aus.",
        "This transfers the donor's base stats, not all its existing upgrades. Light Ore is unnecessary within the same weapon class. It does not enable cross-class armor transfer. The simulator does not perform this override.",
      ),
    },
    staff: {
      title: t(
        "Ein Stab mit Fiersomes Feuerangriffen",
        "A staff with Fiersome's fire attacks",
      ),
      phase: t("Aufwerten · Stab-Aufladungen", "Upgrading · staff charges"),
      outcome: t(
        "Firewyrm Scale verändert die drei Aufladestufen eines Stabs zu Fiersomes Feuerangriffen.",
        "Firewyrm Scale changes a staff's three charge tiers to Fiersome's fire attacks.",
      ),
      steps: [
        t(
          "Fertige einen frischen Rod zum Testen an. Besorge eine Firewyrm Scale von Fiersome.",
          "Craft a fresh Rod for testing and obtain a Firewyrm Scale from Fiersome.",
        ),
        t(
          "Werte den Stab an der Schmiede mit Firewyrm Scale auf. Ein Stab-Upgrade kann neben Werten auch Aufladeangriffe verändern.",
          "Upgrade the staff at the forge with Firewyrm Scale. Staff upgrades can change charge attacks as well as stats.",
        ),
        t(
          "Prüfe alle Stufen: Stufe 1 Fire Orb, Stufe 2 Fire Vacuum, Stufe 3 Fire Storm. Die RF4-Tabelle ordnet alle dem Feuerelement zu.",
          "Test all tiers: tier 1 Fire Orb, tier 2 Fire Vacuum, tier 3 Fire Storm. The RF4 table identifies all as fire-element attacks.",
        ),
        t(
          "Füge weitere Spezialmaterialien einzeln hinzu und prüfe erneut. Die Belegung der Aufladestufen kann sich durch spätere Materialien verändern.",
          "Add further special materials one at a time and test again; later materials may change the charge tiers.",
        ),
      ],
      caution: t(
        "Das ist ein Stab-Tutorial; dieselben Aufladezauber entstehen nicht durch ein Upgrade einer normalen Klinge. Die Quelle nennt mittlere Aufladegeschwindigkeit. Zauber und Aufladezeiten werden im Simulator nicht berechnet.",
        "This is a staff tutorial; upgrading an ordinary blade does not give it these charge spells. The source lists average charge speed. Spells and charge times are not simulated.",
      ),
    },
    loot: {
      title: t(
        "Waffe und Ring zum Beutefarmen",
        "A weapon and ring for farming drops",
      ),
      phase: t(
        "Aufwerten + Accessoire tragen",
        "Upgrading + equipped accessory",
      ),
      outcome: t(
        "Eine Waffe mit Rare Can und 4-Leaf Clover ergänzt einen getragenen Happy Ring für Beutefarmen.",
        "A weapon upgraded with Rare Can and 4-Leaf Clover complements an equipped Happy Ring for drop farming.",
      ),
      steps: [
        t(
          "Fertige eine separate Farmwaffe an. Rare Can erhältst du beim Angeln; 4-Leaf Clover wird angebaut.",
          "Forge a separate farming weapon. Obtain Rare Can by fishing and grow 4-Leaf Clover.",
        ),
        t(
          "Werte die Waffe mit Rare Can und anschließend 4-Leaf Clover auf.",
          "Upgrade the weapon with Rare Can, then 4-Leaf Clover.",
        ),
        t(
          "Fertige zusätzlich einen Happy Ring an und trage ihn. Er ist in diesem Beispiel ausgerüstet und kein Waffenmaterial.",
          "Craft and equip a Happy Ring separately. Here it is worn, not consumed as a weapon material.",
        ),
        t(
          "Nutze die Kombination beim Farmen deiner Zielmonster. Die Materialfundorte zeigen bekannte Monster und die veröffentlichten Basis-Dropraten.",
          "Use the combination when farming target monsters. Material locations show known monsters and published base drop rates.",
        ),
      ],
      caution: t(
        "Das Wiki stützt sich hier auf Tests und lässt Teile des Stackings offen. Es ist keine feste neue Dropquote belegt. 10-Fold Steel vervielfacht laut Quelle den Drop-Effekt nicht. Die Monsterquoten in der Materialübersicht werden deshalb nicht hochgerechnet.",
        "The wiki relies on tests here and leaves parts of stacking unresolved. No fixed adjusted drop probability is verified. According to the source, 10-Fold Steel does not multiply the drop effect. Monster rates in the materials panel are therefore not increased.",
      ),
    },
  };
  return text[id];
}

export function createSpecialTutorialPlan(context, id) {
  const tutorial = specialTutorialPlans.find((tutorial) => tutorial.id === id);
  if (!tutorial) return null;
  const recipe = context.recipes.find(
    (recipe) => recipe.name === tutorial.base,
  );
  if (!recipe) return null;
  const plan = newCraftingPlan(context, recipe.id);
  const required = context.slotsFor(recipe).length;
  for (const [index, name] of tutorial.extras.entries()) {
    const item = context.byName.get(name);
    if (!item || index + required >= plan.materials.length) return null;
    plan.materials[index + required] = {
      itemId: item.id,
      level: 1,
      inherit: id !== "light",
    };
  }
  for (const [index, name] of tutorial.upgrades.entries()) {
    const item = context.byName.get(name);
    if (!item) return null;
    plan.upgrades[index] = { itemId: item.id, level: 1 };
  }
  return plan;
}

export function specialTutorialSources(context, id) {
  const tutorial = specialTutorialPlans.find((tutorial) => tutorial.id === id);
  if (!tutorial) return "";
  return tutorialMaterialSources(context, [
    tutorial.base,
    ...tutorial.extras,
    ...tutorial.upgrades,
    ...(tutorial.equipment || []),
  ]);
}

function materialChip(context, name) {
  const item = context.byName.get(name);
  if (!item) return `<span>${esc(name)}</span>`;
  const translated = displayName(item);
  return `<button type="button" class="special-material" data-open="${item.id}"><img src="${esc(publicUrl(item.image))}" alt="" loading="lazy"><span>${esc(translated)}${translated !== name ? `<small>${esc(name)}</small>` : ""}</span></button>`;
}

export function createSpecialCraftingTutorials(context) {
  return `<section id="craft-specials" class="special-tutorials" aria-labelledby="craft-specials-title"><h2 id="craft-specials-title">${t("Besondere Waffen & Accessoires", "Special weapons & accessories")}</h2><p>${t("Acht Tutorials für zusätzliche Fähigkeiten. Ein Upgrade verändert normalerweise das vorhandene Item; Kombinationen aus mehreren Accessoire-Fähigkeiten entstehen beim Herstellen.", "Eight tutorials for extra abilities. An upgrade usually changes an existing item; combining multiple accessory abilities happens during creation.")}</p><p class="special-scope">${t("Die Schaltfläche übernimmt einen neuen Materialplan und ersetzt den aktuellen Plan. Der Simulator plant Zutaten und sieben Kampfwerte; Accessoire-Fähigkeiten, Reichweite, Resistenzen, Ein-Schaden-Effekt, Stabzauber und Waffen-Overrides werden darin nicht berechnet. Das Materiallevel 1 im Beispiel ist kein erforderliches Mindestlevel.", "The button loads a new material plan and replaces the current one. The simulator plans ingredients and seven combat stats; accessory abilities, range, resistances, one-damage effects, staff spells and weapon overrides are not calculated. Level-1 example materials are not a required minimum level.")}</p><nav class="special-jumps" aria-label="${t("Spezial-Tutorials", "Special tutorials")}">${specialTutorialPlans.map((tutorial) => `<a href="#special-${tutorial.id}">${esc(tutorialText(tutorial.id).title)}</a>`).join("")}</nav><div class="special-tutorial-list">${specialTutorialPlans
    .map((tutorial) => {
      const text = tutorialText(tutorial.id);
      return `<details class="special-tutorial" id="special-${tutorial.id}" ${tutorial.id === "travel" ? "open" : ""}><summary><span class="special-phase">${text.phase}</span><strong>${esc(text.title)}</strong></summary><div class="special-content"><p>${esc(text.outcome)}</p><h3>${t("Du brauchst", "You need")}</h3><div class="special-materials">${[tutorial.base, ...tutorial.extras, ...tutorial.upgrades, ...(tutorial.equipment || [])].map((name) => materialChip(context, name)).join("")}</div><ol>${text.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol><p class="special-caution">${esc(text.caution)}</p><button type="button" class="special-load" data-special-plan="${tutorial.id}">${t("Materialplan übernehmen", "Load material plan")}</button><details class="special-source-details" data-special-sources="${tutorial.id}"><summary>${t("Fundorte, Dropraten & Herstellungsrezepte", "Locations, drop rates & crafting recipes")}</summary><div class="special-source-body"></div></details><p class="special-references">${t("RF4-Quellen", "RF4 sources")}: ${tutorial.sources.map((key) => `<a href="${sources[key]}" target="_blank" rel="noreferrer">${esc({ inheritance: "Accessory inheritance", accessories: "Accessory effects", upgrades: "Upgrading Items", range: "Glitta Augite", apple: "Mealy Apple", scrap: "Scrap Metal+", light: "Light Ore override", staff: "Staff Charges", loot: "Drop-effect testing" }[key])}</a>`).join(" · ")}</p></div></details>`;
    })
    .join("")}</div></section>`;
}
