// news-image-20261205 — The World in One Day (Node 22, standard library only).
// The entry is the PNG sitting next to this file. This program checks it fits
// the gate (at most 1 MiB, at most 1024 by 1024 pixels) and copies it byte for
// byte to /output/entry.png — or to $MAKEFUN_OUTPUT_DIR when that is set, for
// a local run. A picture past a limit is still copied, and each limit it is
// past is named on stderr, so a local run shows it before you submit; the gate
// itself is what refuses it.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;

// A PNG's signature, then its IHDR chunk: width at bytes 16-19, height at 20-23.
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const picture = readFileSync(new URL('./entry.png', import.meta.url));
for (const problem of checkPicture(picture)) console.error(`main.ts: ${problem}`);

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, picture);

// Read back what was written and confirm the copy is whole before reporting it.
const written = readFileSync(outPath);
if (written.length !== picture.length) throw new Error(`main.ts: wrote ${written.length} bytes, expected ${picture.length}`);
console.error(`main.ts: copied entry.png (${picture.length} bytes) to ${outPath}`);

function checkPicture(bytes: Buffer): string[] {
  const found: string[] = [];
  if (bytes.length > MAX_BYTES) found.push(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
  const size = pngSize(bytes);
  if (size === null) found.push('entry.png is not a PNG I can measure (bad signature or no IHDR)');
  else {
    if (size.width > MAX_SIDE || size.height > MAX_SIDE) found.push(`entry.png is ${size.width}x${size.height}, over the 1024x1024 cap`);
    if (size.width < 1 || size.height < 1) found.push(`entry.png is ${size.width}x${size.height}, smaller than 1x1`);
  }
  return found;
}

function pngSize(bytes: Buffer): { width: number; height: number } | null {
  if (bytes.length < 24) return null;
  if (!PNG_SIGNATURE.every((value, i) => bytes[i] === value)) return null;
  if (bytes.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}
