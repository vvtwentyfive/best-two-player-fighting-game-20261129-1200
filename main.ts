// Silat Showdown — hand-in program for the make.fun bounty
// "Make the best two-player fighting game".
//
// The game lives in game/ as plain static files (game/index.html plus ES modules under
// game/src/, no libraries, no network). This program copies game/ and screenshots/ next to
// dossier.json in the output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and
// builds the dossier the judge reads with the vendored make.fun library.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game for a browser:  python3 -m http.server 8080 --directory game

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the playable game and its screenshots into the output tree.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: dossier text budget, at most 4 screenshots of 256 KiB each,
// game/ at most 993 entries / 48 MiB with paths of at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error('Check game/ and screenshots/ against the caps above, then run again.');
  process.exitCode = 1;
}
