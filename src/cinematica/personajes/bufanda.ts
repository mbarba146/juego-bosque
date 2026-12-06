// La punta de la bufanda amarilla de Lucía (encargo V05): 4 px de ancho, `y` con sombra `o`, la MISMA pieza a
// los 7 y a los 27. Ancla = donde sale del nudo. Mirando a la derecha, "delante" es +x.
import type { Pieza } from '../nucleo/figura';
import { contorno, pieza, pon, tabla, type Tabla } from './lenador_trazo';

const O = 16;
/** Una tira de 4 px que sigue un camino de puntos [x, y] (el borde de arriba o de delante). */
function tira(camino: readonly (readonly [number, number])[], vertical: boolean): Pieza {
  const g: Tabla = tabla(34, 34);
  camino.forEach(([x, y], i) => {
    for (let k = 0; k < 4; k++) {
      const ultimo = i === camino.length - 1, c = k === 3 ? 'o' : 'y';
      if (ultimo && k % 2 === 1) continue;                                   // el fleco
      if (vertical) pon(g, O + x + k - 2, O + y, c); else pon(g, O + x, O + y + k, c);
    }
  });
  contorno(g);
  return pieza(g, O, O);
}
const baja = (dx: readonly number[]): Pieza => tira(dx.map((x, y) => [x, y] as const), true);
const corre = (dy: readonly number[], s: number): Pieza => tira(dy.map((y, i) => [s * i, y] as const), false);

/**
 * 0, 1, 2: colgando y meciéndose (quieta, punta adelante, punta atrás) · 3, 4: volando hacia atrás (carrera,
 * viento) · 5: echada hacia delante, sobre el hombro de quien la abraza · 6: alzada hacia delante, en la mano.
 */
export const PUNTAS: Pieza[] = [
  baja([0, 0, 0, 0, 0, 0, 0, 0, 0]),
  baja([0, 0, 0, 0, 0, 1, 1, 1, 1]),
  baja([0, 0, 0, 0, -1, -1, -1, -1, -1]),
  corre([0, 0, -1, -1, -1, -2, -2, -1, -1, 0], -1),
  corre([0, -1, -1, -2, -2, -2, -1, -1, -2, -2], -1),
  corre([-1, -2, -3, -3, -3, -2, -1, 1, 2], 1),
  corre([-1, -1, -2, -2, -2, -3, -3], 1),
];
/** El vaivén de 3 cuadros en orden de ida y vuelta: `VAIVEN[paso(t, 260, 4)]` → 0, 1, 0, 2. */
export const VAIVEN: readonly number[] = [0, 1, 0, 2];
