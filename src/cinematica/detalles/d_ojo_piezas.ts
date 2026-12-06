// Piezas del ojo del leñador viejo (encargo V11b): la cara alrededor del ojo (piel curtida, arrugas, el
// borde del gorro), la ceja gris, la forma de los párpados y los dos reflejos de la hija (niña y mujer).
import { idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { BAYER } from '../nucleo/tipos';
import { cadena, marca, masa, raya, tela, type Tela, type Tonos } from './d_trazo';

/** Centro del ojo en pantalla y medio ancho de la abertura (el ojo mide 124 px de lado a lado). */
export const EX = 104, EY = 228, MEDIO = 62;
/** Radio del iris. */
export const R_IRIS = 25;

/** Párpado de arriba con el ojo abierto del todo (y de pantalla en la columna x). Cae hacia la sien: ojo viejo. */
export function arriba(x: number): number {
  const u = (x - EX) / MEDIO, v = u - 0.14 * (1 - u * u), cae = u < 0 ? 6 * u * u : 0;
  return EY - 27 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 2.2)), 0.7) + cae + 2 * u;
}
/** Párpado de abajo. */
export function abajo(x: number): number {
  const u = (x - EX) / MEDIO;
  return EY + 15 * Math.pow(Math.max(0, 1 - u * u), 0.8) + 2 * u;
}

const TONO = ['c', 'u', 'r', 'C'].map(idx);
/** Relieve de la cara: 0 sombra honda … 3 luz. La luz viene de arriba a la izquierda. */
function relieve(x: number, y: number): number {
  let v = 2;
  const e = ((x - EX) / 86) ** 2 + ((y - EY + 6) / 46) ** 2;       // la cuenca
  if (e < 1) v -= 1.25 * (1 - e) + (x > EX + 30 ? 0.5 * (1 - e) : 0);
  v += 1.1 * Math.exp(-(((y - 150) / 16) ** 2)) * (x < 170 ? 1 : 0.4);   // el arco de la ceja, al sol
  const p = ((x - 76) / 74) ** 2 + ((y - 326) / 40) ** 2;          // el pómulo
  if (p < 1) v += 1.1 * (1 - p);
  const nariz = 184 + 10 * Math.sin((y - 120) / 150);              // el puente de la nariz, que se curva
  v -= 0.9 * Math.exp(-(((x - nariz + 10) / 10) ** 2));              // el hueco junto a la nariz
  if (x > nariz) v += Math.min(1, (x - nariz) / 16) * 0.6;
  if (x < 22) v -= (22 - x) / 16;
  if (y < 100) v -= (100 - y) / 10;                                // la sombra del gorro
  if (y > 392) v -= (y - 392) / 40;
  return v;
}

/** La cara, 207 × 448, sin el ojo: se pinta una vez. */
export const CARA: Tela = (() => {
  const t = tela(207, 448);
  for (let y = 0; y < 448; y++) for (let x = 0; x < 207; x++) {
    const v = Math.max(0, Math.min(3, relieve(x, y))), n = Math.floor(v);
    t.pix[y * 207 + x] = TONO[Math.min(3, n + ((v - n) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0))];
  }
  const surco = (pts: number[][], luz = true): void => {              // arruga: raya oscura con su canto claro debajo
    for (let i = 0; i + 1 < pts.length; i++) {
      raya(t, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 'c');
      if (luz) raya(t, pts[i][0], pts[i][1] + 1, pts[i + 1][0], pts[i + 1][1] + 1, 'C');
    }
  };
  surco([[26, 120], [70, 116], [120, 119], [176, 116]]);             // la frente
  surco([[40, 132], [90, 129], [150, 132]]);
  for (const [dx, dy, comba] of [[-22, -15, 3], [-26, -2, 2], [-22, 12, -2]]) {   // patas de gallo: cortas y curvas
    const x0 = EX - MEDIO - 4, y0 = EY + dy / 3;
    surco([[x0, y0], [x0 + dx / 2, y0 + dy / 3 + comba], [x0 + dx, y0 + (dy * 2) / 3]], false);
  }
  const bolsa = (y0: number, x0: number, x1: number, hondo: number): number[][] => {
    const p: number[][] = [];
    for (let x = x0; x <= x1; x += 6) p.push([x, y0 + hondo * Math.sin(((x - x0) / (x1 - x0)) * Math.PI)]);
    return p;
  };
  surco(bolsa(EY + 22, EX - 50, EX + 54, 13));                       // las bolsas bajo el ojo
  surco(bolsa(EY + 34, EX - 30, EX + 50, 15));
  surco([[150, 300], [160, 330], [164, 366]]);                       // el surco que baja de la nariz
  for (let x = EX - MEDIO - 2; x <= EX + MEDIO + 2; x++) {           // el pliegue del párpado
    const y = Math.round(arriba(Math.max(EX - MEDIO, Math.min(EX + MEDIO, x)))) - 9;
    marca(t, x, y, 'c'); marca(t, x, y - 1, 'u');
  }
  // El gorro: la vuelta de lana, de canalé, y su borde.
  for (let y = 0; y < 82; y++) for (let x = 0; x < 207; x++) {
    const canal = x % 6, punto = (y + (canal < 3 ? 0 : 2)) % 4 === 0;
    t.pix[y * 207 + x] = idx(y > 78 ? 'k' : canal === 0 ? 'c' : y < 24 ? 'c' : punto ? 'u' : canal < 3 ? 'm' : 'u');
  }
  for (let i = 0; i < 16; i++) {                                     // canas que asoman bajo el gorro, en la sien
    const x = 2 + azar(41, i) * 30, y = 82;
    raya(t, x, y, x - 3 + azar(42, i) * 5, y + 14 + azar(43, i) * 30, azar(44, i) < 0.5 ? 'a' : 'i');
  }
  for (let y = 404; y < 448; y++) for (let x = 0; x < 207; x++) {    // la barba gris empieza abajo
    if (BAYER[(y & 3) * 4 + (x & 3)] < (y - 404 - 10 * Math.sin((x / 207) * Math.PI)) / 2) t.pix[y * 207 + x] = idx('i');
  }
  for (let i = 0; i < 420; i++) {
    const x = azar(45, i) * 215 - 4, y = 396 + azar(46, i) * 50 - 14 * Math.sin((x / 207) * Math.PI);
    raya(t, x, y, x - 4 + azar(47, i) * 5, y + 10 + azar(48, i) * 12, azar(49, i) < 0.2 ? 'a' : azar(49, i) < 0.6 ? 'i' : 'G');
  }
  return t;
})();

/** La ceja: gris, espesa hacia la nariz y con cola hacia la sien. 150 × 46; se pega en (CEJA_X, CEJA_Y). */
export const CEJA_X = 30, CEJA_Y = 150;
export const CEJA: Tela = (() => {
  const t = tela(150, 46);
  for (let i = 0; i < 700; i++) {
    const u = azar(51, i), eje = 31 - 17 * Math.sin(Math.PI * (0.08 + u * 0.7));
    const ancho = 2 + 8 * Math.min(1, u * 2.4) * (u > 0.9 ? (1 - u) * 6 + 0.4 : 1), d = (azar(52, i) - 0.5) * 2;
    const cx = 6 + u * 136, cy = eje + d * ancho, ang = 0.2 + 0.9 * u * u, largo = 6 + azar(53, i) * 6;
    const c = d > 0.35 ? (azar(54, i) < 0.5 ? 'G' : 'i') : azar(54, i) < 0.25 ? 'x' : azar(54, i) < 0.7 ? 'a' : 'i';
    raya(t, cx, cy, cx - Math.cos(ang) * largo, cy - Math.sin(ang) * largo, c, false);
  }
  return t;
})();

// ── Los reflejos: un busto de 40 × 46 que cabe en el iris. La bufanda cae en el mismo sitio en los dos. ──
const PIEL: Tonos = { luz: 'w', base: 's', sombra: 'r', linea: 'k' }, PELO: Tonos = { luz: 'm', base: 'c', sombra: 'p', linea: 'k' };
const BUFANDA: Tonos = { luz: 'y', base: 'y', sombra: 'o', linea: 'k' };
/** Un busto escrito en una caja de 40 × 46 y pintado a escala `E`. La niña, más chica; la bufanda, del mismo ancho. */
function busto(adulta: boolean, E: number): Tela {
  const cap = (pts: number[][], r: number[]): ReturnType<typeof cadena> => cadena(pts.map(p => [p[0] * E, p[1] * E] as [number, number]), r.map(v => v * E));
  const t = tela(Math.ceil(40 * E), Math.ceil(48 * E)), hy = adulta ? 13 : 15, hr = adulta ? 8 : 8.6, ancho = adulta ? 12 : 8;
  const ropa: Tonos = adulta ? { luz: 'i', base: 'z', sombra: 'G', linea: 'k' } : { luz: 'x', base: 'w', sombra: 'C', linea: 'k' };
  masa(t, cap([[20 - ancho, 41], [20 + ancho, 41]], [adulta ? 8 : 6.5, adulta ? 8 : 6.5]), ropa);           // los hombros
  if (adulta) masa(t, cap([[27, 12], [32, 24], [31, 42]], [3.6, 3.6, 2.6]), PELO);                          // una trenza larga, al hombro
  else for (const s of [-1, 1]) {                                                                           // dos trenzas, abiertas, con su lazo
    masa(t, cap([[20 + s * 8, 15], [20 + s * 14.5, 22], [20 + s * 16, 35]], [3.4, 3.6, 2.6]), PELO);
    masa(t, cap([[20 + s * 16, 31], [20 + s * 16, 31.5]], [2.8, 2.8]), { luz: 'e', base: 'e', sombra: 'd', linea: '' });
  }
  masa(t, cap([[20, hy], [20, hy + 1]], [hr, hr - 0.5]), PIEL);                                             // la cara
  masa(t, cap([[12.5, hy - 2], [15, hy - 7], [20, hy - 8.5], [25, hy - 7], [27.5, hy - 2]], [2.6, 3.4, 3.6, 3.4, 2.6]), PELO);   // pelo y flequillo
  for (const s of [-1, 1]) marca(t, (20 + s * 3.6) * E, (hy + 2) * E, 'k');
  const eb = 0.74 / E;                                                                                      // la bufanda mide lo mismo en las dos
  masa(t, cap([[20 - 5.5 * eb, 27.5], [20 + 5.5 * eb, 27.5]], [4.2 * eb, 4.2 * eb]), BUFANDA);                  // la bufanda amarilla
  masa(t, cap([[20 - 4 * eb, 30], [20 - 5 * eb, 30 + 9 * eb]], [3 * eb, 2.6 * eb]), BUFANDA);             // y su punta
  return t;
}
const E_NINA = 0.66, E_MUJER = 0.84;
/** Dónde cae el centro de la bufanda dentro de cada busto: ahí se alinean los dos reflejos. */
export const NUDO_NINA = { x: Math.round(20 * E_NINA), y: Math.round(27.5 * E_NINA) }, NUDO_MUJER = { x: Math.round(20 * E_MUJER), y: Math.round(27.5 * E_MUJER) };
export const BUSTO_NINA = busto(false, E_NINA), BUSTO_MUJER = busto(true, E_MUJER);
