// Lucía niña, segunda parte (encargo V05): sentada comiendo, sosteniendo una mano y la cara bajo las mantas.
import { PUNTAS } from './bufanda';
import { caja, contorno, hueso, pon, sobre, tabla, type Tabla } from './lenador_trazo';
import { arma, type Capa, type Cuadro, type Gesto } from './familia_trazo';
import { ESTILO_NINA, fn, NINA, OJOS_NINA, TESTA_NINA } from './lucia_nina';

const punta = PUNTAS[0];
/** La cuchara en la mano: mango `a` y cuenco `j`. */
const cuchara: Capa = (g, c) => { caja(g, c.mx, c.my - 3, 1, 4, 'a'); caja(g, c.mx, c.my - 5, 2, 2, 'j'); };
// Sentada en el banco de los mayores (cadera a 14 px del suelo): los pies le cuelgan.
const SENTADA = { cad: 14, pc: [5, 1, 6, 8], pl: [6, 1, 8, 8], falda: { largo: 3, vuelo: 7, sesgo: 3 }, punta } as const;

/**
 * La cara que asoma de las mantas (P2.5, P2.7, P3.5, P3.7): la cabeza acostada boca arriba, la coronilla a la
 * izquierda, un trozo de bufanda y el borde de la manta. Ancla = el colchón bajo la nuca. El plano pone el
 * resto de las mantas encima, desde x + 16. `abierto`: el ojo de noche, 2 × 2 `k` con un brillo `x` y sin blanco
 * alrededor (V15 R7 y B1: ojo `k` sobre piel, que no se pierde en el frío).
 */
function acostada(ojos: string[], abierto = false): Cuadro {
  const cab = TESTA_NINA.m.map((fila) => [...fila]), w = cab[0].length;
  ojos.forEach((fila, j) => [...fila].forEach((ch, i) => { if (ch !== '.') cab[6 + j][9 + i] = ch; }));
  const g = tabla(34, 20), m = tabla(34, 20);
  caja(g, 12, 6, 5, 11, 'y'); caja(g, 12, 16, 5, 1, 'o'); caja(g, 14, 8, 1, 6, 'o');
  contorno(g);
  cab.forEach((fila, y) => fila.forEach((ch, x) => { if (ch !== '.') g[w - 1 - x + 2][y] = ch; }));
  if (abierto) { g[6][7] = 'x'; g[6][8] = 'k'; g[7][7] = 'k'; g[7][8] = 'k'; }
  for (let x = 16; x < 34; x++) {
    const alto = 11 + Math.min(3, (x - 16) >> 1);
    caja(m, x, 18 - alto, 1, alto, 'D'); pon(m, x, 18 - alto, 'C');
  }
  caja(m, 16, 8, 2, 10, 'C');                                       // el doblez de la manta junto a la cara
  caja(m, 21, 9, 4, 1, 'u'); caja(m, 26, 12, 5, 1, 'u'); caja(m, 20, 14, 4, 1, 'u');
  contorno(m);
  sobre(g, m);
  const filas = g.map((f) => f.join(''));
  return {
    m: filas, ax: 0, ay: 18, ojo: [0, 0], nudo: [0, 0], mano: [0, 0], manoL: [0, 0], coronilla: [0, -8], ojos: false, punta: false,
  };
}

/**
 * El conejo de madera a escala M, OSCURO como el de P1.3 (V15 A13): nogal `c` con sombra `p` y un solo brillo `m`
 * en la cabeza, para que en la lumbre no se vuelva ocre ni se confunda con la bufanda. (x, y) = la mano que lo sostiene.
 */
function conejoOscuro(g: Tabla, x: number, y: number): void {
  caja(g, x - 2, y - 3, 5, 4, 'c'); caja(g, x - 2, y, 5, 1, 'p'); caja(g, x - 2, y - 3, 1, 3, 'p');   // el cuerpo
  caja(g, x, y - 6, 4, 3, 'c'); pon(g, x + 1, y - 6, 'm'); pon(g, x + 2, y - 5, 'k');                // la cabeza y el ojo
  caja(g, x, y - 10, 1, 4, 'c'); caja(g, x + 2, y - 10, 1, 4, 'p');                                  // las orejas
}

/**
 * La niña mientras su madre le anuda la bufanda (P1.4): 0 sin bufanda · 1 con la vuelta, sin punta · 2 con la bufanda
 * entera. Lleva el conejo abajo, con los brazos caídos, para que ni sus orejas ni las manos de la madre le tapen la cara.
 */
const ABRAZA = { c: [1, 5, 3, 10], l: [1, 5, 4, 10], obj: (g, c) => conejoOscuro(g, c.mx + 1, c.my + 1), encima: true } as const satisfies Gesto;
/** El atado al hombro, sostenido con la mano de LEJOS (brazo `l`), detrás de todo: un palo y el bulto de tela a la espalda. */
const AL_HOMBRO = [2, 3, 4, -1] as const;
const atadoLejos: Capa = (g, c) => {
  const hx = c.sx + 2 + AL_HOMBRO[2], hy = c.sy + 2 + AL_HOMBRO[3], t = tabla(g[0].length, g.length);
  hueso(t, hx + 1, hy, hx - 11, hy - 4, 1, 'm');
  caja(t, hx - 16, hy - 8, 6, 6, 'D'); caja(t, hx - 16, hy - 3, 6, 1, 'u'); pon(t, hx - 13, hy - 6, 'u');
  contorno(t); sobre(g, t);
};
const conConejo: Capa = (g, c) => conejoOscuro(g, c.mx + 1, c.my + 1);

export const NINA_ANUDAR: Cuadro[] = [arma({ ...ESTILO_NINA, bufanda: 0 }, ABRAZA), fn({ ...ABRAZA, sinPunta: true }), fn(ABRAZA)];

export const NINA_TODO = {
  ...NINA,
  /** Comer (3, cíclica): la cuchara en el plato, a medio camino, en la boca. Sentada; el banco y la mesa los pone el plano. */
  comer: [
    fn({ ...SENTADA, c: [3, 4, 7, 5], obj: cuchara, encima: true }),
    fn({ ...SENTADA, c: [4, 3, 8, 1], obj: cuchara, encima: true }),
    fn({ ...SENTADA, c: [4, 2, 7, -2], obj: cuchara, encima: true, cab: [0, 1] }),
  ],
  /** Sentada sin comer (2): quieta y riendo (la cabeza sube 1 px; úsala con `ojos: 'sonrie'`). */
  sentada: [fn({ ...SENTADA, c: [3, 4, 6, 6] }), fn({ ...SENTADA, c: [3, 4, 6, 6], cab: [0, -1] })],
  /** Sostener la mano de su madre (2): las dos manos adelante; en el segundo agacha la cabeza y no suelta. */
  sostener_mano: [
    fn({ punta, c: [4, 3, 8, 1], l: [4, 3, 8, 2] }),
    fn({ punta, c: [4, 3, 8, 1], l: [4, 3, 8, 2], cab: [1, 2], inc: 1 }),
  ],
  /** Bajo las mantas (2): 0 ojo cerrado, 1 ojo abierto de noche (2 × 2 con brillo). Con `mejillas: 'palida'` para el hambre. */
  en_cama: [acostada(OJOS_NINA.cerrado), acostada(OJOS_NINA.neutro, true)],
  /**
   * Dejar el conejo (3, P4.4; pedido de V12d): con el atado al hombro, lo lleva abajo en la mano · se agacha y lo
   * deja en el suelo (la mano a 2 px del piso) · se endereza con la mano vacía. El conejo del piso lo pinta el plano.
   */
  dejar_conejo: [
    fn({ punta, l: AL_HOMBRO, detras: atadoLejos, c: [1, 5, 3, 10], obj: conConejo, encima: true }),
    fn({ punta, l: AL_HOMBRO, detras: atadoLejos, cad: 7, inc: 5, cab: [1, 2], pc: [4, 1, 1, 4], pl: [5, 1, 3, 4], c: [3, 6, 6, 13], obj: conConejo, encima: true }),
    fn({ punta, l: AL_HOMBRO, detras: atadoLejos, c: [1, 5, 2, 10], cab: [0, -1] }),
  ],
} satisfies Record<string, Cuadro[]>;
