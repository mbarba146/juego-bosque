// Cartón provisional de un plano (encargo V03): fondo del ambiente del acto, una fila de marcas (cuál plano
// del acto es), una caja que cruza la pantalla y una barra de avance de 4 px. Sin texto.
// Desaparece cuando los ensambladores (V12) sustituyen los ocho `actoN.ts`.
import { bandas, rect } from '../nucleo/bufer';
import { luzCaja } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { mezcla } from '../nucleo/ruido';
import type { AmbienteId, Lienzo, Plano } from '../nucleo/tipos';
import { plano, TIEMPOS } from './tiempos';

/** Ambiente y franjas de fondo (de arriba abajo) de cada acto. */
const FONDO: [AmbienteId, string][] = [
  ['claro', 'qjjf'], ['lumbre', 'pcmr'], ['helada', 'bbzq'], ['trato', 'kpdp'],
  ['pintado', 'QLhl'], ['nevado', 'qjjf'], ['ascua', 'kbFb'], ['amanecer', 'zNty'],
];
const BLANCO = emi('w'), NEGRO = emi('i');

function dibujarCarton(l: Lienzo, acto: number, n: number, total: number, p: number): void {
  bandas(l, 0, 448, FONDO[acto][1], 24);
  rect(l, 0, 330, 207, 118, FONDO[acto][1][3]);                 // suelo
  luzCaja(l, 0, 330, 207, 118, 2);
  for (let i = 0; i < total; i++) rect(l, 20 + i * 15, 70, 7, 7, i === n ? BLANCO : NEGRO);
  rect(l, mezcla(12, 175, p), 300 - (n % 3) * 40, 20, 30, 'k'); // algo que se mueve
  rect(l, 8, 384, 191, 4, NEGRO);                               // barra de avance, dentro de la zona segura
  rect(l, 8, 384, mezcla(0, 191, p), 4, BLANCO);
}

/** Los cartones de un acto, en orden: `export const ACTO_3: Plano[] = cartones(3)`. */
export function cartones(acto: number): Plano[] {
  const suyos = TIEMPOS.filter(t => t.acto === acto);
  return suyos.map((t, n) => plano(t.id, FONDO[acto][0], (l, _t, p) => dibujarCarton(l, acto, n, suyos.length, p)));
}
