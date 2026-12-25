import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const assets = {
  'cosmic-letters.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/58192f8d-7efb-44e8-826f-60dad483e53a.mp3',
  'letter-select.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/eb573e15-f638-42e1-bf3f-45b5dd1d803f.mp3',
  'word-found.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/d6e2c167-a831-40ef-a8a2-ccc2c3c341ed.mp3',
  'wrong-selection.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/54813b20-3fe3-40d8-96f5-05e994a2ce29.mp3',
  'hint-reveal.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/8c6cac7f-c004-4049-916f-47b72b31e39d.mp3',
  'level-complete.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/342c8257-cfc5-45f2-bb5d-e4a00bddb4c4.mp3',
  'button-click.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/62b5c047-cdb4-41e7-9a9b-96a422975034.mp3',
};

const outputDir = join(process.cwd(), 'public', 'audio');
await mkdir(outputDir, { recursive: true });

for (const [filename, url] of Object.entries(assets)) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not download ${filename}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const isMp3 = bytes.length > 3 && (
    bytes.subarray(0, 3).toString('ascii') === 'ID3' ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)
  );
  if (!isMp3) throw new Error(`Downloaded asset is not a valid MP3: ${filename}`);
  await writeFile(join(outputDir, filename), bytes);
  console.log(`Audio asset ready: ${filename} (${bytes.length} bytes)`);
}
