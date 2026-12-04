// Erzeugt die PNG-Icons der Web-App aus public/icons/icon.svg (randlos, quadratisch).
// Aufruf nach einer Änderung am Icon: node scripts/app-icons.mjs
import sharp from 'sharp';
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/icons/icon.svg', import.meta.url));
const ziele = [
  ['apple-touch-icon.png', 180], // iPhone/iPad Home-Bildschirm (iOS rundet die Ecken selbst)
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['icon-maskable-512.png', 512], // Android: Motiv liegt innerhalb der sicheren Zone (80 %)
  ['favicon-32.png', 32],
];
for (const [name, px] of ziele) {
  await sharp(svg, { density: 300 }).resize(px, px).flatten({ background: '#4338ca' }).png({ compressionLevel: 9 }).toFile(new URL(`../public/icons/${name}`, import.meta.url).pathname);
  console.log('geschrieben:', name, px);
}
