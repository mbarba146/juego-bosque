// La esposa, 36 × 58 (encargo V05). Chal verde `M` con luz `L` (el único verde vivo de los interiores), trenza
// oscura `p` sobre el hombro, blusa crema y falda `m`/`u`. Sin amarillo. Mira a la derecha.
import { caja, hueso, pon } from './lenador_trazo';
import { arma, testa, type Arm, type Capa, type Cuadro, type Estilo, type Gesto, type Testa } from './familia_trazo';

const CABEZA: string[] = [
  '....kkkkkk.....',
  '..kkppppppkk...',
  '.kppcppppppk...',
  'kppppppppppppk.',
  'kppppppssssssk.',
  'kpppppsssssssk.',
  'kppppssssswksk.',
  'kppprssssssssrk',
  'kpppssssNssssk.',
  '.kppsssssskssk.',
  '.kppssssssssk..',
  '..kkssssssskk..',
  '....kssssskk...',
  '....kkkkkkk....',
];
export const TESTA_ESPOSA: Testa = testa({ m: CABEZA, ax: 7, ay: 13, ojos: [8, 5], trenzas: [[4, 11]] });

export const OJOS_ESPOSA = {
  neutro: ['....'],
  sonrie: ['....', '.skk', '.kss'],
  cerrado: ['....', '.sss', '.kkk'],
} satisfies Record<string, string[]>;

/** El chal sobre los hombros: cubre hasta medio torso y baja en pico por delante; luz `L` en el hombro y el borde. */
export const chalPuesto: Capa = (t, c) => {
  for (let j = 0; j < 15; j++) {
    const x = Math.round(c.sx + ((c.cx - c.sx) * j) / 20), m = j === 0 ? 5 : j === 1 ? 6 : 7;
    const izq = j < 10 ? -m : -m + (j - 9) * 2, der = j < 10 ? m : m - (j - 9);
    if (izq >= der) break;
    caja(t, x + izq, c.sy + j, der - izq, 1, 'M');
    if (j >= 10) pon(t, x + izq, c.sy + j, 'L');                       // la orilla del pico
  }
  caja(t, c.sx - 4, c.sy + 1, 6, 1, 'L');                              // luz en el hombro
  for (let j = 3; j < 12; j += 2) pon(t, c.sx + 4, c.sy + j, 'L');     // el borde que cruza por delante
};
export const ESTILO_ESPOSA: Estilo = {
  cad: 26, torso: 20, mh: 7, mc: 6, tela: 'C', sombra: 'D', falda: { largo: 22, vuelo: 8 }, faldaTela: 'm', faldaSombra: 'u',
  manga: 'C', mangaS: 'D', piel: 's', gb: 4, gm: 4, media: 'F', gp: 4, bota: 'p', botaLuz: 'c',
  cabeza: TESTA_ESPOSA, pelo: 'p', peloLuz: 'G', bufanda: 0, ropa: chalPuesto, hombrera: 'M',
};
export const fe = (q: Gesto = {}): Cuadro => arma(ESTILO_ESPOSA, { trenzas: [[1, 8]], c: [0, 7, 1, 14], l: [0, 7, 0, 13], ...q });

/** La cabeza vuelta hacia atrás (mira sobre el hombro), con los ojos ya puestos. */
function vuelta(ojos: string[]): Testa {
  const m = CABEZA.map((fila) => [...fila]);
  ojos.forEach((fila, j) => [...fila].forEach((ch, i) => { if (ch !== '.') m[5 + j][8 + i] = ch; }));
  return { m: m.map((fila) => fila.reverse().join('')), ax: 7, ay: 13, trenzas: [[10, 11]] };
}
/** El cucharón: mango `m` de la mano a la olla. */
const cucharon: Capa = (g, c) => { hueso(g, c.mx, c.my - 2, c.mx + 2, c.my + 9, 1, 'm'); caja(g, c.mx + 1, c.my + 9, 3, 2, 'i'); };
const CADERA: Arm = [-2, 6, 2, 11];
// De rodillas ante la niña: la falda se abre en el piso y las botas asoman atrás.
const HINCADA = { cad: 11, pc: [2, 7, -7, 8], pl: [3, 7, -5, 8], falda: { largo: 9, vuelo: 10, sesgo: -1 }, inc: 2 } as const;
// Sentada en el banco (cadera a 14 px): la falda cae hacia delante.
const SENTADA = { cad: 14, pc: [8, 1, 9, 11], pl: [9, 1, 11, 11], falda: { largo: 12, vuelo: 9, sesgo: 8 } } as const;

export const ESPOSA = {
  /** Respira (2). */
  de_pie: [fe(), fe({ cab: [0, 1] })],
  /** Mover la olla (4, cíclica): el cucharón da una vuelta. La olla la pone el escenario, a la altura del pecho. */
  mover_olla: ([[5, 3, 11, 2], [6, 3, 13, 3], [5, 4, 12, 5], [4, 4, 10, 4]] as Arm[]).map((c) => fe({ c, l: CADERA, obj: cucharon, inc: 1 })),
  /** Voltear y sonreír (3): deja de mover, vuelve la cabeza sobre el hombro, sonríe. */
  voltear: [
    fe({ c: [5, 4, 11, 4], l: CADERA, obj: cucharon, inc: 1 }),
    fe({ c: [4, 5, 9, 6], l: CADERA, obj: cucharon, cabeza: vuelta(OJOS_ESPOSA.neutro), cab: [-2, 0], trenzas: [[-1, 8]], sinOjos: true }),
    fe({ c: [3, 6, 7, 9], l: CADERA, obj: cucharon, cabeza: vuelta(OJOS_ESPOSA.sonrie), cab: [-2, -1], trenzas: [[-1, 8]], sinOjos: true }),
  ],
  /**
   * Anudar la bufanda (6), de rodillas: la trae en las manos, primera vuelta (la mano de lejos pasa tras el cuello),
   * segunda vuelta, hace el nudo, lo aprieta (el codo tira hacia atrás) y deja las manos en los hombros de la niña.
   * Las manos trabajan a la altura del cuello de la niña (y − 24), nunca sobre su cara. La bufanda suelta la
   * pinta `anudar()` de `familia_duos.ts`.
   */
  anudar: [
    fe({ ...HINCADA, c: [4, 7, 6, 7], l: [4, 5, 6, 5] }),
    fe({ ...HINCADA, inc: 4, c: [4, 7, 6, 7], l: [8, 5, 14, 7] }),
    fe({ ...HINCADA, inc: 3, c: [6, 6, 12, 5], l: [2, 5, 6, 8] }),
    fe({ ...HINCADA, inc: 3, c: [6, 7, 11, 6], l: [4, 4, 7, 4] }),
    fe({ ...HINCADA, inc: 3, c: [3, 8, 8, 8], l: [4, 4, 8, 5], cab: [0, 1] }),
    fe({ ...HINCADA, c: [5, 7, 13, 7], l: [5, 6, 14, 6] }),
  ],
  /** El beso en la frente (2): se inclina y, con los ojos cerrados, la besa. */
  beso: [
    fe({ ...HINCADA, inc: 5, c: [5, 8, 11, 10], l: [5, 7, 12, 9], cab: [2, 2] }),
    fe({ ...HINCADA, inc: 7, c: [4, 8, 10, 11], l: [5, 7, 11, 10], cab: [3, 4] }),
  ],
  /** Sentada riendo (2): las manos en el regazo; al reír echa la cabeza atrás. Con `ojos: 'sonrie'`. */
  sentada: [fe({ ...SENTADA, c: [3, 7, 8, 10], l: [3, 7, 9, 10] }), fe({ ...SENTADA, c: [3, 7, 8, 10], l: [3, 7, 9, 10], cab: [-1, -1] })],
} satisfies Record<string, Cuadro[]>;
