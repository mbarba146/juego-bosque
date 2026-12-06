// Las poses de la gente gris (encargo V07). Los TRES cuerpos reciben exactamente los mismos gestos, cuadro
// por cuadro: en la fila hacen lo mismo en el mismo instante, y eso es lo que inquieta.
import type { Arm, Gesto, Pata } from './familia_trazo';
import { ESTILOS, gris, QUIENES, TESTAS_VUELTAS, type CuadroAlma, type Quien } from './almas_cuerpos';

export type PoseAlma = 'de_pie' | 'caminar' | 'gesto' | 'moneda' | 'volver' | 'jalada';
export const CICLICAS: ReadonlySet<PoseAlma> = new Set<PoseAlma>(['de_pie', 'caminar', 'gesto']);

// Caminar de 8 cuadros, el del leñador y Lucía: 0 contacto · 1 apoyo · 2 pasa · 3 empuja · 4 despega · 5 recoge · 6 pasa · 7 alcanza.
const ANDA: Pata[] = [
  [4, 11, 6, 23], [2, 12, 2, 23], [0, 12, -1, 23], [-2, 11, -4, 23],
  [-3, 11, -7, 21], [0, 11, -5, 19], [3, 10, 0, 20], [5, 10, 6, 21],
];
const sube = (i: number): number => (i === 2 || i === 6 ? -1 : 0);
/** El gesto común (4): descansa, recoge el codo, alarga la mano, la mano asienta 2 px. */
export const GESTO: Arm[] = [[0, 7, 1, 14], [-2, 6, 3, 11], [4, 5, 10, 4], [4, 6, 9, 6]];

function poses(quien: Quien): Record<PoseAlma, CuadroAlma[]> {
  const e = ESTILOS[quien], k = (e.cad - 3) / 23, f = (q: Gesto = {}) => gris(quien, q);
  const pata = (p: Pata): Pata => [p[0], Math.round(p[1] * k), p[2], Math.round(p[3] * k)];
  const zancada = { pc: pata([3, 11, 6, 23]), pl: pata([-3, 11, -6, 23]) };
  return {
    /** De pie (2): respira. Los brazos caídos, la lazada a la vista. */
    de_pie: [f(), f({ cab: [0, 1] })],
    /** Caminar (8): sin braceo; solo andan las piernas. */
    caminar: ANDA.map((p, i) => f({
      pc: pata(p), pl: pata(ANDA[(i + 4) % 8]), dy: sube(i), falda: { ...e.falda, sesgo: [1, 0, 0, -1, -1, 0, 0, 1][i] },
    })),
    /** El gesto común (4, en bucle): idéntico en los tres cuerpos. */
    gesto: GESTO.map((c, i) => f({ c, cab: [i === 2 ? 1 : 0, i === 1 ? 1 : 0] })),
    /** Alargar la moneda y tomar el atado (4): la saca, la alarga, toma el atado a dos manos, se lo lleva al pecho. */
    moneda: [
      f({ c: [1, 6, 6, 8] }),
      f({ c: [4, 5, 10, 4], inc: 1, cab: [1, 0] }),
      f({ c: [3, 6, 9, 9], l: [4, 6, 10, 8], inc: 2, cab: [1, 1] }),
      f({ c: [-1, 7, 5, 6], l: [1, 7, 6, 5] }),
    ],
    /** Detenerse y volver la cabeza (2): se queda a medio gesto; la cabeza gira hacia atrás. */
    volver: [
      f({ c: [1, 7, 4, 12], cab: [-1, 0] }),
      f({ c: [0, 7, 2, 13], cabeza: TESTAS_VUELTAS[quien], cab: [-2, 0] }),
    ],
    /** Ser jalada del hilo (2): la muñeca de la lazada sale por delante y el cuerpo va detrás, tropezando. */
    jalada: [
      f({ c: [4, 3, 10, 2], inc: 2 }),
      f({ c: [5, 2, 11, 1], l: [-2, 6, -5, 10], inc: 4, dy: 1, ...zancada, cab: [1, 1] }),
    ],
  };
}
export const ALMAS = Object.fromEntries(QUIENES.map((q) => [q, poses(q)])) as Record<Quien, Record<PoseAlma, CuadroAlma[]>>;
export const POSES_ALMA = Object.keys(ALMAS.sombrero) as PoseAlma[];
