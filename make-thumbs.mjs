// Buat thumbnail semua gambar di public/ ke public/thumbs/
// Pasang sekali:  npm i -D sharp
// Jalankan:       node make-thumbs.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = path.resolve('public');
const OUT = path.join(SRC, 'thumbs');
let made = 0;

async function walk(dir) {
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (file !== OUT) await walk(file);
    } else if (/\.(jpe?g|png|webp)$/i.test(e.name)) {
      const dest = path.join(OUT, path.relative(SRC, file)).replace(/\.\w+$/, '.webp');
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await sharp(file).resize({ width: 360, withoutEnlargement: true }).webp({ quality: 75 }).toFile(dest);
      made += 1;
    }
  }
}

await walk(SRC);
console.log(`${made} thumbnail dibuat di public/thumbs`);