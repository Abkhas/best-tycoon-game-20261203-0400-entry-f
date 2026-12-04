// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between six screens: title, market, cast, flow, profit and paused.
// ?seed=N fixes the theatre's randomness. ?shot=cover|cast|flow|profit
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { PRODUCTIONS, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_NIGHT_END } from './world.js';
import {
  ACTION_CONFIRM, ACTION_CUT_EMPTY, ACTION_STAGE_SHOW, ACTION_NEXT_NIGHT,
  ACTION_CAST_VIEW, ACTION_PAUSE, ACTION_REST_LEAD, createInput,
} from './input.js';
import {
  createRenderer, SCREEN_FLOW, SCREEN_MARKET, SCREEN_CAST, SCREEN_PROFIT, SCREEN_TITLE, SCREEN_PAUSED,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

// Debug handle for the maker's own playtest; the game never reads it.
window.__curtain = world;

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_MARKET;
    announce('Night 1. Stage your shows, then watch the house fill.');
  }

  function endNightToProfit() {
    screen = SCREEN_PROFIT;
    announce(`Night ${world.state.day} done. Profit ${world.state.ledger ? world.state.ledger.profit : 0}.`);
  }

  /** Screen changes and production keys for this frame's drained input. */
  function handleActions(actions, seatDelta, clicks) {
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startGame();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PROFIT) screen = SCREEN_MARKET;
    else if (actions & ACTION_PAUSE && screen === SCREEN_MARKET) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_MARKET;
      announce('The show goes on.');
    }
    if (actions & ACTION_CAST_VIEW && (screen === SCREEN_MARKET || screen === SCREEN_CAST)) {
      screen = screen === SCREEN_CAST ? SCREEN_MARKET : SCREEN_CAST;
    }
    if (actions & ACTION_NEXT_NIGHT && screen === SCREEN_MARKET) {
      world.endNight();
      endNightToProfit();
    }
    if (screen === SCREEN_MARKET || screen === SCREEN_CAST) {
      world.state.selected = input.selectedProduction();
      if (seatDelta !== 0) {
        const prod = world.state.productions[world.state.selected];
        if (prod) world.changeSeats(prod.genreId, seatDelta);
      }
    }
    // Clicks: a production click selects it; a click on the empty-seat banner cuts.
    for (const click of clicks) {
      if (screen !== SCREEN_MARKET && screen !== SCREEN_CAST) continue;
      PRODUCTIONS.forEach((p, i) => {
        if (Math.abs(click.x - p.x) < 80 && click.y > p.y - 190 && click.y < p.y + 70) {
          world.state.selected = i;
          input.selectProduction(i);
        }
      });
      if (click.y > 460 && click.y < 504 && click.x > 20 && click.x < 1260 && world.state.empty.shown) {
        world.step(0, { cutEmpty: true }, false);
      }
    }
  }

  /** One fixed step of the theatre, given this frame's drained actions. */
  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, {}, true);
      return;
    }
    if (screen !== SCREEN_MARKET) return;
    const events = world.step(STEP, {
      cutEmpty: !!(actions & ACTION_CUT_EMPTY),
      stageShow: !!(actions & ACTION_STAGE_SHOW),
      restLead: !!(actions & ACTION_REST_LEAD),
    }, false);
    if (events & EVENT_NIGHT_END) endNightToProfit();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const seatDelta = input.takeSeatDelta();
    const clicks = input.takeClicks();
    handleActions(actions, seatDelta, clicks);
    if (screen === SCREEN_TITLE || screen === SCREEN_MARKET) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_MARKET)) {
        step(actions);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, world.state.cash);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_MARKET) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Curtain Call. Press Space to raise the curtain.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
