/**
 * Gila River Farms demo calculator.
 *
 * Cost lines are the University of Arizona Yuma 2026 budgets (az2178),
 * the same file the Ag Compass plant board uses, split into the categories
 * a lessor can edit. Cash rent is not one of those lines. Irrigation water
 * is $45 per acre-foot plus $3 an acre of repairs, so changing acre-feet
 * moves only the water charge.
 *
 * Net per acre = price × yield − operating lines − water charge.
 * That net is the residual before land rent. Fair rent is 25% to 50% of
 * the residual that the block's allotment can actually support.
 */

export const STORAGE_KEY = "agcompass-gila-demo-v1";

export const COST_FIELDS = [
  ["seed", "Seed"],
  ["fertilizer", "Fertilizer"],
  ["chemicals", "Chemicals"],
  ["labor", "Labor"],
  ["fuel", "Fuel and repairs"],
  ["equipment", "Equipment"],
  ["custom", "Custom work"],
  ["overhead", "Overhead"],
];

export const EDITION = {
  asOf: "November 11, 2026, Arizona time",
  budget: "University of Arizona Cooperative Extension az2178, January 2026, Yuma County field-crop budgets",
  budgetUrl: "https://repository.arizona.edu/handle/10150/679419",
  waterDefault: 200,
  waterRate: 45,
  waterRepair: 3,
  rentLowShare: 0.25,
  rentHighShare: 0.5,
  cashRentComparable: 250,
};

function costs(partial) {
  const out = {};
  for (const [key] of COST_FIELDS) out[key] = partial[key] || 0;
  return out;
}

function crop(row) {
  return {
    waterRate: EDITION.waterRate,
    waterRepair: EDITION.waterRepair,
    incomplete: false,
    ...row,
    costs: costs(row.costs || {}),
  };
}

export const CROPS = [
  crop({
    id: "alfalfa",
    name: "Alfalfa hay",
    unit: "ton",
    yield: 9,
    af: 4,
    priceMarket: 210,
    priceBudget: 200,
    costs: { chemicals: 110, labor: 147.13, fuel: 7.64, equipment: 5.22, custom: 395.89, overhead: 430.31 },
    note: "Board price is NASS Arizona alfalfa, September 2026, $210/ton. Yield 9 tons and 4 acre-feet are the Yuma 2026 production budget. Overhead includes the $351.71 establishment charge.",
  }),
  crop({
    id: "cotton",
    name: "Upland cotton",
    unit: "lb lint",
    yield: 1400,
    af: 5,
    priceMarket: 0.733,
    priceBudget: 0.82,
    costs: { seed: 96, fertilizer: 142, chemicals: 187.01, labor: 220.77, fuel: 189.79, equipment: 98.04, custom: 218.54, overhead: 194.3 },
    note: "Board price is the U.S. upland cotton price, September 2026, $0.733/lb. Cottonseed is $0 in this budget. Custom work includes harvest, haul, aerial spray, and the cotton assessments.",
  }),
  crop({
    id: "durum",
    name: "Durum wheat",
    unit: "bushel",
    yield: 120,
    af: 3,
    priceMarket: 6.3,
    priceBudget: 8,
    costs: { seed: 73.6, fertilizer: 170, chemicals: 26, labor: 117.17, fuel: 79.44, equipment: 32.89, custom: 93, overhead: 85.84 },
    note: "Board price is U.S. all wheat, September 2026, $6.30/bu, because Arizona wheat was withheld. Budget price is $8.00/bu.",
  }),
  crop({
    id: "winter",
    name: "Winter wheat",
    unit: "bushel",
    yield: 120,
    af: 3,
    priceMarket: 6.3,
    priceBudget: 7.5,
    costs: { seed: 73.6, fertilizer: 170, chemicals: 26, labor: 117.17, fuel: 79.44, equipment: 32.89, custom: 93, overhead: 77.31 },
    note: "Same U.S. wheat board price as durum. Overhead is set so the lines match the Yuma 2026 winter-wheat total of $1,057.41 before the $250 rent.",
  }),
  crop({
    id: "barley",
    name: "Barley",
    unit: "bushel",
    yield: 120,
    af: 2.5,
    priceMarket: 4.89,
    priceBudget: 4.89,
    costs: { seed: 46.8, fertilizer: 138, chemicals: 47, labor: 105.6, fuel: 69.63, equipment: 28.14, custom: 90, overhead: 40.28 },
    note: "Price, yield, and costs are the Yuma 2026 barley budget. The Ag Compass board did not have a separate Arizona barley price.",
  }),
  crop({
    id: "sorghum",
    name: "Grain sorghum",
    unit: "bushel",
    yield: 100,
    af: 2.5,
    priceMarket: 5.6,
    priceBudget: 5.6,
    costs: { seed: 18, fertilizer: 88, chemicals: 47, labor: 124.77, fuel: 94.81, equipment: 38.85, custom: 90.8, overhead: 38.06 },
    note: "Price $5.60 and 100 bushels match the Ag Compass sorghum line. Costs are the Yuma 2026 sorghum budget.",
  }),
  crop({
    id: "chickpea",
    name: "Chickpeas",
    unit: "pound",
    yield: 0,
    af: 0,
    priceMarket: 0,
    priceBudget: 0,
    incomplete: true,
    note: "No current Arizona chickpea budget is in this app. Enter a yield, a price, water, and costs to include it.",
  }),
  crop({
    id: "citrus",
    name: "Citrus",
    unit: "carton",
    yield: 0,
    af: 0,
    priceMarket: 0,
    priceBudget: 0,
    incomplete: true,
    note: "Gila River Farms grows lemons, navels, grapefruit, and Minneolas. A grove is a multi-year cost. Enter this year's figures to include it.",
  }),
  crop({
    id: "pistachio",
    name: "Pistachio",
    unit: "pound",
    yield: 0,
    af: 0,
    priceMarket: 0,
    priceBudget: 0,
    incomplete: true,
    note: "Not on the farm's published crop list and not in the Yuma field budgets. Enter figures if you want it in the comparison.",
  }),
  crop({
    id: "olive",
    name: "Olives",
    unit: "ton",
    yield: 0,
    af: 0,
    priceMarket: 0,
    priceBudget: 0,
    incomplete: true,
    note: "Gila River Farms sells olive oil. No current Arizona olive budget was found. Enter this year's figures to include it.",
  }),
  crop({
    id: "custom",
    name: "Custom crop",
    unit: "unit",
    yield: 0,
    af: 0,
    priceMarket: 0,
    priceBudget: 0,
    incomplete: true,
    note: "Type your own yield, price, water, and costs.",
  }),
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || CROPS[CROPS.length - 1];
}

function pos(v) {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/,/g, ""));
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function money(n, digits = 0) {
  if (n == null || !Number.isFinite(n)) return "—";
  const sign = n < 0 ? "−" : "";
  const abs = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return sign + "$" + abs;
}

export function num(n, digits = 0) {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * One block. Rent is not inside operating cost.
 * Water charge = acre-feet per acre × water rate + repairs per acre.
 * If the allotment cannot cover the whole block, unsprinkled acres are idle at $0
 * and the residual per leased acre is scaled by that share.
 */
export function calcBlock(block) {
  const acres = pos(block.acres);
  const yieldAc = pos(block.yield);
  const price = pos(block.price);
  const af = pos(block.af);
  const allot = pos(block.allotAF);
  const waterValue = pos(block.waterValue);
  const waterRate = pos(block.waterRate);
  const waterRepair = pos(block.waterRepair);
  const rent = pos(block.rentPerAcre);
  const lines = {};
  let opexLines = 0;
  for (const [key] of COST_FIELDS) {
    const v = pos(block.costs?.[key]);
    lines[key] = v;
    opexLines += v;
  }
  const waterCharge = af * waterRate + waterRepair;
  const totalCost = opexLines + waterCharge;
  const gross = price * yieldAc;
  const net = gross - totalCost;
  const perAF = af > 0 ? net / af : null;
  const beYield = price > 0 ? totalCost / price : null;
  const bePrice = yieldAc > 0 ? totalCost / yieldAc : null;
  const beYieldRent = price > 0 ? (totalCost + rent) / price : null;
  const bePriceRent = yieldAc > 0 ? (totalCost + rent) / yieldAc : null;
  let planted = acres;
  let fit = acres > 0 ? 1 : 0;
  if (af > 0 && acres > 0) {
    planted = Math.min(acres, allot / af);
    fit = planted / acres;
  }
  const perBlockAcre = net * fit;
  const capacity = Math.max(0, perBlockAcre);
  const fairLow = capacity * EDITION.rentLowShare;
  const fairHigh = capacity * EDITION.rentHighShare;
  const farmTotal = perBlockAcre * acres;
  const waterTotal = allot * waterValue;
  const rentTotal = rent * acres;
  const tenantTotal = farmTotal - rentTotal;
  let rentVsRange = "no-range";
  if (capacity <= 0) rentVsRange = rent > 0 ? "above" : "none";
  else if (rent + 0.005 < fairLow) rentVsRange = "below";
  else if (rent - 0.005 > fairHigh) rentVsRange = "above";
  else rentVsRange = "inside";
  return {
    acres, yieldAc, price, af, allot, waterValue, waterRate, waterRepair, rent,
    lines, opexLines, waterCharge, totalCost, gross, net, perAF,
    beYield, bePrice, beYieldRent, bePriceRent,
    planted, fit, perBlockAcre, capacity, fairLow, fairHigh,
    farmTotal, waterTotal, rentTotal, tenantTotal,
    waterAhead: waterTotal - farmTotal,
    duty: acres > 0 ? allot / acres : 0,
    rentVsRange,
  };
}

export function calcFarm(blocks) {
  const rows = blocks.map((b) => ({ block: b, calc: calcBlock(b) }));
  const sum = (key) => rows.reduce((s, r) => s + (r.calc[key] || 0), 0);
  return {
    rows,
    count: rows.length,
    acres: sum("acres"),
    farmTotal: sum("farmTotal"),
    waterTotal: sum("waterTotal"),
    rentTotal: sum("rentTotal"),
    tenantTotal: sum("tenantTotal"),
    allot: sum("allot"),
  };
}

/** Published defaults for a crop, used when the user picks it on a block. */
export function defaultsFor(cropId) {
  const c = cropById(cropId);
  return {
    cropId: c.id,
    unit: c.unit,
    yield: c.yield,
    price: c.priceMarket,
    af: c.af,
    waterRate: c.waterRate,
    waterRepair: c.waterRepair,
    costs: { ...c.costs },
  };
}

function sample(row) {
  const d = defaultsFor(row.cropId);
  return {
    sample: true,
    includeInReport: true,
    waterValue: EDITION.waterDefault,
    rentPerAcre: 250,
    customName: "",
    ...d,
    ...row,
    costs: { ...d.costs },
  };
}

/** Round sample acres so the demo matches the labels on the map. */
export function sampleBlocks() {
  return [
    sample({ id: "cb-south", name: "Casa Blanca South", district: "District 5 — Casa Blanca", acres: 2400, allotAF: 12000, cropId: "alfalfa" }),
    sample({ id: "sacaton-fields", name: "Sacaton Fields", district: "District 3 — Sacaton", acres: 1600, allotAF: 6400, cropId: "alfalfa" }),
    sample({ id: "blackwater", name: "Blackwater Lateral", district: "District 1 — Blackwater", acres: 880, allotAF: 2640, cropId: "alfalfa" }),
    sample({ id: "olberg", name: "Olberg South", district: "District 2 — Hashen Kehk", acres: 640, allotAF: 2240, cropId: "durum" }),
    sample({ id: "santan", name: "Santan Canal Bench", district: "District 4 — Santan", acres: 1200, allotAF: 3600, cropId: "barley" }),
    sample({ id: "west-main", name: "West Side Main", district: "District 6 — Komatke / Laveen", acres: 1500, allotAF: 3750, cropId: "sorghum" }),
    sample({ id: "maricopa-colony", name: "Maricopa Colony Edge", district: "District 7 — Maricopa Colony", acres: 480, allotAF: 960, cropId: "winter" }),
    sample({ id: "enterprise-alfalfa", name: "Enterprise Alfalfa", district: "District 3 — Sacaton", acres: 3200, allotAF: 14400, cropId: "alfalfa" }),
  ];
}

export function emptyBlock() {
  const d = defaultsFor("alfalfa");
  return {
    id: "block-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: "New block",
    district: "Added on this phone or computer",
    sample: false,
    includeInReport: true,
    acres: 160,
    allotAF: 640,
    waterValue: EDITION.waterDefault,
    rentPerAcre: 250,
    customName: "",
    ...d,
  };
}

export function cloneState(blocks, extra = {}) {
  return {
    blocks: JSON.parse(JSON.stringify(blocks)),
    selectedId: blocks[0] ? blocks[0].id : null,
    preparedBy: "",
    reportDate: "",
    reportNotes: "",
    ...extra,
  };
}
