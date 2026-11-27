// Pipeline d'images : PNG peints (Kling) -> WebP optimisés dans public/assets.
// Usage : node tools/assets.mjs <dossier_des_png_bruts>
import sharp from 'sharp';
import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SRC = process.argv[2];
if (!SRC || !existsSync(SRC)) {
  console.error('Usage : node tools/assets.mjs <dossier>');
  process.exit(1);
}
const OUT = 'public/assets';
mkdirSync(OUT, { recursive: true });

const IDS = ['titre', 'puits', 'dunes', 'marche', 'canyon', 'tempete', 'palais', 'observatoire', 'fin'];
for (const id of IDS) {
  const src = join(SRC, `${id}.png`);
  if (!existsSync(src)) {
    console.warn('manquant', id);
    continue;
  }
  // Grand format (fond d'écran) et vignette (carte du voyage).
  await sharp(src).resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 74 }).toFile(join(OUT, `${id}.webp`));
  await sharp(src).resize({ width: 360 }).webp({ quality: 68 }).toFile(join(OUT, `${id}-mini.webp`));
}
console.log('ok');
