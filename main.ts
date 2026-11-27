// Gobble Run — the entrypoint for make.fun's turkey-run-game-01 bounty.
//
// What this program does, in order:
//   1. Copies this repository's game/ (the playable Gobble Run files) into the
//      output directory, and screenshots/ beside it.
//   2. Writes output/dossier.json with buildDossier from the vendored kit
//      library (vendor/makefun-game.ts, kept byte-for-byte as shipped), so the
//      judge reads exactly the files the game is made of.
//
// It uses only the Node 22 standard library, reads nothing outside this
// repository, and writes the same bytes on every run: the output directory is
// the only thing that varies, and outside the grader's container the
// MAKEFUN_OUTPUT_DIR environment variable stands in for /output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Where this file lives, and where the entry goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces on the handed-in files (see the kit's RULES.txt):
// at most 4 screenshots of 256 KiB each, game/ at most 993 entries and 48 MiB
// in all with no path over 1,000 bytes, and the dossier text capped at 160 KiB.
const DOSSIER_OPTIONS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree() {
  mkdirSync(outputDir, { recursive: true });
  // Start clean so a stale file from an earlier run can never leak in.
  rmSync(join(outputDir, 'game'), { recursive: true, force: true });
  rmSync(join(outputDir, 'screenshots'), { recursive: true, force: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  } else {
    mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier() {
  const dossier = buildDossier(outputDir, DOSSIER_OPTIONS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

copyEntryTree();
writeDossier();
