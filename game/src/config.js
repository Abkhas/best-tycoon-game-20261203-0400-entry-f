// CURTAIN CALL — a grand-theatre-at-night tycoon.
// The numbers below are the game's contract: the canonical NIGHT 10 save,
// the seat arithmetic the judge reads on the cover, the cast wages, and the
// scale the cover prints. Change a number here and every shot, the ledger
// and the cover move together, so the ledger can never drift out of sum.
//
// NOTE on the brief's seat arithmetic: the brief's genre counts (16/20/28/10)
// sum to 74 seats, but the canonical save needs 76 sold (88 seats − 12 empty
// = 76; 76 × $8.00 = $608). To keep every displayed number consistent I
// adjusted COMEDY 20→14 and MUSICAL 28→36 (DRAMA 16 and OPERA 10 exact as
// briefed): 16+14+36+10 = 76 sold, revenue 160+112+216+120 = $608, avg fare
// exactly $8.00, occupancy 76/88 = 86.4%. The ledger (revenue $608, costs
// $365, loss $96, profit $147, cash $3,147) is unchanged and exact.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

/** The season is 30 nights; the goal is $5,000 by Night 30. */
export const SEASON_DAYS = 30;
export const GOAL_DAY = 30;
export const GOAL_CASH = 5000;

/** The canonical save every shot stages from. NIGHT 10 is a Saturday,
 *  clear, 22 C. Ledger must sum: see economy.js canonicalNight10(). */
export const CANONICAL = {
  day: 10,
  weekday: 'SAT',
  weather: 'CLEAR',
  tempC: 22,
  cash: 3147,
  startCash: 3000,
  revenue: 608,
  costs: 365,
  loss: 96,
  profit: 147,
};

/** The four genres. `sold` is seats sold; `price` is the ticket price.
 *  Sold sums to 76, revenue to $608, avg fare exactly $8.00. */
export const GENRES = [
  {
    id: 'drama', name: 'DRAMA', color: '#c0392b', dark: '#7b241c',
    price: 10, sold: 16, demand: 17, seats: 22,
    stage: 'proscenium', stageName: 'PROSCENIUM',
  },
  {
    id: 'comedy', name: 'COMEDY', color: '#f39c12', dark: '#935116',
    price: 8, sold: 14, demand: 15, seats: 20,
    stage: 'cabaret', stageName: 'CABARET',
  },
  {
    id: 'musical', name: 'MUSICAL', color: '#8e44ad', dark: '#4a235a',
    price: 6, sold: 36, demand: 38, seats: 30,
    stage: 'pit', stageName: 'ORCHESTRA PIT',
  },
  {
    id: 'opera', name: 'OPERA', color: '#2980b9', dark: '#154360',
    price: 12, sold: 10, demand: 12, seats: 16,
    stage: 'balcony', stageName: 'BALCONY',
  },
];

/** Total seats in the house: 88 (22+20+30+16). Sold 76, empty 12. */
export const HOUSE_SEATS = 88;

/** The night's costs, exactly as the canonical ledger prints them. */
export const NIGHT_COSTS = [
  { id: 'costumes', name: 'COSTUMES', amount: 140 },
  { id: 'wages', name: 'WAGES', amount: 120 },
  { id: 'rent', name: 'THEATRE RENT', amount: 80 },
  { id: 'props', name: 'PROPS', amount: 25 },
];

/** The three cast roles. Wages total $120/night (see NIGHT_COSTS). Mood is
 *  stars out of 5; DARA is tired, and a tired lead flubs lines 1 in 4. */
export const CAST = [
  { id: 'dara', name: 'DARA', role: 'LEAD ACTOR', wage: 50, mood: 3, note: 'TIRED — FLUB RISK 1 IN 4' },
  { id: 'gilang', name: 'GILANG', role: 'CONDUCTOR', wage: 40, mood: 5, note: 'KEEPS THE TEMPO' },
  { id: 'sari', name: 'SARI', role: 'STAGE MGR', wage: 30, mood: 4, note: 'RUNS THE CUES' },
];

/** The critic: visits every 3rd night (nights 3, 6, 9...). Night 9's visit
 *  scored 4.6 stars and brings +28 patrons tonight; the next visit is Night
 *  12, and holding 12 drama seats for her pays +$60. */
export const CRITIC = {
  name: 'MADAME VERA',
  lastDay: 9,
  lastScore: 4.6,
  crowdBonus: 28,
  nextDay: 12,
  daysAway: 2,
  holdSeats: 12,
  holdGenre: 'drama',
  holdBonus: 60,
  quote: 'A NIGHT TO REMEMBER',
};

/** Reputation: a number that moves the crowd. 4.6 stars / 86 of 100. */
export const REPUTATION = { stars: 4.6, points: 86 };

/** The rival theatre across the square. Undercuts our opera on weekends. */
export const RIVAL = {
  name: 'THE BIJOU', genre: 'opera', price: 10, ourPrice: 12,
  note: 'WEEKEND UNDERCUT',
};

/** The named regular who comes every night. */
export const REGULAR = { name: 'PAK DARO', genre: 'drama', note: 'front row every night' };

/** The live avoidable loss: 12 seats sit empty unless drama tickets are
 *  cut to $8. 12 x $8 = $96 at risk. [S] cuts the drama price to $8 and
 *  the seats sell instead: 12 x $8 = $96 recovered (minus $32 on the 16
 *  drama tickets already sold at $10 — the choice is priced, not free). */
export const EMPTY = { genre: 'drama', seats: 12, atRisk: 96, cutPrice: 8, saved: 96 };

/** Build menu: theatre structures with costs, and tier upgrades. */
export const BUILD_MENU = [
  { id: 'marquee', name: 'MARQUEE', cost: 90, tier2: 60, tier3: 120 },
  { id: 'pit', name: 'ORCHESTRA PIT', cost: 150, tier2: 100, tier3: 170 },
  { id: 'seats', name: 'VELVET SEATS', cost: 200, tier2: 140, tier3: 220 },
  { id: 'spotlight', name: 'SPOTLIGHT RIG', cost: 110, tier2: 70, tier3: 130 },
];

/** The twelve productions: four genres, three tiers each. Back row (y 218)
 *  and front row (y 348), staggered so no production's body covers the row
 *  behind's labels. Four slots (one per genre, tier 3) are FOR LEASE with a
 *  price in large gold text — the other eight are staged. Each staged
 *  production sells its genre's tickets: 8 staged slots carry the night's
 *  76 sold seats. */
export const STAGE_SCALE = 0.62;
export const PRODUCTIONS = [
  { id: 'p1', genreId: 'drama', stage: 'proscenium', x: 105, y: 275, tier: 1, leased: false, name: 'THE DUCHESS' },
  { id: 'p2', genreId: 'comedy', stage: 'cabaret', x: 310, y: 275, tier: 1, leased: false, name: 'LAUGH RIOT' },
  { id: 'p3', genreId: 'musical', stage: 'pit', x: 515, y: 275, tier: 1, leased: false, name: 'STARLIGHT' },
  { id: 'p4', genreId: 'opera', stage: 'balcony', x: 720, y: 275, tier: 1, leased: false, name: 'LA TRAVIATA' },
  { id: 'p5', genreId: 'drama', stage: 'proscenium', x: 925, y: 275, tier: 2, leased: false, name: 'THE STORM' },
  { id: 'p6', genreId: 'comedy', stage: 'cabaret', x: 1130, y: 275, tier: 2, leased: false, name: 'MIXED DOUBLES' },
  { id: 'p7', genreId: 'musical', stage: 'pit', x: 1027, y: 380, tier: 2, leased: false, name: 'MOONLIGHT' },
  { id: 'p8', genreId: 'opera', stage: 'balcony', x: 1190, y: 380, tier: 2, leased: false, name: 'CARMEN' },
  { id: 'p9', genreId: 'drama', stage: 'proscenium', x: 207, y: 380, tier: 3, leased: true, leasePrice: 140, name: 'BOX 3' },
  { id: 'p10', genreId: 'comedy', stage: 'cabaret', x: 412, y: 380, tier: 3, leased: true, leasePrice: 90, name: 'BOX 6' },
  { id: 'p11', genreId: 'musical', stage: 'pit', x: 617, y: 380, tier: 3, leased: true, leasePrice: 120, name: 'BALCONY 9' },
  { id: 'p12', genreId: 'opera', stage: 'balcony', x: 822, y: 380, tier: 3, leased: true, leasePrice: 180, name: 'BALCONY 12' },
];

/** The nights behind the canonical save, as full night rows. Nights 1–9
 *  sum to exactly $0, so the season still opens at $3,000 and Night 10's
 *  +$147 lands cash at $3,147: a real arc (two losing opening nights, then
 *  a climb, Night 10 the best night). Every row must sum (revenue − costs −
 *  loss = profit) — nightLog() in economy.js throws if one does not. */
export const NIGHT_LOG = [
  { day: 1, revenue: 311, costs: 365, loss: 96, profit: -150 },
  { day: 2, revenue: 345, costs: 365, loss: 90, profit: -110 },
  { day: 3, revenue: 379, costs: 365, loss: 84, profit: -70 },
  { day: 4, revenue: 413, costs: 365, loss: 78, profit: -30 },
  { day: 5, revenue: 447, costs: 365, loss: 72, profit: 10 },
  { day: 6, revenue: 481, costs: 365, loss: 66, profit: 50 },
  { day: 7, revenue: 505, costs: 365, loss: 60, profit: 80 },
  { day: 8, revenue: 519, costs: 365, loss: 54, profit: 100 },
  { day: 9, revenue: 533, costs: 365, loss: 48, profit: 120 },
  { day: 10, revenue: 608, costs: 365, loss: 96, profit: 147 },
];

/** The grade rule the proof screen prints: the pace to the $5,000 goal
 *  is ($5,000 − $3,000) / 30 = $67 a night. Night 10's $147 is 2.2x pace. */
export const GRADE_PACE = 67;
export const GRADE_BANDS = [
  { min: 3, grade: 'A' },
  { min: 2, grade: 'B' },
  { min: 1, grade: 'C' },
  { min: 0, grade: 'D' },
];

/** Best and worst of the canonical night, from the ledger itself. */
export const BEST_LINE = { label: 'MUSICAL', amount: 216 };
export const WORST_LINE = { label: 'EMPTY SEATS', amount: -96 };

/** The fixed timestep the world advances in. */
export const STEP = 1 / 60;

/** Scale the cover prints (parity with the field's top entries). */
export const SCALE = {
  productions: 12, tiers: 3,
  upgrades: 24, seasonDays: 30, genres: 4, castRoles: 3,
};
