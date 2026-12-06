// P7.5 · Las manos con el conejo (encargo V11b, inserto de 1,5 s). La palma abierta del leñador viejo ofrece
// el conejo de madera; las dos manos de Lucía le cierran los dedos sobre él, en 4 cuadros. El conejo se
// queda con él: las orejas asoman por arriba del puño.
// P7.5 · Las manos con el conejo (encargo V11b, inserto de 1,5 s; V15 lote 13). La palma abierta del leñador viejo
// ofrece el conejo de madera (el de P1.3: nogal oscuro, dos orejas largas); las dos manos de Lucía le cierran los
// dedos sobre él, en 4 cuadros. El conejo se queda con él: la cabeza y las orejas asoman por arriba del puño.
// Manos por masas (manos-trucos.md): palma, dedos juntos con surcos y pulgar. Detrás, el cielo del amanecer.
import { bandas, limpiar, pegar, rect, tramado, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { entre, suave } from '../nucleo/ruido';
import { ANCHO, EMISIVO, type Fichas, type Lienzo } from '../nucleo/tipos';
import { dedos, pulgar, surcos, type Pieza } from './d_apreton_piezas';
import { ABRIGO, halo, MANO_LUCIA, PUNO_LANA } from './d_b_comun';
import { conejo } from './d_conejo';
import { escalar, manga } from './d_mano';
import { MANO_LENADOR } from './d_talla';
import { masa, raya, tela, type Capsula, type Punto, type Tela } from './d_trazo';

const VIEJA = escalar(MANO_LENADOR.vieja, 1.5), PIEL = VIEJA.piel;
const TW = 207, TH = 270, OY = 110;                           // la tela de la mano del padre y dónde se pega
/** Base del conejo: de pie sobre la palma. Mira a la izquierda, hacia él. */
const CX = 92, CY = 178, ESC = 1.55;
/** Los nudillos y, por cuadro (0 abierta … 3 cerrada), hacia dónde van las dos mitades de los dedos y el pulgar. */
const NUD: Punto = [120, 188], PROX = [-0.2, -0.95, -1.5, -1.85], DIST = [-0.35, -1.7, -2.6, -3.05];
const PUL: Punto[][] = [
  [[48, 184], [58, 160], [72, 146]], [[50, 186], [66, 166], [84, 156]], [[52, 188], [72, 170], [92, 162]], [[52, 188], [74, 172], [96, 166]],
];
const LARGO = [[30, 30], [31, 29], [28, 25], [22, 19]];

/** La mano del padre en el cuadro f, vista de canto: palma, el conejo encima, y los dedos y el pulgar por delante de él. */
function padre(f: number): Tela {
  const t = tela(TW, TH), a: Capsula[] = [], b: Capsula[] = [];
  masa(t, [[26, 192, 24, 64, 194, 28], [64, 194, 28, 116, 190, 23]], PIEL);
  manga(t, 26, 192, -0.03, 27, 150, MANO_LENADOR.manga.vieja, MANO_LENADOR.puno.vieja);
  conejo(t, CX, CY, 0, ESC);
  for (let i = 3; i >= 0; i--) {                              // del meñique (al fondo, un poco más arriba) al índice
    const x = NUD[0] + i * 4, y = NUD[1] - i * 6, r = i === 3 ? 8.4 : 9.6;
    const mx = x + Math.cos(PROX[f]) * LARGO[i][0], my = y + Math.sin(PROX[f]) * LARGO[i][0];
    a.push([x, y, r, mx, my, r * 0.96]);
    b.push([mx, my, r * 0.96, mx + Math.cos(DIST[f]) * LARGO[i][1], my + Math.sin(DIST[f]) * LARGO[i][1], r * 0.86]);
  }
  masa(t, [...a, ...b], PIEL);
  surcos(t, a, PIEL.sombra, 0.2, 1); surcos(t, b, PIEL.sombra, 0, 0.8);
  pulgar(t, PUL[f], [13, 10.5, 9], VIEJA);
  for (const d of [0, 6]) raya(t, 40 + d, 172, 42 + d, 212, PIEL.sombra);   // las arrugas de la muñeca vieja
  return t;
}
const PADRE = [0, 1, 2, 3].map(padre);

const LUCIA = escalar(MANO_LUCIA, 1.1), CLARA = LUCIA.piel;
/** La mano de arriba de Lucía: llega por la derecha, dorso a la vista, y arropa los dedos de él. Ancla = sus yemas. */
const ARRIBA: Pieza = (() => {
  const t = tela(200, 150), d = dedos([70, 70], Math.PI - 0.25, 40, [30, 34, 32, 26], 0.03);
  masa(t, [[72, 70, 22, 102, 60, 19], ...d], CLARA);
  surcos(t, d, CLARA.sombra, 0.2, 0.9);
  pulgar(t, [[86, 84], [70, 94], [55, 95]], [9.5, 8, 6.8], LUCIA);
  manga(t, 106, 58, Math.PI - 0.35, 19, 150, ABRIGO, PUNO_LANA, 10, 5);
  return { t, ancla: [d[1][3], d[1][4]] };
})();
/** La de abajo: sostiene la mano de él por debajo; va detrás. Ancla = sus yemas. */
const ABAJO: Pieza = (() => {
  const t = tela(290, 150), d = dedos([96, 40], Math.PI + 0.1, 38, [34, 38, 36, 30], 0.03);
  masa(t, [[98, 40, 21, 128, 46, 18], ...d], CLARA);
  surcos(t, d, CLARA.sombra, 0.2, 0.9);
  manga(t, 132, 47, Math.PI + 0.22, 18, 150, ABRIGO, PUNO_LANA, 10, 5);
  return { t, ancla: [d[1][3], d[1][4]] };
})();

const EMISIVA: OpcionesPegar = { emisivo: true };
/** Cielo del amanecer (el de `escenarios/afuera.ts`), de arriba abajo: malva, gris, durazno, arena, crema. */
const CIELO = 'zGaasstttwwx', NIEVE_Y = 372;
/** La punta de la bufanda de Lucía: lo único amarillo, colgando arriba a la derecha. */
const BUFANDA: Tela = (() => {
  const t = tela(57, 150), Y = idx('y'), O = idx('o'), P = idx('p');
  for (let y = 0; y < 136; y++) {
    const x0 = 12 + Math.round(3 * Math.sin(y / 24)), fleco = y >= 116;
    for (let x = 0; x < 30; x++) {
      if (fleco && (x % 4 > 1 || y > 124 + ((x * 7) % 11))) continue;   // los flecos, desiguales
      t.pix[y * 57 + x0 + x] = !fleco && (x === 0 || x === 29) ? P : x < 3 || (y % 7 === 3 && x % 3 !== 0) || (fleco && x % 4 === 1) ? O : Y;
    }
  }
  return t;
})();
/** Momentos (ms) del inserto de 1,5 s: ofrece, cierra en 4 cuadros y asienta. */
export const TIEMPOS_CONEJO = { cierra: 350, cuadro: 125, asienta: 850, fin: 1500 };
const T = TIEMPOS_CONEJO;
/** El conejo (su base y sus orejas) y el puño cerrado. */
export const ANCLAS = { conejo: { x: CX, y: OY + CY }, orejas: { x: CX, y: OY + CY - Math.round(83.2 * ESC) }, puno: { x: 96, y: OY + 160 } };
/** Dónde apoyan las yemas de Lucía con el puño ya cerrado, y cuánto se alejan en cada cuadro. */
const TOCA_ARRIBA = { x: 96, y: OY + 152 }, TOCA_ABAJO = { x: 50, y: OY + 224 };
const LEJOS = [64, 26, 8, 0];

export interface OpcionesConejoManos {
  /** 0..3: cuadro del cierre (0 palma abierta … 3 cerrada). Sin él, sale de `t`. */
  cuadro?: number;
  /** `false`: sin las manos de Lucía (solo la palma que ofrece). */
  lucia?: boolean;
}

export function dibujar(l: Lienzo, t: number, o: OpcionesConejoManos = {}): void {
  limpiar(l, 'a');                                            // el amanecer: cielo por franjas y el sol bajo, a la derecha
  bandas(l, 0, NIEVE_Y, CIELO, 30);
  halo(l, 215, 300, 150, 'x', 1.2); halo(l, 215, 300, 80, 'w', 1.4); halo(l, 215, 300, 40, 'x', 3);
  rect(l, 0, NIEVE_Y, 207, 448 - NIEVE_Y, 'a'); tramado(l, 0, NIEVE_Y, 207, 5, 'a', 'x', 8); tramado(l, 0, NIEVE_Y + 30, 207, 46, 'a', 'i', 5);   // la nieve
  for (let i = 0; i < NIEVE_Y * ANCHO; i++) l.pix[i] |= EMISIVO;   // el cielo no se oscurece: las manos quedan a contraluz
  pegar(l, BUFANDA, 150, 0, EMISIVA);                         // la punta de la bufanda amarilla, que cuelga al fondo
  const f = Math.max(0, Math.min(3, Math.round(o.cuadro ?? (t < T.cierra ? 0 : Math.min(3, Math.floor((t - T.cierra) / T.cuadro))))));
  const libre = o.cuadro === undefined;
  const bote = libre && t >= T.asienta && t < T.asienta + 125 ? 1 : 0;   // asienta: 1 px
  const sube = libre ? Math.round(6 * (1 - suave(entre(t, 0, 300)))) : 0;   // la palma sube a ofrecer
  const lejos = libre && f === 0 ? Math.round(LEJOS[0] + 70 * (1 - suave(entre(t, 80, T.cierra)))) : LEJOS[f];
  if (o.lucia !== false) pegar(l, ABAJO.t, Math.round(TOCA_ABAJO.x - ABAJO.ancla[0]) + lejos, Math.round(TOCA_ABAJO.y - ABAJO.ancla[1]) + Math.round(lejos / 3) + bote);
  pegar(l, PADRE[f], 0, OY + sube + bote);
  if (o.lucia !== false) pegar(l, ARRIBA.t, Math.round(TOCA_ARRIBA.x - ARRIBA.ancla[0]) + lejos, Math.round(TOCA_ARRIBA.y - ARRIBA.ancla[1]) - Math.round(lejos / 2) + bote);
  luzBase(l, 3);
  luzRedonda(l, 215, 260, 300);
}

export const FICHAS: Fichas = {
  /** t en ms (0..1500): la palma ofrece el conejo; las manos de ella le cierran los dedos. */
  conejo_manos(l, t) { dibujar(l, t); },
  /** t = 0..3: los cuatro cuadros del cierre, sin las manos de Lucía. */
  conejo_palma(l, t) { dibujar(l, 0, { cuadro: t, lucia: false }); },
};
