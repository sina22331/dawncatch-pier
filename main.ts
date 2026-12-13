// Dawncatch hand-in: copy the game and its screenshots to the output
// directory and write the dossier the judge reads. Run twice, the bytes
// are the same twice — nothing here consults a clock or a random source.

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

for (const part of ['game', 'screenshots']) {
  rmSync(join(out, part), { recursive: true, force: true });
  mkdirSync(join(out, part), { recursive: true });
  cpSync(join(here, part), join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`dawncatch: game + screenshots copied to ${out}, dossier ${dossier.length} bytes`);
