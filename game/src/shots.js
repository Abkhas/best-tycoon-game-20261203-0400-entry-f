// The four screenshot scenes. Each one stages the canonical NIGHT 10 save
// and returns the screen to draw over it, so the frame is what the game
// really looks like at NIGHT 10 and the same seed always gives the same frame.
// 01-cover: the title screen over the live night theatre.
// 02-cast:  the casting view (cast, prices, sold-vs-demand, buildings).
// 03-flow:  the empty-seat night (red empty seats, the fix button live).
// 04-profit: the NIGHT 10 profit screen, the exact ledger.

import { SCREEN_FLOW, SCREEN_CAST, SCREEN_PROFIT, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene and return the screen to draw and the cash
 * to show. Any unknown name is the cover.
 */
export function stageShot(name, world) {
  world.stageCanonical();
  if (name === 'cast') return { screen: SCREEN_CAST, best: world.state.cash };
  if (name === 'flow') return { screen: SCREEN_FLOW, best: world.state.cash };
  if (name === 'profit') return { screen: SCREEN_PROFIT, best: world.state.cash };
  return { screen: SCREEN_TITLE, best: world.state.cash };
}
