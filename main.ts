// CURTAIN CALL — the entrypoint (Node 22, standard library only).
//
// The entry is two trees: the static game under game/ (a desktop browser
// loads game/index.html offline) and the four screenshots under
// screenshots/ (the first by name is the cover). This program copies both
// trees into the output directory and writes dossier.json there with the
// vendored make.fun library, so the judge can read the entry.
//
// The theatre (12 productions, profit-by-night chart + grade, marquee showcase)
// lives in game/src/; this file's job is only to hand the two trees in
// whole. The screenshots tree is REQUIRED: the gate refuses an entry
// without screenshots, so a missing tree fails here, loudly, instead of
// writing a dossier the gate would refuse.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Screenshot pre-validation: exactly 4 shots, none over 256 KiB.
 *  The dossier caps already refuse a bad screenshots tree, but this
 *  check runs first and names the exact file that broke the cap,
 *  instead of a bare DossierError after the trees are copied. */
const SHOT_COUNT = 4;
const SHOT_MAX_BYTES = 262144;

function validateScreenshots(): number {
  const dir = join(root, 'screenshots');
  const shots = readdirSync(dir).filter((f) => f.endsWith('.jpg'));
  if (shots.length !== SHOT_COUNT) {
    console.error(`main.ts: expected ${SHOT_COUNT} screenshots, found ${shots.length}`);
    process.exit(1);
  }
  for (const shot of shots) {
    const size = statSync(join(dir, shot)).size;
    if (size > SHOT_MAX_BYTES) {
      console.error(`main.ts: screenshot over 256 KiB: ${shot} (${size} bytes)`);
      process.exit(1);
    }
  }
  return shots.length;
}

const shotCount = validateScreenshots();
console.log(`CURTAIN CALL — output: ${outDir} — screenshots: ${shotCount}/4`);

/** Copy a tree if it is there; the screenshots tree is optional. */
function copyTree(name) {
  const from = join(root, name);
  if (!existsSync(from)) return;
  cpSync(from, join(outDir, name), { recursive: true });
}

/** Copy a tree that must be there; fail loudly when it is missing. */
function copyRequiredTree(name) {
  const from = join(root, name);
  if (!existsSync(from)) {
    console.error(`main.ts: required tree missing: ${name}/`);
    process.exit(1);
  }
  cpSync(from, join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
copyRequiredTree('screenshots');

// The scorer's caps. text_max_bytes is the only one that shapes the
// dossier's bytes; the rest refuse an entry the scorer would refuse —
// more than 4 screenshots, a screenshot over 256 KiB, more than 993
// files in game/, 48 MiB of game files, or a game/ path over 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier written: ${join(outDir, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
