// Headless autopilot: plays eight nights the way a decent player would —
// stage every idle production, cut the drama price when the empty seats
// show, rest DARA when she is tired — and proves every night closes, every
// book balances, and no night hangs. Run with `node tools/autopilot.mjs`.

import { createWorld, EVENT_NIGHT_END } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';
import { STEP } from '../game/src/config.js';

const NIGHTS = 8;
const world = createWorld(createRandom(20261204));
let worstCash = Infinity;
let totalProfit = 0;

for (let night = 1; night <= NIGHTS; night += 1) {
  const startNight = world.state.day;
  const startCash = world.state.cash;
  let steps = 0;
  const maxSteps = 60 * 240;
  while (world.state.day === startNight && steps < maxSteps) {
    // Stage every idle production.
    for (let i = 0; i < world.state.productions.length; i += 1) {
      world.stageShow(i);
    }
    // Rest DARA when she is tired (mood 3 or below) so she does not flub.
    const dara = world.state.cast.find((c) => c.id === 'dara');
    if (dara && dara.mood <= 3 && !dara.resting) world.restLead();
    const events = world.step(STEP, {
      cutEmpty: world.state.empty.shown && !world.state.empty.cut,
      stageShow: false,
      restLead: false,
    }, false);
    steps += 1;
    if (events & EVENT_NIGHT_END) break;
  }
  if (world.state.day === startNight) {
    console.log(`night ${startNight}: HUNG after ${steps} steps`);
    process.exit(1);
  }
  const ledger = world.state.ledger;
  if (!ledger) {
    console.log(`night ${startNight}: no ledger after the night closed`);
    process.exit(1);
  }
  if (ledger.revenue - ledger.costTotal - ledger.loss !== ledger.profit) {
    console.log(`night ${startNight}: books do not balance (${ledger.revenue} - ${ledger.costTotal} - ${ledger.loss} != ${ledger.profit})`);
    process.exit(1);
  }
  if (ledger.cash !== world.state.cash) {
    console.log(`night ${startNight}: cash $${world.state.cash} != ledger cash $${ledger.cash}`);
    process.exit(1);
  }
  worstCash = Math.min(worstCash, world.state.cash);
  totalProfit += ledger.profit;
  console.log(`night ${startNight}: profit $${ledger.profit}, cash $${world.state.cash}, revenue $${ledger.revenue}, loss $${ledger.loss}, walkaways ${world.state.walkaways} — OK`);
}

console.log(`\nautopilot: ${NIGHTS} nights, worst cash $${worstCash}, total profit $${totalProfit} — OK`);
