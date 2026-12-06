// Brazos del leñador (encargo V04). Cada gesto se traza por articulaciones desde el hombro: codo y muñeca
// del brazo de cerca (`c`, el derecho, el de la lazada) y del de lejos (`l`), más el objeto que lleve.
// x hacia delante (a donde mira), y hacia abajo. Brazo y antebrazo miden unos 8 px cada uno.
import type { Pieza, Punto } from '../nucleo/figura';
import { caja, contorno, hueso, mancha, pieza, pon, porEdad, sobre, sombrea, tabla, type Edad, type Tabla } from './lenador_trazo';

export type Arm = readonly [cx: number, cy: number, mx: number, my: number]; // codo y muñeca, desde el hombro
/** Dibuja un objeto en la tabla; (hx, hy) es el centro de la mano. */
export type Objeto = (g: Tabla, hx: number, hy: number) => void;
export interface Gesto { c: Arm; l?: Arm; obj?: Objeto; objL?: Objeto; encima?: boolean }
export interface Brazos {
  cerca: Record<Edad, Pieza>; lejos: Record<Edad, Pieza>;
  /** Muñeca y palma del brazo de cerca, y palma del de lejos, desde su hombro. */
  muneca: Punto; palma: Punto; palmaLejos: Punto;
}

const O = 40;
export const COLGANDO: Arm = [0, 8, 1, 15];
const LEJOS: Arm = [0, 8, 0, 13];

function palmaDe(a: Arm): Punto {
  const dx = a[2] - a[0], dy = a[3] - a[1], n = Math.hypot(dx, dy) || 1;
  return [Math.round(a[2] + (dx / n) * 3), Math.round(a[3] + (dy / n) * 3)];
}

function brazo(a: Arm, tela: string, piel: string, obj: Objeto | undefined, encima: boolean): Pieza {
  const g = tabla(O * 2, O * 2), b = tabla(O * 2, O * 2), [hx, hy] = palmaDe(a);
  if (obj) { obj(g, O + hx, O + hy); contorno(g); }
  mancha(b, O, O, 5, tela);
  hueso(b, O, O, O + a[0], O + a[1], 4, tela);
  hueso(b, O + a[0], O + a[1], O + a[2], O + a[3], 4, tela);
  mancha(b, O + hx, O + hy, 5, piel);
  if (tela === '3') { sombrea(b, '3', '4'); sombrea(b, 's', 'r'); }
  contorno(b);
  if (encima) { sobre(b, g); return pieza(b, O, O); }
  sobre(g, b);
  return pieza(g, O, O);
}

export function brazos(x: Gesto): Brazos {
  const l = x.l ?? LEJOS;
  return {
    cerca: porEdad(brazo(x.c, '3', 's', x.obj, x.encima === true)),
    lejos: porEdad(brazo(l, '4', 'r', x.objL, false)),
    muneca: [x.c[2], x.c[3]], palma: palmaDe(x.c), palmaLejos: palmaDe(l),
  };
}
const serie = (g: Gesto[]): Brazos[] => g.map(brazos);

// ── Objetos ──────────────────────────────────────────────────────────────────────────────────────────
/** Hacha: mango de la mano hacia (dx, dy); la hoja sale hacia el lado `lado` del mango. */
export const hacha = (dx: number, dy: number, lado = 1): Objeto => (g, hx, hy) => {
  const n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, px = -uy * lado, py = ux * lado;
  hueso(g, hx - ux * 4, hy - uy * 4, hx + dx, hy + dy, 2, 'm');
  const bx = hx + dx - ux * 2, by = hy + dy - uy * 2;
  hueso(g, bx - px, by - py, bx + px * 4, by + py * 4, 4, 'i');
  hueso(g, bx + px * 5 - ux * 3, by + py * 5 - uy * 3, bx + px * 5 + ux * 3, by + py * 5 + uy * 3, 2, 'a');
};
/**
 * El hacha del leñador (V15 R3), para leerse en sombra: mango de 18 px (2 por detrás del puño y 16 por delante) hacia
 * (dx, dy) y hoja en cuña de 9 × 10 que se abre hacia el filo, al lado `lado` del mango.
 */
export const hachaLarga = (dx: number, dy: number, lado = 1): Objeto => (g, hx, hy) => {
  const n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n, px = -uy * lado, py = ux * lado;
  hueso(g, hx - ux * 2, hy - uy * 2, hx + ux * 16, hy + uy * 16, 2, 'm');
  const bx = hx + ux * 14, by = hy + uy * 14;
  for (let i = -2; i <= 8; i += 0.5) {
    const medio = i < 0 ? 2 : 2 + (i * 3) / 8;
    for (let j = -medio; j <= medio; j += 0.5) pon(g, bx + px * i + ux * j, by + py * i + uy * j, i > 6.4 ? 'a' : 'i');
  }
};
/** Atado de leña: tres leños cruzados sobre los antebrazos. */
export const lena: Objeto = (g, hx, hy) => {
  for (let i = 0; i < 3; i++) {
    const y = hy - 4 - i * 4, x = hx - 9 + (i & 1) * 2;
    caja(g, x, y, 15, 3, i === 1 ? 'u' : 'm'); caja(g, x, y, 15, 1, 'r'); caja(g, x + 14, y, 1, 3, 't');
  }
  caja(g, hx - 3, hy - 13, 1, 12, 'c');
};
/** Escopeta: cañón hacia (dx, dy) y culata hacia atrás. */
export const escopeta = (dx: number, dy: number): Objeto => (g, hx, hy) => {
  const n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
  hueso(g, hx - ux * 9, hy - uy * 9 + 1, hx - ux * 3, hy - uy * 3, 4, 'c');
  hueso(g, hx - ux * 3, hy - uy * 3, hx + dx, hy + dy, 2, 'F');
  hueso(g, hx, hy - 1, hx + dx, hy + dy - 1, 1, 'i');
};
/** El conejo de madera, sentado en la palma: orejas, lomo y un ojo. */
export const conejo: Objeto = (g, hx, hy) => {
  caja(g, hx - 3, hy - 7, 7, 5, 'c'); caja(g, hx + 1, hy - 10, 4, 4, 'm');   // lomo y cabeza (nogal oscuro, V15-manos)
  caja(g, hx + 1, hy - 14, 1, 4, 'm'); caja(g, hx + 3, hy - 14, 1, 4, 'c');  // orejas
  caja(g, hx - 3, hy - 3, 7, 1, 'p'); caja(g, hx - 3, hy - 6, 1, 3, 'p');    // sombra de la talla
  caja(g, hx - 2, hy - 7, 3, 1, 'm');                                        // la luz en el lomo
  pon(g, hx + 3, hy - 8, 'k'); pon(g, hx - 4, hy - 5, 'm');                  // ojo y rabo
};

// ── Gestos ───────────────────────────────────────────────────────────────────────────────────────────
export const B_COLGANDO = brazos({ c: COLGANDO });
/** Sentado: las manos descansan en los muslos. */
export const B_SENTADO = brazos({ c: [0, 8, 6, 12], l: [1, 8, 8, 12] });
/** Cargar leña: el atado va sobre los dos antebrazos. */
export const B_CARGAR = brazos({ c: [1, 8, 8, 9], l: [2, 8, 10, 9], obj: lena, encima: false });
/** Dejar la carga (4): baja el atado, lo suelta, se endereza. */
export const B_DEJAR = serie([
  { c: [1, 8, 8, 9], l: [2, 8, 10, 9], obj: lena }, { c: [3, 8, 10, 13], l: [4, 8, 12, 13], obj: lena },
  { c: [3, 8, 9, 14], l: [4, 8, 11, 14] }, { c: COLGANDO },
]);
/** Hachazo (5): toma vuelo, arriba, baja, golpe y rebote. A dos manos. */
export const B_HACHAZO = serie([
  { c: [3, -6, -2, -11], l: [-4, -6, -13, -10], obj: hacha(-12, 1, -1) },
  { c: [4, -7, 2, -13], l: [-2, -8, -9, -13], obj: hacha(-11, -1, -1) },
  { c: [7, -2, 13, -6], l: [5, -2, 8, -8], obj: hacha(6, -10) },
  { c: [5, 5, 11, 10], l: [3, 7, 7, 13], obj: hacha(9, 7) },
  { c: [5, 4, 11, 8], l: [3, 6, 7, 11], obj: hacha(10, 5) },
]);
/** Hacha alzada (4), sentado con la pierna tendida: la tiene baja a dos manos, sube, arriba, y atrás del todo. */
export const B_ALZADA = serie([
  { c: [2, 8, 7, 11], l: [1, 6, 4, 7], obj: hachaLarga(6, -8) },
  { c: [7, 2, 12, -4], l: [6, -1, 7, -9], obj: hachaLarga(2, -10) },
  { c: [4, -6, 3, -14], l: [-2, -8, -5, -16], obj: hachaLarga(-5, -9) },
  { c: [3, -7, 1, -15], l: [-3, -8, -8, -16], obj: hachaLarga(-8, -6) },
]);
/** Tomar el hacha (3), sentado: se inclina hacia atrás y la agarra del suelo, la trae, la tiene a dos manos. */
export const B_TOMAR = serie([
  { c: [-5, 4, -8, 8], obj: hachaLarga(2, 9, -1) }, { c: [-1, 8, -2, 13], obj: hachaLarga(-10, -3) },
  { c: [2, 8, 7, 11], l: [1, 6, 4, 7], obj: hachaLarga(6, -8) },
]);
/** Bajar el hacha (2), despacio: a media altura y ya atravesada sobre la pierna. */
export const B_BAJA = serie([
  { c: [6, 5, 11, 2], l: [4, 2, 7, -3], obj: hachaLarga(5, -9) }, { c: [3, 8, 8, 10], l: [3, 7, 7, 11], obj: hachaLarga(2, 9, -1) },
]);
/** Tender la mano / apretón (3): toma aire, sale, se asienta. */
export const B_TENDER = serie([{ c: [-1, 8, 1, 15] }, { c: [7, 4, 15, 4] }, { c: [7, 5, 14, 5] }]);
/** Palmada (3; V15 B25: con más recorrido): la mano se alza sobre el hombro, baja de golpe y rebota (revolver el pelo, palmear un hombro bajo). */
export const B_PALMADA = serie([{ c: [5, -2, 10, -8] }, { c: [6, 6, 13, 10] }, { c: [6, 5, 13, 7] }]);
/** Palma abierta y vertical, de canto: cuatro dedos juntos hacia arriba y el pulgar separado (V15 A14). */
const palmaAbierta: Objeto = (g, hx, hy) => {
  caja(g, hx - 1, hy - 5, 3, 9, 's'); caja(g, hx + 1, hy - 5, 1, 9, 'w'); pon(g, hx - 2, hy - 1, 's'); pon(g, hx - 3, hy - 3, 's');
  pon(g, hx - 3, hy - 2, 's');
};
/** Mano a la niebla (3): sube, y el brazo queda tendido al frente a la altura del hombro, con la palma abierta. */
export const B_NIEBLA = serie([
  { c: [2, 8, 7, 12] }, { c: [6, 5, 13, 3], obj: palmaAbierta, encima: true }, { c: [9, 1, 18, 0], obj: palmaAbierta, encima: true },
]);
/** Escopeta baja: sujeta con una mano, cañón hacia el suelo de delante. */
export const B_ESCOPETA = brazos({ c: [0, 8, 3, 14], obj: escopeta(12, 7) });
/** Quitar la lazada (5): alza la muñeca, llega la otra mano, pellizca, se la lleva, la suelta. */
export const B_LAZADA = serie([
  { c: [2, 8, 9, 4] }, { c: [2, 8, 9, 4], l: [1, 8, 5, 6] }, { c: [2, 8, 9, 4], l: [1, 7, 6, 3] },
  { c: [2, 8, 9, 5], l: [4, 7, 12, 5] }, { c: [2, 8, 7, 8], l: [4, 8, 11, 10] },
]);
/** Ofrecer el conejo (3): lo trae abajo, lo sube, lo presenta en la palma abierta. */
export const B_CONEJO = serie([
  { c: [0, 8, 4, 13], obj: conejo, encima: true }, { c: [4, 7, 11, 6], obj: conejo, encima: true },
  { c: [5, 6, 12, 4], obj: conejo, encima: true },
]);
