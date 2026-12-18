import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const markSrc = path.join(root, 'public', 'logos', 'sylva-mark-512.png');
const outDir = path.join(root, 'public', 'logos');

const SIZE = 1024;

// Background: deep ink with a soft radial lift, plus two thin gold rings.
const backgroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">
  <defs>
    <radialGradient id="bg" cx="50%" cy="42%" r="75%">
      <stop offset="0%" stop-color="#141B24"/>
      <stop offset="100%" stop-color="#080B10"/>
    </radialGradient>
  </defs>
  <rect width="${SIZE}" height="${SIZE}" fill="url(#bg)"/>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 28}" fill="none"
          stroke="#C9A96E" stroke-opacity="0.55" stroke-width="10"/>
  <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2 - 64}" fill="none"
          stroke="#C9A96E" stroke-opacity="0.18" stroke-width="4"/>
</svg>`;

// Render the background SVG to a PNG buffer, then composite the "S" mark on top.
const background = await sharp(Buffer.from(backgroundSvg)).png().toBuffer();

const markSize = Math.round(SIZE * 0.52);
const mark = await sharp(markSrc).resize(markSize, markSize, { fit: 'contain' }).png().toBuffer();
const offset = Math.round((SIZE - markSize) / 2);

const avatar = await sharp(background)
  .composite([{ input: mark, left: offset, top: offset }])
  .png()
  .toBuffer();

// 1024 for Meta, 512 for smaller use.
await writeFile(path.join(outDir, 'sylva-wa-avatar.png'), avatar);
await writeFile(
  path.join(outDir, 'sylva-wa-avatar-512.png'),
  await sharp(avatar).resize(512, 512).png().toBuffer(),
);

console.log('Wrote', path.join(outDir, 'sylva-wa-avatar.png'));
console.log('Wrote', path.join(outDir, 'sylva-wa-avatar-512.png'));
