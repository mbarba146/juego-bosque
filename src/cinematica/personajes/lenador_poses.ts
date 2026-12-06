// Tabla de poses del leñador (encargo V04): qué piernas, torso y brazos lleva cada cuadro.
import type { Pieza, Punto } from '../nucleo/figura';
import * as B from './lenador_brazos';
import * as B2 from './lenador_brazos_2';
import type { Ojos, Vista } from './lenador_cabeza';
import { CAMINAR, PIERNAS } from './lenador_piernas';
import type { TorsoId } from './lenador_torso';
import type { Edad } from './lenador_trazo';

export interface Cuadro {
  p: Record<Edad, Pieza>;
  b: B.Brazos;
  t?: TorsoId;
  /** Inclinación del torso hacia delante (px en los hombros). */
  inc?: number;
  sent?: boolean;
  /** Sube (−) o baja (+) torso, cabeza y brazos. */
  dy?: number;
  /** Corre la cabeza respecto al torso. */
  cab?: Punto;
  vista?: Vista;
  ojos?: Ojos;
  /** Si lleva la manta puesta, cuánto se corre ([0, 0] = sobre los hombros). */
  manta?: Punto;
  /** Con la cabeza descubierta (el gorro lo lleva la mano). */
  sinGorro?: boolean;
  /** Dónde va la lazada: 1 muñeca de cerca (por defecto), 2 mano de lejos, 0 ya no está. */
  laz?: 0 | 1 | 2;
}

const P = PIERNAS;
const pie = (b: B.Brazos, mas: Partial<Cuadro> = {}): Cuadro => ({ p: P.pie, b, ...mas });
const paso = (b: B.Brazos, mas: Partial<Cuadro> = {}): Cuadro => ({ p: P.paso, b, ...mas });
const sen = (p: Cuadro['p'], b: B.Brazos, mas: Partial<Cuadro> = {}): Cuadro => ({ p, b, sent: true, ...mas });
const hch = (b: B.Brazos, mas: Partial<Cuadro> = {}): Cuadro => ({ p: P.cinto, b, sent: true, t: 'sin_cinto', ...mas });
const sube = (i: number): number => (i === 2 || i === 6 ? -1 : 0);

const TABLA = {
  /** Respira (2 cuadros, 900 ms). */
  de_pie: [pie(B.B_COLGANDO), pie(B.B_COLGANDO, { cab: [0, 1] })],
  caminar: CAMINAR.map((p, i): Cuadro => ({ p, b: B2.B_BRACEO[i], dy: sube(i) })),
  cargar: CAMINAR.map((p, i): Cuadro => ({ p, b: B.B_CARGAR, dy: sube(i) })),
  dejar_carga: [pie(B.B_DEJAR[0]), paso(B.B_DEJAR[1], { inc: 3 }), paso(B.B_DEJAR[2], { inc: 2 }), pie(B.B_DEJAR[3])],
  hachazo: [
    paso(B.B_HACHAZO[0], { dy: 1 }), paso(B.B_HACHAZO[1], { dy: -1 }), paso(B.B_HACHAZO[2], { inc: 1 }),
    paso(B.B_HACHAZO[3], { inc: 4, dy: 1 }), paso(B.B_HACHAZO[4], { inc: 3 }),
  ],
  sentado: [{ p: P.sentado, b: B.B_SENTADO, sent: true }],
  /** R3 · Toma el hacha (3), sentado con la pierna ya tendida y el cinturón puesto. */
  tomar_hacha: [hch(B.B_TOMAR[0], { dy: 1, cab: [-2, 1] }), hch(B.B_TOMAR[1], { cab: [-1, 0] }), hch(B.B_TOMAR[2], { inc: 1 })],
  /** El hacha larga en alto (4), a dos manos, sobre la pierna tendida. La usa la sombra de P2.6. */
  hacha_alzada: B.B_ALZADA.map((b, i): Cuadro => hch(b, { inc: i === 0 ? 1 : 0, dy: i >= 2 ? -1 : 0 })),
  /** La baja despacio (2), con la cabeza vuelta (a la puerta: P2.7). */
  hacha_baja: [hch(B.B_BAJA[0], { vista: 'tres', ojos: 'angustia' }), hch(B.B_BAJA[1], { vista: 'tres', inc: 1, ojos: 'angustia' })],
  tender_mano: [pie(B.B_TENDER[0], { cab: [-1, 0] }), pie(B.B_TENDER[1], { inc: 1 }), pie(B.B_TENDER[2])],
  palmada: [pie(B.B_PALMADA[0], { cab: [-1, 0] }), pie(B.B_PALMADA[1], { inc: 2, cab: [0, 1] }), pie(B.B_PALMADA[2], { inc: 1, cab: [0, 1] })],
  mano_niebla: [pie(B.B_NIEBLA[0]), pie(B.B_NIEBLA[1]), pie(B.B_NIEBLA[2])],
  escopeta_baja: [pie(B.B_ESCOPETA)],
  quitar_lazada: [
    pie(B.B_LAZADA[0], { cab: [0, 1] }), pie(B.B_LAZADA[1], { cab: [0, 1] }), pie(B.B_LAZADA[2], { cab: [0, 1] }),
    pie(B.B_LAZADA[3], { cab: [0, 1], laz: 2 }), pie(B.B_LAZADA[4], { laz: 0 }),
  ],
  ofrecer_conejo: [pie(B.B_CONEJO[0], { cab: [0, 1] }), pie(B.B_CONEJO[1], { inc: 1 }), pie(B.B_CONEJO[2])],
  /** Quitarse la manta (6). El cuadro 0 sirve también de "de pie con manta". */
  manta: [
    pie(B2.B_MANTA[0], { manta: [0, 0] }), pie(B2.B_MANTA[1], { manta: [0, -1] }), pie(B2.B_MANTA[2], { manta: [-4, 2] }),
    pie(B2.B_MANTA[3]), pie(B2.B_MANTA[4], { inc: 2 }), pie(B2.B_MANTA[5]),
  ],
  sentado_manta: [sen(P.sentado, B.B_SENTADO, { manta: [0, 0] })],
  /** Cinturón (6), sentado. El 4 es "apretar" (codo arriba); el último, "sentado con el cinturón en el muslo". */
  cinturon: [
    sen(P.desnuda, B2.B_CINTO[0], { cab: [0, 1] }), sen(P.desnuda, B2.B_CINTO[1], { cab: [0, 1] }),
    sen(P.desnuda, B2.B_CINTO[2], { t: 'sin_cinto' }), sen(P.cinto, B2.B_CINTO[3], { t: 'sin_cinto', inc: 3 }),
    sen(P.cinto, B2.B_CINTO[4], { t: 'sin_cinto', inc: 0, dy: -1, cab: [-1, 0] }), sen(P.cinto, B2.B_CINTO[5], { t: 'sin_cinto', inc: 2 }),
  ],
  /** R4 · La pierna al banquito (5): lo mira, la sube, la tiende, recoge el pantalón a media caña y hasta la rodilla. */
  pierna_banquito: [
    sen(P.ante_banquito, B.B_SENTADO, { inc: 1, cab: [0, 1] }), sen(P.sube, B2.B_PIERNA[0], { cab: [-1, 0] }),
    sen(P.tendida, B2.B_PIERNA[1], { inc: 6, dy: 1, cab: [1, 1] }), sen(P.media, B2.B_PIERNA[2], { inc: 4, cab: [0, 1] }),
    sen(P.desnuda, B2.B_PIERNA[3], { inc: 1, cab: [0, 1] }),
  ],
  /** A8 · Quitarse el gorro (3), de pie: mano al gorro, gorro al pecho con la cabeza baja, y vuelve. */
  quitar_gorro: [
    pie(B2.B_GORRO[0]), pie(B2.B_GORRO[1], { inc: 1, cab: [1, 2], sinGorro: true, ojos: 'cerrados' }), pie(B2.B_GORRO[2]),
  ],
  mano_pecho: [pie(B2.B_PECHO[0]), pie(B2.B_PECHO[1], { cab: [0, 1] }), pie(B2.B_PECHO[2], { vista: 'tres', cab: [-1, 0] })],
  poner_tabla: [pie(B2.B_TABLA[0]), paso(B2.B_TABLA[1], { inc: 4, dy: 1 }), paso(B2.B_TABLA[2], { inc: 2 })],
  mirar_muneca: [pie(B2.B_MUNECA[0]), pie(B2.B_MUNECA[1]), pie(B2.B_MUNECA[2], { cab: [0, 1] })],
  /** Inclinarse a mirar (4): paso, se dobla, se pasa 1 px y se asienta con la mano en el muslo. */
  inclinarse: [
    pie(B.B_COLGANDO), { p: CAMINAR[7], b: B.B_COLGANDO, inc: 2 }, paso(B.B_COLGANDO, { inc: 7, dy: 3, cab: [2, 3] }),
    paso(B2.B_APOYO, { inc: 6, dy: 2, cab: [2, 2] }),
  ],
  abrazo: [
    pie(B2.B_ABRAZO[0], { cab: [-1, 0] }), pie(B2.B_ABRAZO[1], { ojos: 'sonrie' }), paso(B2.B_ABRAZO[2], { inc: 1, ojos: 'sonrie' }),
    paso(B2.B_ABRAZO[3], { inc: 3, cab: [1, 1], ojos: 'cerrados' }), paso(B2.B_ABRAZO[4], { inc: 4, cab: [2, 2], ojos: 'cerrados' }),
    paso(B2.B_ABRAZO[5], { inc: 3, cab: [2, 2], ojos: 'cerrados' }),
  ],
  /** Dar la espalda (3): de frente, el cuerpo ya girado con la cara aún de perfil, de espaldas. */
  espalda: [pie(B.B_COLGANDO), pie(B.B_COLGANDO, { t: 'espalda' }), pie(B.B_COLGANDO, { t: 'espalda', vista: 'nuca' })],
} satisfies Record<string, Cuadro[]>;

export type Pose = keyof typeof TABLA;
export const POSES: Record<Pose, Cuadro[]> = TABLA;
export const CICLICAS: ReadonlySet<string> = new Set(['de_pie', 'caminar', 'cargar']);
