// Iconos de pixel art para el HUD en DOM: dibuja una matriz de arte.md en un <canvas> pequeño.
import { CARNE, CARTA, MONEDA } from '../render/matrices';
import { PAL2, PAL_BRUMA, hexNum } from '../render/paleta';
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
export function drawMatrix(canvas: HTMLCanvasElement, rows: string[], pal: Record<string, string> = PAL2): void {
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
export function icon(rows: string[], scale = 2, pal: Record<string, string> = PAL2): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.className = 'ico';
  drawMatrix(c, rows, pal);
  c.style.width = `${rows[0].length * scale}px`;
  c.style.height = `${rows.length * scale}px`;
  c.setAttribute('aria-hidden', 'true');
  return c;
}

const CAMPANA = [
  '....w....', '...www...', '..wyyyw..', '..wyyyw..', '.wyyyyyw.', '.wyyyyyw.', 'wwwwwwwww', '....o....', '.........',
];
const PERSONA_ICO = [
  '..kkk..', '.ksssk.', '.ksssk.', '..kkk..', '.kbbbk.', 'kbbbbbk', 'kbbbbbk', '.kbkbk.', '.kk.kk.',
];
const EMPLEADO_ICO = [
  '..kkk..kk.', '.ksssk.kwk', '.ksssk.kwk', '..kkk..km.', '.kbbbk.km.', 'kbbbbbkkm.', 'kbbbbbk.m.', '.kbkbk..m.', '.kk.kk..k.',
];
const PUERTA_ICO = [
  '.kkkkkk.', 'kGGGGGGk', 'kGqqqqGk', 'kGqxqqGk', 'kGqqqqGk', 'kGqqqqGk', 'kGqqqqGk', 'kGGGGGGk', 'kkkkkkkk',
];
const PAUSA_ICO = [
  'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww',
];

/** El conejito de la firma con las orejas caídas a los lados de la cabeza (la firma imitada). */
const CONEJO_OREJAS_ABAJO = [
  '............',
  '............',
  '....kkkkkk..',
  '..ksrrrrrrsk',
  '.kkkkrrkrrrk',
  ...CONEJO_A.slice(5),
];
/** Bufanda amarilla que cuelga: la firma de la que viene a comprar. */
const BUFANDA_ICO = [
  '.kkkkkkk.', 'kyyyyyyyk', 'kyoyoyoyk', '.kkkkyyk.', '....kyyk.', '....kyyk.', '....kyok.', '.....kk..',
];

export const ICONOS = {
  campana: CAMPANA, persona: PERSONA_ICO, empleado: EMPLEADO_ICO, puerta: PUERTA_ICO, pausa: PAUSA_ICO, moneda: MONEDA, tronco: TRONCO, carne: CARNE, sobre: CARTA, conejo: CONEJO_A, conejoOrejasAbajo: CONEJO_OREJAS_ABAJO, bufanda: BUFANDA_ICO, bocina: BOCINA, bocinaMuda: BOCINA_MUDA };
export { PAL_BRUMA };
