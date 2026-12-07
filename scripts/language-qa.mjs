import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { shippingEntries, shippingBackup } from "../src/shipping.js";
import {
  createCraftingContext,
  newCraftingPlan,
} from "../src/crafting-engine.js";

const base = process.env.RF4_QA_URL || "http://127.0.0.1:5175/";
const targets = JSON.parse(
  execFileSync(
    "curl.exe",
    ["--noproxy", "*", "-s", "http://127.0.0.1:9224/json"],
    { encoding: "utf8" },
  ),
);
const target = targets.find((entry) => entry.type === "page");
assert.ok(target, "A Chrome debugging page is available");
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});
let sequence = 0;
const pending = new Map();
const exceptions = [];
ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.id) {
    const promise = pending.get(message.id);
    pending.delete(message.id);
    message.error
      ? promise.reject(message.error)
      : promise.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown")
    exceptions.push(message.params.exceptionDetails);
};
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails)
    throw Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
};
const wait = async (expression) => {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      if (await evaluate(expression)) return;
    } catch (error) {
      // A navigation briefly destroys the previous JavaScript context.
      const message = error.message || JSON.stringify(error);
      if (
        !/context.*destroyed|Cannot find context|target navigated/i.test(
          message,
        )
      )
        throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw Error("Timed out: " + expression);
};
const check = async (name, expression) => {
  assert.ok(await evaluate(expression), name);
  console.log("PASS " + name);
};
const language = (selected) =>
  evaluate(
    `document.querySelector('#language-switch').value=${JSON.stringify(selected)};document.querySelector('#language-switch').dispatchEvent(new Event('change',{bubbles:true}))`,
  );
const click = (selector) =>
  evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
const search = (query) =>
  evaluate(
    `document.querySelector('#search').value=${JSON.stringify(query)};document.querySelector('#search').dispatchEvent(new Event('input',{bubbles:true}))`,
  );
const dataReady =
  "document.querySelector('.nav[data-tab=home]')?.getAttribute('aria-pressed')==='true' && document.querySelector('#home h1')";
let navigation = 0;
const navigate = async (query = "", readyExpression = dataReady) => {
  const token = `navigation-${++navigation}`;
  await evaluate(`window.__rf4QaNavigationToken=${JSON.stringify(token)}`);
  await send("Page.navigate", { url: base + query });
  await wait(
    `window.__rf4QaNavigationToken!==${JSON.stringify(token)} && document.readyState==='complete' && (${readyExpression})`,
  );
};
const viewport = (width) =>
  send("Emulation.setDeviceMetricsOverride", {
    width,
    height: 1000,
    deviceScaleFactor: 1,
    mobile: width < 800,
  });
const screenshot = async (name) => {
  await evaluate(
    "document.fonts.ready.then(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))",
  );
  mkdirSync("qa", { recursive: true });
  const result = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`qa/${name}.png`, Buffer.from(result.data, "base64"));
};

try {
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Network.enable");
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await viewport(1440);
  await navigate("?lang=de");
  await evaluate(
    "localStorage.removeItem('rf4-saved');localStorage.removeItem('rf4-language')",
  );
  await navigate();
  await check(
    "default German homepage",
    "document.documentElement.lang==='de' && document.querySelector('#home h1').textContent==='Dein Rune Factory 4 Archiv.'",
  );
  await evaluate("document.querySelector('.rf4-logo').decode()");
  await check(
    "transparent logo is loaded on the page",
    "(()=>{const logo=document.querySelector('.rf4-logo');const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const context=canvas.getContext('2d');context.drawImage(logo,0,0);return logo.currentSrc.includes('rf4-logo-transparent.png') && logo.naturalWidth>0 && context.getImageData(0,0,1,1).data[3]===0})()",
  );
  await language("en");
  await check(
    "English chrome, title, metadata and URL",
    "document.documentElement.lang==='en' && document.title.includes('Database') && document.querySelector('meta[name=description]').content.includes('search Rune Factory 4') && new URLSearchParams(location.search).get('lang')==='en' && document.querySelector('.nav[data-tab=recipe]').textContent.includes('Recipes')",
  );
  await check(
    "English home text and accessibility",
    "document.querySelector('#home h1').textContent==='Your Rune Factory 4 archive.' && document.querySelector('#home-scope').getAttribute('aria-label')==='Search section' && !document.querySelector('footer').textContent.includes('Suchhilfen')",
  );
  await screenshot("language-en-desktop");
  await navigate();
  await check(
    "English preference persists on a clean URL",
    "document.documentElement.lang==='en' && document.querySelector('#language-switch').value==='en'",
  );
  await navigate("?lang=de");
  await check(
    "explicit German URL overrides stored English",
    "document.documentElement.lang==='de'",
  );
  await click('[data-tab="item"]');
  await search("Eisen");
  await check(
    "German data names and bilingual search",
    "document.querySelector('#results').textContent.includes('Eisen') && document.querySelector('#results').textContent.includes('Iron')",
  );
  await language("en");
  await check(
    "search and selected tab survive switching",
    "document.querySelector('#search').value==='Eisen' && document.querySelector('#section-title').textContent==='Items & Materials' && document.querySelector('#results').textContent.includes('Iron') && !document.querySelector('#results').textContent.includes('DE*')",
  );
  await click(".favorite");
  await check(
    "English favorite toast",
    "document.querySelector('#toast').textContent==='Added to your favorites'",
  );
  await language("de");
  await click('[data-tab="saved"]');
  await check(
    "favorite retained across switch",
    "document.querySelector('.favorite').getAttribute('aria-pressed')==='true'",
  );
  await click(".favorite");
  await check(
    "German favorite toast",
    "document.querySelector('#toast').textContent==='Aus deiner Merkliste entfernt'",
  );
  await click('[data-tab="recipe"]');
  await search("Iron Shield");
  await click(".entry");
  await check(
    "German recipe and ingredient data",
    "document.querySelector('#detail').open && document.querySelector('#detail h2').textContent==='Eisenschild' && document.querySelector('#detail').textContent.includes('2 × Eisen')",
  );
  await language("en");
  await check(
    "open modal translates in place",
    "document.querySelector('#detail').open && document.querySelector('#detail h2').textContent==='Iron Shield' && document.querySelector('#detail').textContent.includes('2 × Iron') && document.querySelector('.close').getAttribute('aria-label')==='Close details'",
  );
  await click(".ingredient");
  await check(
    "ingredient links still resolve",
    "document.querySelector('#detail h2').textContent==='Iron' && document.querySelector('#detail').textContent.includes('Used for')",
  );
  await click(".close");
  await click("[data-sources]");
  await check(
    "English sources and license",
    "document.querySelector('#detail').textContent.includes('Sources & data') && document.querySelector('#detail').textContent.includes('License') && !document.querySelector('#detail').textContent.includes('Vollständigkeitsprüfung')",
  );
  await language("de");
  await check(
    "open source modal translates",
    "document.querySelector('#detail').open && document.querySelector('#detail').textContent.includes('Quellen & Datenstand')",
  );
  await click(".close");
  await click('[data-tab="recipe"]');
  await search("");
  await evaluate(
    "document.querySelector('#station').value='Topf';document.querySelector('#station').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#max').value='80';document.querySelector('#max').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#sort').value='level';document.querySelector('#sort').dispatchEvent(new Event('change',{bubbles:true}))",
  );
  await language("en");
  await check(
    "translated station keeps raw filter and recipe settings",
    "document.querySelector('#station').value==='Topf' && document.querySelector('#station').selectedOptions[0].textContent==='Pot' && document.querySelector('#max').value==='80' && document.querySelector('#sort').value==='level' && document.querySelectorAll('.result-row').length>0",
  );
  await click('[data-tab="item"]');
  await search("");
  await click('[data-page="2"]');
  await language("de");
  await check(
    "pagination survives language switch",
    "document.querySelector('#pagination').textContent.includes('Seite 2 /')",
  );
  for (const selected of ["de", "en"]) {
    await language(selected);
    await click('[data-tab="home"]');
    await evaluate("window.scrollTo(0,0)");
    await check(
      `${selected} preparation box removed`,
      "!document.querySelector('.home-guide') && !document.querySelector('#home').textContent.includes('GUT VORBEREITET') && !document.querySelector('#home').textContent.includes('GET READY FOR SELPHIA')",
    );
    for (const tab of ["item", "recipe", "monster"]) {
      await click(`#home [data-tab="${tab}"]`);
      await check(
        `${selected} ${tab} category opens its directory`,
        `!document.querySelector('#directory').hidden && document.querySelector('#home').hidden && document.querySelector('.nav[data-tab="${tab}"]').getAttribute('aria-pressed')==='true' && new URLSearchParams(location.search).get('tab')===${JSON.stringify(tab)}`,
      );
      await click('.nav[data-tab="home"]');
    }
    for (const width of [320, 390, 580, 768, 1024, 1440]) {
      await viewport(width);
      await check(
        `${selected} mobile layout ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && document.querySelector('#language-switch').getBoundingClientRect().width>0 && document.querySelector('#language-switch').getBoundingClientRect().right<=innerWidth && document.querySelector('#language-switch').getBoundingClientRect().left>=0 && [...document.querySelectorAll('#home [data-tab],.home-search input,.home-search select')].every(element=>{const rect=element.getBoundingClientRect();return rect.width===0 || (rect.left>=0 && rect.right<=innerWidth)})",
      );
      if (width === 390 || width === 1440)
        await check(
          `${selected} enlarged home text and images at ${width}px`,
          "parseFloat(getComputedStyle(document.querySelector('.home-intro p')).fontSize)>=18 && document.querySelector('.home-card-image img').getBoundingClientRect().width>=56 && parseFloat(getComputedStyle(document.querySelector('.home-search-fields input')).fontSize)>=16",
        );
      if (selected === "en" && width === 390)
        await screenshot("language-en-mobile");
      if (selected === "de" && width === 390)
        await screenshot("wiki-home-mobile");
      if (selected === "de" && width === 1440)
        await screenshot("wiki-home-desktop");
    }
    await click('.nav[data-tab="item"]');
    await click("[data-reset]");
    await evaluate("window.scrollTo(0,0)");
    for (const width of [320, 390, 580, 768, 1024, 1440]) {
      await viewport(width);
      await check(
        `${selected} item directory layout ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.entry,.filters select,.attribute-controls select,.category-cell,.info-cell,#language-switch')].every(element=>{const rect=element.getBoundingClientRect();return rect.width===0 || (rect.left>=0 && rect.right<=innerWidth)})",
      );
      if (width === 390 || width === 1440)
        await check(
          `${selected} enlarged entry text and images at ${width}px`,
          "parseFloat(getComputedStyle(document.querySelector('.entry-name strong')).fontSize)>=18 && document.querySelector('.item-icon img').getBoundingClientRect().width>=56 && parseFloat(getComputedStyle(document.querySelector('.filters select')).fontSize)>=16",
        );
      if (selected === "de" && width === 390)
        await screenshot("wiki-items-mobile");
      if (selected === "de" && width === 1440)
        await screenshot("wiki-items-desktop");
    }
    await viewport(390);
    await search("Unbroken Ivory Tusk");
    await click(".entry");
    await check(
      `${selected} long item details fit mobile`,
      "document.querySelector('#detail').open && document.querySelector('#detail').getBoundingClientRect().left>=0 && document.querySelector('#detail').getBoundingClientRect().right<=innerWidth && document.querySelector('#detail').scrollWidth<=document.querySelector('#detail').clientWidth && document.querySelector('#detail-body').scrollWidth<=document.querySelector('#detail-body').clientWidth",
    );
    await check(
      `${selected} enlarged detail image leaves the long title readable`,
      "(()=>{const image=document.querySelector('.detail-icon img').getBoundingClientRect();const title=document.createRange();title.selectNodeContents(document.querySelector('#detail h2'));return image.width>=112 && [...title.getClientRects()].every(rect=>rect.right<=image.left+1 || rect.left>=image.right-1 || rect.bottom<=image.top+1 || rect.top>=image.bottom-1)})()",
    );
    await click(".close");
    await click("footer [data-sources]");
    await check(
      `${selected} source details fit mobile`,
      "document.querySelector('#detail').open && document.querySelector('#detail').getBoundingClientRect().left>=0 && document.querySelector('#detail').getBoundingClientRect().right<=innerWidth && document.querySelector('#detail').scrollWidth<=document.querySelector('#detail').clientWidth",
    );
    await click(".close");
  }
  for (const selected of ["de", "en"]) {
    await language(selected);
    await click('.nav[data-tab="item"]');
    await click("[data-reset]");
    await search("Lolipop");
    await check(
      `${selected} wiki spelling alias resolves Lollipop`,
      "document.querySelector('#results').textContent.includes('Lollipop')",
    );
    await search("Pajamas");
    await click(".entry");
    await check(
      `${selected} outfit is identified as appearance with documented sources`,
      "document.querySelector('#detail').textContent.includes('Clothing House') && document.querySelector('#detail a[href*=ranchstory]') && !document.querySelector('#detail .attribute-grid') && (document.querySelector('#detail').textContent.includes('Inventargegenstand') || document.querySelector('#detail').textContent.includes('inventory item'))",
    );
    await click(".close");
    await search("Cheap Hoe");
    await click(".entry");
    await check(
      `${selected} supplementary equipment attributes are visible`,
      "document.querySelector('#detail .attribute-grid')?.textContent.includes('ATK') && document.querySelector('#detail .attribute-grid')?.textContent.includes('+1')",
    );
    await click(".close");
    await click("footer [data-sources]");
    await check(
      `${selected} item-index audit is linked`,
      "document.querySelector('#detail a[href*=item-list-audit]') && document.querySelector('#detail').textContent.includes('1064')",
    );
    await click(".close");
  }
  await navigate(
    "?tab=crafting&lang=de#craft-max-guide",
    "document.querySelector('#craft-max-guide') && document.querySelector('.nav[data-tab=crafting]')?.getAttribute('aria-pressed')==='true'",
  );
  await wait(
    "location.hash==='#craft-max-guide' && document.querySelector('#craft-max-guide').getBoundingClientRect().top<80 && window.scrollY>0",
  );
  for (const selected of ["de", "en"]) {
    await language(selected);
    await check(
      `${selected} crafting and forging maximum guides have sources`,
      "document.querySelector('#max-crafting a[href*=Crafting_]') && document.querySelector('#max-forging a[href*=Forging_]') && document.querySelector('#craft-max-guide').textContent.includes('200 / 225')",
    );
    for (const target of [
      "ATK",
      "M.ATK",
      "DEF",
      "M.DEF",
      "STR",
      "VIT",
      "INT",
    ]) {
      await evaluate(
        `document.querySelector('#max-target').value=${JSON.stringify(target)};document.querySelector('#max-target').dispatchEvent(new Event('change',{bubbles:true}))`,
      );
      await check(
        `${selected} ${target} guide has nine upgrades`,
        "document.querySelectorAll('.craft-max-sequence tbody tr').length===9 && document.querySelectorAll('.craft-max-material').length>0",
      );
    }
    await click('[data-max-example="armor"]');
    await check(
      `${selected} armor example loads into simulator`,
      "document.querySelector('#craft-rarity-mode').value==='DEF' && document.querySelector('#craft-result .craft-bonus-summary').textContent.includes('150 / 150') && document.querySelectorAll('#craft-simulator .craft-upgrade-grid .craft-slot-filled').length===9",
    );
    await evaluate(
      "document.querySelector('#craft-rarity-mode').value='unknown';document.querySelector('#craft-rarity-mode').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await check(
      `${selected} rarity destination change persists`,
      "document.querySelector('#craft-rarity-mode').value==='unknown' && JSON.parse(localStorage.getItem('rf4-crafting-v1')).rarityMode==='unknown'",
    );
    await click("[data-max-apply]");
    await check(
      `${selected} nine guide upgrades apply without losing ingredients`,
      "document.querySelectorAll('#craft-simulator .craft-upgrade-grid .craft-slot-filled').length===9 && document.querySelector('#craft-result .craft-bonus-summary').textContent.includes('150 / 150')",
    );
    await click(".craft-max-material");
    await check(
      `${selected} guide material opens item details`,
      "document.querySelector('#detail').open && document.querySelector('#detail h2').textContent.length>0",
    );
    await click(".close");
    for (const width of [320, 390, 768, 1440]) {
      await viewport(width);
      await evaluate(
        "document.querySelector('#craft-max-guide').scrollIntoView({block:'start'});document.querySelector('.craft-max-limitations').open=true",
      );
      await check(
        `${selected} maximum guide responsive at ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && document.querySelector('#craft-max-guide').getBoundingClientRect().right<=innerWidth && document.querySelector('#max-target').getBoundingClientRect().right<=innerWidth && document.querySelector('#craft-rarity-mode').getBoundingClientRect().right<=innerWidth",
      );
      if (selected === "de" && [390, 1440].includes(width))
        await screenshot(`max-guide-${width}`);
    }
    for (const width of [801, 820, 1024, 1440, 1920]) {
      await viewport(width);
      await check(
        `${selected} desktop navigation stays on one line at ${width}px`,
        "(()=>{const sidebar=document.querySelector('.sidebar');return sidebar.getBoundingClientRect().width===304 && document.querySelector('.workspace').getBoundingClientRect().left===sidebar.getBoundingClientRect().right && [...document.querySelectorAll('.nav b')].every(label=>{const range=document.createRange();range.selectNodeContents(label);return range.getClientRects().length===1 && label.closest('.nav').scrollWidth<=label.closest('.nav').clientWidth}) && document.documentElement.scrollWidth<=innerWidth})()",
      );
    }
    await click('[data-max-example="weapon"]');
    await check(
      `${selected} forging example replaces armor plan`,
      "!document.querySelector('#craft-rarity-mode') && document.querySelector('#craft-result .craft-bonus-summary').textContent.includes('150 / 150') && document.querySelector('#max-target').value==='ATK'",
    );
  }
  const supplyData = JSON.parse(
    readFileSync(new URL("../public/data.json", import.meta.url)),
  );
  const supplyContext = createCraftingContext(supplyData);
  const supplyRecipe = supplyContext.recipes.find(
    (recipe) => recipe.name === "Broadsword",
  );
  const supplyPlan = newCraftingPlan(supplyContext, supplyRecipe.id);
  const supplySlot = (name, level = 1) => ({
    itemId: supplyContext.byName.get(name).id,
    level,
  });
  supplyPlan.materials[0] = supplySlot("Iron");
  supplyPlan.materials[1] = supplySlot("Cheap Cloth");
  supplyPlan.materials[2] = supplySlot("Cheap Cloth", 10);
  supplyPlan.upgrades[0] = supplySlot("Cheap Cloth");
  supplyPlan.upgrades[1] = supplySlot("10-Fold Steel", 10);
  await evaluate(
    `localStorage.setItem('rf4-crafting-v1',${JSON.stringify(JSON.stringify(supplyPlan))})`,
  );
  await navigate(
    "?tab=crafting&lang=de#craft-supplies",
    "document.querySelector('#craft-supplies .supply-card')",
  );
  for (const selected of ["de", "en"]) {
    await language(selected);
    await check(
      `${selected} supplies include quantities, target levels, locations and drop rates`,
      "document.querySelectorAll('#craft-supplies .supply-card').length===4 && document.querySelector('#craft-supplies').textContent.includes('12%') && document.querySelector('#craft-supplies').textContent.includes('Leon Karnak') && document.querySelector('#craft-supplies').textContent.includes('Yokmir') && [...document.querySelectorAll('#craft-supplies .supply-quantity')].some(e=>e.textContent.includes('2 ×'))",
    );
    for (const width of [320, 390, 768, 1440]) {
      await viewport(width);
      await evaluate(
        "document.querySelector('#craft-supplies').scrollIntoView({block:'start'})",
      );
      await check(
        `${selected} material sources responsive at ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && document.querySelector('#craft-supplies').getBoundingClientRect().right<=innerWidth",
      );
      if (selected === "de" && [390, 1440].includes(width))
        await screenshot(`material-sources-${width}`);
    }
    await click("#craft-supplies .supply-monsters .supply-item");
    await check(
      `${selected} supply monster opens details`,
      "document.querySelector('#detail').open && document.querySelector('#detail h2') && document.querySelector('#detail a[href*=Hover_Soldier]')",
    );
    await click(".close");
    await viewport(390);
    await click(".craft-recipe-meta [data-open]");
    await check(
      `${selected} recipe has inline sources and group alternatives`,
      "document.querySelector('#detail .recipe-supplies .supply-alternative') && document.querySelector('#detail .supply-monsters')",
    );
    await evaluate(
      "document.querySelector('#detail .recipe-supplies .supply-alternative').open=true",
    );
    await check(
      `${selected} recipe sources fit mobile`,
      "document.querySelector('#detail').scrollWidth<=document.querySelector('#detail').clientWidth",
    );
    await click(".close");
  }
  await navigate(
    "?tab=crafting&lang=de#special-staff",
    "document.querySelector('#special-staff')?.open",
  );
  await check(
    "special tutorial deep link opens and preserves the selected tutorial",
    "location.hash==='#special-staff' && document.querySelector('#special-staff').open",
  );
  for (const selected of ["de", "en"]) {
    await language(selected);
    await check(
      `${selected} eight special tutorials have material-plan buttons`,
      "document.querySelectorAll('.special-tutorial').length===8 && document.querySelectorAll('[data-special-plan]').length===8",
    );
    await click('.special-jumps a[href="#special-apple"]');
    await check(
      `${selected} tutorial shortcut opens its steps`,
      "document.querySelector('#special-apple').open && document.querySelector('#special-apple .special-source-body').childElementCount===0",
    );
    await evaluate(
      "document.querySelector('#special-apple [data-special-sources]').open=true",
    );
    await wait(
      "document.querySelector('#special-apple .special-source-body').childElementCount>0",
    );
    await check(
      `${selected} tutorial material locations and recipes expand inline`,
      "document.querySelector('#special-apple .special-source-body').textContent.includes('Typhoon') && document.querySelector('#special-apple .recipe-supplies') && document.querySelector('#special-apple a[href*=Object_X]')",
    );
    await click("#special-apple .special-material");
    await check(
      `${selected} tutorial material links open item details`,
      "document.querySelector('#detail').open",
    );
    await click(".close");
    for (const width of [320, 390, 768, 820, 1440]) {
      await viewport(width);
      await evaluate(
        "document.querySelector('#special-apple').scrollIntoView({block:'start'})",
      );
      await check(
        `${selected} special tutorials and inline sources fit ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && document.querySelector('#special-apple').getBoundingClientRect().right<=innerWidth",
      );
      if (selected === "de" && [390, 1440].includes(width))
        await screenshot(`craft-specials-${width}`);
    }
    for (const id of [
      "travel",
      "battle",
      "reach",
      "apple",
      "squeek",
      "light",
      "staff",
      "loot",
    ]) {
      await evaluate(`document.querySelector('#special-${id}').open=true`);
      await click(`[data-special-plan="${id}"]`);
      await check(
        `${selected} ${id} material plan loads and persists`,
        "JSON.parse(localStorage.getItem('rf4-crafting-v1')).recipeId===document.querySelector('#craft-recipe').value && document.querySelector('#craft-supplies .supply-card') && document.querySelector('#craft-save-status').textContent.length>0",
      );
      if (id === "travel")
        await check(
          `${selected} accessory plan has three creation inheritances`,
          "JSON.parse(localStorage.getItem('rf4-crafting-v1')).materials.filter(slot=>slot.inherit).length===3 && document.querySelectorAll('.craft-upgrade-grid .craft-slot-filled').length===0",
        );
      if (id === "apple")
        await check(
          `${selected} Object X apple contributes positive STR`,
          "document.querySelector('[data-craft-stat=STR]').textContent==='100'",
        );
      if (id === "light")
        await check(
          `${selected} Light Ore override is explicitly partial`,
          "document.querySelector('#craft-result .craft-warnings').textContent.includes('Light Ore') && /Teilberechnung|Partial calculation/.test(document.querySelector('#craft-result .craft-kicker').textContent)",
        );
      if (id === "squeek")
        await check(
          `${selected} one-damage effect is explained with the result`,
          "document.querySelector('#craft-result .craft-warnings').textContent.includes('Scrap Metal+')",
        );
      if (id === "staff")
        await check(
          `${selected} staff charges are excluded from numerical result`,
          "/Stab-Aufladeangriffe|staff charge attacks/.test(document.querySelector('#craft-result .craft-warnings').textContent)",
        );
    }
  }
  for (const selected of ["de", "en"]) {
    await viewport(1440);
    await language(selected);
    await click('.nav[data-tab="fishing"]');
    await click("[data-fishing-reset]");
    await check(
      `${selected} location view lists all pictured catches without a profile filter`,
      "document.querySelectorAll('.fishing-card').length===38 && !document.querySelector('#fish-profile') && document.querySelectorAll('.fishing-item img').length===38",
    );
    await check(
      `${selected} fishing has location photos and schematic shadow graphics`,
      "document.querySelectorAll('.fishing-location-gallery img').length===3 && document.querySelector('.fishing-card .fish-shadow') && document.querySelector('.fishing-shadow-guide')",
    );
    await click(".fishing-location-gallery [data-fishing-photo]");
    await wait(
      "document.querySelector('#fishing-photo-dialog').open && document.querySelector('#fishing-photo-dialog > img').naturalWidth>0",
    );
    await check(
      `${selected} fishing photos enlarge in an accessible dialog`,
      "document.querySelector('#fishing-photo-dialog').getAttribute('aria-label').length>0 && document.querySelector('#fishing-photo-dialog > img').naturalWidth===1920",
    );
    await click("[data-photo-close]");
    await evaluate(
      "document.querySelector('#fish-spot').value='spot-16';document.querySelector('#fish-spot').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await check(
      `${selected} field locations disable the calendar-season filter`,
      "document.querySelector('#fish-season').disabled && document.querySelectorAll('.fishing-card').length===5",
    );
    await click('[data-fishing-view="rates"]');
    await evaluate(
      "document.querySelector('#fish-profile').value='11';document.querySelector('#fish-profile').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await evaluate(
      "document.querySelector('#fish-query').focus();document.querySelector('#fish-query').value='Round Stone';document.querySelector('#fish-query').dispatchEvent(new Event('input',{bubbles:true}))",
    );
    await check(
      `${selected} profile view ignores the hidden Sand Pond location and preserves search focus`,
      "document.querySelectorAll('.fishing-card').length===1 && document.activeElement.id==='fish-query' && !document.querySelector('#fish-spot') && document.querySelector('#fishing-context').textContent.includes('Yokmir')",
    );
    await check(
      `${selected} numerical model is collapsed and distinguished from catch probability`,
      "!document.querySelector('.fishing-model').open && document.querySelector('.fishing-model').textContent.includes('%') && location.search.includes('fish-view=rates')",
    );
    await evaluate("document.querySelector('.fishing-model').open=true");
    await click(".fishing-item");
    await check(
      `${selected} fishing item details work`,
      "document.querySelector('#detail').open",
    );
    await click(".close");
    for (const width of [320, 390, 768, 820, 1440]) {
      await viewport(width);
      await check(
        `${selected} profile view responsive at ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.fishing-controls select,.fishing-card')].every(e=>e.getBoundingClientRect().right<=innerWidth)",
      );
    }
    await click("[data-fishing-reset]");
    await evaluate(
      "document.querySelector('#fish-spot').value='spot-1';document.querySelector('#fish-spot').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#fish-season').value='1';document.querySelector('#fish-season').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#fish-query').value='Cherry Salmon';document.querySelector('#fish-query').dispatchEvent(new Event('input',{bubbles:true}))",
    );
    await check(
      `${selected} contradictory town-season report is flagged`,
      "document.querySelectorAll('.fishing-card').length===1 && document.querySelector('.fishing-conflict')",
    );
    await click("[data-fishing-reset]");
    for (const width of [320, 390, 768, 820, 1440]) {
      await viewport(width);
      await check(
        `${selected} location view responsive at ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.fishing-controls select,.fishing-card')].every(e=>e.getBoundingClientRect().right<=innerWidth)",
      );
      if (selected === "de" && [390, 1440].includes(width))
        await screenshot(`fishing-reviewed-${width}`);
    }
  }
  await navigate(
    "?tab=fishing&lang=de&fish-profile=16&fish-version=3ds&fish-sort=frequency&fish-query=Masu",
    "document.querySelector('#fish-profile')?.value==='16'",
  );
  await check(
    "fishing shared filters survive reload",
    "document.querySelector('#fish-version').value==='3ds' && document.querySelector('#fish-sort').value==='frequency' && document.querySelector('#fish-query').value==='Masu' && document.querySelectorAll('.fishing-card').length===1",
  );
  await evaluate("localStorage.removeItem('rf4-shipping-v1')");
  await navigate(
    "?tab=shipping&lang=de",
    "document.querySelector('#shipping-progress progress')",
  );
  await check(
    "shipping checklist includes all entries and 60 pictured rows per page",
    "document.querySelector('#shipping-progress progress').max===1078 && document.querySelectorAll('.shipping-row').length===60 && document.querySelectorAll('.shipping-row > img').length===60",
  );
  const mushrooms = shippingEntries.filter(
    (entry) => entry.name === "Mushroom",
  );
  const firstShippingCheck = `#check-${mushrooms[0].id}`;
  const secondShippingCheck = `#check-${mushrooms[1].id}`;
  const shippingSearch = (query) =>
    evaluate(
      `document.querySelector('#shipping-query').value=${JSON.stringify(query)};document.querySelector('#shipping-query').dispatchEvent(new Event('input',{bubbles:true}))`,
    );
  await shippingSearch("Mushroom");
  await click(firstShippingCheck);
  await click(secondShippingCheck);
  await check(
    "shipping mushroom variants are separately checkable and saved",
    "document.querySelector('#shipping-progress progress').value===2 && document.querySelectorAll('.shipping-row input:checked').length===2 && JSON.parse(localStorage.getItem('rf4-shipping-v1')).checked.length===2",
  );
  await click(secondShippingCheck);
  await language("en");
  await check(
    "shipping checks and filters survive language switch",
    "document.querySelector('#shipping-progress progress').value===1 && document.querySelector('#shipping-query').value==='Mushroom' && document.querySelectorAll('.shipping-row input:checked').length===1",
  );
  await navigate(
    "?tab=shipping&lang=en",
    "document.querySelector('#shipping-progress progress')?.value===1",
  );
  await check(
    "shipping progress survives a page reload",
    "document.querySelector('#shipping-progress progress').value===1 && JSON.parse(decodeURIComponent(document.querySelector('#shipping-export').href.split(',').slice(1).join(','))).checked.length===1 && document.querySelector('#shipping-export').download.endsWith('.json')",
  );
  const extraShippingId = shippingEntries.find(
    (entry) => entry.canonicalName === "Broadsword",
  ).id;
  const importFile = (contents) =>
    evaluate(
      `(()=>{const input=document.querySelector('#shipping-import');const transfer=new DataTransfer();transfer.items.add(new File([${JSON.stringify(contents)}],'shipping-backup.json',{type:'application/json'}));input.files=transfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))})()`,
    );
  await importFile(shippingBackup(new Set([extraShippingId])));
  await wait("document.querySelector('#shipping-progress progress').value===2");
  await check(
    "shipping import merges without clearing existing checks",
    "JSON.parse(localStorage.getItem('rf4-shipping-v1')).checked.length===2 && document.querySelector('#shipping-save-status').textContent.includes('merged')",
  );
  await importFile("{}");
  await wait(
    "document.querySelector('#shipping-save-status').textContent.includes('not a valid')",
  );
  await check(
    "invalid shipping import preserves saved progress",
    "document.querySelector('#shipping-progress progress').value===2 && JSON.parse(localStorage.getItem('rf4-shipping-v1')).checked.length===2",
  );
  await importFile(shippingBackup(new Set()));
  await wait(
    "document.querySelector('#shipping-save-status').textContent.includes('merged')",
  );
  for (const selected of ["de", "en"]) {
    await language(selected);
    await shippingSearch("");
    await evaluate(
      "document.querySelector('#shipping-category').value='fish';document.querySelector('#shipping-category').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await check(
      `${selected} shipping fish category filter`,
      "document.querySelectorAll('.shipping-row').length===32",
    );
    await evaluate(
      "document.querySelector('#shipping-category').value='';document.querySelector('#shipping-category').dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('#shipping-status').value='shipped';document.querySelector('#shipping-status').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await check(
      `${selected} shipping completed filter`,
      "document.querySelectorAll('.shipping-row').length===2 && document.querySelectorAll('.shipping-row input:checked').length===2",
    );
    await evaluate(
      "document.querySelector('#shipping-status').value='remaining';document.querySelector('#shipping-status').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await check(
      `${selected} shipping remaining filter`,
      "document.querySelectorAll('.shipping-row').length===60 && document.querySelectorAll('.shipping-row input:checked').length===0",
    );
    await evaluate(
      "document.querySelector('#shipping-status').value='all';document.querySelector('#shipping-status').dispatchEvent(new Event('change',{bubbles:true}))",
    );
    await shippingSearch("Eisen");
    await check(
      `${selected} shipping supports German search`,
      "document.querySelector('#shipping-results').textContent.includes('Iron')",
    );
    await shippingSearch("");
    await check(
      `${selected} shipping controls have unique accessible identifiers`,
      "(()=>{const ids=[...document.querySelectorAll('#shipping-guide [id]')].map(e=>e.id);return new Set(ids).size===ids.length})()",
    );
    for (const width of [320, 390, 768, 820, 1440]) {
      await viewport(width);
      await check(
        `${selected} shipping responsive at ${width}px`,
        "document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.shipping-row,.shipping-controls select')].every(e=>e.getBoundingClientRect().right<=innerWidth)",
      );
      if (selected === "de" && [390, 1440].includes(width))
        await screenshot(`shipping-${width}`);
    }
    await click('[data-shipping-page="2"]');
    await check(
      `${selected} shipping pagination works`,
      "document.querySelector('.shipping-pagination span').textContent.includes('2 / 18')",
    );
    await click('[data-shipping-page="1"]');
    await click(".shipping-name button");
    await check(
      `${selected} shipping links to item details`,
      "document.querySelector('#detail').open",
    );
    await click(".close");
  }
  await wait("document.querySelector('#app').dataset.motionFps==='60'");
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "reduce" }],
  });
  await wait("document.querySelector('#app').dataset.motion==='reduced'");
  await click('.nav[data-tab="item"]');
  await check(
    "reduced motion keeps content usable without active animation styles",
    "document.querySelectorAll('#app [style*=will-change]').length===0 && document.querySelector('.entry')",
  );
  await send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value: "no-preference" }],
  });
  await wait("document.querySelector('#app').dataset.motion==='full'");
  await click('.nav[data-tab="home"]');
  await wait("document.querySelectorAll('#app [style*=will-change]').length>0");
  await check(
    "Anime.js uses one native transition for the clicked content surface",
    "document.querySelector('#app').dataset.motionFps==='60' && document.querySelectorAll('#app [style*=will-change]').length===1 && document.getAnimations().some(animation => animation.effect?.target===document.querySelector('#home'))",
  );
  await check(
    "content slides only from left to right without fading or scaling",
    "document.getAnimations().filter(animation => animation.effect?.target===document.querySelector('#home')).some(animation => { const frames=animation.effect.getKeyframes(); return frames[0].transform==='translateX(-24px)' && frames.at(-1).transform==='translateX(0px)' && frames.every(frame => frame.opacity===undefined); })",
  );
  await wait(
    "document.querySelectorAll('#app [style*=will-change]').length===0",
  );
  await evaluate("window.scrollTo(0, document.body.scrollHeight)");
  await evaluate(
    "new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))",
  );
  await check(
    "scrolling starts no card animations",
    "document.querySelectorAll('#app [style*=will-change]').length===0",
  );
  await click('.nav[data-tab="item"]');
  await wait(
    "document.querySelector('#directory').style.willChange==='transform'",
  );
  await evaluate(
    "window.__rf4QaSlide = document.getAnimations().find(animation => animation.effect?.target===document.querySelector('#directory'))",
  );
  await click('.nav[data-tab="recipe"]');
  await evaluate("new Promise(resolve => requestAnimationFrame(resolve))");
  await check(
    "rapid clicks reuse the current content transition",
    "document.getAnimations().includes(window.__rf4QaSlide) && document.querySelectorAll('#app [style*=will-change]').length===1",
  );
  await wait(
    "document.querySelectorAll('#app [style*=will-change]').length===0",
  );
  await send("Network.setBlockedURLs", { urls: ["*data.json*"] });
  await navigate(
    "?lang=en",
    "document.querySelector('#results')?.textContent.includes('The archive is currently unavailable.')",
  );
  await language("de");
  await check(
    "load failure switches language",
    "document.querySelector('#results').textContent.includes('Das Archiv ist gerade nicht erreichbar.') && document.querySelector('#total').textContent==='Daten nicht verfügbar'",
  );
  await send("Network.setBlockedURLs", { urls: [] });
  await navigate("?lang=en");
  assert.deepEqual(exceptions, [], "No uncaught runtime errors");
  console.log("PASS no uncaught runtime errors");
} finally {
  await send("Network.setBlockedURLs", { urls: [] });
  ws.close();
}
