// Genera los íconos de la PWA (180 y 512 px) desde la matriz del árbol de design/arte.md, sin dependencias:
// un árbol pixel sobre fondo oscuro, escalado por un entero. Uso: node scripts/generar-iconos.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const matrices = readFileSync('src/render/matrices.ts', 'utf8');
const bloque = matrices.split('export const ARBOL')[1].split('];')[0];
const filas = [...bloque.matchAll(/'([^']+)'/g)].map(m => m[1]);
const paleta = readFileSync('src/render/paleta.ts', 'utf8');
const pal = Object.fromEntries([...paleta.split('export const PAL_BRUMA')[0].matchAll(/(\w): '(#[0-9a-f]{6})'/g)].map(m => [m[1], m[2]]));

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const FONDO = rgb('#1a1220'), SUELO = rgb(pal.v), SUELO2 = rgb(pal.l);

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(tipo, datos) {
  const len = Buffer.alloc(4); len.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo), datos]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([len, cuerpo, crc]);
}
function png(tam, escala) {
  const px = Buffer.alloc(tam * tam * 3);
  const set = (x, y, c) => { const i = (y * tam + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) set(x, y, FONDO);
  const ancho = 32 * escala, alto = 48 * escala;
  const x0 = Math.floor((tam - ancho) / 2), y0 = Math.floor((tam - alto) / 2) - Math.floor(tam * 0.02);
  // Un óvalo de pasto bajo el árbol, en escalones del tamaño de un píxel de arte.
  const sy = y0 + alto - 3 * escala;
  for (let y = sy; y < sy + 6 * escala && y < tam; y++) for (let x = x0 - 6 * escala; x < x0 + ancho + 6 * escala; x++) {
    const dx = (x - (x0 + ancho / 2)) / (ancho / 2 + 6 * escala), dy = (y - (sy + 3 * escala)) / (3 * escala);
    if (dx * dx + dy * dy <= 1 && x >= 0 && x < tam) set(x, y, ((x / escala | 0) + (y / escala | 0)) % 5 === 0 ? SUELO2 : SUELO);
  }
  filas.forEach((fila, j) => [...fila].forEach((ch, i) => {
    if (ch === '.') return;
    for (let dy = 0; dy < escala; dy++) for (let dx = 0; dx < escala; dx++) set(x0 + i * escala + dx, y0 + j * escala + dy, rgb(pal[ch]));
  }));
  const raw = Buffer.alloc((tam * 3 + 1) * tam);
  for (let y = 0; y < tam; y++) { raw[y * (tam * 3 + 1)] = 0; px.copy(raw, y * (tam * 3 + 1) + 1, y * tam * 3, (y + 1) * tam * 3); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(tam, 0); ihdr.writeUInt32BE(tam, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-180.png', png(180, 3));   // iOS: PNG sin transparencia, sin esquinas redondeadas
writeFileSync('public/icons/icon-512.png', png(512, 8));
console.log('íconos escritos en public/icons');
