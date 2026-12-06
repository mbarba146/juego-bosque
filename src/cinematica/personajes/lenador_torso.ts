// Torsos del leñador, 16 × 22, mirando a la derecha (encargo V04). Camisa (3, sombra 4), overol con peto y
// tirantes (5, sombra 6), cinturón `m` con hebilla `t` (nunca `y`). El ancla es el centro de la cadera.
import type { Pieza } from '../nucleo/figura';
import { emi, idx } from '../nucleo/paleta_cine';
import { caja, contorno, inclina, pieza, pon, porEdad, tabla, type Edad } from './lenador_trazo';

const FRENTE: string[] = [
  '....kkkkkkkk....',
  '..kk33333333kk..',
  '.k333533335333k.',
  'k33335333353333k',
  'k33335333353333k',
  'k33335333353333k',
  'k33355555555333k',
  'k33355555555334k',
  'k33355t555t5334k',
  'k33355555555344k',
  'k43355555555344k',
  'k43555555555544k',
  'k44555555555564k',
  'k45555555555566k',
  'k55555555555566k',
  'k55555555555566k',
  'k55555555555566k',
  'kcmmmmmmttmmmmck',
  'kcmmmmmmttmmmmck',
  'k55555555555566k',
  'k55555555555566k',
  'k55555555555566k',
];

const ESPALDA: string[] = [
  '....kkkkkkkk....',
  '..kk33333333kk..',
  '.k335333333533k.',
  'k33335333353333k',
  'k33333533533333k',
  'k33333355333333k',
  'k33333533533333k',
  'k43335333353333k',
  'k43353333335334k',
  'k43533333333534k',
  'k44555555555544k',
  'k45555555555566k',
  'k55555555555566k',
  'k55555555555566k',
  'k55555555555566k',
  'k55555555555566k',
  'k55555555555566k',
  'kcmmmmmmmmmmmmck',
  'kcmmmmmmmmmmmmck',
  'k55555555555566k',
  'k55555555555566k',
  'k55555555555566k',
];

/** Inclinación máxima hacia delante, en px de la fila de los hombros. */
export const INCLINA_MAX = 7;
export type TorsoId = 'frente' | 'espalda' | 'sin_cinto';
/** El torso de frente cuando ya se quitó el cinturón (P2.6). */
const SIN_CINTO = FRENTE.map((f, y) => (y === 17 || y === 18 ? 'k55555555555566k' : f));

function inclinados(m: string[]): Record<Edad, Pieza>[] {
  const r: Record<Edad, Pieza>[] = [];
  for (let px = 0; px <= INCLINA_MAX; px++) r.push(porEdad({ m: inclina(m, px), ax: 8, ay: 21 }));
  return r;
}
/** TORSOS[id][inclinación 0..INCLINA_MAX][edad]. */
export const TORSOS: Record<TorsoId, Record<Edad, Pieza>[]> = {
  frente: inclinados(FRENTE), espalda: inclinados(ESPALDA), sin_cinto: inclinados(SIN_CINTO),
};

/**
 * Manta de lana sobre los hombros (V15 B10): hombros redondos, cae hasta los codos con los picos colgando más que el
 * centro, dos pliegues en diagonal (sombra `u`; el de delante hace de abertura) y una franja clara.
 */
function manta(): Pieza {
  const g = tabla(30, 26), cx = 14, medios = [4, 7, 9, 10, 11, 11, 11, 12, 12, 12, 12, 12];
  for (let y = 0; y < 18; y++) {
    const medio = medios[y] ?? 13;
    caja(g, cx - medio, 1 + y, medio * 2, 1, y === 13 || y === 14 ? 'C' : 'D');
  }
  for (let x = -13; x < 13; x++) {                          // la caída: el borde de abajo no es recto
    const cae = Math.abs(x + 0.5) > 9 ? 4 : Math.abs(x + 0.5) > 5 ? 2 : 1;
    caja(g, cx + x, 19, 1, cae, 'D'); pon(g, cx + x, 18 + cae, 'u');
  }
  for (let y = 4; y < 21; y++) {                            // los dos pliegues, que se abren hacia abajo
    const d = Math.floor((y - 4) / 3);
    pon(g, cx - 3 - d, y, 'u'); pon(g, cx + 4 + d, y, 'u');
    if (y > 8 && y % 3 === 0) pon(g, cx - 2 - d, y, 'C');
  }
  caja(g, cx - 13, 13, 2, 9, 'u');                          // sombra del lado de atrás
  contorno(g);
  return pieza(g, cx, 1);
}
/** Ancla: centro de los hombros (la fila de arriba del torso). */
export const MANTA: Pieza = manta();

/**
 * `color: true` (V15 A3): tabla fija para `pegar` que saca del tinte del ambiente la camisa (rojo desteñido `d`) y la
 * barba (`a`, `i`), como emisivos. En `gris` todo lo demás se apaga y el viejo sigue siendo él, no un alma más.
 */
export const VIVO: Uint8Array = (() => {
  const t = new Uint8Array(64);
  for (let i = 0; i < 64; i++) t[i] = i;
  t[idx('e')] = emi('d'); t[idx('d')] = emi('d'); t[idx('a')] = emi('a'); t[idx('i')] = emi('i');
  return t;
})();
