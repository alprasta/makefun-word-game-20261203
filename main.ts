// WordWeld's hand-in program (plain JavaScript, Node 22 standard library only): it copies
// this repository's game/ and screenshots/ beside this file to /output (or to
// MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json with the vendored
// make.fun library, so the judge can read the game from its pictures and its source.
//
// Run it locally with:  MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game itself with:  node serve.ts   (then open http://localhost:8080)

import { closeSync, cpSync, existsSync, mkdirSync, openSync, readSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The game first, then its screenshots: the whole entry, exactly as it sits in the repo.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the gate scorer enforces (from the competition's gate.json): the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, game/ at most 993 entries and
// 48 MiB with no path over 1,000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`WordWeld handed in: game/ + screenshots/ + dossier.json in ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; the check below lists every one, so a local
  // run (above) is where the maker reads them before submitting.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(checkOutput(out));
  process.exitCode = 1;
}

// ---- output check: every problem buildDossier could be refusing, one line each ----

import { lstatSync, readdirSync } from 'node:fs';

/** Counts files under `dir` and sums their bytes, following the plain-file rule. */
function walkTree(dir) {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop();
    let entries;
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return { files: -1, bytes: -1 };
    }
    for (const entry of entries) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) {
        files += 1;
        bytes += lstatSync(path).size;
      }
    }
  }
  return { files, bytes };
}

/**
 * A plain-language report of what is wrong with the copied output: a missing index.html,
 * a screenshot that is too big or not a JPEG/PNG, or a game/ tree over its caps. Empty
 * when the output looks fine, so the refusal above is the only word on it.
 */
function checkOutput(dir) {
  const problems = [];
  const game = walkTree(join(dir, 'game'));
  if (game.files === -1) problems.push('  game/ cannot be read');
  else {
    if (!existsSync(join(dir, 'game', 'index.html'))) problems.push('  game/index.html is missing');
    if (game.files > 993) problems.push(`  game/ has ${game.files} files (max 993)`);
    if (game.bytes > 50331648) problems.push(`  game/ is ${game.bytes} bytes (max 50331648)`);
  }
  let shots = [];
  try {
    shots = readdirSync(join(dir, 'screenshots'), { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch {
    problems.push('  screenshots/ cannot be read');
  }
  if (shots.length === 0) problems.push('  screenshots/ holds no image');
  if (shots.length > 4) problems.push(`  screenshots/ has ${shots.length} files (max 4)`);
  const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const path = join(dir, 'screenshots', name);
    const size = lstatSync(path).size;
    if (size > 262144) problems.push(`  screenshots/${name} is ${size} bytes (max 262144)`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const isPng = head.equals(pngHead);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`  screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems.length === 0
    ? '  (the copied output itself looks fine; see the refusal above)'
    : problems.join('\n');
}
