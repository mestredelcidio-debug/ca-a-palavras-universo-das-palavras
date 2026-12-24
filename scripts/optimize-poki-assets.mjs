import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve('dist');
const supported = new Set(['.jpg', '.jpeg', '.png', '.webp']);
let optimizedCount = 0;
let savedBytes = 0;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(file);
      continue;
    }
    const extension = path.extname(entry.name).toLowerCase();
    if (!supported.has(extension)) continue;

    const original = await readFile(file);
    const metadata = await sharp(original).metadata();
    let pipeline = sharp(original).rotate();

    if (metadata.width && metadata.width > 1920) {
      pipeline = pipeline.resize({ width: 1920, withoutEnlargement: true });
    }

    let optimized;
    if (extension === '.png') {
      optimized = await pipeline.png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
    } else if (extension === '.webp') {
      optimized = await pipeline.webp({ quality: 78, effort: 5 }).toBuffer();
    } else {
      optimized = await pipeline.jpeg({ quality: 78, mozjpeg: true, progressive: true }).toBuffer();
    }

    if (optimized.length < original.length) {
      await writeFile(file, optimized);
      optimizedCount += 1;
      savedBytes += original.length - optimized.length;
    }
  }
}

await walk(root);
console.log(`Poki assets optimized: ${optimizedCount}; saved ${(savedBytes / 1024 / 1024).toFixed(2)} MiB.`);
