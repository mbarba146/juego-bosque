// Lucía adulta, 36 × 58 (encargo V05). La MISMA bufanda amarilla y el mismo flequillo que a los 7; una sola
// trenza larga `c` por la espalda; abrigo gris lila `z`/`G` y botas `p`. Mira a la derecha.
import { caja, pon } from './lenador_trazo';
import { arma, testa, type Arm, type Capa, type Cuadro, type Estilo, type Gesto, type Pata, type Testa } from './familia_trazo';

const CABEZA: string[] = [
  '....kkkkkk.....',
  '..kkccmmcckk...',
  '.kccmmcccccck..',
  'kcccccccccccck.',
  'kccccccccscssk.',
  'kcccccsssssssk.',
  'kccccssssswksk.',
  'kcccrssssssssrk',
  'kcccssssNssssk.',
  '.kccsssssskssk.',
  '.kccssssssssk..',
  '..kkssssssskk..',
  '....kssssskk...',
  '....kkkkkkk....',
];
export const TESTA_ADULTA: Testa = testa({ m: CABEZA, ax: 7, ay: 13, ojos: [8, 5], trenzas: [[1, 9]] });

/** Parches de ojos, 4 × 4: neutro (no pinta), sonríe, cerrado y llanto (`Q` = lágrima). */
export const OJOS_ADULTA = {
  neutro: ['....'],
  sonrie: ['....', '.skk', '.kss'],
  cerrado: ['....', '.sss', '.kkk'],
  llanto: ['....', '.skk', '.kQs', '..Q.'],
} satisfies Record<string, string[]>;

/** El abrigo: cinturón, la abertura de delante y dos botones. */
const abrigo: Capa = (t, c) => {
  caja(t, c.cx - 6, c.cy - 1, 12, 1, 'G');
  for (let j = 2; j < 17; j += 1) pon(t, c.cx + 2, c.cy + j, 'G');
  pon(t, c.sx + 2, c.sy + 8, 'G'); pon(t, c.sx + 2, c.sy + 12, 'G');
};
export const ESTILO_ADULTA: Estilo = {
  cad: 26, torso: 20, mh: 7, mc: 6, tela: 'z', sombra: 'G', falda: { largo: 17, vuelo: 8 }, faldaTela: 'z', faldaSombra: 'G',
  manga: 'z', mangaS: 'G', piel: 's', gb: 4, gm: 4, media: 'F', gp: 4, bota: 'p', botaLuz: 'c',
  cabeza: TESTA_ADULTA, pelo: 'c', peloLuz: 'm', bufanda: 5, ropa: abrigo,
};
export const fa = (q: Gesto = {}): Cuadro => arma(ESTILO_ADULTA, { trenzas: [[-1, 15]], c: [0, 7, 1, 14], l: [0, 7, 0, 13], ...q });
const f = fa;
/** A media edad (la muchacha de la fila, P4.6): la misma cabeza y la misma bufanda, vestido crema bajo un saco lila. */
const ESTILO_MUCHACHA: Estilo = {
  ...ESTILO_ADULTA, cad: 21, torso: 17, mh: 6, mc: 5, falda: { largo: 13, vuelo: 7 }, faldaTela: 'w', faldaSombra: 'C', ropa: undefined,
};
/** El papel doblado en la mano. */
const papel: Capa = (g, c) => { caja(g, c.mx, c.my - 3, 4, 4, 'x'); caja(g, c.mx, c.my, 4, 1, 'a'); };
const ZANCADA = { pc: [-3, 11, -5, 23], pl: [4, 11, 6, 23] } as const;

// Caminar de 8 cuadros, como el leñador: 0 contacto · 1 apoyo · 2 pasa · 3 empuja · 4 despega · 5 recoge · 6 pasa · 7 alcanza.
const ANDA: Pata[] = [
  [4, 11, 6, 23], [2, 12, 2, 23], [0, 12, -1, 23], [-2, 11, -4, 23],
  [-3, 11, -7, 21], [0, 11, -5, 19], [3, 10, 0, 20], [5, 10, 6, 21],
];
const BRACEO: Arm[] = [[-2, 7, -2, 14], [-1, 7, 0, 14], [0, 7, 1, 14], [1, 7, 3, 14], [2, 7, 4, 13], [1, 7, 3, 14], [0, 7, 1, 14], [-1, 7, -1, 14]];
const sube = (i: number): number => (i === 2 || i === 6 ? -1 : 0);

export const ADULTA = {
  /** De pie (2): respira. El vaho lo pone el plano delante de la boca: ancla `ojo` + (6, 4). */
  de_pie: [f(), f({ cab: [0, 1] })],
  /** Caminar (8). La trenza y el faldón se mecen con el paso. */
  caminar: ANDA.map((pc, i) => f({
    pc, pl: ANDA[(i + 4) % 8], dy: sube(i), c: BRACEO[i], l: BRACEO[(i + 4) % 8],
    trenzas: [[i % 4 < 2 ? -2 : -1, 15]], falda: { largo: 17, vuelo: 8, sesgo: [1, 0, 0, -1, -1, 0, 0, 1][i] },
  })),
  /** Paso con las manos al pecho (3, P7.3): lo ve, da el paso, se aprieta el pecho con las dos manos. */
  manos_pecho: [
    f({ cab: [0, -1] }),
    f({ ...ZANCADA, c: [-1, 7, 4, 8], l: [1, 7, 5, 6], inc: 1 }),
    f({ ...ZANCADA, c: [-2, 6, 4, 4], l: [0, 6, 5, 3], inc: 1, cab: [1, 0] }),
  ],
  /** Esconder un papel (4, P5.1): lo trae, se inclina y lo mete, lo deja, se endereza con la mano vacía. */
  esconder_papel: [
    f({ c: [2, 7, 6, 8], obj: papel, encima: true }),
    f({ ...ZANCADA, inc: 3, c: [5, 6, 11, 9], obj: papel, encima: true, cab: [1, 1] }),
    f({ ...ZANCADA, inc: 4, dy: 1, c: [6, 6, 13, 10], cab: [1, 2] }),
    f({ c: [1, 7, 4, 10], cab: [0, 0] }),
  ],
  /** La muchacha (2): Lucía a media edad, para probar que es la misma persona; respira. */
  muchacha: [arma(ESTILO_MUCHACHA, { trenzas: [[-1, 11]], c: [0, 6, 1, 12], l: [0, 6, 0, 11] }), arma(ESTILO_MUCHACHA, { trenzas: [[-1, 11]], c: [0, 6, 1, 12], l: [0, 6, 0, 11], cab: [0, 1] })],
} satisfies Record<string, Cuadro[]>;
