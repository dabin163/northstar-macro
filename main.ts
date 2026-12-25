// Northstar Macro sandbox entrypoint (Node 22, standard library only).
// The live bot trades on our own infrastructure (node/bot.mjs); this
// offline program only hands the bind-by-receipt file to the grader by
// copying PREDICTED.json from the repository root into /output.

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const repoDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const bindFile = join(repoDir, 'PREDICTED.json');

if (!existsSync(bindFile)) {
  console.error(`bind file missing: ${bindFile}`);
  process.exit(1);
}
mkdirSync(outputDir, { recursive: true });
copyFileSync(bindFile, join(outputDir, 'PREDICTED.json'));
console.log('PREDICTED.json copied to output');
