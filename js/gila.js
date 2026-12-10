import { EDITION, UNRANKED, analyzeBlock, money, num } from "./gila-data.js";

const $ = (id) => document.getElementById(id);

const LAYERS = [
  ["reservation", "data/gric-reservation.geojson"],
  ["districts", "data/gric-districts.geojson"],
  ["river", "data/gric-river-locator.geojson"],
  ["pmip", "data/pmip-approximate.geojson"],
  ["enterprise", "data/grf-enterprise-approximate.geojson"],
  ["blocks", "data/sample-lease-blocks.geojson"],
];

const state = {
  blocks: [],
  selected: null,
  priceMode: "market",
  waterPrice: EDITION.waterDefault,
  sortKey: "perAcre",
  map: null,
  blockLayer: null,
  byId: new Map(),
};

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

function priceDigits(price) {
  if (price >= 20) return 0;
  if (price >= 2) return 2;
  return 3;
}

function loadJSON(url) {
  return fetch(url).then((res) => {
    if (!res.ok) throw new Error(url + " " + res.status);
    return res.json();
  });
}

function selectedBlock() {
  return state.blocks.find((b) => b.id === state.selected) || state.blocks[0];
}

function analysis() {
  const block = selectedBlock();
  if (!block) return null;
  return analyzeBlock(block, state.priceMode, state.waterPrice);
}

function styleBlock(feature) {
  const on = feature.properties.id === state.selected;
  return {
    color: on ? "#1a1a1a" : "#f4e2b0",
    weight: on ? 3.5 : 2,
    fillColor: on ? "#e2a14a" : "#c9843a",
    fillOpacity: on ? 0.55 : 0.28,
  };
}

function refreshBlockStyles() {
  if (!state.blockLayer) return;
  state.blockLayer.setStyle(styleBlock);
}

function selectBlock(id, fly) {
  if (!state.byId.has(id)) return;
  state.selected = id;
  const sel = $("block-select");
  if (sel && sel.value !== id) sel.value = id;
  refreshBlockStyles();
  render();
  if (fly && state.map) {
    const layer = state.byId.get(id);
    state.map.fitBounds(layer.getBounds(), { padding: [28, 28], maxZoom: 14 });
  }
}

function barChart(rows) {
  const max = Math.max(50, ...rows.map((r) => Math.abs(r.perBlockAcre)));
  const w = 720;
  const rowH = 32;
  const h = rows.length * rowH + 8;
  const plotL = 168;
  const plotR = 620;
  const mid = (plotL + plotR) / 2;
  const scale = mid - plotL - 6;
  const parts = rows.map((r, i) => {
    const y = 4 + i * rowH;
    const mag = (Math.abs(r.perBlockAcre) / max) * scale;
    const x = r.perBlockAcre >= 0 ? mid : mid - mag;
    const fill = r.perBlockAcre >= 0 ? "#2f6b45" : "#8c3a2f";
    return `
      <text x="4" y="${y + 18}" fill="#1c2430" font-size="13" font-family="Source Sans 3, Segoe UI, sans-serif">${esc(r.name)}</text>
      <rect x="${x.toFixed(1)}" y="${y + 6}" width="${Math.max(1, mag).toFixed(1)}" height="16" rx="2" fill="${fill}"></rect>
      <text x="${w - 8}" y="${y + 18}" text-anchor="end" fill="#1c2430" font-size="13" font-family="IBM Plex Mono, ui-monospace, monospace">${money(r.perBlockAcre)}</text>`;
  }).join("");
  return `
    <svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="Net return per block acre by crop">
      <line x1="${mid}" y1="2" x2="${mid}" y2="${h - 2}" stroke="#c4b49a" stroke-width="1"/>
      ${parts}
    </svg>`;
}

function sortedRows(a) {
  const rows = [...a.rows];
  const key = state.sortKey;
  rows.sort((x, y) => y[key] - x[key]);
  return rows;
}

function render() {
  const block = selectedBlock();
  const a = analysis();
  if (!block || !a) return;

  $("block-kicker").textContent = "Sample block · " + block.district;
  $("block-name").textContent = block.name;
  $("block-blurb").textContent = block.blurb;
  $("kpi-acres").textContent = num(a.acres, 0);
  $("kpi-af").textContent = num(a.allot, 0);
  $("kpi-duty").textContent = num(a.duty, 1);

  const rows = sortedRows(a);
  $("crop-chart").innerHTML = barChart(rows);
  $("crop-body").innerHTML = rows.map((r) => {
    const best = r.id === a.best.id ? " best" : "";
    return `<tr class="${best.trim()}">
      <td>${esc(r.name)}${r.marketIsBudget ? "" : ""}<span class="rank">#${r.rankAcre} /ac · #${r.rankAF} /AF</span></td>
      <td class="num">${money(r.price, priceDigits(r.price))}</td>
      <td class="num">${num(r.yield, r.yield >= 100 ? 0 : 1)} ${esc(r.unit)}</td>
      <td class="num">${num(r.af, 1)}</td>
      <td class="num ${r.perAcre >= 0 ? "pos" : "neg"}">${money(r.perAcre)}</td>
      <td class="num ${r.perAF >= 0 ? "pos" : "neg"}">${money(r.perAF)}</td>
      <td class="num">${num(r.fit * 100, 0)}%</td>
      <td class="num ${r.perBlockAcre >= 0 ? "pos" : "neg"}">${money(r.perBlockAcre)}</td>
    </tr>`;
  }).join("");

  $("rent-range").textContent = money(a.low) + " – " + money(a.high);
  $("rent-ceiling").textContent = money(a.capacity);
  $("rent-comparable").textContent = money(EDITION.cashRentComparable);
  const bestName = a.best.name;
  const fitNote = a.best.fit < 0.999
    ? ` The allotment covers ${num(a.best.fit * 100, 0)}% of the block in ${bestName}, so the rest of the acre is treated as idle.`
    : ` The allotment covers a full stand of ${bestName}.`;
  $("rent-method").textContent =
    `Capacity is the best crop on this block after the water limit is applied: ${bestName} at ${money(a.best.perBlockAcre)} per block acre.` +
    fitNote +
    " The fair-rent range is 25% to 50% of that capacity. The low end leaves the tenant most of the return for management and risk. The high end splits it in half. The ceiling is the whole capacity: the most a tenant could pay and still break even, with nothing left over. " +
    "Operating cost comes from the University of Arizona Yuma 2026 budgets with the $250 cash-rent line removed and the budget's irrigation charge left in. " +
    "That water charge is $45 per acre-foot in a Yuma budget, not a P-MIP or GRIIDD rate. A higher Community water charge would lower this range. " +
    "This is an indicator for a fair-annual-rental conversation under 25 CFR 162.222. It is not an appraisal and not a BIA valuation.";

  $("farm-per").textContent = money(a.farmPerAcre);
  $("farm-total").textContent = money(a.farmTotal);
  $("water-per").textContent = money(a.waterPerAcre);
  $("water-total").textContent = money(a.waterTotal);
  $("water-price-label").textContent = money(state.waterPrice);
  const gap = a.waterTotal - a.farmTotal;
  const ahead = gap > 0
    ? `Leasing or conserving the water is ahead of farming by ${money(gap)} on the block (${money(gap / a.acres)} per acre).`
    : gap < 0
      ? `Farming the best crop is ahead of leasing the water by ${money(-gap)} on the block (${money(-gap / a.acres)} per acre).`
      : "Farming the best crop and leasing the water come out even on this block.";
  $("compare-line").textContent =
    `${ahead} Farming value is ${bestName}'s residual after operating costs, spread across every acre of the block. Water value is the allotment times ${money(state.waterPrice)} per acre-foot.`;

  const maxBar = Math.max(Math.abs(a.farmPerAcre), a.waterPerAcre, 1);
  $("bar-farm").style.width = Math.max(2, (Math.abs(a.farmPerAcre) / maxBar) * 100) + "%";
  $("bar-farm").style.background = a.farmPerAcre >= 0 ? "#2f6b45" : "#8c3a2f";
  $("bar-water").style.width = Math.max(2, (a.waterPerAcre / maxBar) * 100) + "%";

  $("sheet-block").textContent = block.name;
  $("sheet-district").textContent = block.district;
  $("sheet-water").textContent = num(a.allot, 0) + " AF · " + num(a.duty, 1) + " AF/acre";
  $("sheet-line").textContent = ahead;
  $("sheet-crop").textContent = bestName;
  $("sheet-price").textContent = state.priceMode === "budget" ? "UA budget prices" : "Ag Compass board prices";
  $("sheet-wp").textContent = money(state.waterPrice) + "/AF";

  $("crop-note").textContent = a.best.note;
  $("price-mode-note").textContent = state.priceMode === "budget"
    ? "Budget prices are the prices written in the Yuma 2026 budgets: alfalfa $200/ton, cotton $0.82/lb, durum $8.00/bu, winter wheat $7.50/bu. Barley and sorghum match the board because no separate market price was on it."
    : "Board prices match the Ag Compass plant board: NASS Arizona alfalfa $210/ton, U.S. cotton $0.733/lb, and U.S. all wheat $6.30/bu for durum and winter wheat. Barley and sorghum stay on the budget price.";
}

function fillSelect() {
  const sel = $("block-select");
  sel.innerHTML = state.blocks.map((b) =>
    `<option value="${esc(b.id)}">${esc(b.name)} — ${esc(b.district)}</option>`
  ).join("");
  sel.value = state.selected;
}

function wireControls() {
  $("block-select").addEventListener("change", (e) => selectBlock(e.target.value, true));
  $("water-price").addEventListener("input", (e) => {
    const v = Number(e.target.value);
    state.waterPrice = Number.isFinite(v) && v >= 0 ? v : 0;
    render();
  });
  document.querySelectorAll("[data-price-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.priceMode = btn.dataset.priceMode;
      document.querySelectorAll("[data-price-mode]").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      render();
    });
  });
  document.querySelectorAll("[data-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sortKey = btn.dataset.sort;
      document.querySelectorAll("[data-sort]").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      render();
    });
  });
  $("print-btn").addEventListener("click", () => window.print());
  $("print-btn-2").addEventListener("click", () => window.print());
  $("zoom-fields").addEventListener("click", () => {
    state.map.setView([33.07, -111.82], 12);
  });
  $("zoom-reservation").addEventListener("click", () => {
    const layer = state.map._gricReservation;
    if (layer) state.map.fitBounds(layer.getBounds(), { padding: [16, 16] });
  });
}

function addOverlay(map, name, data) {
  if (name === "reservation") {
    const layer = L.geoJSON(data, {
      style: { color: "#f6f1e6", weight: 3, fillOpacity: 0, dashArray: "6 5" },
    }).bindTooltip("Gila River Indian Reservation", { sticky: true });
    map._gricReservation = layer;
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
        const p = f.properties;
        layer.bindTooltip(
          `<strong>${esc(p.label)}</strong><br>${num(p.acres, 0)} acres · Census boundary`,
          { sticky: true }
        );
      },
    });
  }
  if (name === "river") {
    return L.geoJSON(data, {
      style: { color: "#7ec8d4", weight: 3, opacity: 0.9 },
    }).bindTooltip("Gila River locator — approximate", { sticky: true });
  }
  if (name === "pmip") {
    return L.geoJSON(data, {
      style: { color: "#1a6f8a", weight: 1.5, fillColor: "#3aa0c0", fillOpacity: 0.22 },
      onEachFeature: (f, layer) => {
        const p = f.properties;
        layer.bindTooltip(
          `<strong>${esc(p.name)}</strong><br>Approximate · ${num(p.acres, 0)} acres<br>${esc(p.blurb)}`,
          { sticky: true }
        );
      },
    });
  }
  if (name === "enterprise") {
    return L.geoJSON(data, {
      style: { color: "#f0d78c", weight: 2.5, dashArray: "8 5", fillColor: "#e6c36a", fillOpacity: 0.18 },
      onEachFeature: (f, layer) => {
        layer.bindTooltip(
          `<strong>${esc(f.properties.name)}</strong><br>Approximate · ${num(f.properties.acres, 0)} acres`,
          { sticky: true }
        );
      },
    });
  }
  const layer = L.geoJSON(data, {
    style: styleBlock,
    onEachFeature: (f, lyr) => {
      const p = f.properties;
      state.blocks.push(p);
      state.byId.set(p.id, lyr);
      lyr.bindTooltip(`${esc(p.name)}<br><span>SAMPLE · ${num(p.acres, 0)} ac</span>`, {
        permanent: false,
        direction: "center",
        className: "block-label",
      });
      lyr.on("click", () => selectBlock(p.id, false));
    },
  });
  state.blockLayer = layer;
  return layer;
}

function initMap(collections) {
  const imagery = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
      maxZoom: 19,
    }
  );
  const topo = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    {
      attribution: "Tiles &copy; Esri — Esri, DeLorme, NAVTEQ, TomTom, Intermap, iPC, USGS, FAO, NPS, NRCAN, GeoBase, Kadaster NL, Ordnance Survey, Esri Japan, METI, Esri China (Hong Kong), and the GIS User Community",
      maxZoom: 19,
    }
  );
  const map = L.map("map", {
    layers: [imagery],
    scrollWheelZoom: true,
    zoomControl: true,
  }).setView([33.07, -111.82], 12);
  state.map = map;

  const overlays = {};
  const order = ["pmip", "enterprise", "districts", "reservation", "river", "blocks"];
  order.forEach((name) => {
    overlays[name] = addOverlay(map, name, collections[name]).addTo(map);
  });

  const toggle = (name, on) => {
    if (on) overlays[name].addTo(map);
    else map.removeLayer(overlays[name]);
  };
  document.querySelectorAll("[data-layer]").forEach((box) => {
    box.addEventListener("change", () => toggle(box.dataset.layer, box.checked));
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
      document.querySelectorAll("[data-basemap]").forEach((b) => {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
    });
  });

  state.blocks.sort((a, b) => a.name.localeCompare(b.name));
  state.selected = state.byId.has("sacaton-fields") ? "sacaton-fields" : state.blocks[0].id;
  fillSelect();
  refreshBlockStyles();
  render();
  const syncLabels = () => {
    const show = map.getZoom() >= 11;
    state.blockLayer.eachLayer((lyr) => {
      if (show) lyr.openTooltip();
      else lyr.closeTooltip();
    });
  };
  map.on("zoomend", syncLabels);
  const home = state.byId.get(state.selected);
  if (home) map.fitBounds(home.getBounds().pad(0.6), { maxZoom: 13 });
  syncLabels();
}

function fillStatic() {
  $("sheet-date").textContent = new Date().toLocaleDateString("en-US", {
    timeZone: "America/Phoenix",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  $("unranked").innerHTML = UNRANKED.map((u) =>
    `<li><strong>${esc(u.name)}.</strong> ${esc(u.why)}</li>`
  ).join("");
  $("water-price").value = String(EDITION.waterDefault);
}

async function main() {
  fillStatic();
  wireControls();
  try {
    const entries = await Promise.all(LAYERS.map(async ([name, url]) => [name, await loadJSON(url)]));
    initMap(Object.fromEntries(entries));
  } catch (err) {
    $("map-error").hidden = false;
    $("map-error").textContent = "The map files did not load. The lease math still runs if you reload once the files are available. " + err.message;
  }
}

main();
