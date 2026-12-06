// The Lanternkeeper's Study — the entry program (Node 22, standard library
// only). It hands the game in: copies game/ and screenshots/ from beside
// this file into /output and writes /output/dossier.json with the vendored
// make.fun library, so the judge reads exactly what the game is.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast, before copying anything, when the entry is missing its page
// or its screenshots: a dossier without them would be refused anyway, and
// a clear error here is easier to read than the library's.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — the game has no page to open.');
  process.exitCode = 1;
  process.exit(1);
}
const shotNames = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  console.error(`main.ts: screenshots/ holds ${shotNames.length} images — the game needs 3 or 4.`);
  process.exitCode = 1;
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`handed in: game/ + ${shotNames.length} screenshots (${shotNames.join(', ')}) + dossier.json -> ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}
