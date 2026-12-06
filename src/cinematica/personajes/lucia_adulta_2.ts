// Lucía adulta, segunda parte (encargo V05): cerrarle los dedos sobre el conejo, el abrazo y tocar la cruz.
// Los dos primeros se dibujan frente al leñador de V04 con `reencuentro()` de `familia_duos.ts`, que pone a
// cada uno en su sitio y en su capa. Aquí ella mira a la derecha, como todas las figuras.
import { caja, pon } from './lenador_trazo';
import { arma, type Arm, type Capa, type Cuadro, type Estilo } from './familia_trazo';
import { ADULTA, ESTILO_ADULTA, fa } from './lucia_adulta';
import { fn } from './lucia_nina';

const PLANTADA = { pc: [-3, 11, -5, 23], pl: [3, 11, 5, 23] } as const;
const ZANCADA = { pc: [-4, 11, -7, 23], pl: [5, 10, 7, 23] } as const;
/** La misma zancada con las rodillas flojas: al apoyar la cabeza en su hombro, ella se hunde en el abrazo. */
const HUNDIDA = { pc: [-5, 10, -8, 21], pl: [6, 9, 8, 21] } as const;

/** La moneda en la mano (V15 R18): 3 × 2 de oro con su brillo; el contorno la separa del abrigo. */
const moneda: Capa = (g, c) => { caja(g, c.mx - 1, c.my - 2, 3, 2, 'o'); pon(g, c.mx - 1, c.my - 2, 't'); };
/** La muchacha (copia del estilo de `lucia_adulta.ts`, que no se exporta): media edad, vestido crema bajo el saco. */
const ESTILO_MUCHACHA: Estilo = {
  ...ESTILO_ADULTA, cad: 21, torso: 17, mh: 6, mc: 5, falda: { largo: 13, vuelo: 7 }, faldaTela: 'w', faldaSombra: 'C', ropa: undefined,
};
const fm = (c: Arm, q: { inc?: number; cab?: [number, number]; con?: boolean } = {}): Cuadro => arma(ESTILO_MUCHACHA, {
  trenzas: [[-1, 11]], l: [0, 6, 0, 11], c, inc: q.inc, cab: q.cab, obj: q.con ? moneda : undefined, encima: true,
});
/**
 * Dejar la moneda (4, V15 R18 · P4.6): EL MISMO gesto a los tres tamaños (niña, muchacha, mujer): la trae al pecho ·
 * alarga la mano hasta el tablero del mostrador (30 px sobre el suelo) con la moneda · la suelta · baja la mano y lo
 * mira. La niña llega de puntillas (2 px más alta) y con el brazo hacia arriba; la mujer, inclinada hacia abajo.
 * La mano del cuadro 1 y 2 queda a 31 px del suelo en las tres (`.mano`): ahí deja el plano la moneda.
 */
export const NINA_MONEDA: Cuadro[] = [
  fn({ c: [2, 4, 5, 1], obj: moneda, encima: true }),
  fn({ cad: 13, c: [6, 0, 12, -5], obj: moneda, encima: true, cab: [0, -1] }),
  fn({ cad: 13, c: [6, 0, 12, -5], cab: [0, -1] }),
  fn({ c: [1, 5, 2, 10], cab: [0, -1] }),
];
const MUCHACHA_MONEDA: Cuadro[] = [
  fm([2, 6, 5, 3], { con: true }), fm([5, 3, 11, 4], { inc: 1, con: true }), fm([5, 3, 11, 4], { inc: 1 }), fm([0, 6, 1, 12], { cab: [0, 1] }),
];
const MUJER_MONEDA: Cuadro[] = [
  fa({ c: [2, 7, 6, 4], obj: moneda, encima: true }),
  fa({ c: [5, 6, 11, 11], inc: 2, obj: moneda, encima: true, cab: [1, 1] }),
  fa({ c: [5, 6, 11, 11], inc: 2, cab: [1, 1] }),
  fa({ c: [0, 7, 1, 14], cab: [0, 1] }),
];

/** Distancia de ella a él (sus pies respecto a los de él) en cada cuadro del abrazo; él usa `abrazo` de V04. */
export const ABRAZO_X: readonly number[] = [30, 27, 22, 18, 16, 16];
/** Distancia en `cerrar_dedos`, con él en `ofrecer_conejo[2]` (la palma en x + 12, y − 38). */
export const DEDOS_X = 27;

export const ADULTA_TODO = {
  ...ADULTA,
  /**
   * Cerrarle los dedos (4): alza las dos manos, rodea la mano de él (una por debajo y otra por encima), se la
   * cierra sobre el conejo y se queda así, con la cabeza inclinada.
   */
  cerrar_dedos: [
    fa({ c: [3, 7, 8, 9], l: [3, 6, 8, 6] }),
    fa({ c: [5, 7, 11, 8], l: [5, 4, 11, 2], inc: 1 }),
    fa({ c: [5, 7, 11, 6], l: [5, 4, 11, 3], inc: 1, cab: [0, 1] }),
    fa({ c: [5, 7, 10, 6], l: [5, 4, 10, 3], inc: 2, cab: [1, 2] }),
  ],
  /**
   * El abrazo (6): se suelta, abre los brazos, se lanza, le rodea el cuello, aprieta con la cabeza en su
   * hombro, se asienta 1 px. La punta de la bufanda no va aquí: `reencuentro()` la echa sobre el hombro de él.
   */
  abrazo: [
    fa({ c: [2, 7, 5, 12], l: [3, 6, 7, 10], sinPunta: true }),
    fa({ ...PLANTADA, c: [4, 5, 9, 6], l: [5, 3, 10, 0], inc: 1, trenzas: [[-3, 14]], sinPunta: true }),
    fa({ ...ZANCADA, c: [6, 2, 12, 1], l: [6, 1, 12, -3], inc: 3, trenzas: [[-5, 13]], cab: [0, 0], sinPunta: true }),
    fa({ pc: [-5, 10, -8, 22], pl: [6, 10, 8, 22], cad: 25, c: [7, 0, 13, -3], l: [6, 3, 12, 5], inc: 5, dy: 3, trenzas: [[-4, 14]], cab: [1, 7], sinPunta: true, bufandaEncima: true }),
    fa({ ...HUNDIDA, cad: 24, c: [7, -1, 12, -5], l: [6, 3, 11, 6], inc: 6, dy: 4, trenzas: [[-2, 15]], cab: [2, 8], sinPunta: true, bufandaEncima: true }),
    fa({ ...HUNDIDA, cad: 24, c: [7, -1, 12, -5], l: [6, 3, 11, 6], inc: 6, dy: 5, trenzas: [[-1, 15]], cab: [2, 8], sinPunta: true, bufandaEncima: true }),
  ],
  /** Tocar la cruz (3, P7.6): baja la mano al pasar, la apoya con la cabeza inclinada, la deja atrás. */
  tocar_cruz: [
    fa({ c: [2, 7, 6, 12] }),
    fa({ ...PLANTADA, c: [5, 6, 11, 10], inc: 1, cab: [0, 1] }),
    fa({ ...PLANTADA, c: [3, 7, 7, 12], cab: [0, 1] }),
  ],
  /** Dejar la moneda (4, P4.6): la mujer de la bufanda. Ver `NINA_MONEDA`. */
  dejar_moneda: MUJER_MONEDA,
  /** Dejar la moneda (4, P4.6): la muchacha, con el mismo gesto. */
  muchacha_moneda: MUCHACHA_MONEDA,
} satisfies Record<string, Cuadro[]>;
