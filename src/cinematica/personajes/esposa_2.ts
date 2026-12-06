// La esposa, segunda parte (encargo V05; V15 A4): en cama. Tose (2) y el brazo que cae (3).
// Acostada boca arriba, de perfil: la coronilla a la IZQUIERDA y la cabeza hundida en la almohada (la nariz arriba,
// la nuca tapada por el borde de la almohada). La manta la cubre hasta el pecho y deja ver el bulto del cuerpo,
// horizontal y dentro de la cama (pecho, cadera, rodillas, pies). Para la cama de V08 (almohada a la derecha), `espejo`.
// Ancla = el colchón bajo la nuca; la coronilla queda justo en x. Sin `w` en la cara: ojo `k` sobre piel (V15 B1).
import { caja, contorno, hueso, mancha, pon, sobre, tabla, type Tabla } from './lenador_trazo';
import { ESPOSA, TESTA_ESPOSA } from './esposa';
import type { Cuadro } from './familia_trazo';

/** Ancho y alto de la tabla; fila del colchón (ancla) y columna de la coronilla. */
const W = 60, H = 33, Y = 19, X = 3;
/** Codo, muñeca y si la mano cuelga abierta (dedos abajo) o la sostiene la niña. Respecto a (X, Y). */
type Brazo = readonly [cx: number, cy: number, mx: number, my: number, abierta: boolean];
type Ojos = 'entornado' | 'cerrado';

/** La cabeza de la esposa girada boca arriba: la nariz arriba, la nuca abajo. Mejilla sin rubor (está enferma). */
const TUMBADA: string[][] = (() => {
  const m = TESTA_ESPOSA.m, w = m[0].length, g = tabla(m.length, w);
  m.forEach((f, y) => [...f].forEach((ch, x) => { g[w - 1 - x][y] = ch === 'N' || ch === 'w' || (ch === 'k' && x === 11 && y === 6) ? 's' : ch; }));
  return g;
})();

/** La almohada: `atras` es lo de detrás de la cabeza (dos bollos que la enmarcan); si no, el borde de delante, que tapa la nuca. */
function almohada(g: Tabla, atras: boolean): void {
  const t = tabla(W, H), alto = atras ? [4, 7, 9, 9, 8, 7, 6, 6, 6, 6, 6, 6, 6, 7, 8, 9, 9, 8, 6, 4] : [0, 0, 0, 7, 6, 5, 4, 4, 4, 4, 4, 4, 4, 5, 6, 7, 6];
  alto.forEach((a, x) => caja(t, x, Y - a + 1, 1, a, 'x'));
  for (let x = 0; x < 20; x++) if (t[Y][x] === 'x') { pon(t, x, Y, 'a'); if (!atras) pon(t, x, Y - 1, 'C'); }   // la sombra de abajo
  contorno(t);
  sobre(g, t);
}

/** Alto del bulto sobre el colchón, columna a columna desde el pecho: pecho, cintura, cadera, muslos, rodillas, espinillas, pies. */
const LOMO = [8, 9, 9, 9, 9, 8, 7, 7, 7, 8, 8, 8, 7, 7, 6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 5, 5, 5, 6, 8, 8, 7, 5, 3];
/** La manta (la de él: `D` con lista `C`): arriba la luz, el costado que cae sobre el colchón en sombra `u`. */
function manta(g: Tabla, tos: number): void {
  const t = tabla(W, H);
  LOMO.forEach((a, i) => {
    const x = 26 + i, alto = a + (i < 6 ? tos : i < 8 ? tos >> 1 : 0), lista = i === 24 || i === 25;
    caja(t, x, Y - alto + 1, 1, alto + 4, lista ? 'C' : 'D');
    pon(t, x, Y - alto + 1, lista ? 'x' : 'C');                          // la luz del lomo
    caja(t, x, Y + 1, 1, 3, lista ? 'D' : 'u');                          // la caída, en sombra
    if (i % 7 === 3) pon(t, x, Y + 2, 'k');                              // un pliegue
  });
  caja(t, 24, Y - 9 - tos, 2, 13 + tos, 'x'); caja(t, 25, Y - 9 - tos, 1, 13 + tos, 'C');   // el embozo de la sábana
  contorno(t);
  sobre(g, t);
}

/** Hombro y cuello entre la almohada y la manta: el chal verde o, cuando ya resbaló, la blusa. */
function hombro(g: Tabla, chal: boolean, tos: number): void {
  const t = tabla(W, H);
  caja(t, 16, Y - 9 - tos, 3, 4, 's');                                   // el cuello
  for (let x = 18; x < 26; x++) {
    const alto = (x === 18 ? 7 : x === 19 ? 9 : 10) + tos;
    caja(t, x, Y - alto, 1, alto, chal ? 'M' : 'C');
    pon(t, x, Y - alto, chal ? 'L' : 'w');
  }
  contorno(t);
  sobre(g, t);
}

/** El brazo de cerca: del hombro al codo, tendido sobre la manta; el antebrazo, corto, y la mano. */
function brazo(g: Tabla, b: Brazo, chal: boolean): [number, number] {
  const t = tabla(W, H), [cx, cy, mx, my, abierta] = b, hx = 22, hy = Y - 4;
  mancha(t, hx, hy, 4, chal ? 'M' : 'C');
  hueso(t, hx, hy, X + cx, Y + cy, 3, 'C');
  hueso(t, X + cx, Y + cy, X + mx, Y + my, 3, 'C');
  const ux = Math.sign(mx - cx), uy = Math.sign(my - cy);
  pon(t, X + mx, Y + my, 'D'); pon(t, X + mx - uy, Y + my + ux, 'D');  // el puño de la manga
  const px = X + mx + ux, py = Y + my + uy;
  if (abierta) {                                                         // la mano abierta, los dedos hacia abajo
    caja(t, px - 1, py, 3, 2, 's'); pon(t, px + 2, py, 's');
    caja(t, px - 1, py + 2, 1, 2, 's'); caja(t, px + 1, py + 2, 1, 2, 's'); pon(t, px + 2, py + 1, 's');
  } else mancha(t, px + ux, py + uy, 3, 's');                            // la mano que la niña sostiene
  contorno(t);
  sobre(g, t);
  return abierta ? [px, py + 3] : [px + ux, py + uy];
}

function acostada(ojos: Ojos, b: Brazo, chal: boolean, tos = 0): Cuadro {
  const g = tabla(W, H);
  almohada(g, true);
  const cab = TUMBADA.map((f) => [...f]);
  if (ojos === 'entornado') { cab[3][6] = 'k'; cab[4][6] = 'k'; } else { cab[4][5] = 'k'; cab[4][6] = 'k'; }
  if (tos) { cab[2][9] = 'k'; cab[3][9] = 'k'; cab[3][10] = 'k'; } else cab[3][9] = 'r';
  cab[4][9] = 's';
  cab.forEach((f, y) => f.forEach((ch, x) => { if (ch !== '.') pon(g, X + x, Y - 15 + y - tos, ch); }));
  almohada(g, false);
  hombro(g, chal, tos * 2);
  manta(g, tos * 2);
  if (tos) {                                                             // la otra mano, a la boca
    const t = tabla(W, H);
    hueso(t, 23, Y - 11, 15, Y - 14, 3, 'D');
    mancha(t, 12, Y - 15, 4, 's');
    contorno(t); sobre(g, t);
  }
  const [px, py] = brazo(g, b, chal);
  return {
    m: g.map((fila) => fila.join('')), ax: X, ay: Y, ojo: [0, 0], nudo: [0, 0], mano: [px - X, py - Y], manoL: [px - X, py - Y],
    coronilla: [0, -8], ojos: false, punta: false,
  };
}
// Sostenida por la niña (la mano fuera de la cama, a la altura de las suyas) · resbala del borde · cuelga quieta.
const SOSTENIDA: Brazo = [27, 0, 33, 2, false];
const SUELTA: Brazo = [27, 0, 30, 6, true];
const COLGANDO: Brazo = [27, 0, 27, 7, true];

export const ESPOSA_TODO = {
  ...ESPOSA,
  /** En cama (2, cíclica): quieta con los ojos entornados, y el golpe de tos (los hombros saltan 2 px, la otra mano a la boca). */
  toser: [acostada('entornado', SOSTENIDA, true), acostada('cerrado', SOSTENIDA, true, 1)],
  /**
   * El brazo que cae (3): sostenida y con los ojos ya cerrados, el antebrazo resbala del borde, cuelga inmóvil con la
   * mano abierta. En 1 y 2 ya no lleva el chal: lo pinta el plano con `chal(l, x, y, 'cae', k)`. El último es "muerta".
   */
  brazo_cae: [
    acostada('cerrado', SOSTENIDA, true), acostada('cerrado', SUELTA, false), acostada('cerrado', COLGANDO, false),
  ],
} satisfies Record<string, Cuadro[]>;
