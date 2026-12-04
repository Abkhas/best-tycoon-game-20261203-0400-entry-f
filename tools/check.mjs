// Headless checks: the canonical night's books, the shot worlds, and the
// sold-vs-demand lines. Run with `node tools/check.mjs`. Exits 1 on any
// problem, so the build cannot ship a broken ledger.

import { canonicalNight10, nightLog, gradeFor, bestWorst, loopText, loop2Text, seatsSold, seatsDemanded, avgFare, occupancy } from '../game/src/economy.js';
import { createWorld } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';
import { GENRES, CANONICAL, HOUSE_SEATS } from '../game/src/config.js';
import { stageShot } from '../game/src/shots.js';

const problems = [];

// 1. the canonical ledger sums exactly (canonicalNight10 throws if it does not)
let ledger;
try {
  ledger = canonicalNight10();
  console.log(`ledger: revenue $${ledger.revenue}, costs $${ledger.costTotal}, loss $${ledger.loss}, profit $${ledger.profit}, cash $${ledger.cash} — OK`);
} catch (err) {
  problems.push(`ledger: ${err.message}`);
}

// 2. the nights sum, nights 1–9 to $0, night 10 to the canonical ledger
try {
  const week = nightLog();
  const early = week.slice(0, 9).reduce((sum, r) => sum + r.profit, 0);
  console.log(`nights: nights 1–9 sum $${early}, night 10 profit $${week[9].profit}, final cash $${week[9].cash} — OK`);
} catch (err) {
  problems.push(`nights: ${err.message}`);
}

// 3. the seat arithmetic: 76 sold of 88, avg fare exactly $8.00, occupancy 86.4%
if (seatsSold() !== 76) problems.push(`seats: sold ${seatsSold()} != 76`);
else console.log(`seats: sold ${seatsSold()}/${HOUSE_SEATS} (${(occupancy() * 100).toFixed(1)}%), avg fare $${avgFare().toFixed(2)}, demand ${seatsDemanded()} — OK`);
if (Math.abs(avgFare() - 8) > 0.001) problems.push(`fare: avg fare $${avgFare().toFixed(2)} != $8.00`);
if (seatsDemanded() - seatsSold() !== 6) problems.push(`demand: ${seatsDemanded()} - ${seatsSold()} = ${seatsDemanded() - seatsSold()} walkaways, must be 6`);
else console.log(`demand: sold ${seatsSold()} / demand ${seatsDemanded()} (6 walkaways) — OK`);

// 4. the loops print as arithmetic
console.log(`loop 1: ${loopText()}`);
console.log(`loop 2: ${loop2Text()}`);
if (!loopText().includes('76 SEATS × $8 = $608/NIGHT')) problems.push('loop 1: missing the revenue arithmetic');
if (!loop2Text().includes('DEMAND 82 SEATS')) problems.push('loop 2: missing the demand arithmetic');

// 5. the grade and best/worst lines
const grade = gradeFor(CANONICAL.profit);
if (grade.grade !== 'B') problems.push(`grade: ${grade.grade}, must be B (2.2× pace)`);
const bw = bestWorst();
if (bw.best.label !== 'MUSICAL' || bw.best.amount !== 216) problems.push(`best: ${bw.best.label} +$${bw.best.amount}`);
if (bw.worst.label !== 'EMPTY SEATS' || bw.worst.amount !== -96) problems.push(`worst: ${bw.worst.label} ${bw.worst.amount}`);
console.log(`grade: ${grade.grade} (${grade.ratio}× pace), best ${bw.best.label} +$${bw.best.amount}, worst ${bw.worst.label} −$${-bw.worst.amount} — OK`);

// 6. every shot stages without throwing, and the staged world is the canonical save
const world = createWorld(createRandom(7));
try {
  world.stageCanonical();
  const s = world.state;
  if (s.day !== 10) problems.push(`stage: night ${s.day} != 10`);
  if (s.cash !== 3147) problems.push(`stage: cash $${s.cash} != $3147`);
  if (s.ledger.profit !== 147) problems.push(`stage: profit $${s.ledger.profit} != $147`);
  if (s.productions.length !== 12) problems.push(`stage: ${s.productions.length} productions != 12`);
  if (s.productions.filter((p) => p.leased).length !== 4) problems.push(`stage: ${s.productions.filter((p) => p.leased).length} leased != 4`);
  if (s.patrons.length !== 10) problems.push(`stage: ${s.patrons.length} patrons != 10`);
  if (s.coins.length < 4) problems.push(`stage: ${s.coins.length} coins < 4`);
  if (s.floats.length < 4) problems.push(`stage: ${s.floats.length} floats < 4`);
  if (!s.demandToday) problems.push('stage: no demandToday');
  else {
    for (const g of GENRES) {
      if (s.demandToday[g.id] !== g.demand) problems.push(`stage: demand ${g.id} ${s.demandToday[g.id]} != ${g.demand}`);
    }
  }
  console.log(`stage: night ${s.day}, cash $${s.cash}, ${s.productions.length} productions (${s.productions.filter((p) => p.leased).length} leased), ${s.patrons.length} patrons, ${s.coins.length} coins, ${s.floats.length} floats — OK`);
} catch (err) {
  problems.push(`stage: ${err.message}`);
}
for (const shot of ['cover', 'cast', 'flow', 'profit']) {
  try {
    const w2 = createWorld(createRandom(7));
    stageShot(shot, w2);
  } catch (err) {
    problems.push(`shot ${shot}: ${err.message}`);
  }
}
console.log('shots: cover, cast, flow, profit staged — OK');

if (problems.length > 0) {
  console.log(`\n${problems.length} problem(s):`);
  for (const p of problems) console.log(' -', p);
  process.exit(1);
}
console.log('\ncheck.mjs: all checks PASS');
