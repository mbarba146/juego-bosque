// Figuras de dos (encargo V05): se dibujan juntas para que las manos, las capas y la bufanda caigan en su sitio.
//   reencuentro(l, x, y, fase, cuadro)  → P7.5: él ofrece el conejo, ella le cierra los dedos, se abrazan
//   anudar(l, x, y, cuadro)             → P1.4: la madre, de rodillas, le anuda la bufanda a la niña y la besa
// Sin memoria nueva dentro de `dibujar`: las opciones son objetos del módulo.
import { linea, punto, rect } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { VAIVEN } from './bufanda';
import {
  anclasFamilia, bufandaPunta, esposa, luciaAdulta, pintaCuadro, type AnclasFamilia, type OpcionesAdulta, type OpcionesEsposa, type OpcionesFamilia, type OpcionesNina,
} from './familia';
import { lenador, type OpcionesLenador } from './lenador';
import type { Cuadro } from './familia_trazo';
import { OJOS_ADULTA, TESTA_ADULTA } from './lucia_adulta';
import { ABRAZO_X, ADULTA_TODO, DEDOS_X } from './lucia_adulta_2';
import { OJOS_NINA } from './lucia_nina';
import { NINA_ANUDAR } from './lucia_nina_2';

export type Fase = 'ofrecer' | 'cerrar' | 'abrazo';
export interface OpcionesDuo {
  /** Cuadro del vaivén de la punta (0..3) mientras cuelga; pásale `paso(t, 260, 4)`. */
  vaiven?: number;
  /** Ella sin teñir por el ambiente. */
  emisivo?: boolean;
  /** Todo en silueta (para sombras y pruebas). */
  remapa?: Uint8Array;
}
const EL: OpcionesLenador = {}, ELLA: OpcionesAdulta = {}, HIJA: OpcionesNina = {}, MADRE: OpcionesEsposa = {}, SUELTA: OpcionesFamilia = {};
const A: AnclasFamilia = { manoX: 0, manoY: 0, lejosX: 0, lejosY: 0, nudoX: 0, nudoY: 0, ojoX: 0, ojoY: 0, coronillaX: 0, coronillaY: 0 };
const B: AnclasFamilia = { ...A };
const SIN: OpcionesDuo = {};
/** La vuelta de la bufanda, arrebujada bajo la barbilla: va pegada a la cabeza que se repinta en el abrazo. */
const CUELLO = ['..kyyyyyyyyyk..', '..koyyyyyoyyk..', '..koyyyyyoyyk..', '..koooooooook..', '...kkkkkkkkk...'];
/**
 * La cabeza de ella sola, en el sitio de cada cuadro del abrazo: se repinta ENCIMA del brazo de él cuando ya la
 * apoya en su hombro (cuadros 3–5), para que se le vea la cara sin tapar la de él (V15).
 */
const CABEZA_ABRAZO: Cuadro[] = ADULTA_TODO.abrazo.map((c) => ({
  ...c, m: [...TESTA_ADULTA.m, ...CUELLO], ax: TESTA_ADULTA.ax - c.coronilla[0], ay: -c.coronilla[1], ojos: true, punta: false,
}));

/**
 * El reencuentro (P7.5). (x, y) = los pies de ÉL, que mira a la derecha; ella queda a su derecha, mirándolo.
 * `ofrecer` (3 cuadros): él alza el conejo en la palma y ella espera · `cerrar` (4): ella le cierra los dedos ·
 * `abrazo` (6): él de fondo, ella, el brazo de él por encima y, al final, la punta de la bufanda en su hombro.
 */
export function reencuentro(l: Lienzo, x: number, y: number, fase: Fase, cuadro: number, o: OpcionesDuo = SIN): void {
  const k = Math.max(0, Math.floor(cuadro)), abrazo = fase === 'abrazo', kk = Math.min(k, 5);
  EL.edad = 'erguido'; EL.espejo = false; EL.remapa = o.remapa;
  EL.pose = abrazo ? 'abrazo' : 'ofrecer_conejo'; EL.cuadro = fase === 'cerrar' ? 2 : k;
  EL.ojos = abrazo ? undefined : fase === 'cerrar' && k >= 2 ? 'llanto' : 'neutro';
  EL.capa = abrazo ? 'fondo' : 'todo';
  lenador(l, x, y, EL);
  ELLA.espejo = true; ELLA.emisivo = o.emisivo; ELLA.remapa = o.remapa; ELLA.cuadro = fase === 'ofrecer' ? 0 : k;
  ELLA.pose = abrazo ? 'abrazo' : fase === 'cerrar' ? 'cerrar_dedos' : 'manos_pecho';
  if (fase === 'ofrecer') ELLA.cuadro = 2;
  ELLA.ojos = abrazo ? (kk >= 3 ? 'cerrado' : 'sonrie') : fase === 'cerrar' && k >= 2 ? 'sonrie' : 'neutro';
  ELLA.punta = VAIVEN[(o.vaiven ?? 0) & 3];
  const ex = x + (abrazo ? ABRAZO_X[kk] : DEDOS_X);
  luciaAdulta(l, ex, y, ELLA);
  if (!abrazo) return;
  EL.capa = 'brazo';
  lenador(l, x, y, EL);
  if (kk >= 3) pintaCuadro(l, CABEZA_ABRAZO[kk], OJOS_ADULTA, ex, y, ELLA);
  anclasFamilia('adulta', ex, y, ELLA, A);
  SUELTA.espejo = true; SUELTA.emisivo = o.emisivo; SUELTA.remapa = o.remapa;
  if (kk >= 3) bufandaPunta(l, A.coronillaX - 4, A.coronillaY + 17, 1, SUELTA);   // cuelga del nudo, entre los dos
  else bufandaPunta(l, A.nudoX, A.nudoY, kk === 0 ? VAIVEN[(o.vaiven ?? 0) & 3] : 2, SUELTA);
}

/** Una banda de bufanda suelta entre dos puntos: 4 px `y` con sombra `o` y contorno. */
function banda(l: Lienzo, x0: number, y0: number, x1: number, y1: number): void {
  linea(l, x0, y0 - 1, x1, y1 - 1, 'k'); linea(l, x0, y0 + 4, x1, y1 + 4, 'k');
  for (let i = 0; i < 4; i++) linea(l, x0, y0 + i, x1, y1 + i, i === 3 ? 'o' : 'y');
}
/** Un cabo de la bufanda que cuelga `n` px desde (x, y): 4 px de ancho, sombra `o` a la derecha y fleco abajo. */
function cabo(l: Lienzo, x: number, y: number, n: number): void {
  rect(l, x - 1, y, 6, n + 1, 'k');
  rect(l, x, y, 3, n, 'y'); rect(l, x + 3, y, 1, n, 'o');
  punto(l, x + 1, y + n - 1, 'k'); punto(l, x + 3, y + n - 1, 'k');
}

/** Distancia de la madre a la niña en `anudar`. */
export const ANUDAR_X = 23;
/**
 * Anudar la bufanda (P1.4). (x, y) = los pies de la NIÑA, que mira a la izquierda con el conejo en las manos; la
 * madre queda de rodillas a su izquierda. Cuadros 0–5: trae la bufanda larga, primera vuelta, segunda, el nudo, lo
 * aprieta, las manos en sus hombros. Cuadros 6 y 7: se inclina y le besa la frente. `vaiven`: la punta de la
 * bufanda de la niña se mece (pásale `paso(t, 260, 4)`), en cuanto la lleva entera.
 */
export function anudar(l: Lienzo, x: number, y: number, cuadro: number, o: OpcionesDuo = SIN): void {
  const k = Math.max(0, Math.min(7, Math.floor(cuadro)));
  MADRE.espejo = false; MADRE.remapa = o.remapa; MADRE.pose = k < 6 ? 'anudar' : 'beso'; MADRE.cuadro = k < 6 ? k : k - 6;
  MADRE.ojos = k === 7 ? 'cerrado' : k >= 5 ? 'sonrie' : 'neutro';
  HIJA.espejo = true; HIJA.emisivo = false; HIJA.remapa = o.remapa; HIJA.pose = 'conejo'; HIJA.cuadro = 0;
  HIJA.ojos = k === 7 ? 'cerrado' : k >= 4 ? 'sonrie' : 'neutro'; HIJA.punta = VAIVEN[(o.vaiven ?? 0) & 3];
  anclasFamilia('esposa', x - ANUDAR_X, y, MADRE, A);
  anclasFamilia('nina', x, y, HIJA, B);
  pintaCuadro(l, NINA_ANUDAR[k === 0 ? 0 : k < 4 ? 1 : 2], OJOS_NINA, x, y, HIJA);
  const suelta = !o.remapa && k < 4;
  if (suelta) {                                            // lo que va de mano a mano o de la mano al cuello
    if (k === 0) banda(l, A.manoX - 1, A.manoY - 2, A.lejosX + 1, A.lejosY - 2);
    if (k === 1) banda(l, A.manoX, A.manoY - 2, B.nudoX - 1, B.nudoY - 3);
    if (k === 2) banda(l, A.lejosX, A.lejosY - 2, B.nudoX - 1, B.nudoY - 2);
  }
  esposa(l, x - ANUDAR_X, y, MADRE);
  if (suelta) {                                            // los cabos que cuelgan, por delante de la madre
    if (k === 0) { cabo(l, A.manoX - 3, A.manoY + 2, 18); cabo(l, A.lejosX + 1, A.lejosY + 2, 15); }   // V15 A13: más larga
    if (k === 1) cabo(l, A.manoX - 2, A.manoY + 2, 16);
    if (k === 2) cabo(l, A.lejosX - 2, A.lejosY + 2, 12);
    if (k === 3) { cabo(l, A.manoX - 3, A.manoY + 2, 5); cabo(l, A.manoX + 2, A.manoY + 2, 3); }
  }
}
