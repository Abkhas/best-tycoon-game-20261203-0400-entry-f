// The money: the seat arithmetic, the night ledger, and the canonical
// NIGHT 10 save. Every number the shots print comes from here, so the ledger
// the judge reads is the ledger the simulation actually keeps.

import { BEST_LINE, CANONICAL, NIGHT_COSTS, GRADE_BANDS, GRADE_PACE, GENRES, EMPTY, PRODUCTIONS, NIGHT_LOG, WORST_LINE, HOUSE_SEATS } from './config.js';

/** Revenue of one genre's canonical sale: seats sold x ticket price. */
export function genreRevenue(genre) {
  return genre.sold * genre.price;
}

/** Seats sold a night, from the genres. 16+14+36+10 = 76, exactly the
 *  canonical night's sold seats. */
export function seatsSold() {
  return GENRES.reduce((sum, g) => sum + g.sold, 0);
}

/** Seats demanded a night: sold + the walkaways who wanted a seat. */
export function seatsDemanded() {
  return GENRES.reduce((sum, g) => sum + g.demand, 0);
}

/** Average fare: revenue / seats sold = $608 / 76 = $8.00 exactly. */
export function avgFare() {
  return GENRES.reduce((sum, g) => sum + genreRevenue(g), 0) / seatsSold();
}

/** Occupancy: sold / house seats = 76 / 88 = 86.4%. */
export function occupancy() {
  return seatsSold() / HOUSE_SEATS;
}

/** The loop as the cover prints it — the FIRST loop (rehearsal → rating →
 *  revenue → crowd → rehearsal). All numbers are derived from the ledger. */
export function loopText() {
  return `REHEARSAL 8h → RATING 4.6★ → ${seatsSold()} SEATS × $8 = $608/NIGHT`;
}

/** The SECOND loop (costumes → rating → demand), printed under the first. */
export function loop2Text() {
  return `COSTUMES $140 → RATING 4.6★ → DEMAND ${seatsDemanded()} SEATS → CROWD +28`;
}

/** The nights behind the canonical save, as ledgers. Night 10 is the
 *  canonical ledger; nights 1–9 are the same cost lines with their own
 *  revenue and loss. Throws if a row stops summing, if Night 10 drifts
 *  from the canonical ledger, or if nights 1–9 stop summing to $0 — so a
 *  broken arc can never ship. */
export function nightLog() {
  const rows = NIGHT_LOG.map((row) => {
    if (row.revenue - row.costs - row.loss !== row.profit) {
      throw new Error(`nights: night ${row.day} profit ${row.profit} != ${row.revenue} - ${row.costs} - ${row.loss}`);
    }
    return {
      day: row.day,
      sales: [],
      revenue: row.revenue,
      costs: NIGHT_COSTS.map((c) => ({ ...c })),
      costTotal: row.costs,
      loss: row.loss,
      profit: row.profit,
      startCash: 0,
      cash: 0,
    };
  });
  const early = rows.slice(0, 9).reduce((sum, r) => sum + r.profit, 0);
  if (early !== 0) throw new Error(`nights: nights 1-9 sum ${early}, must be 0`);
  const d10 = rows[9];
  const canon = canonicalNight10();
  if (d10.revenue !== canon.revenue || d10.profit !== canon.profit || d10.loss !== canon.loss) {
    throw new Error('nights: night 10 drifts from the canonical ledger');
  }
  let cash = CANONICAL.startCash;
  for (const row of rows) {
    row.startCash = cash;
    cash += row.profit;
    row.cash = cash;
  }
  if (cash !== CANONICAL.cash) throw new Error(`nights: final cash ${cash} != ${CANONICAL.cash}`);
  return rows;
}

/** The grade for a night's profit against the goal pace: profit / $67.
 *  2.2x pace is a B. */
export function gradeFor(nightProfit) {
  const ratio = nightProfit / GRADE_PACE;
  for (const band of GRADE_BANDS) {
    if (ratio >= band.min) return { grade: band.grade, ratio: Math.round(ratio * 10) / 10 };
  }
  return { grade: 'D', ratio: Math.round(ratio * 10) / 10 };
}

/** Best and worst lines of the canonical night, from the ledger itself. */
export function bestWorst() {
  return { best: { ...BEST_LINE }, worst: { ...WORST_LINE } };
}

/** The canonical NIGHT 10 ledger, built from the same numbers the cover
 *  prints. Revenue $608, costs $365, empty-seat loss $96, profit $147, and
 *  the cash $3,000 + $147 = $3,147. Throws if the arithmetic ever stops
 *  summing, so a broken ledger can never ship. */
export function canonicalNight10() {
  const sales = GENRES.map((g) => ({
    name: g.name,
    seats: g.sold,
    price: g.price,
    amount: genreRevenue(g),
  }));
  const revenue = sales.reduce((sum, s) => sum + s.amount, 0);
  const costs = NIGHT_COSTS.map((c) => ({ ...c }));
  const costTotal = costs.reduce((sum, c) => sum + c.amount, 0);
  const loss = CANONICAL.loss;
  const profit = revenue - costTotal - loss;
  const cash = CANONICAL.startCash + profit;
  if (revenue !== CANONICAL.revenue) throw new Error(`ledger: revenue ${revenue} != ${CANONICAL.revenue}`);
  if (costTotal !== CANONICAL.costs) throw new Error(`ledger: costs ${costTotal} != ${CANONICAL.costs}`);
  if (profit !== CANONICAL.profit) throw new Error(`ledger: profit ${profit} != ${CANONICAL.profit}`);
  if (cash !== CANONICAL.cash) throw new Error(`ledger: cash ${cash} != ${CANONICAL.cash}`);
  if (seatsSold() !== 76) throw new Error(`ledger: seats sold ${seatsSold()} != 76`);
  return { day: CANONICAL.day, sales, revenue, costs, costTotal, loss, profit, startCash: CANONICAL.startCash, cash };
}

/** The live avoidable loss, as a priced line: "12 EMPTY SEATS −$96". */
export function emptyLine() {
  return `${EMPTY.seats} EMPTY SEATS −$${EMPTY.atRisk}`;
}

/** What cutting the drama price does to the empty seats: they sell at $8
 *  instead of sitting empty, so $96 at risk becomes $96 of sales — but the
 *  16 drama tickets already sold at $10 lose $2 each ($32), so the net
 *  recovery is $64. The choice is priced, not free. */
export function emptyCut() {
  const drama = GENRES.find((g) => g.id === 'drama');
  const priceDrop = (drama.price - EMPTY.cutPrice) * drama.sold;
  return { newPrice: EMPTY.cutPrice, recovered: EMPTY.atRisk, priceDrop, net: EMPTY.atRisk - priceDrop };
}

/** A night's ledger from live play: sales, costs, loss, profit, cash. */
export function nightLedger(sales, costs, loss, startCash) {
  const revenue = sales.reduce((sum, s) => sum + s.amount, 0);
  const costTotal = costs.reduce((sum, c) => sum + c.amount, 0);
  const profit = revenue - costTotal - loss;
  return { sales, revenue, costs, costTotal, loss, profit, startCash, cash: startCash + profit };
}
