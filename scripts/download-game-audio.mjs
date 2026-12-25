import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const assets = {
  'cosmic-letters.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/58192f8d-7efb-44e8-826f-60dad483e53a.mp3',
  'letter-select.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/b467ab72-2487-4441-b3b9-09a56f9c5c1d.mp3',
  'word-found.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/594740a8-033e-4ca9-9091-da7f4170bece.mp3',
  'level-complete.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/cd89f68b-51cd-4f4a-b07e-c84141307443.mp3',
  'button-click.mp3': 'https://cdn.creativeclaw.co/u/bcabdd6e/audio/f6424745-7e32-461b-952a-caef2d13e93f.mp3',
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
