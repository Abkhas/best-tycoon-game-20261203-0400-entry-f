// The painter: a grand theatre at night on one 1280x800 canvas.
// Every screen draws the same live theatre, then its own panel on top, so
// the title, the casting view, the audience flow and the profit screen are
// all frames of the same game, not four different pictures. The look is
// deliberately unlike the bakery's daylight: deep blue night, warm gold,
// maroon velvet, a serif marquee, and four stages that are four different
// structures — never identical boxes.

import { BUILD_MENU, GOAL_CASH, GENRES, PRODUCTIONS, CRITIC } from './config.js';
import { bestWorst, canonicalNight10, loopText, loop2Text, gradeFor, nightLog, seatsSold, seatsDemanded, avgFare, occupancy } from './economy.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MARKET = 'market';
export const SCREEN_CAST = 'cast';
export const SCREEN_FLOW = 'flow';
export const SCREEN_PROFIT = 'profit';
export const SCREEN_PAUSED = 'paused';

const W = 1280;
const H = 800;

/** The display stacks: a warm serif for the marquee, a heavy sans for
 *  numbers, a clean mono for the ledger. Noto Sans/Serif Display Black
 *  (900) is installed on this machine, so the big numbers land with real
 *  weight. */
const DISPLAY = '"Noto Serif Display", "Palatino Linotype", Palatino, serif';
const SANS = '"Noto Sans Display", "Trebuchet MS", sans-serif';
const MONO = '"Noto Sans Mono", "Courier New", monospace';

/** Rounded-rectangle path. */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Text with a dark outline, so it reads at sheet scale. */
function text(ctx, str, x, y, size, color, align = 'left', weight = '900', font = SANS) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(10, 8, 30, 0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** Plain text without an outline (for panels with a light background). */
function flatText(ctx, str, x, y, size, color, align = 'left', weight = '900', font = SANS) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function money(n) {
  return `$${n.toLocaleString('en-US')}`;
}

function stars(n) {
  return '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
}

/** The night sky: deep blue gradient, stars, a moon. */
function drawSky(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a1230');
  grad.addColorStop(0.5, '#14264f');
  grad.addColorStop(1, '#1d2f5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Stars.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const starSpots = [[40, 30, 2], [120, 80, 1.5], [220, 40, 2], [340, 70, 1.5], [460, 30, 2], [580, 60, 1.5], [700, 35, 2], [820, 75, 1.5], [940, 40, 2], [1060, 65, 1.5], [1180, 30, 2], [1240, 90, 1.5], [60, 130, 1.5], [1240, 140, 2]];
  for (const [x, y, r] of starSpots) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The moon.
  ctx.fillStyle = '#f5eeda';
  ctx.beginPath();
  ctx.arc(1180, 100, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 38, 79, 0.5)';
  ctx.beginPath();
  ctx.arc(1168, 92, 8, 0, Math.PI * 2);
  ctx.arc(1192, 108, 6, 0, Math.PI * 2);
  ctx.fill();
}

/** The top money/night strip: one clear strip holding money, night,
 *  reputation, goal and seats. */
function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.92)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#ffd94c';
  ctx.fillRect(0, 56, W, 3);
  text(ctx, `CASH ${money(state.cash)}`, 24, 30, 24, '#ffd94c', 'left', '900', DISPLAY);
  text(ctx, `NIGHT ${state.day}/30`, 330, 30, 22, '#fff3d6', 'left');
  text(ctx, `REP ${state.rep.stars.toFixed(1)}★`, 520, 30, 22, '#ffd94c', 'left');
  text(ctx, `GOAL ${money(state.goal)}`, 700, 30, 22, '#fff3d6', 'left');
  text(ctx, `SEATS ${seatsSold()}/88`, 920, 30, 22, '#fff3d6', 'left');
  text(ctx, state.phase, 1140, 30, 20, '#ffb74d', 'left');
}

/** The marquee: the title in big serif gold on maroon, ringed with bulbs.
 *  No side text — the title stands alone, centred. */
function drawMarquee(ctx, state) {
  ctx.fillStyle = '#5e1224';
  roundRect(ctx, 340, 64, 600, 52, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd94c';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Bulbs around the marquee.
  ctx.fillStyle = '#ffe082';
  for (let x = 352; x <= 928; x += 24) {
    ctx.beginPath(); ctx.arc(x, 68, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, 112, 3, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, 'CURTAIN CALL', 640, 90, 40, '#ffd94c', 'center', '900', DISPLAY);
  text(ctx, '★ GRAND THEATRE · NIGHT 10 ★', 640, 140, 18, '#ffe9a8', 'center');
}

/** The two loop lines, printed as arithmetic on gold strips. */
function drawLoops(ctx) {
  ctx.fillStyle = 'rgba(255, 217, 76, 0.16)';
  ctx.fillRect(0, 158, W, 28);
  text(ctx, loopText(), 640, 172, 18, '#ffd94c', 'center');
  text(ctx, loop2Text(), 640, 196, 15, '#ffe9a8', 'center');
}

/** The drama proscenium: a tall arch with red velvet curtains. */
function drawProscenium(ctx, x, y, s) {
  ctx.fillStyle = '#7b1e2b';
  ctx.beginPath();
  ctx.moveTo(x - 62 * s, y);
  ctx.lineTo(x - 62 * s, y - 96 * s);
  ctx.arc(x, y - 96 * s, 62 * s, Math.PI, 0);
  ctx.lineTo(x + 62 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a0a12';
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y);
  ctx.lineTo(x - 44 * s, y - 78 * s);
  ctx.arc(x, y - 78 * s, 44 * s, Math.PI, 0);
  ctx.lineTo(x + 44 * s, y);
  ctx.closePath();
  ctx.fill();
  // Curtains.
  ctx.fillStyle = '#a8232f';
  ctx.beginPath();
  ctx.moveTo(x - 44 * s, y - 78 * s);
  ctx.quadraticCurveTo(x - 10 * s, y - 40 * s, x - 30 * s, y);
  ctx.lineTo(x - 44 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 44 * s, y - 78 * s);
  ctx.quadraticCurveTo(x + 10 * s, y - 40 * s, x + 30 * s, y);
  ctx.lineTo(x + 44 * s, y);
  ctx.closePath();
  ctx.fill();
  // Footlights.
  ctx.fillStyle = '#ffd94c';
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * 20 * s, y + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The comedy cabaret: a small round stage with a spotlight cone and mic. */
function drawCabaret(ctx, x, y, s) {
  // Spotlight cone.
  ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 130 * s);
  ctx.lineTo(x - 52 * s, y);
  ctx.lineTo(x + 52 * s, y);
  ctx.closePath();
  ctx.fill();
  // Round stage.
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.ellipse(x, y, 58 * s, 14 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.ellipse(x, y - 4 * s, 58 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Microphone stand.
  ctx.strokeStyle = '#cfd8dc';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x, y - 6 * s);
  ctx.lineTo(x, y - 70 * s);
  ctx.stroke();
  ctx.fillStyle = '#37474f';
  ctx.beginPath();
  ctx.arc(x, y - 74 * s, 8 * s, 0, Math.PI * 2);
  ctx.fill();
  // A laugh star.
  text(ctx, '★', x + 34 * s, y - 60 * s, 22 * s, '#ffd94c', 'center');
}

/** The musical orchestra pit: a half-circle pit with music notes. */
function drawPit(ctx, x, y, s) {
  ctx.fillStyle = '#4a235a';
  ctx.beginPath();
  ctx.arc(x, y, 58 * s, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8e44ad';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Music stands.
  ctx.strokeStyle = '#cfd8dc';
  ctx.lineWidth = 2.5 * s;
  for (const dx of [-30, 0, 30]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * s, y - 6 * s);
    ctx.lineTo(x + dx * s, y - 44 * s);
    ctx.stroke();
  }
  // Notes.
  text(ctx, '♪', x - 38 * s, y - 58 * s, 26 * s, '#ffd94c', 'center');
  text(ctx, '♫', x + 6 * s, y - 78 * s, 26 * s, '#ffe9a8', 'center');
  text(ctx, '♪', x + 40 * s, y - 52 * s, 22 * s, '#ffd94c', 'center');
}

/** The opera balcony: a tiered balcony with a dome. */
function drawBalcony(ctx, x, y, s) {
  // Dome.
  ctx.fillStyle = '#1a5276';
  ctx.beginPath();
  ctx.arc(x, y - 62 * s, 52 * s, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd94c';
  ctx.beginPath();
  ctx.arc(x, y - 118 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  // Tiers.
  ctx.fillStyle = '#2e86c1';
  ctx.fillRect(x - 58 * s, y - 62 * s, 116 * s, 14 * s);
  ctx.fillStyle = '#2471a3';
  ctx.fillRect(x - 48 * s, y - 40 * s, 96 * s, 14 * s);
  ctx.fillStyle = '#1a5276';
  ctx.fillRect(x - 38 * s, y - 18 * s, 76 * s, 14 * s);
  // Balcony rail.
  ctx.strokeStyle = '#ffd94c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 58 * s, y - 62 * s);
  ctx.lineTo(x + 58 * s, y - 62 * s);
  ctx.stroke();
}

/** Draw one production slot: its stage silhouette, name, and either its
 *  ticket line or its FOR LEASE price in large gold. */
function drawProduction(ctx, state, prod) {
  const genre = GENRES.find((g) => g.id === prod.genreId);
  const x = prod.x;
  const y = prod.y;
  const s = 0.62;
  // Stage floor.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 78, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  if (prod.stage === 'proscenium') drawProscenium(ctx, x, y, s);
  else if (prod.stage === 'cabaret') drawCabaret(ctx, x, y, s);
  else if (prod.stage === 'pit') drawPit(ctx, x, y, s);
  else drawBalcony(ctx, x, y, s);
  if (prod.leased) {
    // Gold dashed frame + the lease price in large gold. The frame runs
    // to y+72 so the price sits inside it, not below it on the floor.
    // It is ±70 wide (not ±78): the back-row names just clear its edge.
    ctx.strokeStyle = '#ffd94c';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, x - 70, y - 108, 140, 180, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'FOR LEASE', x, y + 34, 20, '#ffd94c', 'center');
    text(ctx, money(prod.leasePrice), x, y + 62, 26, '#ffd94c', 'center', '900', DISPLAY);
    text(ctx, prod.name, x, y - 118, 16, '#ffe9a8', 'center');
  } else {
    const live = state.productions.find((p) => p.id === prod.id);
    const showing = live && live.state === 'showing';
    // The status rides on the name line (a "★" suffix when showing),
    // never a separate line above the silhouette — a line above collides
    // with the marquee/loops, and a timer suffix makes the name wide
    // enough to hit the leased frame of the next row.
    const status = showing ? ' ★' : '';
    text(ctx, prod.name + status, x, y + 34, 13, showing ? '#7CFC00' : '#fff3d6', 'center');
    text(ctx, `${genre.name} · ${money(genre.price)}`, x, y + 58, 16, genre.color === '#c0392b' ? '#ff8a75' : '#ffd94c', 'center');
  }
}

/** The stage floor: all twelve productions in two rows. */
function drawStage(ctx, state) {
  // The stage floor boards.
  ctx.fillStyle = '#3e2723';
  ctx.fillRect(20, 210, 1240, 250);
  ctx.fillStyle = '#4e342e';
  for (let x = 20; x < 1260; x += 62) ctx.fillRect(x, 210, 2, 250);
  ctx.fillStyle = '#ffd94c';
  ctx.fillRect(20, 210, 1240, 4);
  for (const prod of PRODUCTIONS) drawProduction(ctx, state, prod);
}

/** The avoidable-loss decision bar: a priced choice, not just a banner. */
function drawLossBar(ctx, state) {
  const cut = state.empty.cut;
  ctx.fillStyle = cut ? 'rgba(27, 94, 32, 0.9)' : 'rgba(120, 20, 20, 0.92)';
  roundRect(ctx, 20, 460, 1240, 44, 8);
  ctx.fill();
  ctx.strokeStyle = cut ? '#7CFC00' : '#ffd94c';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (cut) {
    text(ctx, 'DRAMA TICKETS CUT TO $8 — 12 SEATS SOLD, +$96 RECOVERED', 640, 482, 24, '#c8e6c9', 'center');
  } else {
    text(ctx, '12 EMPTY SEATS −$96 — [S] CUT DRAMA TICKETS TO $8 NOW', 640, 482, 24, '#ffd94c', 'center');
  }
}

/** One patron figure: head, body, and a name above. Figures are ~64px
 *  tall at full scale (38px at sheet scale) — well above the 24px bar. */
function drawPatron(ctx, c) {
  const bob = Math.sin(c.bob) * 3;
  const x = c.x;
  const y = c.y + bob;
  // Body.
  ctx.fillStyle = c.name ? '#7e57c2' : '#5c6bc0';
  roundRect(ctx, x - 14, y - 34, 28, 36, 8);
  ctx.fill();
  // Head.
  ctx.fillStyle = '#ffccbc';
  ctx.beginPath();
  ctx.arc(x, y - 44, 13, 0, Math.PI * 2);
  ctx.fill();
  // Hair.
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(x, y - 50, 12, Math.PI, 0);
  ctx.fill();
  // Name above the figure.
  if (c.name) text(ctx, c.name, x, y - 68, 17, '#fff3d6', 'center');
}

/** A speech bubble near a patron. */
function drawSpeech(ctx, c) {
  if (!c.speech) return;
  const x = c.x;
  // The bubble sits well above the name (y−140), so it never covers it.
  const y = c.y - 140;
  ctx.font = `900 16px ${SANS}`;
  const w = ctx.measureText(c.speech).width + 24;
  ctx.fillStyle = 'rgba(255, 248, 225, 0.96)';
  roundRect(ctx, x - w / 2, y - 14, w, 28, 10);
  ctx.fill();
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 2;
  ctx.stroke();
  flatText(ctx, c.speech, x, y, 16, '#3e2723', 'center');
}

/** The patrons' bottom band: the three named patrons' quotes in one band. */
function drawSpeechBand(ctx) {
  ctx.fillStyle = 'rgba(8, 10, 28, 0.9)';
  ctx.fillRect(0, 748, W, 52);
  ctx.fillStyle = '#ffd94c';
  ctx.fillRect(0, 748, W, 2);
  text(ctx, 'PAK DARO: "BRAVO, THE DRAMA!"', 24, 774, 19, '#fff3d6', 'left');
  text(ctx, 'MIRA: "WORTH EVERY COIN!"', 470, 774, 19, '#fff3d6', 'left');
  text(ctx, 'NINA: "FRONT ROW, PLEASE!"', 880, 774, 19, '#fff3d6', 'left');
}

/** The critic's quote card, on the right of the patrons band — tucked
 *  between the coin floats (y ~500) and the patron names (y ~609). */
function drawCriticCard(ctx, state) {
  const x = 980;
  const y = 520;
  ctx.fillStyle = 'rgba(255, 248, 225, 0.96)';
  roundRect(ctx, x, y, 280, 84, 10);
  ctx.fill();
  ctx.strokeStyle = '#8e44ad';
  ctx.lineWidth = 3;
  ctx.stroke();
  flatText(ctx, `"${CRITIC.quote}"`, x + 140, y + 22, 19, '#4a235a', 'center', '900', DISPLAY);
  flatText(ctx, `${stars(state.critic.lastScore)} ${state.critic.lastScore}★`, x + 140, y + 48, 18, '#8e44ad', 'center');
  flatText(ctx, `— ${CRITIC.name} · NIGHT ${state.critic.lastDay}`, x + 140, y + 70, 14, '#5d4037', 'center');
}

/** Floating +$ coin pops: bright yellow with a thick black outline. */
function drawCoins(ctx, state) {
  for (const coin of state.coins) {
    const a = 1 - coin.t;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#ffd94c';
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7a5c00';
    ctx.lineWidth = 2;
    ctx.stroke();
    flatText(ctx, '$', coin.x, coin.y + 1, 14, '#7a5c00', 'center');
    ctx.globalAlpha = 1;
  }
  for (const f of state.floats) {
    const a = 1 - f.t / 1.2;
    ctx.globalAlpha = Math.max(0, a);
    text(ctx, f.text, f.x, f.y, 30, '#ffd94c', 'center', '900', DISPLAY);
    ctx.globalAlpha = 1;
  }
}

/** The casting view: who plays which role (skill + wages as arithmetic),
 *  the four genres with prices and sold-vs-demand, and the BUILDINGS panel
 *  (four structures with costs, each its own silhouette). */
function drawCastScreen(ctx, state) {
  drawSky(ctx);
  drawHUD(ctx, state);
  text(ctx, 'CASTING — WHO PLAYS TONIGHT', 640, 92, 30, '#ffd94c', 'center', '900', DISPLAY);
  // Cast cards.
  const cards = [
    { name: 'DARA', role: 'LEAD ACTOR', wage: 50, mood: 3, note: 'TIRED — FLUB RISK 1 IN 4', color: '#c0392b' },
    { name: 'GILANG', role: 'CONDUCTOR', wage: 40, mood: 5, note: 'KEEPS THE TEMPO', color: '#2980b9' },
    { name: 'SARI', role: 'STAGE MGR', wage: 30, mood: 4, note: 'RUNS THE CUES', color: '#8e44ad' },
  ];
  cards.forEach((c, i) => {
    const x = 60 + i * 410;
    ctx.fillStyle = 'rgba(255, 248, 225, 0.96)';
    roundRect(ctx, x, 120, 380, 150, 10);
    ctx.fill();
    flatText(ctx, c.name, x + 20, 148, 26, c.color, 'left', '900', DISPLAY);
    flatText(ctx, c.role, x + 20, 178, 18, '#5d4037', 'left');
    flatText(ctx, `WAGE $${c.wage}/NIGHT`, x + 20, 208, 20, '#3e2723', 'left');
    flatText(ctx, `MOOD ${stars(c.mood)}`, x + 20, 236, 20, '#8e44ad', 'left');
    flatText(ctx, c.note, x + 20, 258, 14, '#c0392b', 'left');
  });
  // Genre price + sold-vs-demand table.
  ctx.fillStyle = 'rgba(8, 10, 28, 0.9)';
  roundRect(ctx, 60, 290, 580, 210, 10);
  ctx.fill();
  text(ctx, 'TICKETS — PRICE × SEATS', 90, 318, 22, '#ffd94c', 'left', '900', DISPLAY);
  GENRES.forEach((g, i) => {
    const y = 352 + i * 36;
    flatText(ctx, g.name, 90, y, 20, '#fff3d6', 'left');
    flatText(ctx, `${money(g.price)}`, 250, y, 20, '#ffd94c', 'left');
    flatText(ctx, `${g.sold} SOLD / ${g.demand} DEMAND`, 350, y, 18, '#ffe9a8', 'left');
    flatText(ctx, `${money(g.sold * g.price)}`, 560, y, 20, '#fff3d6', 'left');
  });
  text(ctx, `TOTAL ${seatsSold()} SOLD / ${seatsDemanded()} DEMAND · AVG ${money(avgFare())}`, 90, 496, 17, '#ffb74d', 'left');
  // BUILDINGS panel: four structures with costs.
  ctx.fillStyle = 'rgba(8, 10, 28, 0.9)';
  roundRect(ctx, 680, 290, 540, 210, 10);
  ctx.fill();
  text(ctx, 'BUILDINGS — BUY & BUILD', 710, 318, 22, '#ffd94c', 'left', '900', DISPLAY);
  BUILD_MENU.forEach((b, i) => {
    const y = 352 + i * 36;
    flatText(ctx, b.name, 710, y, 20, '#fff3d6', 'left');
    flatText(ctx, money(b.cost), 1010, y, 20, '#ffd94c', 'left');
    flatText(ctx, `TIER 2 ${money(b.tier2)} · TIER 3 ${money(b.tier3)}`, 1080, y, 15, '#ffe9a8', 'left');
  });
  // The critic's next visit, priced.
  ctx.fillStyle = 'rgba(120, 20, 20, 0.92)';
  roundRect(ctx, 60, 520, 1160, 60, 10);
  ctx.fill();
  text(ctx, `CRITIC ${CRITIC.name} VISITS NIGHT ${state.critic.nextDay} (IN ${state.critic.daysAway} NIGHTS) — HOLD 12 DRAMA SEATS +$60 OR SELL THEM NOW`, 640, 550, 22, '#ffd94c', 'center');
  // Rival undercut.
  text(ctx, `RIVAL ${state.rival.name} UNDERCUTS OPERA $${state.rival.price} (OURS $${state.rival.ourPrice}) ON WEEKENDS`, 640, 610, 20, '#fff3d6', 'center');
  text(ctx, '[L] STAGE A SHOW · [R] REST DARA · [B] BACK TO THE THEATRE', 640, 660, 20, '#ffb74d', 'center');
}

/** The audience-flow view: the empty-seat night — red empty seats, the
 *  patrons arriving, sold-vs-demand per genre as a bottom strip, and the
 *  fix button live in the loss bar. */
function drawFlowScreen(ctx, state) {
  drawSky(ctx);
  drawHUD(ctx, state);
  text(ctx, 'THE HOUSE TONIGHT — 12 SEATS STILL EMPTY', 640, 92, 28, '#ffd94c', 'center', '900', DISPLAY);
  drawStage(ctx, state);
  // Empty seats in red over the stage.
  for (let i = 0; i < 12; i += 1) {
    const x = 40 + (i % 6) * 200;
    const y = 512 + Math.floor(i / 6) * 44;
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, x, y, 185, 34, 6);
    ctx.fill();
    flatText(ctx, `EMPTY ${i + 1}  −$8`, x + 92, y + 17, 17, '#fff3d6', 'center');
  }
  drawLossBar(ctx, state);
  // Patrons arriving, but no speech bubbles and no coin floats here —
  // the empty seats are the focus, and the bubbles/floats would sit on
  // top of the red boxes.
  for (const c of state.patrons) drawPatron(ctx, c);
  // Sold-vs-demand as a bottom strip, clear of the patrons.
  ctx.fillStyle = 'rgba(8, 10, 28, 0.9)';
  ctx.fillRect(0, 736, W, 64);
  ctx.fillStyle = '#ffd94c';
  ctx.fillRect(0, 736, W, 2);
  GENRES.forEach((g, i) => {
    const x = 60 + i * 310;
    flatText(ctx, g.name, x, 762, 19, '#fff3d6', 'left');
    flatText(ctx, `${g.sold} SOLD / ${g.demand} DEMAND`, x, 786, 16, '#ffe9a8', 'left');
  });
}

/** The profit screen: profit-by-night bars N1–N10 + GRADE + BEST/WORST,
 *  all from the exact canonical ledger. Layout: ledger left, grade plaque
 *  top-right, bars bottom-right, best/worst + pace along the bottom. */
function drawProfitScreen(ctx, state) {
  drawSky(ctx);
  drawHUD(ctx, state);
  const ledger = state.ledger ?? canonicalNight10();
  const week = state.nightLog && state.nightLog.length >= 10 ? state.nightLog : nightLog();
  const grade = gradeFor(ledger.profit);
  const bw = bestWorst();
  text(ctx, `THE BOOKS — NIGHT ${ledger.day}`, 640, 92, 30, '#ffd94c', 'center', '900', DISPLAY);
  // The exact ledger, left.
  ctx.fillStyle = 'rgba(8, 10, 28, 0.9)';
  roundRect(ctx, 60, 120, 380, 330, 10);
  ctx.fill();
  text(ctx, `NIGHT ${ledger.day} LEDGER`, 84, 148, 22, '#ffd94c', 'left', '900', DISPLAY);
  ledger.sales.forEach((s, i) => {
    flatText(ctx, s.name, 84, 180 + i * 26, 18, '#fff3d6', 'left');
    flatText(ctx, `${s.seats} × $${s.price}`, 250, 180 + i * 26, 18, '#ffe9a8', 'left');
    flatText(ctx, money(s.amount), 380, 180 + i * 26, 18, '#fff3d6', 'left');
  });
  flatText(ctx, `REVENUE`, 84, 292, 18, '#fff3d6', 'left');
  flatText(ctx, money(ledger.revenue), 380, 292, 18, '#ffd94c', 'left');
  ledger.costs.forEach((c, i) => {
    flatText(ctx, c.name, 84, 318 + i * 24, 16, '#b0bec5', 'left');
    flatText(ctx, `−$${c.amount}`, 380, 318 + i * 24, 16, '#b0bec5', 'left');
  });
  flatText(ctx, `EMPTY SEATS`, 84, 420, 16, '#ff8a75', 'left');
  flatText(ctx, `−$${ledger.loss}`, 380, 420, 16, '#ff8a75', 'left');
  text(ctx, `PROFIT ${money(ledger.profit)} · CASH ${money(ledger.cash)}`, 84, 444, 19, '#ffd94c', 'left');
  // Grade plaque, top-right.
  ctx.fillStyle = '#ffd94c';
  roundRect(ctx, 1020, 120, 180, 150, 12);
  ctx.fill();
  flatText(ctx, 'GRADE', 1110, 150, 22, '#5d4037', 'center', '900', DISPLAY);
  flatText(ctx, grade.grade, 1110, 215, 64, '#5e1224', 'center', '900', DISPLAY);
  flatText(ctx, `${grade.ratio}× PACE`, 1110, 252, 18, '#5d4037', 'center');
  // Bars, bottom-right: zero line at y 470, max |profit| 150 → 80px.
  const bx = 480;
  const zeroY = 470;
  const barW = 60;
  const gap = 12;
  const maxAbs = 150;
  week.forEach((row, i) => {
    const x = bx + i * (barW + gap);
    const h = Math.max(4, Math.abs(row.profit) / maxAbs * 80);
    ctx.fillStyle = row.profit >= 0 ? '#ffd94c' : '#c0392b';
    if (row.profit >= 0) ctx.fillRect(x, zeroY - h, barW, h);
    else ctx.fillRect(x, zeroY, barW, h);
    // Day labels sit 118 below the zero line — the tallest negative bar's
    // value label ends at zeroY+94, so the two never touch.
    flatText(ctx, `N${row.day}`, x + barW / 2, zeroY + 118, 15, '#fff3d6', 'center');
    flatText(ctx, row.profit >= 0 ? `+$${row.profit}` : `−$${-row.profit}`, x + barW / 2, row.profit >= 0 ? zeroY - h - 12 : zeroY + h + 14, 14, row.profit >= 0 ? '#ffd94c' : '#ff8a75', 'center');
  });
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(bx - 10, zeroY, 10 * (barW + gap) + 10, 2);
  text(ctx, 'PROFIT BY NIGHT', 840, 320, 20, '#fff3d6', 'center', '900', DISPLAY);
  // Best / worst + pace, along the bottom.
  text(ctx, `BEST ${bw.best.label} +$${bw.best.amount}   ·   WORST ${bw.worst.label} −$${-bw.worst.amount}`, 640, 630, 24, '#7CFC00', 'center');
  text(ctx, `NIGHT ${ledger.day} PROFIT $${ledger.profit} IS ${grade.ratio}× THE $67/NIGHT PACE TO $5,000`, 640, 668, 20, '#ffd94c', 'center');
  text(ctx, `BEST NIGHT 10 +$147 · WORST NIGHT 1 −$150`, 640, 702, 18, '#fff3d6', 'center');
}

/** The title screen over the live theatre — the cover. */
function drawTitleScreen(ctx, state) {
  drawSky(ctx);
  drawHUD(ctx, state);
  drawMarquee(ctx, state);
  drawLoops(ctx);
  drawStage(ctx, state);
  drawLossBar(ctx, state);
  drawCriticCard(ctx, state);
  for (const c of state.patrons) drawPatron(ctx, c);
  for (const c of state.patrons) drawSpeech(ctx, c);
  drawCoins(ctx, state);
  drawSpeechBand(ctx);
}

/** Draw the world on one screen. `best` is the cash to show on the title. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      ctx.clearRect(0, 0, W, H);
      if (screen === SCREEN_TITLE) drawTitleScreen(ctx, state);
      else if (screen === SCREEN_CAST) drawCastScreen(ctx, state);
      else if (screen === SCREEN_FLOW) drawFlowScreen(ctx, state);
      else if (screen === SCREEN_PROFIT) drawProfitScreen(ctx, state);
      else if (screen === SCREEN_PAUSED) {
        drawTitleScreen(ctx, state);
        ctx.fillStyle = 'rgba(8, 10, 28, 0.7)';
        ctx.fillRect(0, 0, W, H);
        text(ctx, 'PAUSED', 640, 400, 48, '#ffd94c', 'center', '900', DISPLAY);
      } else {
        drawTitleScreen(ctx, state);
      }
    },
  };
}
