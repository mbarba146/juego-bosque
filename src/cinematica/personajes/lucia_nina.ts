// Lucía a los 7 años, 26 × 38 (encargo V05). Cabeza grande con dos trenzas `c`, vestido crema `w`/`C` y la
// bufanda amarilla. Mira a la derecha. Las mejillas van en `N` para poder palidecerlas o encenderlas.
import { PUNTAS } from './bufanda';
import { caja, hueso, pon, type Tabla } from './lenador_trazo';
import { arma, pega, testa, type Arm, type Capa, type Cuadro, type Estilo, type Gesto, type Pata, type Testa } from './familia_trazo';

const CABEZA: string[] = [
  '....kkkkkkkk....',
  '..kkccccmmcckk..',
  '.kccccmmcccccck.',
  'kcccccccccccccck',
  'kcccccccccccccck',
  'kccccccccscccssk',
  'kccccccssssssssk',
  'kcccccsssswksssk',
  'kccccrsssswkssrk',
  '.kcccssssNNssssk',
  '.kccsssssssskssk',
  '..kcsssssssssk..',
  '...kkssssssskk..',
  '.....kkkkkkk....',
];
/** Ancla = base del cuello. `ojos` = esquina del parche. `trenzas` = raíz de la de cerca y de la de lejos. */
export const TESTA_NINA: Testa = testa({ m: CABEZA, ax: 8, ay: 13, ojos: [9, 6], trenzas: [[4, 10], [1, 9]] });

/** Parches de ojos, 4 × 3: neutro, sonríe, cerrado y abierto de noche (muy abierto, mira fijo). */
export const OJOS_NINA = {
  neutro: ['....', '.wk.', '.wk.'],
  sonrie: ['....', 'skks', 'kssk'],
  cerrado: ['....', 'ssss', 'kkks'],
  noche: ['.ww.', 'wkkw', '.ww.'],
} satisfies Record<string, string[]>;

export const ESTILO_NINA: Estilo = {
  cad: 11, torso: 15, mh: 4, mc: 6, tela: 'w', sombra: 'C', falda: { largo: 3, vuelo: 7 }, faldaTela: 'w', faldaSombra: 'C',
  manga: 'C', mangaS: 'D', piel: 's', gb: 3, gm: 3, media: 'D', gp: 3, bota: 'p', botaLuz: 'c',
  cabeza: TESTA_NINA, pelo: 'c', peloLuz: 'm', bufanda: 5,
};
export const fn = (q: Gesto = {}): Cuadro => arma(ESTILO_NINA, q);
const f = fn, punta = PUNTAS[0];

/** El conejo de madera: dos orejas largas, cabeza y cuerpo. (x, y) = la mano que lo sostiene. */
export function conejo(g: Tabla, x: number, y: number): void {   // V15 lote 11 (A13): oscuro, igual que `conejoOscuro`
  caja(g, x - 2, y - 3, 5, 4, 'c'); caja(g, x - 2, y, 5, 1, 'p'); caja(g, x - 2, y - 3, 1, 3, 'p');   // nogal oscuro: ni piel ni bufanda
  caja(g, x, y - 6, 4, 3, 'c'); pon(g, x + 1, y - 6, 'm'); pon(g, x + 2, y - 5, 'k');                // la cabeza y el ojo
  caja(g, x, y - 10, 1, 4, 'c'); caja(g, x + 2, y - 10, 1, 4, 'p');                                  // las orejas
}
const conConejo: Capa = (g, c) => conejo(g, c.mx + 1, c.my + 1);
/** El atado al hombro: un palo y un bulto de tela detrás de la cabeza. */
const atado: Capa = (g, c) => {
  hueso(g, c.mx + 1, c.my, c.mx - 11, c.my - 8, 1, 'm');
  caja(g, c.mx - 15, c.my - 11, 6, 6, 'D'); caja(g, c.mx - 15, c.my - 6, 6, 1, 'u'); pon(g, c.mx - 12, c.my - 9, 'u');
};

// Carrera de 6 cuadros de la pierna de cerca; la de lejos va 3 desfasada. En 2 y 5 va en el aire.
const CORRE: Pata[] = [[4, 4, 7, 8], [2, 5, 1, 8], [-1, 5, -4, 8], [-3, 4, -8, 5], [0, 3, -3, 4], [4, 3, 5, 6]];
const BRACEO: Arm[] = [[-3, 3, -1, 6], [-1, 4, 2, 6], [2, 4, 5, 3], [3, 3, 6, 1], [1, 4, 4, 5], [-2, 4, 0, 7]];
// Caminar de 6 cuadros: 0 contacto · 1 apoyo · 2 pasa · 3 empuja · 4 recoge · 5 alcanza.
const ANDA: Pata[] = [[2, 4, 3, 8], [1, 5, 1, 8], [0, 5, -1, 8], [-1, 5, -3, 8], [0, 4, -2, 6], [2, 4, 2, 7]];
const vuelo = (i: number): number => (i % 3 === 2 ? -1 : 0);

export const NINA = {
  /** Respira (2). */
  de_pie: [f(), f({ cab: [0, 1] })],
  /** Carrera (6): el torso echado adelante, las trenzas atrás. Úsala con `punta: 3 + (cuadro & 1)`. */
  correr: CORRE.map((pc, i) => f({
    pc, pl: CORRE[(i + 3) % 6], inc: 3, dy: vuelo(i), c: BRACEO[i], l: BRACEO[(i + 3) % 6],
    trenzas: i & 1 ? [[-6, 3], [-6, 1]] : [[-6, 2], [-7, 3]],
  })),
  /** Caminar (6) con el atado al hombro (P4.4). */
  caminar: ANDA.map((pc, i) => f({ pc, pl: ANDA[(i + 3) % 6], dy: vuelo(i), c: [2, 4, 5, 0], obj: atado })),
  /** Caminar (6) sin nada, braceando poco. */
  andar: ANDA.map((pc, i) => f({ pc, pl: ANDA[(i + 3) % 6], dy: vuelo(i), c: [i < 3 ? -1 : 1, 5, i < 3 ? -1 : 2, 10] })),
  /** Abrazo a la pierna (2): llega con los brazos abiertos y aprieta con la cara pegada. */
  abrazo_pierna: [
    f({ punta, inc: 2, c: [3, 3, 7, 1], l: [3, 2, 7, -1], pc: [-2, 4, -4, 8], pl: [2, 4, 3, 8] }),
    f({ punta, inc: 3, c: [4, 3, 8, 3], l: [4, 3, 8, 5], cab: [1, 1], pc: [-2, 4, -4, 8], pl: [2, 4, 3, 8] }),
  ],
  /** Recibir el conejo (3): alza las manos, lo toma, lo aprieta contra el pecho. */
  recibir_conejo: [
    f({ punta, c: [3, 3, 7, 1], l: [3, 3, 7, 2], cab: [0, -1] }),
    f({ c: [3, 3, 7, 1], l: [3, 3, 7, 2], obj: conConejo, encima: true, punta }),
    f({ c: [2, 5, 4, 3], l: [2, 5, 5, 4], obj: conConejo, encima: true, punta, cab: [0, 1] }),
  ],
  /** Con el conejo (4): abrazado, lo enseña en alto, brazos caídos con él, lo deja en alto (sin conejo). */
  conejo: [
    f({ c: [2, 5, 4, 3], l: [2, 5, 5, 4], obj: conConejo, encima: true, punta }),
    f({ c: [4, 1, 8, -2], l: [4, 1, 8, -1], obj: conConejo, encima: true, punta, cab: [0, -1] }),
    f({ c: [1, 5, 3, 9], l: [1, 5, 4, 9], obj: conConejo, encima: true, punta, cab: [0, 1] }),
    f({ c: [4, 0, 8, -4], cab: [0, -1] }),
  ],
  /** Jalar la manga (2): agarra arriba y tira hacia sí. */
  jalar_manga: [f({ c: [4, 1, 8, -3], cab: [0, -1] }), f({ c: [3, 2, 6, -1], inc: -1, cab: [0, -1] })],
  /** Levantar hacia él la punta de la bufanda (2): la toma y la alza. La punta ya viene dibujada. */
  alzar_punta: [f({ punta, c: [3, 4, 6, 3] }), f({ sinPunta: true, c: [5, 2, 10, 0], cab: [0, -1], delante: (g, c) => pega(g, PUNTAS[6], c.sx + 5, c.sy + 4) })],
} satisfies Record<string, Cuadro[]>;
