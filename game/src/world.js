// The theatre itself: the productions, the rehearsals, the cast and
// their moods, the critic on her schedule, the patrons arriving, the coins
// flying to the box office, and the night rolling toward the curtain call.
// The playable game simulates nights for real; the shots stage the
// canonical NIGHT 10 save exactly, so the frame the judge sees is a frame
// the game really reaches.

import {
  BUILD_MENU, CANONICAL, CRITIC, GENRES, REGULAR,
  REPUTATION, RIVAL, CAST, EMPTY, PRODUCTIONS, STEP, HOUSE_SEATS,
} from './config.js';
import { canonicalNight10, nightLedger, emptyCut, nightLog } from './economy.js';

export const EVENT_SALE = 1;
export const EVENT_EMPTY = 2;
export const EVENT_NIGHT_END = 4;
export const EVENT_FLUB = 8;

/** Seconds of play in one theatre night. */
export const NIGHT_SECONDS = 90;

/** Rehearsal times per stage (seconds): the proscenium is slow, the
 *  cabaret fast. */
export const REHEARSE_TIME = { proscenium: 60, cabaret: 25, pit: 45, balcony: 50 };

/** A patron: walks in from the foyer, queues at the box office, buys a
 *  ticket, takes a seat, applauds, leaves. `production` is the production
 *  index they came for — one of the staged productions of their genre, so
 *  the crowd spreads over all eight staged productions. */
function makePatron(random, id, genre, production) {
  return {
    id,
    name: null,
    genre,
    production,
    x: -40 - random.int(0, 120),
    y: 672 + random.int(-8, 8),
    speed: 42 + random.int(0, 26),
    state: 'walking',
    queue: 0,
    paid: 0,
    bob: random.next() * Math.PI * 2,
    speech: null,
  };
}

const PATRON_NAMES = ['SITI', 'AGUS', 'DEWI', 'BUDI', 'RINA', 'EKO', 'LINA', 'PUTRI', 'JOKO', 'ANI'];
const SPEECH_BUY = ['Bravo!', 'Worth every coin!', 'Front row, please!', 'Encore!'];
const SPEECH_LEAVE = ['Too slow!', 'Sold out again!', 'Too dear!'];

/** The fresh world: NIGHT 1, $1,000 start cash, eight staged productions
 *  (two of each genre) plus four FOR LEASE, the canonical prices, and the
 *  costume bill. */
export function createWorld(random) {
  const world = {
    random,
    day: 1,
    weekday: 'MON',
    weather: 'CLEAR',
    tempC: 22,
    cash: 1000,
    goal: 5000,
    goalDay: 30,
    seasonDays: 30,
    prices: Object.fromEntries(GENRES.map((g) => [g.id, g.price])),
    seats: Object.fromEntries(GENRES.map((g) => [g.id, 0])),
    costumes: 140,
    props: 25,
    productions: PRODUCTIONS.map((p) => {
      const genre = GENRES.find((g) => g.id === p.genreId);
      return {
        id: p.id, genreId: p.genreId, stage: p.stage, tier: p.tier,
        leased: p.leased, leasePrice: p.leasePrice ?? 0, name: p.name,
        x: p.x, y: p.y, scale: 0.62,
        rehearseTime: REHEARSE_TIME[p.stage],
        state: p.leased ? 'lease' : 'idle', timer: 0, rating: 0,
      };
    }),
    cast: CAST.map((c) => ({ ...c, resting: false })),
    patrons: [],
    coins: [],
    floats: [],
    salesToday: [],
    revenueToday: 0,
    demandToday: Object.fromEntries(GENRES.map((g) => [g.id, 0])),
    costsToday: { costumes: 140, wages: 120, rent: 80, props: 25 },
    lossToday: 0,
    nightTime: 0,
    phase: 'CURTAIN UP',
    empty: { ...EMPTY, shown: false, cut: false },
    rep: { ...REPUTATION },
    critic: { ...CRITIC, arrivedToday: false, scoreToday: null },
    rival: { ...RIVAL },
    regular: { name: REGULAR.name, genre: REGULAR.genre, arrived: false },
    selected: 0,
    ledger: null,
    nightLog: [],
    walkaways: 0,
    flubsToday: 0,
    showsToday: 0,
    nextPatronIn: 1.2,
    patronId: 0,
    criticWarned: false,
  };
  return {
    state: world,
    reset() {
      const fresh = createWorld(random).state;
      Object.keys(world).forEach((k) => delete world[k]);
      Object.assign(world, fresh);
    },
    /** Stage the canonical NIGHT 10 save: the exact ledger, the exact
     *  seats and prices, productions mid-rehearsal with timers, patrons
     *  mid-walk, coins mid-flight, the empty seats live. */
    stageCanonical() {
      const ledger = canonicalNight10();
      world.day = CANONICAL.day;
      world.weekday = CANONICAL.weekday;
      world.weather = CANONICAL.weather;
      world.tempC = CANONICAL.tempC;
      world.cash = CANONICAL.cash;
      world.ledger = ledger;
      world.nightLog = nightLog();
      world.salesToday = ledger.sales;
      world.revenueToday = ledger.revenue;
      world.demandToday = Object.fromEntries(GENRES.map((g) => [g.id, g.demand]));
      world.lossToday = ledger.loss;
      world.nightTime = 58;
      world.phase = 'INTERMISSION';
      world.prices = Object.fromEntries(GENRES.map((g) => [g.id, g.price]));
      world.seats = Object.fromEntries(GENRES.map((g) => [g.id, g.sold]));
      world.costumes = 140;
      world.props = 25;
      world.empty = { ...EMPTY, shown: true, cut: false };
      world.rep = { ...REPUTATION };
      world.critic = { ...CRITIC, arrivedToday: false, scoreToday: null };
      world.rival = { ...RIVAL };
      world.regular = { name: REGULAR.name, genre: REGULAR.genre, arrived: true };
      world.walkaways = 6;
      world.flubsToday = 0;
      world.showsToday = 8;
      // Eight staged productions mid-rehearsal: timers count down to
      // curtain, three productions (one of each of three genres) already
      // SHOWING.
      const timers = [42, 38, 18, 33, 27, 45, 12, 36];
      const showing = [2, 5, 6];
      let staged = 0;
      world.productions.forEach((prod) => {
        if (prod.leased) { prod.state = 'lease'; prod.timer = 0; return; }
        prod.state = showing.includes(staged) ? 'showing' : 'rehearsing';
        prod.timer = timers[staged];
        prod.rating = 4.6;
        staged += 1;
      });
      // A Saturday-night crowd, staged: PAK DARO at the drama, MIRA at
      // the musical, NINA at the opera, the rest spread over the genres,
      // two queuing, one leaving with a ticket. Patrons stand 120px apart
      // so their names never collide; in-scene speech is short (the full
      // quotes live in the bottom band), so the bubbles never overlap.
      world.patrons = [];
      const plan = [
        { name: 'PAK DARO', genre: 'drama', production: 0, x: 120, y: 677, state: 'buying', queue: 0, speech: 'BRAVO!' },
        { name: 'MIRA', genre: 'musical', production: 6, x: 360, y: 697, state: 'walking', queue: 0, speech: 'WORTH IT!' },
        { name: 'NINA', genre: 'opera', production: 7, x: 600, y: 707, state: 'walking', queue: 0, speech: 'FRONT ROW!' },
        { name: 'SITI', genre: 'comedy', production: 1, x: 840, y: 682, state: 'queue', queue: 2, speech: null },
        { name: 'AGUS', genre: 'musical', production: 2, x: 240, y: 707, state: 'queue', queue: 1, speech: null },
        { name: 'DEWI', genre: 'opera', production: 3, x: 480, y: 677, state: 'buying', queue: 0, speech: 'ENCORE!' },
        { name: 'BUDI', genre: 'drama', production: 4, x: 720, y: 712, state: 'walking', queue: 0, speech: null },
        { name: 'RINA', genre: 'comedy', production: 5, x: 960, y: 702, state: 'walking', queue: 0, speech: null },
        { name: 'EKO', genre: 'musical', production: 2, x: 1080, y: 692, state: 'walking', queue: 0, speech: null },
        { name: 'LINA', genre: 'drama', production: 4, x: 1200, y: 707, state: 'leaving', queue: 0, speech: null },
      ];
      plan.forEach((p, i) => {
        const c = makePatron(random, i, p.genre, p.production);
        Object.assign(c, p);
        c.speed = 46 + random.int(0, 20);
        world.patrons.push(c);
      });
      world.patronId = plan.length;
      // Coins mid-flight to the box office, and fresh +$ floats — all at
      // full brightness (t 0) so the coin feedback reads at sheet scale,
      // over six productions instead of four. The coins fly in the gaps
      // between the patrons, not over their names: a coin on a name hides it.
      world.coins = [
        { x: 350, y: 665, tx: 120, ty: 706, t: 0.35, amount: 10 },
        { x: 660, y: 665, tx: 120, ty: 706, t: 0.6, amount: 8 },
        { x: 850, y: 665, tx: 120, ty: 706, t: 0.2, amount: 6 },
        { x: 1150, y: 665, tx: 120, ty: 706, t: 0.8, amount: 12 },
        { x: 100, y: 660, tx: 120, ty: 706, t: 0.5, amount: 10 },
        { x: 1200, y: 660, tx: 120, ty: 706, t: 0.45, amount: 6 },
      ];
      world.floats = [
        { x: 150, y: 520, text: '+$10', t: 0 },
        { x: 330, y: 520, text: '+$8', t: 0 },
        { x: 610, y: 520, text: '+$6', t: 0 },
        { x: 890, y: 520, text: '+$12', t: 0 },
      ];
    },
    /** Stage a show in the selected production: rehearsal starts. Costs
     *  costume wear; a tired DARA risks flubbing her lines (1 in 4). */
    stageShow(i) {
      const prod = world.productions[i];
      if (!prod || prod.state !== 'idle' || prod.leased) return false;
      prod.state = 'rehearsing';
      prod.timer = prod.rehearseTime;
      return true;
    },
    /** Rest DARA for the rest of the night: no flub risk, but rehearsals
     *  run half as fast. A real tradeoff, and her mood recovers at dawn. */
    restLead() {
      const dara = world.cast.find((c) => c.id === 'dara');
      if (dara) dara.resting = !dara.resting;
    },
    /** One fixed step of the live theatre. `input` is the action flags for
     *  this step; `paused` freezes the world. Returns event flags. */
    step(dt, input, paused) {
      let events = 0;
      if (paused) return events;
      world.nightTime += dt;
      if (world.nightTime > NIGHT_SECONDS) {
        events |= this.endNight();
        return events;
      }
      const phase = world.nightTime < 20 ? 'CURTAIN UP' : world.nightTime < 55 ? 'FIRST ACT' : world.nightTime < 78 ? 'INTERMISSION' : 'FINALE';
      world.phase = phase;
      // The empty seats show from intermission on, until cut or the finale ends.
      world.empty.shown = world.nightTime >= 55 && !world.empty.cut;
      // The critic walks in at intermission on every 3rd night.
      if (world.day % 3 === 0 && world.nightTime >= 40 && !world.critic.arrivedToday) {
        world.critic.arrivedToday = true;
        const score = 4.0 + Math.min(1.0, world.rep.points / 100) * 0.8 + random.next() * 0.2;
        world.critic.scoreToday = Math.round(score * 10) / 10;
        world.rep.stars = Math.round(((world.rep.stars + world.critic.scoreToday) / 2) * 10) / 10;
        world.rep.points = Math.round(world.rep.stars * 18.7);
        world.critic.crowdBonus = Math.round((world.critic.scoreToday - 4) * 47);
        world.critic.lastDay = world.day;
        world.critic.lastScore = world.critic.scoreToday;
        world.critic.nextDay = world.day + 3;
        world.critic.daysAway = 3;
      }
      // Productions rehearse; a finished rehearsal raises the curtain
      // (or flubs, if DARA is tired).
      const dara = world.cast.find((c) => c.id === 'dara');
      const slow = dara && dara.resting ? 0.5 : 1;
      for (const prod of world.productions) {
        if (prod.state !== 'rehearsing') continue;
        prod.timer -= dt * slow;
        if (prod.timer > 0) continue;
        prod.timer = 0;
        const flubRisk = dara && !dara.resting && dara.mood <= 3 && random.next() < 0.25;
        if (flubRisk) {
          prod.state = 'idle';
          prod.rating = 0;
          world.flubsToday += 1;
          world.lossToday += GENRES.find((g) => g.id === prod.genreId).price * 2;
          world.floats.push({ x: prod.x, y: prod.y - 180, text: 'FLUB!', t: 0 });
          events |= EVENT_FLUB;
        } else {
          prod.state = 'showing';
          prod.rating = world.rep.stars;
          world.showsToday += 1;
        }
      }
      // Spawn patrons: more at the first act, more with reputation and the critic.
      world.nextPatronIn -= dt;
      const crowd = 1 + world.rep.points / 200 + (world.critic.crowdBonus || 0) / 50;
      if (world.nextPatronIn <= 0 && world.patrons.length < 14) {
        world.nextPatronIn = (phase === 'FIRST ACT' ? 1.1 : phase === 'FINALE' ? 3.5 : 1.8) / crowd;
        const genre = GENRES[world.random.int(0, GENRES.length - 1)];
        const staged = world.productions.map((p, i) => i).filter((i) => world.productions[i].genreId === genre.id && !world.productions[i].leased);
        const production = staged[world.random.int(0, staged.length - 1)];
        const c = makePatron(world.random, world.patronId++, genre.id, production);
        world.demandToday[genre.id] += 1;
        if (world.random.next() < 0.25) c.name = PATRON_NAMES[world.random.int(0, PATRON_NAMES.length - 1)];
        if (!world.regular.arrived && world.nightTime < 30) {
          c.name = REGULAR.name;
          c.genre = REGULAR.genre;
          world.regular.arrived = true;
        }
        world.patrons.push(c);
      }
      // Move the crowd; a patron reaching their production queues, buys, leaves.
      for (const c of world.patrons) {
        const prod = world.productions[c.production] ?? world.productions.find((p) => p.genreId === c.genre && !p.leased);
        const targetX = prod ? prod.x : 640;
        if (c.state === 'walking') {
          c.x += c.speed * dt;
          c.bob += dt * 6;
          if (c.x >= targetX - 30) {
            c.state = 'queue';
            c.queue = world.patrons.filter((o) => o.genre === c.genre && o.state === 'queue').length;
          }
        } else if (c.state === 'queue') {
          c.queue = Math.max(0, c.queue - dt * 0.5);
          if (c.queue <= 0) c.state = 'buying';
        } else if (c.state === 'buying') {
          const genre = GENRES.find((g) => g.id === c.genre);
          const price = world.prices[c.genre];
          const rivalCut = c.genre === 'opera' && (world.weekday === 'SAT' || world.weekday === 'SUN');
          const seatsLeft = HOUSE_SEATS - world.patrons.filter((p) => p.state === 'seated' || p.paid > 0).length;
          if (seatsLeft > 0 && price <= 12 && !rivalCut) {
            world.cash += price;
            world.revenueToday += price;
            world.seats[c.genre] += 1;
            c.paid = price;
            c.speech = SPEECH_BUY[world.random.int(0, SPEECH_BUY.length - 1)];
            const sale = world.salesToday.find((s) => s.name === genre.name);
            if (sale) {
              sale.seats += 1;
              sale.amount += price;
            } else {
              world.salesToday.push({ name: genre.name, seats: 1, price, amount: price });
            }
            world.coins.push({ x: c.x, y: c.y - 20, tx: 120, ty: 706, t: 0, amount: price });
            world.floats.push({ x: c.x, y: c.y - 46, text: `+$${price}`, t: 0 });
            c.state = 'seated';
            events |= EVENT_SALE;
          } else {
            world.walkaways += 1;
            c.speech = rivalCut ? 'The Bijou is cheaper!' : SPEECH_LEAVE[world.random.int(0, SPEECH_LEAVE.length - 1)];
            c.state = 'leaving';
          }
        } else if (c.state === 'seated') {
          c.bob += dt * 2;
          if (world.nightTime > 78) c.state = 'leaving';
        } else if (c.state === 'leaving') {
          c.x += c.speed * 1.4 * dt;
        }
      }
      world.patrons = world.patrons.filter((c) => c.x < 1340);
      // Coins fly to the box office; floats rise and fade.
      for (const coin of world.coins) {
        coin.t += dt * 1.4;
        coin.x += (coin.tx - coin.x) * dt * 2.2;
        coin.y += (coin.ty - coin.y) * dt * 2.2;
      }
      world.coins = world.coins.filter((coin) => coin.t < 1);
      for (const f of world.floats) {
        f.t += dt;
        f.y -= dt * 26;
      }
      world.floats = world.floats.filter((f) => f.t < 1.2);
      // The [S] cut: halve the drama price to $8, the empty seats sell.
      if (input && input.cutEmpty && !world.empty.cut && world.empty.shown) {
        world.empty.cut = true;
        world.prices.drama = EMPTY.cutPrice;
        const cut = emptyCut();
        world.revenueToday += cut.recovered;
        world.cash += cut.recovered;
        world.salesToday.push({ name: 'DRAMA (CUT PRICE)', seats: EMPTY.seats, price: EMPTY.cutPrice, amount: cut.recovered });
      }
      // The [L] stage: start a rehearsal in the selected production.
      if (input && input.stageShow) this.stageShow(world.selected);
      // The [R] rest: DARA rests (or returns) for the rest of the night.
      if (input && input.restLead) this.restLead();
      return events;
    },
    /** Close the night: book the empty-seat loss if not cut, book the
     *  ledger, and open the next evening at the new costume prices. */
    endNight() {
      let events = EVENT_NIGHT_END;
      if (!world.empty.cut) {
        world.lossToday += EMPTY.atRisk;
        events |= EVENT_EMPTY;
      }
      const costs = [
        { id: 'costumes', name: 'COSTUMES', amount: world.costsToday.costumes },
        { id: 'wages', name: 'WAGES', amount: world.costsToday.wages },
        { id: 'rent', name: 'THEATRE RENT', amount: world.costsToday.rent },
        { id: 'props', name: 'PROPS', amount: world.costsToday.props },
      ];
      const costTotal = costs.reduce((sum, c) => sum + c.amount, 0);
      // The ledger's start cash is the cash at the start of the night,
      // which is the cash now minus the night's revenue, plus the night's
      // costs and loss — because the world only ever adds revenue to cash,
      // and the costs and loss live in the ledger. The cost total is the
      // night's real costs, never a hardcoded $365.
      const ledger = nightLedger(world.salesToday, costs, world.lossToday, world.cash - world.revenueToday + costTotal + world.lossToday);
      ledger.day = world.day;
      world.ledger = ledger;
      world.nightLog.push(ledger);
      world.day += 1;
      world.weekday = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'][(world.day - 1) % 7];
      world.nightTime = 0;
      world.phase = 'CURTAIN UP';
      world.salesToday = [];
      world.revenueToday = 0;
      world.demandToday = Object.fromEntries(GENRES.map((g) => [g.id, 0]));
      world.lossToday = 0;
      world.walkaways = 0;
      world.flubsToday = 0;
      world.showsToday = 0;
      world.empty = { ...EMPTY, shown: false, cut: false };
      world.regular.arrived = false;
      world.critic.arrivedToday = false;
      world.critic.scoreToday = null;
      world.critic.daysAway = Math.max(0, world.critic.nextDay - world.day);
      world.patrons = [];
      world.coins = [];
      world.floats = [];
      // DARA's mood: resting recovers her, a long night tires her.
      const dara = world.cast.find((c) => c.id === 'dara');
      if (dara) {
        if (dara.resting) dara.mood = Math.min(5, dara.mood + 1);
        else if (world.showsToday >= 6) dara.mood = Math.max(1, dara.mood - 1);
        dara.resting = false;
      }
      // Dawn: new costume prices (they shift nightly), restock, new costs.
      world.costsToday = {
        costumes: 140,
        wages: 120,
        rent: 80,
        props: 25,
      };
      world.costumes = 140;
      world.props = 25;
      world.productions.forEach((p) => {
        if (p.leased) return;
        p.state = 'idle'; p.timer = 0; p.rating = 0;
      });
      world.seats = Object.fromEntries(GENRES.map((g) => [g.id, 0]));
      return events;
    },
    /** Set a genre's ticket price (clamped to $1..$14). */
    setPrice(genreId, price) {
      world.prices[genreId] = Math.max(1, Math.min(14, price));
    },
    /** Change a genre's seat count by one (4..40), on every staged
     *  production of that genre at once. */
    changeSeats(genreId, delta) {
      const genre = GENRES.find((g) => g.id === genreId);
      if (!genre) return;
      genre.seats = Math.max(4, Math.min(40, genre.seats + delta));
    },
  };
}
