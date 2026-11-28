// Iconos de pixel art para el HUD en DOM: dibuja una matriz de arte.md en un <canvas> pequeño.
import { CARNE, CARTA, MONEDA } from '../render/matrices';
import { PAL, PAL_BRUMA, hexNum } from '../render/paleta';
import { CONEJO_A, TRONCO } from '../render/sprites';

const BOCINA = [
  '..........', '....w..w..', '...ww...w.', 'wwwww.w.w.', 'wwwww.w.w.',
  'wwwww.w.w.', 'wwwww.w.w.', '...ww...w.', '....w..w..', '..........',
];
const BOCINA_MUDA = [
  '..........', '....w.....', '...ww.....', 'wwwww.e.e.', 'wwwww..e..',
  'wwwww..e..', 'wwwww.e.e.', '...ww.....', '....w.....', '..........',
];

/** Pinta una matriz en un canvas de tamaño natural; el CSS lo escala con `image-rendering: pixelated`. */
export function drawMatrix(canvas: HTMLCanvasElement, rows: string[], pal: Record<string, string> = PAL): void {
  const h = rows.length, w = rows[0].length;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const n = hexNum(pal[ch]);
    const i = (y * w + x) * 4;
    img.data[i] = (n >> 16) & 255; img.data[i + 1] = (n >> 8) & 255; img.data[i + 2] = n & 255; img.data[i + 3] = 255;
  }));
  ctx.putImageData(img, 0, 0);
}

/** Un <canvas class="ico"> con la matriz dibujada y escalada por un entero. */
export function icon(rows: string[], scale = 2, pal: Record<string, string> = PAL): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.className = 'ico';
  drawMatrix(c, rows, pal);
  c.style.width = `${rows[0].length * scale}px`;
  c.style.height = `${rows.length * scale}px`;
  c.setAttribute('aria-hidden', 'true');
  return c;
}

export const ICONOS = { moneda: MONEDA, tronco: TRONCO, carne: CARNE, sobre: CARTA, conejo: CONEJO_A, bocina: BOCINA, bocinaMuda: BOCINA_MUDA };
export { PAL_BRUMA };
