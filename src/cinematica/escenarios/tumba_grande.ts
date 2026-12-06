// La tumba grande (V15, fila A7) y la cabaña lejana, para P2.4 (`helada`) y P7.6 (`amanecer`). Se exportan
// también desde afuera_lejos.ts. La tumba va en primer término a escala M, con las figuras detrás.
import { linea, punto, rect, tramado } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import { paso } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { mancha } from './cabana_exterior';

export interface OpcionesTumba {
  /** 0..4: nada · brotes · botones · la mitad abiertas · todas abiertas. Por defecto 0. */
  flores?: number;
  /** 0..1: nieve fresca: gorros en las piedras y la que sube al pie (6 px de 0 a 1). Por defecto 0,25 (deshielo). */
  nieve?: number;
  /** ms: mece la punta del chal (o lo sacude, con `viento`). */
  t?: number;
  /** Ventisca (P2.4): el chal vuela hacia +x en 4 cuadros. Si no, cuelga y se mece (P7.6). */
  viento?: boolean;
  /** El chal anudado a la cruz (por defecto, sí). */
  chal?: boolean;
}
const SIN: OpcionesTumba = {};
/**
 * Medidas respecto al pie (x, y): ancho del montículo; `cima` = y de la punta de la cruz; `travesano` = y del
 * travesaño, que va de x − `brazo` a x + `brazo`; `nudo` = el nudo del chal (donde ella apoya la mano: `mano`).
 */
export const TUMBA_GRANDE = { ancho: 60, cima: -52, travesano: -40, brazo: 14, nudo: { dx: 3, dy: -40 }, mano: { dx: -11, dy: -41 } };

/** Las piedras: [dx, dy, rx, ry] respecto al pie; de atrás (arriba) adelante (abajo). */
const PIEDRAS: readonly (readonly [number, number, number, number])[] = [
  [-6, -13, 5, 3], [5, -13, 5, 3], [-15, -10, 5, 3], [-1, -9, 5, 3], [11, -9, 6, 3], [21, -6, 5, 3],
  [-23, -5, 5, 3], [-10, -5, 6, 3], [4, -4, 6, 3], [15, -3, 5, 3], [-27, -1, 4, 2], [-17, -1, 6, 3],
  [-4, 0, 6, 3], [9, 0, 5, 3], [20, 0, 6, 2], [27, 0, 3, 2],
];

/** Un palo de la cruz de (x0, y0) a (x1, y1), `g` px de grueso: sombra `p`, cuerpo `c`, luz `m` del lado del sol. */
function palo(l: Lienzo, x0: number, y0: number, x1: number, y1: number, g: number, vertical: boolean): void {
  for (let k = 0; k < g; k++) {
    const c = k === 0 ? 'p' : k === g - 1 ? 'm' : 'c';
    if (vertical) linea(l, x0 + k, y0, x1 + k, y1, c); else linea(l, x0, y0 + g - 1 - k, x1, y1 + g - 1 - k, c);
  }
}

/** El chal anudado: vuelta al travesaño, nudo y dos puntas con fleco. Cuelga y se mece, o vuela con la ventisca. */
function chalGrande(l: Lienzo, x: number, y: number, t: number, viento: boolean): void {
  const f = paso(t, viento ? 140 : 520, 4), nx = x + TUMBA_GRANDE.nudo.dx, ny = y + TUMBA_GRANDE.nudo.dy;
  rect(l, nx - 6, ny - 1, 13, 5, 'M'); rect(l, nx - 6, ny - 1, 13, 1, 'L'); rect(l, nx - 6, ny + 3, 13, 1, 'g');
  rect(l, nx - 1, ny - 3, 6, 8, 'M'); rect(l, nx, ny - 3, 4, 1, 'L'); punto(l, nx + 1, ny, 'g'); punto(l, nx + 3, ny + 2, 'g');
  const mece = f === 1 ? 1 : f === 3 ? -1 : 0;
  for (let i = 0; i < 22; i++) {                                              // la punta larga
    if (viento) {
      const px = nx + 5 + i, py = ny + 1 + Math.round(Math.sin((i - f * 5.5) / 3.5) * (1 + i / 7)), w = i < 17 ? 5 : 5 - (i - 16);
      rect(l, px, py, 1, w, 'M'); punto(l, px, py, i % 4 === f ? 'L' : 'M'); punto(l, px, py + w - 1, 'g');
      if (i === 21) for (let k = 0; k < w + 1; k += 2) punto(l, px + 1, py + k, 'L');   // fleco
    } else {                                                                  // cae del brazo derecho, se abre y se mece
      const px = nx + 6 + (i < 4 ? i : 4) + Math.round((mece * i * i) / 300), py = ny + 2 + i, w = i < 4 ? 3 : i < 17 ? 4 + (i >> 3) : 6 - ((i - 16) >> 1);
      rect(l, px - 1, py, w, 1, 'M'); punto(l, px - 1, py, 'g'); punto(l, px + w - 2, py, 'L');
      if (i === 21) for (let k = 0; k < w + 1; k += 2) punto(l, px - 1 + k, py + 1, 'L');  // fleco
    }
  }
  for (let i = 0; i < 9; i++) rect(l, nx - 4 - (viento ? i >> 1 : 0), ny + 4 + i, 3, 1, i === 8 ? 'L' : 'M');   // la punta corta
}

/** Flores alrededor del pie: [dx, dy, color]. Del montón hacia afuera. Ninguna amarilla (la `y` es de Lucía). */
const FLOR: readonly (readonly [number, number, string])[] = [
  [-14, 4, 'N'], [8, 5, 'Q'], [-3, 7, 'e'], [19, 4, 'N'], [-22, 3, 'A'], [14, 8, 'e'], [-9, 9, 'Q'],
  [25, 6, 'Q'], [-28, 6, 'N'], [2, 10, 'A'], [-18, 9, 'e'], [22, 10, 'N'], [-33, 2, 'Q'], [32, 3, 'e'],
];
const BROTA = [0, 8, 11, 14, 14], ABRE = [0, 0, 0, 7, 14];
/** `n` 0..4: nada; brotes verdes; tallos con botón; la mitad abiertas; todas abiertas y más altas. */
export function floresGrandes(l: Lienzo, x: number, y: number, n: number): void {
  const p = Math.max(0, Math.min(4, Math.floor(n)));
  if (p > 0) { mancha(l, x - 2, y + 6, 34, 4, 'u', 16); mancha(l, x - 4, y + 6, 26, 3, 'v', 9); }   // la tierra que asoma
  for (let i = 0; i < BROTA[p]; i++) {
    const [dx, dy, c] = FLOR[i], fx = x + dx, fy = y + dy, alto = p >= 4 ? 7 : p >= 2 ? 5 : 2;
    rect(l, fx, fy - alto, 1, alto, 'l'); punto(l, fx + (i & 1 ? 1 : -1), fy - 2, 'g');             // tallo y hoja
    if (p === 1) { punto(l, fx + (i & 1 ? -1 : 1), fy - 1, 'l'); continue; }
    const top = fy - alto;
    if (i >= ABRE[p]) { rect(l, fx - 1, top - 2, 2, 2, c); continue; }                               // botón cerrado
    punto(l, fx - 1, top - 3, c); punto(l, fx + 1, top - 3, c);                                     // la corola, abierta
    rect(l, fx - 2, top - 2, 5, 1, c); rect(l, fx - 1, top - 1, 3, 1, c); punto(l, fx, top - 2, 't');
  }
}

/**
 * La tumba grande, con el pie en (x, y): montículo de piedras de ~60 px, cruz de dos palos de 48 px con el
 * chal verde `M` anudado, nieve fresca (`nieve`) y flores en 4 pasos (`flores`).
 */
export function tumbaGrande(l: Lienzo, x: number, y: number, o: OpcionesTumba = SIN): void {
  const nieve = Math.max(0, Math.min(1, o.nieve ?? 0.25)), T = TUMBA_GRANDE;
  tramado(l, x - 34, y + 1, 70, 3, '.', 'F', 7);                                                    // su sombra en la nieve
  palo(l, x - 2, y + T.cima, x - 1, y - 6, 4, true);                                                 // el palo de pie, algo ladeado
  for (let k = 0; k < 3; k++) punto(l, x - 1 + (k & 1), y - 47 + k * 13, 'p');                       // nudos de la corteza
  palo(l, x - T.brazo, y + T.travesano + 1, x + T.brazo, y + T.travesano - 1, 3, false);
  linea(l, x - 3, y - 43, x + 3, y - 36, 'D'); linea(l, x + 3, y - 43, x - 3, y - 36, 'D');         // el amarre de cuerda
  for (let i = 0; i < PIEDRAS.length; i++) {                                                         // piedra a piedra: oscuras sobre la nieve
    const [dx, dy, rx, ry] = PIEDRAS[i], px = x + dx, py = y + dy, oscura = i % 3 !== 1;
    mancha(l, px, py, rx + 1, ry + 1, 'F'); mancha(l, px, py, rx, ry, oscura ? 'G' : 'i');
    mancha(l, px + 1, py - 1, Math.max(1, rx - 2), Math.max(1, ry - 2), oscura ? 'i' : 'a');
    if (nieve > 0.05 && (dy < -2 || nieve > 0.5)) rect(l, px - rx + 2, py - ry, Math.max(2, Math.round((rx * 2 - 3) * Math.min(1, nieve * 1.6))), 1, 'j');
  }
  if (nieve > 0.05) { rect(l, x - T.brazo + 1, y + T.travesano - 2, Math.round(24 * nieve) + 2, 1, 'j'); rect(l, x - 2, y + T.cima - 1, 4, 1, 'j'); }
  const sube = Math.round(nieve * 6);
  if (sube > 0) { mancha(l, x, y + 2, 36, sube + 1, 'j', 16, true); mancha(l, x + 8, y + 2, 22, sube, 'x', 7, true); }
  if (o.chal ?? true) chalGrande(l, x, y, o.t ?? 0, o.viento === true);
  floresGrandes(l, x, y, o.flores ?? 0);
}

/** La cabaña, lejos (38 px): la de la película, con chimenea de piedra a la izquierda, techo nevado, ventana y puerta. (x, y) = pie, al centro. */
export function cabanaLejos(l: Lienzo, x: number, y: number, ventana = false): void {
  rect(l, x - 12, y - 32, 5, 12, 'i'); rect(l, x - 12, y - 32, 1, 12, 'a'); rect(l, x - 13, y - 33, 7, 1, 'j');   // chimenea
  rect(l, x - 16, y - 15, 32, 15, 'm');
  for (let k = 2; k < 15; k += 3) {                                                                  // troncos y sus testas
    rect(l, x - 16, y - 15 + k, 32, 1, 'c'); rect(l, x - 18, y - 17 + k, 2, 2, 'r'); rect(l, x + 16, y - 17 + k, 2, 2, 'r');
  }
  for (let k = 0; k < 11; k++) rect(l, x - 14 - (k >> 1), y - 26 + k, 28 + (k >> 1) * 2, 1, k > 7 ? 'q' : 'j');   // techo nevado
  rect(l, x - 19, y - 15, 38, 1, 'p');
  for (let k = 0; k < 38; k += 3) punto(l, x - 19 + k, y - 14, 'j');                                 // la nieve que cuelga del alero
  rect(l, x - 11, y - 12, 7, 7, 'c');
  if (ventana) { rect(l, x - 10, y - 11, 5, 5, emi('o')); punto(l, x - 9, y - 10, emi('x')); } else rect(l, x - 10, y - 11, 5, 5, 'b');
  rect(l, x - 8, y - 11, 1, 5, 'c'); rect(l, x - 10, y - 9, 5, 1, 'c');
  rect(l, x + 4, y - 12, 7, 12, 'p'); rect(l, x + 5, y - 11, 5, 11, 'c'); rect(l, x + 7, y - 11, 1, 11, 'p');
  rect(l, x - 18, y, 36, 1, 'i');
}
