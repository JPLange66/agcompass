import {
  STORAGE_KEY, COST_FIELDS, CROPS, EDITION,
  calcBlock, calcFarm, cropById, defaultsFor, sampleBlocks, emptyBlock, cloneState,
  money, num,
} from "./gila-data.js";

const $ = (id) => document.getElementById(id);
const LAYERS = [
  ["reservation", "data/gric-reservation.geojson"],
  ["districts", "data/gric-districts.geojson"],
  ["river", "data/gric-river-locator.geojson"],
  ["pmip", "data/pmip-approximate.geojson"],
  ["enterprise", "data/grf-enterprise-approximate.geojson"],
  ["blocks", "data/sample-lease-blocks.geojson"],
];

let app = loadApp();
let filling = false;
const mapState = { map: null, byId: new Map(), blockLayer: null, reservation: null, live: false };

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function phone() {
  return window.matchMedia("(max-width: 800px)").matches;
}

function today() {
  return new Date().toLocaleDateString("en-US", {
    timeZone: "America/Phoenix", year: "numeric", month: "long", day: "numeric",
  });
}

function freshApp() {
  const blocks = sampleBlocks();
  return cloneState(blocks, { selectedId: "sacaton-fields", preparedBy: "", reportDate: "", reportNotes: "" });
}

function loadApp() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshApp();
    const data = JSON.parse(raw);
    if (!Array.isArray(data.blocks) || data.blocks.length === 0) return freshApp();
    data.blocks.forEach((b) => {
      const d = defaultsFor(b.cropId || "alfalfa");
      b.costs = { ...d.costs, ...(b.costs || {}) };
      if (b.includeInReport == null) b.includeInReport = true;
      if (!b.id) b.id = emptyBlock().id;
    });
    if (!data.blocks.some((b) => b.id === data.selectedId)) data.selectedId = data.blocks[0].id;
    return data;
  } catch {
    return freshApp();
  }
}

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(app)); } catch { /* private mode */ }
}

function selected() {
  return app.blocks.find((b) => b.id === app.selectedId) || app.blocks[0];
}

function cropLabel(block) {
  const crop = cropById(block.cropId);
  if (block.cropId === "custom" && block.customName) return block.customName;
  return crop.name;
}

function priceDigits(price) {
  if (price >= 20) return 2;
  if (price >= 2) return 2;
  return 3;
}

function buildForm() {
  const costs = COST_FIELDS.map(([key, label]) => `
    <label class="field">${esc(label)}
      <input name="cost-${key}" type="number" min="0" step="0.01" inputmode="decimal">
    </label>`).join("");
  const options = CROPS.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  $("block-form").innerHTML = `
    <div class="form-head">
      <h3>This block</h3>
      <button type="button" class="btn danger" id="delete-block">Delete block</button>
    </div>
    <div class="form-grid">
      <label class="field field-wide">Block name
        <input name="name" type="text" required>
      </label>
      <label class="field">Crop
        <select name="cropId">${options}</select>
      </label>
      <label class="field" id="custom-wrap">Your crop name
        <input name="customName" type="text" placeholder="Name on the report">
      </label>
      <label class="field">Acres
        <input name="acres" type="number" min="0" step="0.1" inputmode="decimal">
      </label>
      <label class="field">Yield per acre <span class="unit" id="yield-unit"></span>
        <input name="yield" type="number" min="0" step="0.01" inputmode="decimal">
      </label>
      <label class="field">Price per unit
        <input name="price" type="number" min="0" step="0.001" inputmode="decimal">
      </label>
      <label class="field">Unit
        <input name="unit" type="text">
      </label>
    </div>
    <p class="fine" id="crop-blurb"></p>
    <div class="price-row">
      <button type="button" class="btn" id="use-budget-price">Use the budget price</button>
      <button type="button" class="btn" id="use-board-price">Use the board price</button>
    </div>
    <h3 class="form-sub">Operating cost per acre</h3>
    <p class="fine">Fuel and repairs is the budget's machinery variable line, because that budget does not split diesel out. Equipment is machinery ownership. Cash rent is not in this list.</p>
    <div class="cost-grid">${costs}</div>
    <h3 class="form-sub">Water and rent</h3>
    <div class="form-grid">
      <label class="field">Water allotment, acre-feet
        <input name="allotAF" type="number" min="0" step="0.1" inputmode="decimal">
      </label>
      <label class="field">Water use, acre-feet per acre
        <input name="af" type="number" min="0" step="0.1" inputmode="decimal">
      </label>
      <label class="field">Irrigation charge, $ per acre-foot
        <input name="waterRate" type="number" min="0" step="0.01" inputmode="decimal">
      </label>
      <label class="field">Irrigation repairs, $ per acre
        <input name="waterRepair" type="number" min="0" step="0.01" inputmode="decimal">
      </label>
      <label class="field">Water value if leased or conserved, $ per acre-foot
        <input name="waterValue" type="number" min="0" step="1" inputmode="decimal">
      </label>
      <label class="field">Lease rent, $ per acre
        <input name="rentPerAcre" type="number" min="0" step="1" inputmode="decimal">
      </label>
    </div>
    <p class="fine">The irrigation charge is what the crop budget spends to apply water, $45 per acre-foot in the Yuma file. The water value is what the same acre-foot might bring if it were leased or conserved. The demo starts that at $200. They are different numbers on purpose.</p>
  `;
  $("block-form").addEventListener("input", onFormInput);
  $("block-form").addEventListener("change", onFormInput);
  $("delete-block").addEventListener("click", deleteBlock);
  $("use-budget-price").addEventListener("click", () => setPrice("priceBudget"));
  $("use-board-price").addEventListener("click", () => setPrice("priceMarket"));
  $("block-form").querySelector("[name=cropId]").addEventListener("change", onCropChange);
}

function fillForm() {
  const b = selected();
  if (!b) return;
  filling = true;
  const form = $("block-form");
  const set = (name, value) => {
    const el = form.querySelector(`[name="${name}"]`);
    if (el) el.value = value == null ? "" : String(value);
  };
  set("name", b.name);
  set("cropId", b.cropId);
  set("customName", b.customName || "");
  set("acres", b.acres);
  set("yield", b.yield);
  set("price", b.price);
  set("unit", b.unit || cropById(b.cropId).unit);
  set("allotAF", b.allotAF);
  set("af", b.af);
  set("waterRate", b.waterRate);
  set("waterRepair", b.waterRepair);
  set("waterValue", b.waterValue);
  set("rentPerAcre", b.rentPerAcre);
  for (const [key] of COST_FIELDS) set("cost-" + key, b.costs?.[key] || 0);
  const crop = cropById(b.cropId);
  $("yield-unit").textContent = b.unit ? "(" + b.unit + ")" : "";
  $("crop-blurb").textContent = crop.note || "";
  $("custom-wrap").hidden = b.cropId !== "custom";
  filling = false;
}

function readForm() {
  const b = selected();
  const form = $("block-form");
  const get = (name) => form.querySelector(`[name="${name}"]`)?.value ?? "";
  b.name = get("name");
  b.customName = get("customName");
  b.unit = get("unit");
  b.acres = get("acres");
  b.yield = get("yield");
  b.price = get("price");
  b.allotAF = get("allotAF");
  b.af = get("af");
  b.waterRate = get("waterRate");
  b.waterRepair = get("waterRepair");
  b.waterValue = get("waterValue");
  b.rentPerAcre = get("rentPerAcre");
  b.costs = b.costs || {};
  for (const [key] of COST_FIELDS) b.costs[key] = get("cost-" + key);
}

function onFormInput(event) {
  if (filling) return;
  if (event.target && event.target.name === "cropId") return;
  readForm();
  persist();
  renderList();
  renderResults();
  renderReport();
  styleBlocks();
}

function onCropChange() {
  if (filling) return;
  const b = selected();
  const d = defaultsFor($("block-form").querySelector("[name=cropId]").value);
  b.cropId = d.cropId;
  b.unit = d.unit;
  b.yield = d.yield;
  b.price = d.price;
  b.af = d.af;
  b.waterRate = d.waterRate;
  b.waterRepair = d.waterRepair;
  b.costs = d.costs;
  fillForm();
  persist();
  renderList();
  renderResults();
  renderReport();
}

function setPrice(which) {
  const b = selected();
  const crop = cropById(b.cropId);
  b.price = crop[which];
  fillForm();
  persist();
  renderResults();
  renderReport();
}

function selectBlock(id, fly) {
  if (!app.blocks.some((b) => b.id === id)) return;
  readForm();
  app.selectedId = id;
  persist();
  fillForm();
  renderList();
  renderResults();
  renderReport();
  styleBlocks();
  const layer = mapState.byId.get(id);
  if (fly && mapState.map && layer) {
    mapState.map.fitBounds(layer.getBounds(), { padding: [28, 28], maxZoom: 14 });
  }
}

function addBlock() {
  readForm();
  const b = emptyBlock();
  app.blocks.push(b);
  app.selectedId = b.id;
  persist();
  fillForm();
  renderList();
  renderResults();
  renderReport();
  styleBlocks();
  $("block-form").querySelector("[name=name]").focus();
}

function deleteBlock() {
  const i = app.blocks.findIndex((b) => b.id === app.selectedId);
  if (i < 0) return;
  app.blocks.splice(i, 1);
  if (!app.blocks.length) app.blocks.push(emptyBlock());
  app.selectedId = app.blocks[Math.max(0, i - 1)].id;
  persist();
  fillForm();
  renderList();
  renderResults();
  renderReport();
  styleBlocks();
}

function resetDemo() {
  localStorage.removeItem(STORAGE_KEY);
  app = freshApp();
  persist();
  $("prepared-by").value = "";
  $("report-date").value = "";
  $("report-notes").value = "";
  fillForm();
  renderList();
  renderResults();
  renderReport();
  styleBlocks();
  const layer = mapState.byId.get(app.selectedId);
  if (mapState.map && layer) mapState.map.fitBounds(layer.getBounds().pad(0.6), { maxZoom: 13 });
}

function rentWords(c) {
  if (c.capacity <= 0) {
    return "Operating costs are not covered, so the fair-rent range is $0. Rent above that is paid from something other than this crop.";
  }
  if (c.rentVsRange === "below") return "The rent you entered is under the low end of the fair-rent range.";
  if (c.rentVsRange === "above") return "The rent you entered is above the high end of the fair-rent range.";
  return "The rent you entered sits inside the fair-rent range.";
}

function waterWords(c) {
  const gap = c.waterAhead;
  if (gap > 0.5) return `Leasing or conserving the water is ahead of farming by ${money(gap)} on the block (${money(c.acres ? gap / c.acres : 0)} per acre).`;
  if (gap < -0.5) return `Farming is ahead of leasing the water by ${money(-gap)} on the block (${money(c.acres ? -gap / c.acres : 0)} per acre).`;
  return "Farming and leasing the water come out even on this block.";
}

function renderList() {
  $("block-list").innerHTML = app.blocks.map((b) => {
    const c = calcBlock(b);
    const on = b.id === app.selectedId ? " on" : "";
    const tag = b.sample ? "Sample" : "Yours";
    return `<button type="button" class="block-chip${on}" data-id="${esc(b.id)}" role="option" aria-selected="${b.id === app.selectedId}">
      <span class="chip-name">${esc(b.name || "Untitled")}</span>
      <span class="chip-meta">${tag} · ${num(c.acres, 0)} ac · ${esc(cropLabel(b))} · ${money(c.net)} /ac</span>
    </button>`;
  }).join("");
  $("include-list").innerHTML = app.blocks.map((b) => `
    <label><input type="checkbox" data-include="${esc(b.id)}" ${b.includeInReport ? "checked" : ""}> ${esc(b.name || "Untitled")}</label>
  `).join("");
}

function renderResults() {
  const b = selected();
  const c = calcBlock(b);
  const crop = cropById(b.cropId);
  const maxBar = Math.max(Math.abs(c.perBlockAcre), c.duty * c.waterValue, 1);
  const rows = [
    ["Gross revenue / acre", money(c.gross, 2)],
    ["Operating lines / acre", money(c.opexLines, 2)],
    ["Irrigation charge / acre", money(c.waterCharge, 2)],
    ["Total cost / acre", money(c.totalCost, 2)],
    ["Net before rent / acre", money(c.net, 2), c.net >= 0 ? "pos" : "neg"],
    ["Net per acre-foot", c.perAF == null ? "—" : money(c.perAF, 2), c.perAF >= 0 ? "pos" : "neg"],
    ["Break-even yield", c.beYield == null ? "—" : num(c.beYield, 2) + " " + (b.unit || "")],
    ["Break-even price", c.bePrice == null ? "—" : money(c.bePrice, priceDigits(c.bePrice))],
    ["Break-even yield with rent", c.beYieldRent == null ? "—" : num(c.beYieldRent, 2) + " " + (b.unit || "")],
    ["Acres the allotment can water", num(c.planted, 1) + " of " + num(c.acres, 1)],
  ];
  $("results").innerHTML = `
    <p class="kicker">${b.sample ? "Sample block" : "Your block"} · ${esc(b.district || "")}</p>
    <h3>${esc(b.name || "Untitled")}</h3>
    <p class="fine">${esc(cropLabel(b))} · ${esc(b.unit || crop.unit)}</p>
    <p class="big">${money(c.fairLow)} – ${money(c.fairHigh)}</p>
    <p class="fine">Fair rent per acre, 25% to 50% of the residual the allotment can support. Ceiling ${money(c.capacity, 0)} per acre. ${rentWords(c)}</p>
    <div class="compare">
      <div>
        <div class="compare-l">Farm this crop</div>
        <div class="compare-v">${money(c.farmTotal)}</div>
        <div class="fine">${money(c.perBlockAcre)} per leased acre</div>
        <div class="track"><div class="fill" style="width:${Math.max(2, Math.abs(c.perBlockAcre) / maxBar * 100)}%;background:${c.perBlockAcre >= 0 ? "#2f6b45" : "#8c3a2f"}"></div></div>
      </div>
      <div>
        <div class="compare-l">Lease or conserve the water</div>
        <div class="compare-v">${money(c.waterTotal)}</div>
        <div class="fine">${money(c.duty * c.waterValue)} per acre at ${money(c.waterValue)}/AF</div>
        <div class="track"><div class="fill water" style="width:${Math.max(2, (c.duty * c.waterValue) / maxBar * 100)}%"></div></div>
      </div>
    </div>
    <p class="verdict">${waterWords(c)}</p>
    <p class="fine">After the rent you entered (${money(c.rent)} / acre, ${money(c.rentTotal)} on the block), the tenant's position is ${money(c.tenantTotal)}.</p>
    <dl class="result-list">
      ${rows.map(([k, v, cls]) => `<div><dt>${k}</dt><dd class="${cls || ""}">${v}</dd></div>`).join("")}
    </dl>
  `;
  const temps = CROPS.filter((cropRow) => !cropRow.incomplete).map((cropRow) => {
    const d = defaultsFor(cropRow.id);
    const calc = calcBlock({
      ...d, acres: b.acres, allotAF: b.allotAF, waterValue: b.waterValue, rentPerAcre: 0, price: cropRow.priceMarket,
    });
    return { name: cropRow.name, calc };
  }).sort((a, b2) => b2.calc.perBlockAcre - a.calc.perBlockAcre);
  $("budget-table").innerHTML = `
    <table class="resp">
      <thead><tr><th>Crop</th><th class="num">Net / acre</th><th class="num">Net / AF</th><th class="num">Water fit</th><th class="num">Fair rent</th></tr></thead>
      <tbody>
        ${temps.map((row) => `<tr>
          <td data-label="Crop">${esc(row.name)}</td>
          <td class="num ${row.calc.net >= 0 ? "pos" : "neg"}" data-label="Net / acre">${money(row.calc.net)}</td>
          <td class="num" data-label="Net / AF">${row.calc.perAF == null ? "—" : money(row.calc.perAF)}</td>
          <td class="num" data-label="Water fit">${num(row.calc.fit * 100, 0)}%</td>
          <td class="num" data-label="Fair rent">${money(row.calc.fairLow)} – ${money(row.calc.fairHigh)}</td>
        </tr>`).join("")}
      </tbody>
    </table>`;
}

function renderFarmBar() {
  const farm = calcFarm(app.blocks);
  $("farm-bar").innerHTML = `
    <div><div class="kpi-v">${num(farm.acres, 0)}</div><div class="kpi-l">Acres, all blocks</div></div>
    <div><div class="kpi-v">${money(farm.farmTotal)}</div><div class="kpi-l">Farming value</div></div>
    <div><div class="kpi-v">${money(farm.waterTotal)}</div><div class="kpi-l">Water value</div></div>
    <div><div class="kpi-v">${money(farm.rentTotal)}</div><div class="kpi-l">Rent at the entered rates</div></div>
  `;
}

function reportBlocks() {
  return app.blocks.filter((b) => b.includeInReport);
}

function renderReport() {
  renderFarmBar();
  const chosen = reportBlocks();
  const farm = calcFarm(chosen);
  const date = app.reportDate || today();
  const who = app.preparedBy.trim() || "Not named";
  const detail = chosen.map((b) => {
    const c = calcBlock(b);
    const costRows = COST_FIELDS.map(([key, label]) =>
      `<tr><td>${esc(label)}</td><td class="num">${money(c.lines[key], 2)}</td></tr>`
    ).join("");
    return `<section class="report-block">
      <h3>${esc(b.name || "Untitled")} ${b.sample ? "<span class=\"sample-flag\">Sample</span>" : ""}</h3>
      <p class="fine">${esc(b.district || "")} · ${esc(cropLabel(b))} · ${num(c.acres, 1)} acres · allotment ${num(c.allot, 1)} AF · water use ${num(c.af, 2)} AF/acre</p>
      <div class="kpi-row">
        <div><div class="kpi-v">${money(c.gross)}</div><div class="kpi-l">Gross / acre</div></div>
        <div><div class="kpi-v">${money(c.totalCost)}</div><div class="kpi-l">Cost / acre</div></div>
        <div><div class="kpi-v">${money(c.net)}</div><div class="kpi-l">Net / acre</div></div>
        <div><div class="kpi-v">${money(c.fairLow)}–${money(c.fairHigh)}</div><div class="kpi-l">Fair rent / acre</div></div>
      </div>
      <p>${waterWords(c)} ${rentWords(c)} Entered rent ${money(c.rent)} per acre.</p>
      <p class="fine">Break-even yield ${c.beYield == null ? "—" : num(c.beYield, 2) + " " + esc(b.unit || "")} before rent, ${c.beYieldRent == null ? "—" : num(c.beYieldRent, 2)} including rent. Break-even price ${c.bePrice == null ? "—" : money(c.bePrice, 2)}.</p>
      <table class="cost-mini"><tbody>
        ${costRows}
        <tr><td>Irrigation charge</td><td class="num">${money(c.waterCharge, 2)}</td></tr>
      </tbody></table>
    </section>`;
  }).join("");
  const summaryRows = chosen.map((b) => {
    const c = calcBlock(b);
    return `<tr>
      <td data-label="Block">${esc(b.name || "Untitled")}</td>
      <td data-label="Crop">${esc(cropLabel(b))}</td>
      <td class="num" data-label="Acres">${num(c.acres, 0)}</td>
      <td class="num" data-label="Net / acre">${money(c.net)}</td>
      <td class="num" data-label="Fair rent">${money(c.fairLow)}–${money(c.fairHigh)}</td>
      <td class="num" data-label="Farm">${money(c.farmTotal)}</td>
      <td class="num" data-label="Water">${money(c.waterTotal)}</td>
    </tr>`;
  }).join("");
  $("hq-report").innerHTML = `
    <header class="sheet-head">
      <img src="assets/gila/gila-river-farms-logo.jpg" width="64" height="61" alt="">
      <div>
        <p class="eyebrow">Prepared for Gila River Farms · Farm HQ</p>
        <h2>Lease and water report</h2>
        <p class="sheet-meta">${esc(who)} · ${esc(date)} · <span class="demo-badge">Demo version</span></p>
      </div>
    </header>
    <p class="sheet-disclaimer">Demonstration prepared by Lange Global Marketing, LLC. Not affiliated with or endorsed by the Gila River Indian Community, Gila River Farms or Pima Leasing &amp; Financing. Sample data for illustration only.</p>
    ${app.reportNotes ? `<p class="report-notes"><strong>Notes.</strong> ${esc(app.reportNotes)}</p>` : ""}
    <h3>Whole-farm totals</h3>
    <div class="kpi-row">
      <div><div class="kpi-v">${farm.count}</div><div class="kpi-l">Blocks</div></div>
      <div><div class="kpi-v">${num(farm.acres, 0)}</div><div class="kpi-l">Acres</div></div>
      <div><div class="kpi-v">${money(farm.farmTotal)}</div><div class="kpi-l">Farming value</div></div>
      <div><div class="kpi-v">${money(farm.waterTotal)}</div><div class="kpi-l">Water value</div></div>
    </div>
    <p>Rent at the rates entered in the calculator: ${money(farm.rentTotal)}. Tenant position after that rent: ${money(farm.tenantTotal)}.</p>
    ${chosen.length ? "" : "<p>No blocks are checked for this report.</p>"}
    <div class="table-wrap">
      <table class="resp report-table">
        <thead><tr><th>Block</th><th>Crop</th><th class="num">Acres</th><th class="num">Net / acre</th><th class="num">Fair rent</th><th class="num">Farm</th><th class="num">Water</th></tr></thead>
        <tbody>${summaryRows}</tbody>
      </table>
    </div>
    ${detail}
    <h3>Assumptions</h3>
    <ul>
      <li>Operating costs start from University of Arizona Cooperative Extension az2178, Yuma County, January 2026. The $250 cash-rent line in that file is not in the cost. It is the sample rent, and you can change it.</li>
      <li>Fuel and repairs is the budget's machinery variable cost. Equipment is machinery ownership. Irrigation is $45 per acre-foot plus $3 an acre unless you change it.</li>
      <li>Net per acre is price times yield, minus those costs. It is what is left for land before rent.</li>
      <li>If the allotment cannot water the whole block, the unwatered acres are counted as idle. Fair rent is 25% to 50% of that block residual. It is a discussion figure for 25 CFR 162.222, not an appraisal.</li>
      <li>Water value defaults to $200 per acre-foot, the 2019 Reclamation payment at Quail Mesa. It is not a Gila River price. A real payment may be on consumptive use, which is less than the allotment.</li>
      <li>Prices are the Ag Compass board's November 11, 2026 snapshot unless you type another price or choose the budget price.</li>
    </ul>
    <p class="sheet-sign">Ag Compass demo · Gila River Farms edition · for a Pima Leasing &amp; Financing conversation · not an appraisal</p>
  `;
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function downloadCsv() {
  readForm();
  const headers = ["name", "sample", "district", "crop", "acres", "yield", "unit", "price",
    ...COST_FIELDS.map(([k]) => k), "allotAF", "afPerAcre", "waterRate", "waterRepair", "waterValue", "rentPerAcre",
    "grossPerAcre", "totalCostPerAcre", "netPerAcre", "netPerAF", "breakEvenYield", "breakEvenPrice",
    "fairLow", "fairHigh", "farmTotal", "waterTotal", "rentTotal"];
  const lines = [headers.join(",")];
  app.blocks.forEach((b) => {
    const c = calcBlock(b);
    const row = [
      b.name, b.sample ? "sample" : "added", b.district, cropLabel(b), c.acres, c.yieldAc, b.unit, c.price,
      ...COST_FIELDS.map(([k]) => c.lines[k]),
      c.allot, c.af, c.waterRate, c.waterRepair, c.waterValue, c.rent,
      c.gross, c.totalCost, c.net, c.perAF ?? "", c.beYield ?? "", c.bePrice ?? "",
      c.fairLow, c.fairHigh, c.farmTotal, c.waterTotal, c.rentTotal,
    ];
    lines.push(row.map(csvCell).join(","));
  });
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "gila-river-farms-demo.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function styleBlock(feature) {
  const on = feature.properties.id === app.selectedId;
  const alive = app.blocks.some((b) => b.id === feature.properties.id);
  return {
    color: on ? "#1a1a1a" : "#f4e2b0",
    weight: on ? 3.5 : 1.5,
    fillColor: alive ? (on ? "#e2a14a" : "#c9843a") : "#888",
    fillOpacity: alive ? (on ? 0.55 : 0.28) : 0.05,
  };
}

function styleBlocks() {
  if (mapState.blockLayer) mapState.blockLayer.setStyle(styleBlock);
}

function wireChrome() {
  $("block-list").addEventListener("click", (event) => {
    const btn = event.target.closest("[data-id]");
    if (btn) selectBlock(btn.dataset.id, true);
  });
  $("include-list").addEventListener("change", (event) => {
    const id = event.target.getAttribute("data-include");
    const b = app.blocks.find((x) => x.id === id);
    if (!b) return;
    b.includeInReport = event.target.checked;
    persist();
    renderReport();
  });
  $("add-block").addEventListener("click", addBlock);
  $("reset-demo").addEventListener("click", resetDemo);
  $("print-btn").addEventListener("click", () => window.print());
  $("print-btn-2").addEventListener("click", () => window.print());
  $("csv-btn").addEventListener("click", downloadCsv);
  $("prepared-by").addEventListener("input", (e) => { app.preparedBy = e.target.value; persist(); renderReport(); });
  $("report-date").addEventListener("input", (e) => { app.reportDate = e.target.value; persist(); renderReport(); });
  $("report-notes").addEventListener("input", (e) => { app.reportNotes = e.target.value; persist(); renderReport(); });
  $("zoom-fields").addEventListener("click", () => {
    const layer = mapState.byId.get("sacaton-fields") || mapState.byId.get(app.selectedId);
    if (layer) mapState.map.fitBounds(layer.getBounds().pad(0.6), { maxZoom: 13 });
    else mapState.map.setView([33.07, -111.82], 12);
  });
  $("zoom-reservation").addEventListener("click", () => {
    if (mapState.reservation) mapState.map.fitBounds(mapState.reservation.getBounds(), { padding: [16, 16] });
  });
  $("map-lock").addEventListener("click", () => setMapLive(!mapState.live));
}

function setMapLive(on) {
  const map = mapState.map;
  if (!map) return;
  mapState.live = on;
  if (on) map.dragging.enable();
  else if (phone()) map.dragging.disable();
  const btn = $("map-lock");
  btn.hidden = !phone();
  btn.textContent = on ? "Done panning" : "Tap to pan the map";
  btn.setAttribute("aria-pressed", on ? "true" : "false");
}

function loadJSON(url) {
  return fetch(url).then((res) => {
    if (!res.ok) throw new Error(url);
    return res.json();
  });
}

function addOverlay(map, name, data) {
  if (name === "reservation") {
    const layer = L.geoJSON(data, {
      style: { color: "#f6f1e6", weight: 3, fillOpacity: 0, dashArray: "6 5" },
    }).bindTooltip("Gila River Indian Reservation", { sticky: true });
    mapState.reservation = layer;
    return layer;
  }
  if (name === "districts") {
    const colors = ["#d4a017", "#c9843a", "#2f6b45", "#1e4d5c", "#8c3a2f", "#6b5a3e", "#3d4a6b"];
    return L.geoJSON(data, {
      style: (f) => ({
        color: colors[(f.properties.order - 1) % colors.length],
        weight: 2,
        fillColor: colors[(f.properties.order - 1) % colors.length],
        fillOpacity: 0.08,
      }),
      onEachFeature: (f, layer) => {
        layer.bindTooltip(`<strong>${esc(f.properties.label)}</strong><br>${num(f.properties.acres, 0)} acres · Census`, { sticky: true });
      },
    });
  }
  if (name === "river") {
    return L.geoJSON(data, { style: { color: "#7ec8d4", weight: 3, opacity: 0.9 } })
      .bindTooltip("Gila River locator — approximate", { sticky: true });
  }
  if (name === "pmip") {
    return L.geoJSON(data, {
      style: { color: "#1a6f8a", weight: 1.5, fillColor: "#3aa0c0", fillOpacity: 0.22 },
      onEachFeature: (f, layer) => {
        layer.bindTooltip(`<strong>${esc(f.properties.name)}</strong><br>Approximate`, { sticky: true });
      },
    });
  }
  if (name === "enterprise") {
    return L.geoJSON(data, {
      style: { color: "#f0d78c", weight: 2.5, dashArray: "8 5", fillColor: "#e6c36a", fillOpacity: 0.18 },
    }).bindTooltip("Gila River Farms area — approximate", { sticky: true });
  }
  const layer = L.geoJSON(data, {
    style: styleBlock,
    onEachFeature: (f, lyr) => {
      mapState.byId.set(f.properties.id, lyr);
      lyr.bindTooltip(`${esc(f.properties.name)}<br>SAMPLE`, { permanent: false, direction: "center", className: "block-label" });
      lyr.on("click", () => selectBlock(f.properties.id, false));
    },
  });
  mapState.blockLayer = layer;
  return layer;
}

function initMap(collections) {
  const imagery = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community", maxZoom: 19 }
  );
  const topo = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    { attribution: "Tiles &copy; Esri — Esri, DeLorme, NAVTEQ, TomTom, Intermap, iPC, USGS, FAO, NPS, NRCAN, GeoBase, Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), and the GIS User Community", maxZoom: 19 }
  );
  const map = L.map("map", {
    layers: [imagery],
    scrollWheelZoom: false,
    dragging: !phone(),
    tap: true,
  }).setView([33.07, -111.82], 12);
  mapState.map = map;
  mapState.live = !phone();
  const overlays = {};
  ["pmip", "enterprise", "districts", "reservation", "river", "blocks"].forEach((name) => {
    overlays[name] = addOverlay(map, name, collections[name]).addTo(map);
  });
  document.querySelectorAll("[data-layer]").forEach((boxEl) => {
    boxEl.addEventListener("change", () => {
      const name = boxEl.dataset.layer;
      if (boxEl.checked) overlays[name].addTo(map);
      else map.removeLayer(overlays[name]);
    });
  });
  document.querySelectorAll("[data-basemap]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const which = btn.dataset.basemap;
      if (which === "topo") {
        if (map.hasLayer(imagery)) map.removeLayer(imagery);
        if (!map.hasLayer(topo)) topo.addTo(map);
      } else {
        if (map.hasLayer(topo)) map.removeLayer(topo);
        if (!map.hasLayer(imagery)) imagery.addTo(map);
      }
      document.querySelectorAll("[data-basemap]").forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
    });
  });
  const syncLabels = () => {
    const show = map.getZoom() >= 11;
    mapState.blockLayer.eachLayer((lyr) => { if (show) lyr.openTooltip(); else lyr.closeTooltip(); });
  };
  map.on("zoomend", syncLabels);
  const home = mapState.byId.get(app.selectedId) || mapState.byId.get("sacaton-fields");
  if (home) map.fitBounds(home.getBounds().pad(0.6), { maxZoom: 13 });
  syncLabels();
  setMapLive(mapState.live);
  window.addEventListener("resize", () => {
    if (!mapState.live) setMapLive(false);
    map.invalidateSize();
  });
}

async function main() {
  buildForm();
  wireChrome();
  fillForm();
  renderList();
  renderResults();
  renderReport();
  try {
    const entries = await Promise.all(LAYERS.map(async ([name, url]) => [name, await loadJSON(url)]));
    initMap(Object.fromEntries(entries));
  } catch (err) {
    $("map-error").hidden = false;
    $("map-error").textContent = "The map did not load. The calculator still runs. " + err.message;
  }
}

main();
