/**
 * Gila River Farms edition — crop economics for a lessor.
 *
 * Prices, yields, water, and costs are the Ag Compass plant board's
 * University of Arizona Yuma 2026 budgets (az2178, January 2026), the
 * same file plant-data.js cites for alfalfa, cotton, and durum.
 * Barley, sorghum, and winter wheat come from that same budget so every
 * crop shares one water price ($45/AF) and one cash-rent line ($250/acre).
 * The rent line is removed before the residual is computed. Water cost stays
 * in, because a tenant on an Indian irrigation project pays the O&M.
 *
 * Net per acre = price × yield − (total annual cost − cash rent).
 * Net per acre-foot = that residual ÷ applied acre-feet.
 * This is the tribal lease page's residual, fed with the plant board's crop file.
 */

export const EDITION = {
  asOf: "November 11, 2026, Arizona time",
  budget: "University of Arizona Cooperative Extension az2178, January 2026, Yuma County field-crop budgets",
  budgetUrl: "https://repository.arizona.edu/handle/10150/679419",
  nass: "USDA NASS Agricultural Prices (agpr1026), released October 30, 2026",
  nassUrl: "https://esmis.nal.usda.gov/sites/default/release-files/796128/agpr1026.pdf",
  waterDefault: 200,
  waterNote:
    "Default $200 per acre-foot is what the Bureau of Reclamation paid the Colorado River Indian Tribes in 2019 for consumptive-use reduction at Quail Mesa ($3,497,614 for 17,488 acre-feet). It is an editable planning figure, not a Gila River Indian Community price. A real conservation payment may be based on consumptive use, which is less than a diversion allotment, and it depends on a buyer and on the Community's water terms.",
  waterSourceUrl: "https://www.usbr.gov/lc/region/programs/PilotSysConsProg/pilotsystem.html",
  rentLowShare: 0.25,
  rentHighShare: 0.5,
  cashRentComparable: 250,
};

/** Crops with a complete public budget. `ranked: true`. */
export const CROPS = [
  {
    id: "alfalfa",
    name: "Alfalfa hay",
    unit: "ton",
    yield: 9,
    af: 4,
    priceMarket: 210,
    priceBudget: 200,
    totalAnnual: 1529.19,
    cashRent: 250,
    marketIsBudget: false,
    note:
      "Price on the board: NASS agpr1026, Arizona alfalfa hay, prices received, September 2026, $210/ton. Budget price $200/ton. Yield 9.00 tons and 4.00 acre-feet are the Yuma 2026 production budget (az2178), the same defaults as the Ag Compass plant board. Total annual cost $1,529.19 includes the $250 cash-rent line, which is removed here. A 2023 Arizona dairy-forage survey mean of 6.8 acre-feet is a higher water check and is not used.",
  },
  {
    id: "cotton",
    name: "Upland cotton",
    unit: "lb lint",
    yield: 1400,
    af: 5,
    priceMarket: 0.733,
    priceBudget: 0.82,
    totalAnnual: 1824.45,
    cashRent: 250,
    marketIsBudget: false,
    note:
      "Board price: NASS agpr1026, U.S. upland cotton, September 2026, $0.733/lb. Arizona's monthly price was not in the state table. Budget price $0.82/lb. Yield 1,400 lb lint and 5.00 acre-feet, total annual cost $1,824.45, from az2178. The budget prices cottonseed at $0 on 2,100 lb, and this page does not add seed revenue — same as the plant board.",
  },
  {
    id: "durum",
    name: "Durum wheat",
    unit: "bushel",
    yield: 120,
    af: 3,
    priceMarket: 6.3,
    priceBudget: 8,
    totalAnnual: 1065.94,
    cashRent: 250,
    marketIsBudget: false,
    note:
      "Board price: NASS agpr1026, U.S. all wheat, September 2026, $6.30/bu. Arizona wheat was withheld. This is not an Arizona durum quote. Budget price $8.00/bu. Yield 120 bushels, 3.00 acre-feet, total annual cost $1,065.94, from az2178 — the plant board's durum defaults.",
  },
  {
    id: "winter",
    name: "Winter wheat",
    unit: "bushel",
    yield: 120,
    af: 3,
    priceMarket: 6.3,
    priceBudget: 7.5,
    totalAnnual: 1057.41,
    cashRent: 250,
    marketIsBudget: false,
    note:
      "Same U.S. all-wheat board price as durum, $6.30/bu, because Arizona wheat was withheld. Budget price $7.50/bu. Yield 120 bushels, 3.00 acre-feet, total annual cost $1,057.41, from az2178. The tribal lease page carries an older La Paz winter-wheat budget; this page stays with az2178 so the rent line matches the other crops.",
  },
  {
    id: "barley",
    name: "Barley",
    unit: "bushel",
    yield: 120,
    af: 2.5,
    priceMarket: 4.89,
    priceBudget: 4.89,
    totalAnnual: 930.95,
    cashRent: 250,
    marketIsBudget: true,
    note:
      "Not on the plant board. Price, yield, water, and cost are the Yuma 2026 barley budget in the same az2178 file: $4.89/bu, 120 bushels, 2.50 acre-feet, total annual cost $930.95. No separate Arizona barley price was on the Ag Compass board, so board mode and budget mode match. USDA's 2023 irrigation survey reported about 3.3 acre-feet per acre of Arizona barley; the budget's 2.50 is what this page uses.",
  },
  {
    id: "sorghum",
    name: "Grain sorghum",
    unit: "bushel",
    yield: 100,
    af: 2.5,
    priceMarket: 5.6,
    priceBudget: 5.6,
    totalAnnual: 905.79,
    cashRent: 250,
    marketIsBudget: true,
    note:
      "Price $5.60/bu, yield 100 bushels, and 2.50 acre-feet match the Ag Compass field-crop file (La Paz 2024) and the Yuma 2026 sorghum budget. Cost here is the Yuma total, $905.79, so the cash-rent line is the same $250 as alfalfa. The La Paz budget was also a loss after costs. Board mode and budget mode match because the prices are the same.",
  },
];

/** Named, and deliberately not ranked. */
export const UNRANKED = [
  {
    name: "Chickpeas and other pulses",
    why: "No current University of Arizona enterprise budget for chickpeas or other pulses is in the Ag Compass crop file or in az2178. They stay off the ranking until a price, a yield, a cost, and a water duty are in hand.",
  },
  {
    name: "Citrus — lemons, navels, grapefruit, Minneolas",
    why: "Gila River Farms says it grows these. A grove is a multi-year investment. The only Arizona citrus operating-cost range found for this page is a 1994 University of Arizona budget, about $597 to $871 an acre before harvest and land. That is too old to set beside 2026 field-crop costs, so citrus is not ranked.",
  },
  {
    name: "Pistachio",
    why: "Not in the Yuma or Pinal field-crop budgets this app uses, and not on the crop list Gila River Farms publishes (alfalfa, cotton, wheat, barley, sorghum, citrus, olives). Arizona pistachio acreage is mostly outside this reservation. Not ranked.",
  },
  {
    name: "Olives",
    why: "Gila River Farms sells olive oil. No current Arizona olive enterprise budget was found in the sources this board uses, so olives are not ranked.",
  },
];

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

export function cropEconomics(crop, priceMode) {
  const price = priceMode === "budget" ? crop.priceBudget : crop.priceMarket;
  const revenue = price * crop.yield;
  const opex = crop.totalAnnual - crop.cashRent;
  const perAcre = revenue - opex;
  const perAF = crop.af > 0 ? perAcre / crop.af : null;
  return { price, revenue, opex, perAcre, perAF };
}

/**
 * Rank crops on a block and build the rent and water comparison.
 * `block` needs acres and allotAF. Water price is $/acre-foot of the allotment.
 */
export function analyzeBlock(block, priceMode, waterPrice) {
  const acres = Number(block.acres) || 0;
  const allot = Number(block.allotAF) || 0;
  const duty = acres > 0 ? allot / acres : 0;
  const rows = CROPS.map((crop) => {
    const econ = cropEconomics(crop, priceMode);
    const fit = econ.perAF == null ? 0 : Math.min(1, duty / crop.af);
    const perBlockAcre = econ.perAcre * fit;
    return {
      ...crop,
      ...econ,
      fit,
      planted: acres * fit,
      perBlockAcre,
    };
  });
  const rankOf = (key) => {
    const order = [...rows].sort((a, b) => b[key] - a[key]);
    order.forEach((row, i) => {
      row[key === "perAcre" ? "rankAcre" : key === "perAF" ? "rankAF" : "rankBlock"] = i + 1;
    });
  };
  rankOf("perAcre");
  rankOf("perAF");
  rankOf("perBlockAcre");
  const best = [...rows].sort((a, b) => b.perBlockAcre - a.perBlockAcre)[0];
  const capacity = Math.max(0, best.perBlockAcre);
  const low = capacity * EDITION.rentLowShare;
  const high = capacity * EDITION.rentHighShare;
  const farmPerAcre = best.perBlockAcre;
  const farmTotal = farmPerAcre * acres;
  const waterPerAcre = duty * waterPrice;
  const waterTotal = allot * waterPrice;
  return {
    acres,
    allot,
    duty,
    rows,
    best,
    capacity,
    low,
    high,
    farmPerAcre,
    farmTotal,
    waterPerAcre,
    waterTotal,
    waterAhead: waterTotal - farmTotal,
  };
}
