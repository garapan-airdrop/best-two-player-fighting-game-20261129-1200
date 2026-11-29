// Ember Clash — main.ts
// Entrypoint make.fun: menyalin game/ dan screenshots/ dari repo ini ke
// direktori output, lalu menulis dossier.json dengan buildDossier dari
// vendor/makefun-game.ts. Node stdlib saja, tanpa network, tanpa menghapus
// apa pun (direktori output tidak pernah di-rmSync: di grader /output adalah
// mount point, rmSync di sana gagal EBUSY).
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function main(): void {
  // Salin game/ dan screenshots/ (timpa file yang sudah ada, jangan hapus dir).
  for (const name of ['game', 'screenshots']) {
    const src = join(repoDir, name);
    const dest = join(outDir, name);
    if (!existsSync(src)) throw new Error(`missing ${name}/ in repository`);
    mkdirSync(dest, { recursive: true });
    cpSync(src, dest, { recursive: true });
  }
  // Gagal cepat dengan pesan jelas bila screenshots/ kosong.
  const shots = readdirSync(join(repoDir, 'screenshots')).filter((f) => !f.startsWith('.'));
  if (shots.length < 3) throw new Error(`screenshots/: need at least 3 images, found ${shots.length}`);

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`Ember Clash: wrote ${outDir}/dossier.json (${dossier.length} bytes)`);
}

main();
