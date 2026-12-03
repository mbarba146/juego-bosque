// Convierte las matrices de arte.md en texturas de Phaser 4 y genera por código el círculo de compra,
// el suelo y los textos nítidos. `Create.GenerateTexture` ya no existe en Phaser 4: se usa createCanvas.
import * as Phaser from 'phaser';
import { makeRng } from '../game/rules';
import { PAL, PAL_ZONA, hexNum } from './paleta';
import { allSprites } from './sprites';

function rgb(hex: string): [number, number, number] {
  const n = hexNum(hex);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Texturas de una tira de frames (frames 0..n-1 de izquierda a derecha). */
export function addSheet(scene: Phaser.Scene, key: string, frames: string[][], pal: Record<string, string>): void {
  const h = frames[0].length;
  const w = frames[0][0].length;
  const total = w * frames.length;
  const tex = scene.textures.createCanvas(key, total, h);
  if (!tex) return;
  const ctx = tex.getContext();
  const img = ctx.createImageData(total, h);
  frames.forEach((rows, f) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const [r, g, b] = rgb(pal[ch]);
    const i = (y * total + f * w + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  })));
  ctx.putImageData(img, 0, 0);
  frames.forEach((_, f) => tex.add(f, 0, f * w, 0, w, h));
  tex.refresh();
}

/** Círculo de compra 32×20 en 9 frames (arte.md §3.12): elipse en 3/4 con anillo y relleno que avanza en sentido horario. */
function addBuyCircle(scene: Phaser.Scene): void {
  const W = 32, H = 20, N = 9;
  const tex = scene.textures.createCanvas('circulo', W * N, H);
  if (!tex) return;
  const ctx = tex.getContext();
  const img = ctx.createImageData(W * N, H);
  const set = (f: number, x: number, y: number, hex: string, a = 255) => {
    const [r, g, b] = rgb(hex);
    const i = (y * W * N + f * W + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = a;
  };
  for (let f = 0; f < N; f++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const nx = (x + 0.5 - 16) / 15.5, ny = (y + 0.5 - 10) / 9.5;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const ang = (Math.atan2(ny, nx) + Math.PI * 2.5) % (Math.PI * 2);
        const lleno = f > 0 && ang / (Math.PI * 2) <= f / 8;
        if (f === 8 && d > 0.72) set(f, x, y, PAL.x);
        else if (d > 0.72) {
          if (f === 0 && (x + y) % 6 < 2) continue; // frame vacío: anillo discontinuo
          set(f, x, y, lleno ? PAL.y : PAL.w);
        } else if (lleno) set(f, x, y, PAL.o, 200);
        else set(f, x, y, PAL.p, 115);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  for (let f = 0; f < N; f++) tex.add(f, 0, f * W, 0, W, H);
  tex.refresh();
}

export interface ZoneBand { zone: number; yMin: number; yMax: number }

/** Matriz de ordenamiento 4×4 para mezclar dos paletas en el borde de una zona (escalones, sin degradado). */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Suelo del mundo: tiles de 16 px con motas, camino y plaza. Cada zona usa su paleta (arte-v2 §1.2) y en la frontera
 * las dos paletas se mezclan en escalones a lo largo de `blendPx` píxeles.
 */
function addGround(scene: Phaser.Scene, worldW: number, worldH: number, bands: ZoneBand[], pathX: number, pathHalf: number, plazaY: number, blendPx: number): void {
  const tex = scene.textures.createCanvas('suelo', worldW, worldH);
  if (!tex) return;
  const ctx = tex.getContext();
  const img = ctx.createImageData(worldW, worldH);
  const rng = makeRng(20261128);
  const put = (x: number, y: number, hex: string) => {
    const [r, g, b] = rgb(hex);
    const i = (y * worldW + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  };
  const zoneOf = (y: number): number => bands.find(b => y >= b.yMin && y < b.yMax)?.zone ?? 1;
  const bounds = bands.map(b => b.yMin).filter(y => y > 0 && y < worldH - 100);
  /** Paleta de un píxel: la de su zona, o la de la vecina si está dentro de la franja de mezcla y el patrón lo pide. */
  const palAt = (x: number, y: number): Record<string, string> => {
    const z = zoneOf(y);
    for (const bnd of bounds) {
      const d = Math.abs(y - bnd);
      if (d < blendPx / 2) {
        const below = y >= bnd; // por debajo de la frontera está la zona de más abajo (más cálida)
        const other = zoneOf(below ? bnd - 1 : bnd);
        const mine = zoneOf(y);
        if (other === mine) break;
        const share = 0.5 * (1 - d / (blendPx / 2)); // en la frontera, 50 / 50
        if (BAYER[(y & 3) * 4 + (x & 3)] / 16 < share) return PAL_ZONA[other];
      }
    }
    return PAL_ZONA[z];
  };
  const top = bands[0] ? Math.min(...bands.map(b => b.yMin)) : 0;
  for (let y = 0; y < worldH; y++) {
    for (let x = 0; x < worldW; x++) {
      const onPath = x >= pathX - pathHalf && x < pathX + pathHalf && y > top && y < plazaY;
      const plaza = y >= plazaY && x >= 24 && x < worldW - 24 && !(y < plazaY + 8 && (x * 7 + y * 3) % 5 > 2);
      put(x, y, palAt(x, y)[onPath || plaza ? 'u' : 'v']);
    }
  }
  // Motas sueltas, 2 o 3 por tile.
  for (let ty = 0; ty < worldH / 16; ty++) {
    for (let tx = 0; tx < worldW / 16; tx++) {
      const n = 2 + Math.floor(rng() * 2);
      for (let i = 0; i < n; i++) {
        const x = tx * 16 + Math.floor(rng() * 16), y = ty * 16 + Math.floor(rng() * 16);
        const k = rng() < 0.6 ? 'l' : 'u';
        if (y < worldH) put(x, y, palAt(x, y)[k]);
      }
    }
  }
  // Guijarros en el camino.
  const pathLen = plazaY - top - 40;
  for (let i = 0; i < Math.round(pathLen / 11); i++) {
    const x = pathX - pathHalf + Math.floor(rng() * pathHalf * 2), y = top + 20 + Math.floor(rng() * pathLen);
    put(x, y, palAt(x, y)[rng() < 0.5 ? 'r' : 'i']);
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
}

let textCounter = 0;

/**
 * Texto nítido de pixel art: dibuja con una fuente del sistema, le pone contorno de 1 px y binariza el alfa
 * (sin bordes grises). Devuelve la clave de la textura, cacheada por texto, color y tamaño.
 */
export function textKey(scene: Phaser.Scene, text: string, color = PAL.w, size = 9, outline: string | null = PAL.k, family = 'system-ui, sans-serif', weight = 'bold'): string {
  const key = `txt:${family}:${size}:${color}:${outline ?? ''}:${text}`;
  if (scene.textures.exists(key)) return key;
  const probe = document.createElement('canvas').getContext('2d')!;
  const font = `${weight} ${size}px ${family}`;
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 4;
  const h = size + 6;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return key;
  const ctx = tex.getContext();
  ctx.font = font;
  ctx.textBaseline = 'alphabetic';
  const base = size + 1;
  if (outline) {
    ctx.fillStyle = outline;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) ctx.fillText(text, 2 + dx, base + dy);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, 2, base);
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] > 110 ? 255 : 0;
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  textCounter++;
  return key;
}

export function textCount(): number {
  return textCounter;
}

/** Textura de 1×1 blanco para rectángulos sólidos y velos (se tiñen y escalan). */
function addPixel(scene: Phaser.Scene): void {
  const tex = scene.textures.createCanvas('pixel', 1, 1);
  if (!tex) return;
  tex.getContext().fillStyle = '#ffffff';
  tex.getContext().fillRect(0, 0, 1, 1);
  tex.refresh();
}

export function buildTextures(
  scene: Phaser.Scene, worldW: number, worldH: number, bands: ZoneBand[],
  path: { x: number; half: number }, plazaY: number, blendPx: number,
): void {
  for (const s of allSprites()) addSheet(scene, s.key, s.frames, s.pal);
  addBuyCircle(scene);
  addGround(scene, worldW, worldH, bands, path.x, path.half, plazaY, blendPx);
  addPixel(scene);
}
