import { t } from "./i18n.js";
import { publicUrl } from "./public-url.js";
import { escapeHtml as esc } from "./html.js";

export const fishingMedia = {
  dragon: {
    file: "fishing/dragon-lake.jpg",
    de: "Drachensee · Selphia",
    en: "Dragon Lake · Selphia",
    source:
      "https://store.steampowered.com/app/1580240/Rune_Factory_4_Special/",
    credit: "Marvelous / XSEED · Steam",
    type: "photo",
  },
  keeno: {
    file: "fishing/keeno-lake.jpg",
    de: "Keeno-See",
    en: "Keeno Lake",
    source: "https://gametyrant.com/news/rune-factory-4-special-review",
    credit: "Rachel Engstrom · GameTyrant",
    type: "photo",
  },
  shadows: {
    file: "fishing/fishing-shadows.jpg",
    de: "Fischschatten im Wasser",
    en: "Fish shadows in the water",
    source: "https://www.igdb.com/games/rune-factory-4-special",
    credit: "RF4 Special · IGDB",
    type: "photo",
  },
  winter: {
    file: "fishing/dragon-lake-shadows.png",
    de: "Drachensee im Winter",
    en: "Dragon Lake in winter",
    source:
      "https://www.rpgsite.net/news/9376-rune-factory-4-special-to-release-on-february-28-in-europe-update-february-25-in-north-america",
    credit: "Marvelous Europe · RPG Site",
    type: "photo",
  },
  town: {
    file: "maps/selphia.png",
    de: "Selphia · Ortsübersicht",
    en: "Selphia · town overview",
    source: "https://www.neoseeker.com/rune-factory-4/walkthrough",
    credit: "Neoseeker · RF4",
    type: "map",
  },
  west: {
    file: "maps/selphia-west.png",
    de: "Westliche Ebene & Herbststraße",
    en: "West plain & Autumn Road",
    source: "https://www.neoseeker.com/rune-factory-4/walkthrough",
    credit: "Zoelius · Neoseeker",
    type: "map",
  },
  east: {
    file: "maps/selphia-east.png",
    de: "Östliche Ebene · Regionskarte",
    en: "East plain · region map",
    source: "https://wiki.biligame.com/runefactory/RF4地图攻略",
    credit: "果果 · Bilibili RF4 Wiki",
    type: "map",
  },
  south: {
    file: "maps/sercerezo-hill.png",
    de: "Sercerezo-Hügel · Regionskarte",
    en: "Sercerezo Hill · region map",
    source: "https://wiki.biligame.com/runefactory/RF4地图攻略",
    credit: "果果 · Bilibili RF4 Wiki",
    type: "map",
  },
  maya: {
    file: "maps/maya-road-east.png",
    de: "Maya-Straße · Regionskarte",
    en: "Maya Road · region map",
    source: "https://wiki.biligame.com/runefactory/RF4地图攻略",
    credit: "果果 · Bilibili RF4 Wiki",
    type: "map",
  },
  sechs: {
    file: "maps/sechs-territory-1.png",
    de: "Sechs-Gebiet · Regionskarte",
    en: "Sechs Territory · region map",
    source: "https://wiki.biligame.com/runefactory/RF4地图攻略",
    credit: "果果 · Bilibili RF4 Wiki",
    type: "map",
  },
};

export function locationMedia(spot) {
  if (!spot || spot === "all") return ["dragon", "keeno", "south"];
  const index = Number(spot.slice(5));
  if (index === 1) return ["dragon", "town"];
  if (index === 5) return ["keeno", "east"];
  if (index < 4) return ["town"];
  if (index === 4) return ["east"];
  if (index < 8) return ["west"];
  if (index < 12) return ["east"];
  if (index < 20) return ["south"];
  if (index < 28) return ["west"];
  return index === 28 ? ["maya"] : ["sechs"];
}

function photoCard(id) {
  const media = fishingMedia[id];
  return `<figure class="fishing-photo-card ${media.type === "map" ? "is-map" : ""}"><button type="button" data-fishing-photo="${id}" aria-label="${esc(t("Bild vergrößern: ", "Enlarge image: ") + t(media.de, media.en))}"><img src="${publicUrl(media.file)}" alt="${esc(t(media.de, media.en))}" loading="lazy" decoding="async"></button><figcaption><strong>${esc(t(media.de, media.en))}</strong><small>${media.type === "map" ? t("Regionskarte · keine Bestätigung jedes Angelraums", "Region map · not proof of each fishing room") : "Rune Factory 4 Special"}</small><a href="${esc(media.source)}" target="_blank" rel="noreferrer">${esc(media.credit)}</a></figcaption></figure>`;
}

/** Schematic, not a purported screenshot or a fish-specific silhouette. */
export function fishShadow(shadow) {
  if (!["faint", "normal"].includes(shadow)) return "";
  return `<svg class="fish-shadow ${shadow === "faint" ? "is-faint" : ""}" viewBox="0 0 100 48" role="img" aria-label="${t("Schematische Schattenhelligkeit", "Schematic shadow brightness")}"><path d="M22 24C35 5 66 8 83 24 66 40 35 43 22 24L6 10v28Z" fill="currentColor"/></svg>`;
}

export function fishingVisualGuide(filters) {
  return `<section class="fishing-visual-guide" aria-label="${t("Angelorte und Fischschatten", "Fishing places and fish shadows")}">${filters.view !== "rates" ? `<div class="fishing-location-gallery">${locationMedia(filters.spot).map(photoCard).join("")}</div>` : ""}<details class="fishing-shadow-guide"><summary>${t("Fischschatten erkennen · echte Spielaufnahmen", "Recognize fish shadows · actual game screenshots")}</summary><p>${t("Die Aufnahmen zeigen Fischschatten im Spiel. Eine Fischart lässt sich daraus nicht sicher bestimmen. Die Schatten-Symbole an den Fischen veranschaulichen nur die im Wiki beschriebene Helligkeit; sie sind keine Originalgrafiken oder artspezifischen Schattenformen.", "The screenshots show fish shadows in-game; they do not reliably identify a fish species. Shadow symbols on fish cards illustrate only the brightness described by the wiki; they are not original graphics or species-specific silhouettes.")}</p><div class="fishing-shadow-photos"><figure class="fishing-shadow-detail"><button type="button" data-fishing-photo="dragon" aria-label="${t("Schattenaufnahme vergrößern", "Enlarge shadow screenshot")}"><span class="fishing-shadow-crop"><img src="${publicUrl("fishing/dragon-lake.jpg")}" alt="${t("Detailansicht von drei Fischschatten im Drachensee", "Detail of three fish shadows in Dragon Lake")}" loading="lazy"></span></button><figcaption>${t("Vergrößerte Ansicht aus der RF4-Special-Aufnahme · Fischarten nicht bestimmt", "Detail from the RF4 Special screenshot · fish species unidentified")}</figcaption></figure>${photoCard("shadows")}${photoCard("winter")}</div><div class="fishing-shadow-legend"><span>${fishShadow("normal")}${t("Normal · schematisch", "Normal · schematic")}</span><span>${fishShadow("faint")}${t("Blass · schematisch", "Faint · schematic")}</span></div></details></section>`;
}

export function installFishingImageViewer() {
  let trigger;
  const dialog = document.createElement("dialog");
  dialog.id = "fishing-photo-dialog";
  dialog.className = "fishing-photo-dialog";
  document.body.append(dialog);
  dialog.addEventListener("click", (event) => {
    if (event.target.closest("[data-photo-close]") || event.target === dialog)
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-fishing-photo]");
    const media = fishingMedia[button?.dataset.fishingPhoto];
    if (!media) return;
    trigger = button;
    dialog.setAttribute("aria-label", t(media.de, media.en));
    dialog.innerHTML = `<button type="button" data-photo-close autofocus>${t("Schließen", "Close")} ×</button><img src="${publicUrl(media.file)}" alt="${esc(t(media.de, media.en))}"><p>${esc(t(media.de, media.en))} · <a href="${esc(media.source)}" target="_blank" rel="noreferrer">${esc(media.credit)}</a></p>`;
    dialog.showModal();
  });
}
