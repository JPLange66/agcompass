# Ag Compass

Arizona’s market board for what Chicago doesn’t trade. Local AMS, NASS, and Federal Milk Marketing Order prices for produce, hay, dairy, and cattle — with an acre-foot profit planner behind the board. Polished copper compass rose (Arizona is the Copper State) on a navy field, with an Arizona sunburst. The original bronze source mark is kept on file, unused on the board. The board uses a real Arizona county map (U.S. Census TIGER outlines) and a 52-week gross $/acre-foot chart with alfalfa as the copper benchmark.

Live (GitHub Pages, same pattern as Langenator): https://jplange66.github.io/agcompass/

On an iPhone: open that URL in Safari, tap Share, then **Add to Home Screen**.

## Local preview

```bash
cd /workspace/agcompass/site
python3 -m http.server 8080
```

Then open `http://localhost:8080/`. Setup / mailer page: `http://localhost:8080/setup.html?src=AGW-SAG-2026`.

## Gila River Farms edition

`gila.html` is a demo lessor's calculator for Pima Leasing & Financing Corp. Eight sample blocks load immediately. Every yield, price, cost line, water figure, and rent is editable; new blocks can be added; the browser remembers the edits; Reset demo restores the samples. A Farm HQ report prints to PDF, and the same numbers download as CSV. It reuses the plant board's crop budgets. It reuses the plant board's crop economics (University of Arizona Yuma 2026 budgets, az2178, the same file behind alfalfa, cotton, and durum) and the tribal lease page's residual: price times yield, minus operating cost, with the budget's cash-rent line taken out. Open it from the main board under **Gila River edition**.

After this branch is on `main` and GitHub Pages republishes, the page is at https://jplange66.github.io/agcompass/gila.html

What is measured, and what is a sketch:

- **Reservation and seven districts** are U.S. Census Bureau TIGERweb tribal geography (American Indian area 1310), simplified for the web. Community names come from [gilariver.org](https://www.gilariver.org/index.php/districts) and [gricdeq.org](https://www.gricdeq.org/community-facts). District 6 is Komatke on the Community site and Laveen on the DEQ page; the map shows both. These are not a GRIC survey plat.
- **P-MIP, the river line, and the Gila River Farms outline are approximate.** The blue belts are a valley buffer of about 1.7 km either side of a hand-drawn river locator, clipped to Census districts. They are not Pima-Maricopa Irrigation Project as-builts. Published anchors, not drawn as polygons here: the 1997 programmatic study (up to 146,330 acres), and David DeJong's 2019 description of about 75,000 acres irrigated at one time or another, near 77,000 sustainable, and about 32,000 then irrigated. The farm outline is a rectangle near Sacaton sized to the 10,743 harvested acres stated on [gilariverfarmssales.com](https://gilariverfarmssales.com/).
- **The eight lease blocks are sample data.** Together they are about 11,900 acres of the roughly 35,000 farmed acres PLFC is described as managing. Acreages and water allotments are invented so the water limit changes the ranking. They are not leases and not delivery records.
- **Chickpeas, citrus, pistachio, and olives are named and not ranked.** No current Arizona budget for them is in this app. Gila River Farms does publish citrus and olives among its crops; pistachio is not on that list.
- **Water value defaults to $200 per acre-foot**, the 2019 Reclamation payment for consumptive-use reduction at Quail Mesa on the Colorado River Indian Reservation. It is editable and it is not a GRIC price.
- **Fair rent** is 25% to 50% of the best crop's residual on that block after the allotment is applied. It is a discussion indicator for 25 CFR 162.222, not an appraisal.

Images, stored in the repo rather than hotlinked:

- Gila River Farms logo, from the public sales site `gilariverfarmssales.com` (the file that site serves as its logo). Used only to identify the intended audience. Not an endorsement.
- Alfalfa fields east of Sacaton and the Olberg Bridge / Sacaton Dam view: Chris English, Wikimedia Commons, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0). Resized copies.
- San Tan Canal bridge: Jon Roanhaus, Wikimedia Commons, CC BY-SA 3.0. Resized copy.

The page carries this line: "Demonstration prepared by Lange Global Marketing, LLC. Not affiliated with or endorsed by the Gila River Indian Community, Gila River Farms or Pima Leasing & Financing. Sample data for illustration only."

## Honesty rules

Demo and illustrative figures are labeled. Mentions of AgWest or the University of Arizona are not endorsements or signed deals. This site does not collect a password or a payment.
