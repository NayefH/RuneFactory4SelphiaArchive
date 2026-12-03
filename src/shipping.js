import shipping from "./shipping-data.json" with { type: "json" };
import { t, locale } from "./i18n.js";
import { displayName, localizeText } from "./data-localization.js";
import { normalizeSearch } from "./catalog.js";
import { escapeHtml as esc } from "./html.js";
import { publicUrl } from "./public-url.js";

export const shippingStorageKey = "rf4-shipping-v1";
export const shippingEntries = shipping.entries;
const validIds = new Set(shippingEntries.map((entry) => entry.id));
const pageSize = 60;
export const shippingCategories = {
  crops: () => t("Pflanzen & Samen", "Crops & seeds"),
  medicine: () => t("Medizin", "Medicine"),
  weapons: () => t("Waffen & Werkzeuge", "Weapons & tools"),
  armor: () => t("Ausrüstung", "Equipment"),
  accessories: () => t("Accessoires", "Accessories"),
  food: () => t("Essen", "Food"),
  fish: () => t("Fische", "Fish"),
  other: () => t("Sonstiges & Fähigkeiten", "Other items & abilities"),
};

export function shippingBackup(checked) {
  return JSON.stringify(
    {
      format: "selphia-shipping",
      version: 1,
      game: "RF4",
      checked: [...checked].filter((id) => validIds.has(id)),
      updatedAt: new Date().toISOString(),
    },
    null,
    2,
  );
}

export function parseShippingBackup(text) {
  if (typeof text !== "string" || text.length > 1024 * 1024)
    throw Error("size");
  const parsed = JSON.parse(text);
  if (
    parsed?.format !== "selphia-shipping" ||
    parsed.version !== 1 ||
    parsed.game !== "RF4" ||
    !Array.isArray(parsed.checked) ||
    parsed.checked.some((id) => typeof id !== "string")
  )
    throw Error("format");
  const checked = new Set(parsed.checked.filter((id) => validIds.has(id)));
  if (parsed.checked.length && !checked.size) throw Error("unknown-items");
  return {
    checked,
    skipped: new Set(parsed.checked.filter((id) => !validIds.has(id))).size,
  };
}

export function loadShippingProgress(storage) {
  try {
    const text = storage?.getItem(shippingStorageKey);
    return {
      checked: text ? parseShippingBackup(text).checked : new Set(),
      saved: Boolean(storage),
      invalid: false,
    };
  } catch {
    return { checked: new Set(), saved: false, invalid: true };
  }
}

export function saveShippingProgress(checked, storage) {
  try {
    if (!storage) return false;
    storage.setItem(shippingStorageKey, shippingBackup(checked));
    return true;
  } catch {
    return false;
  }
}

export function selectShippingEntries(entries, checked, filters) {
  const terms = normalizeSearch(filters.query).split(/\s+/).filter(Boolean);
  return entries
    .filter(
      (entry) =>
        (!filters.category || filters.category === entry.category) &&
        (filters.status === "all" ||
          checked.has(entry.id) === (filters.status === "shipped")) &&
        terms.every((term) =>
          normalizeSearch(
            `${entry.name} ${entry.canonicalName} ${entry.localizedName} ${entry.germanName || ""} ${(entry.aliases || []).join(" ")} ${shippingCategories[entry.category]()} ${entry.variant || ""}`,
          ).includes(term),
        ),
    )
    .sort(
      filters.sort === "name"
        ? (a, b) => a.localizedName.localeCompare(b.localizedName, locale())
        : () => 0,
    );
}

export function createShippingTracker(data, { storage } = {}) {
  const byId = new Map(data.records.map((record) => [record.id, record]));
  const stored = loadShippingProgress(storage);
  let checked = stored.checked;
  let saved = stored.saved;
  let message = stored.invalid ? "invalid-storage" : "";
  let skippedImports = 0;
  let page = 1;
  const filters = { query: "", category: "", status: "all", sort: "wiki" };

  function entries() {
    return shippingEntries.map((entry) => ({
      ...entry,
      germanName: displayName(
        byId.get(entry.itemId) || entry.canonicalName,
        "de",
      ),
      localizedName: displayName(byId.get(entry.itemId) || entry.canonicalName),
    }));
  }
  function statusText() {
    if (message === "import-error")
      return t(
        "Die Datei ist keine gültige RF4-Shipping-Sicherung. Dein bisheriger Fortschritt bleibt erhalten.",
        "The file is not a valid RF4 shipping backup. Your existing progress is retained.",
      );
    if (message === "invalid-storage")
      return t(
        "Der gespeicherte Fortschritt konnte nicht gelesen werden. Importiere bei Bedarf deine Sicherung.",
        "Saved progress could not be read. Import a backup if available.",
      );
    const state = saved
      ? t(
          "Automatisch in diesem Browser gespeichert.",
          "Automatically saved in this browser.",
        )
      : t(
          "Speichern im Browser nicht möglich. Sichere deinen Fortschritt über Export.",
          "Browser storage is unavailable. Export your progress to keep a backup.",
        );
    const skippedNote =
      message === "imported" && skippedImports
        ? t(
            `${skippedImports} unbekannte Einträge übersprungen. `,
            `${skippedImports} unknown entries skipped. `,
          )
        : "";
    return (
      (message === "imported"
        ? t("Sicherung ergänzt. ", "Backup merged. ")
        : "") +
      skippedNote +
      state
    );
  }
  function progress() {
    const total = shippingEntries.length;
    const percent = (checked.size / total) * 100;
    return `<div><strong>${checked.size.toLocaleString(locale())} / ${total.toLocaleString(locale())}</strong><span>${t("versendet", "shipped")} · ${percent.toLocaleString(locale(), { maximumFractionDigits: 1 })} %</span></div><progress max="${total}" value="${checked.size}" aria-label="${t("Versandfortschritt", "Shipping progress")}"></progress><p>${(total - checked.size).toLocaleString(locale())} ${t("noch offen", "remaining")}</p>`;
  }
  function results() {
    const list = selectShippingEntries(entries(), checked, filters);
    const pages = Math.max(1, Math.ceil(list.length / pageSize));
    page = Math.max(1, Math.min(page, pages));
    const rows = list.slice((page - 1) * pageSize, page * pageSize);
    return `<p class="shipping-result-count" role="status">${list.length.toLocaleString(locale())} ${t("passende Einträge", "matching entries")}</p><div class="shipping-list">${rows.map((entry) => `<article class="shipping-row${checked.has(entry.id) ? " is-shipped" : ""}" data-shipping-row="${entry.id}"><label class="shipping-check" for="check-${entry.id}"><input type="checkbox" id="check-${entry.id}" data-shipping-check="${entry.id}" ${checked.has(entry.id) ? "checked" : ""}><span class="sr-only">${esc(`${entry.localizedName}${entry.variant ? ` · ${t("Variante", "Variant")} ${entry.variant}` : ""} · ${shippingCategories[entry.category]()} · ${t("Versendet", "Shipped")}`)}</span></label><img src="${esc(publicUrl(entry.image))}" alt="" loading="lazy" decoding="async"><div class="shipping-name">${entry.itemId ? `<button type="button" data-open="${entry.itemId}"><strong>${esc(entry.localizedName)}</strong></button>` : `<strong>${esc(entry.localizedName)}</strong>`}${entry.localizedName !== entry.canonicalName ? `<small>${esc(entry.canonicalName)}</small>` : ""}${entry.variant ? `<small>${t("Pilzvariante", "Mushroom variant")} ${entry.variant} / 6</small>` : ""}<small>${shippingCategories[entry.category]()}</small></div><span class="shipping-state">${checked.has(entry.id) ? t("Versendet", "Shipped") : t("Offen", "Remaining")}</span></article>`).join("") || `<p class="empty">${t("Keine Einträge gefunden. Ändere die Suche oder die Filter.", "No entries found. Change your search or filters.")}</p>`}</div><div class="shipping-pagination"><button type="button" data-shipping-page="${page - 1}" ${page === 1 ? "disabled" : ""}>${t("Zurück", "Previous")}</button><span>${t("Seite", "Page")} ${page} / ${pages}</span><button type="button" data-shipping-page="${page + 1}" ${page === pages ? "disabled" : ""}>${t("Weiter", "Next")}</button></div>`;
  }
  function refresh(focusId) {
    const root = document.getElementById("shipping-guide");
    if (!root) return;
    root.querySelector("#shipping-progress").innerHTML = progress();
    root.querySelector("#shipping-save-status").textContent = statusText();
    root.querySelector("#shipping-results").innerHTML = results();
    root.querySelector("#shipping-export").href = backupUrl();
    if (focusId)
      (
        document.getElementById(focusId) ||
        root.querySelector("#shipping-results input") ||
        root.querySelector("#shipping-query")
      )?.focus({ preventScroll: true });
  }
  function backupUrl() {
    return `data:application/json;charset=utf-8,${encodeURIComponent(shippingBackup(checked))}`;
  }
  function persist() {
    saved = saveShippingProgress(checked, storage);
  }

  document.addEventListener("input", (event) => {
    if (event.target.id !== "shipping-query") return;
    filters.query = event.target.value;
    page = 1;
    refresh();
  });
  document.addEventListener("change", async (event) => {
    const target = event.target;
    if (!target.closest("#shipping-guide")) return;
    if (target.dataset.shippingCheck) {
      const id = target.dataset.shippingCheck;
      if (!validIds.has(id)) return;
      target.checked ? checked.add(id) : checked.delete(id);
      message = "";
      persist();
      refresh(target.id);
    } else if (target.dataset.shippingFilter) {
      filters[target.dataset.shippingFilter] = target.value;
      page = 1;
      refresh();
    } else if (target.id === "shipping-import") {
      const file = target.files?.[0];
      if (!file) return;
      try {
        if (file.size > 1024 * 1024) throw Error("size");
        const imported = parseShippingBackup(await file.text());
        checked = new Set([...checked, ...imported.checked]);
        skippedImports = imported.skipped;
        message = "imported";
        persist();
      } catch {
        message = "import-error";
      }
      target.value = "";
      refresh();
    }
  });
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-shipping-page]");
    if (!button || button.disabled) return;
    page = Number(button.dataset.shippingPage);
    refresh();
    document
      .getElementById("shipping-results")
      ?.scrollIntoView({ block: "start" });
    document
      .querySelector("#shipping-results input")
      ?.focus({ preventScroll: true });
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== shippingStorageKey && event.key !== null) return;
    const latest = loadShippingProgress(storage);
    if (latest.invalid) return;
    checked = latest.checked;
    saved = latest.saved;
    message = "";
    refresh();
  });

  function select(key, label, options) {
    return `<label for="shipping-${key}">${label}<select id="shipping-${key}" data-shipping-filter="${key}">${options.map(([value, name]) => `<option value="${value}" ${filters[key] === value ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></label>`;
  }
  return {
    render() {
      return `<div id="shipping-guide"><div class="guide-heading"><span class="eyebrow">Rune Factory 4</span><h1>${t("Shipping-Liste", "Shipping checklist")}</h1><p>${t("Hake jedes Item ab, das du im Spiel mindestens einmal versendet hast. Dein Fortschritt wird automatisch gespeichert.", "Check off each item you have shipped at least once in the game. Your progress is saved automatically.")}</p></div><div class="shipping-overview"><div id="shipping-progress">${progress()}</div><div class="shipping-backup"><a id="shipping-export" href="${esc(backupUrl())}" download="rf4-shipping-backup.json">${t("Fortschritt exportieren", "Export progress")}</a><label class="shipping-import-label" for="shipping-import">${t("Sicherung importieren", "Import backup")}<input type="file" id="shipping-import" accept=".json,application/json"></label></div></div><p id="shipping-save-status" role="status">${statusText()}</p><div class="shipping-controls"><label for="shipping-query">${t("Item suchen", "Find item")}<input type="search" id="shipping-query" value="${esc(filters.query)}" placeholder="${t("Deutscher oder englischer Name …", "German or English name …")}"></label>${select("category", t("Kategorie", "Category"), [["", t("Alle Kategorien", "All categories")], ...Object.entries(shippingCategories).map(([id, label]) => [id, label()])])}${select(
        "status",
        t("Status", "Status"),
        [
          ["all", t("Alle Items", "All items")],
          ["remaining", t("Noch offen", "Remaining")],
          ["shipped", t("Bereits versendet", "Shipped")],
        ],
      )}${select("sort", t("Sortierung", "Sort order"), [
        ["wiki", t("Wiki-Reihenfolge", "Wiki order")],
        ["name", t("Name", "Name")],
      ])}</div><div id="shipping-results">${results()}</div><details class="shipping-notes"><summary>${t("Speicherung, Varianten & Quellen", "Storage, variants & sources")}</summary><p>${t("Die Häkchen werden lokal in diesem Browser gespeichert; es gibt keine automatische Synchronisierung mit dem Spiel oder anderen Geräten. Exportiere eine Sicherung, bevor du Browserdaten löschst. Ein Import ergänzt vorhandene Häkchen. Gespeichert wird pro Item, unabhängig von Itemlevel und versendeter Menge.", "Checks are stored locally in this browser; they do not sync automatically with the game or other devices. Export a backup before clearing browser data. Import merges checks into existing progress. Each item is tracked independently of its level and shipped quantity.")}</p><p>${t("Sechs normale Pilzvarianten zählen getrennt. Ihre Nummern dienen hier zur Unterscheidung; der Spielname ist jeweils Mushroom. Ebenso zählen Gloves als Waffe und als Accessoire getrennt. Die Accessoire-Zeile ist nicht mit den Waffenwerten verknüpft. Grilled Shrimp ist im Wiki doppelt enthalten und wird hier einmal gezählt. Die sechste Pilzvariante wurde anhand der vollständigen Spiel-Liste ergänzt. Der Prozentwert zeigt den Fortschritt dieser Checkliste.", "Six ordinary mushroom variants are tracked separately. Their numbers distinguish checklist entries; each is named Mushroom in the game. Gloves as a weapon and as an accessory also count separately. The accessory entry is not linked to weapon stats. Grilled Shrimp appears twice in the wiki and is counted once here. The sixth mushroom variant is supplemented from the complete in-game list. The percentage describes progress through this checklist.")}</p><p><a href="${shipping.source}" target="_blank" rel="noreferrer">Rune Factory Wiki · Shipping List (RF4)</a> · <a href="https://steamcommunity.com/sharedfiles/filedetails/?id=2898950336" target="_blank" rel="noreferrer">${t("Abgleich: vollständige Spiel-Liste", "Cross-check: complete in-game list")}</a> · ${t("Wiki-Revision", "Wiki revision")} ${shipping.revision}</p></details></div>`;
    },
  };
}
