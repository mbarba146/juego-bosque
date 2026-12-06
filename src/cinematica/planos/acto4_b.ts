// Acto IV (encargo V12d), segunda parte: el olvido en dos pasos, en el mismo encuadre.
// P4.2 (olvida a la madre) y P4.3 (olvida a la hija). Dentro de cada luz dorada se ve la escena que pierde.
// V15 lote 09 (B23): en P4.3, cerrado ×2 de las dos cabezas para la palmada, que es seca.
import type { Lienzo } from '../nucleo/tipos';
import { luzBase } from '../nucleo/luz';
import { acercar } from '../nucleo/zoom';
import { entre, mezcla, suave } from '../nucleo/ruido';
import { lazada, luzVuela, PT, resplandorPecho, type OpcionesLazada } from '../efectos/dorado';
import { estampa } from '../efectos/estampa';
import { astillas } from '../efectos/vaho_humo';
import { puesto, TOCON_CORTAR, type EstadoPuesto } from '../escenarios/purgatorio';
import { luciaNina, type OpcionesNina } from '../personajes/familia';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { fuenteEstampa, RECORTE_ESTAMPA, type Recuerdo } from './acto1';

/** El encuadre de los dos planos: la pila a la izquierda, el poste, el tocón al centro; él a la derecha del tocón y la niña detrás de él. */
export const CAM_OLVIDO = 22;
export const PADRE = { x: TOCON_CORTAR.x + 23, y: 350 }, NINA = { x: TOCON_CORTAR.x + 50, y: 350 };
/** Radio al que la estampa se reconoce (regla de la ola 1: ≥ 24 durante 1 s). */
export const RADIO_ESTAMPA = 26;
/** Donde se detiene la luz, sobre el tocón y delante de sus ojos, y por dónde se va: a la izquierda, entre los árboles. */
export const FLOTA = { x: TOCON_CORTAR.x - 14, y: 256 };
const HUIDA: readonly number[] = [FLOTA.x, FLOTA.y, FLOTA.x - 40, FLOTA.y - 34, FLOTA.x - 78, FLOTA.y - 8, FLOTA.x - 128, FLOTA.y - 52];
export interface GolpesLuz { brilla: number; sale: number; quieta: number; vuela: number; fuera: number }

/** La luz que sale del pecho con su estampa dentro: crece, se queda quieta ≥ 1 s, se achica y se va volando. */
function recuerdo(l: Lienzo, t: number, g: GolpesLuz, cual: Recuerdo, pechoX: number, pechoY: number): void {
  if (t < g.brilla || t >= g.fuera) return;
  if (t < g.sale) { resplandorPecho(l, pechoX, pechoY, entre(t, g.brilla, g.sale)); return; }
  const f = fuenteEstampa(cual), c = RECORTE_ESTAMPA[cual];
  if (t < g.vuela) {
    const p = suave(entre(t, g.sale, g.quieta));
    if (p < 1) resplandorPecho(l, pechoX, pechoY, 1 - p);
    estampa(l, Math.round(mezcla(pechoX, FLOTA.x, p)), Math.round(mezcla(pechoY, FLOTA.y, p)), mezcla(3, RADIO_ESTAMPA, p), f, t, c);
    return;
  }
  const p = entre(t, g.vuela, g.fuera);
  luzVuela(l, HUIDA, p * p, t, 1, 0);
  estampa(l, PT.x, PT.y, mezcla(RADIO_ESTAMPA, 5, Math.min(1, p * 2.2)), f, t, c);
}

// ── P4.2 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: el hombre parte leña. De su pecho sale una luz dorada; dentro de la luz se ve, en pequeño, a la mujer
//   del chal verde anudando la bufanda. La luz se aleja flotando hacia la izquierda, entre los árboles. El
//   hombre se detiene, se lleva la mano al pecho y mira alrededor, desconcertado. La niña levanta hacia él la
//   punta de su bufanda; él la mira sin entender, pero le sonríe y le revuelve el pelo como antes. En su
//   muñeca brilla un hilo dorado.
// Se entiende: acaba de perder un recuerdo (el de la madre); todavía conoce a su hija.
/** Golpes (ms): un hachazo · la luz sale y se queda quieta · mano al pecho (3) · pausa · la luz se va · ella alza la punta · él voltea, no entiende · sonríe y le revuelve el pelo. */
export const G42 = {
  hacha: 130, luz: { brilla: 750, sale: 900, quieta: 1300, vuela: 2350, fuera: 3000 } as GolpesLuz,
  pecho: [1300, 1500, 1700], punta: [2750, 2950], voltea: 3100, sonrie: 3450, palmada: [3450, 3600, 3750],
};
const SITIO: EstadoPuesto = { t: 0, mostrador: 0, lena: 2, hogar: false };
const EL: OpcionesLenador = { lazada: true }, HIJA: OpcionesNina = { espejo: true }, HILO: OpcionesLazada = { rx: 2, ry: 3, cabo: 2 };

export function dibujarP42(l: Lienzo, t: number): void {
  const g = G42, k = Math.floor(t / g.hacha);
  l.cam.x = CAM_OLVIDO;
  SITIO.t = t; SITIO.lena = 2;
  puesto(l, SITIO);
  EL.espejo = t < g.voltea; EL.ojos = 'neutro'; EL.mira = undefined;
  if (k < 5) { EL.pose = 'hachazo'; EL.cuadro = k; }
  else if (t < g.pecho[0]) { EL.pose = 'hachazo'; EL.cuadro = 4; }
  else if (t < g.voltea) { EL.pose = 'mano_pecho'; EL.cuadro = t < g.pecho[1] ? 0 : t < g.pecho[2] ? 1 : t < g.luz.vuela ? 2 : 1; EL.ojos = 'angustia'; }
  else if (t < g.sonrie) { EL.pose = 'mano_pecho'; EL.cuadro = 1; EL.ojos = 'angustia'; }
  else { EL.pose = 'palmada'; EL.cuadro = t < g.palmada[1] ? 0 : t < g.palmada[2] ? 1 : 2; EL.ojos = 'sonrie'; }
  HIJA.pose = t < g.punta[0] ? 'de_pie' : 'alzar_punta'; HIJA.cuadro = t < g.punta[0] ? 0 : t < g.punta[1] ? 0 : 1;
  HIJA.ojos = t >= g.sonrie ? 'sonrie' : undefined;
  luciaNina(l, NINA.x, NINA.y, HIJA);
  lenador(l, PADRE.x, PADRE.y, EL);
  luzBase(l, 4);
  if (k === 3 || k === 4) astillas(l, TOCON_CORTAR.x, TOCON_CORTAR.y - 18, t - 3 * g.hacha, 7, -1);
  const a = anclasLenador(PADRE.x, PADRE.y, EL);
  lazada(l, a.munecaX, a.munecaY, t, HILO);
  recuerdo(l, t, g.luz, 'bufanda', a.pechoX, a.pechoY);
}

// ── P4.3 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la pila de leña es más alta. Otra luz dorada sale del pecho del hombre; dentro se ven unas manos que
//   entregan un conejo de madera. Se va hacia la izquierda. La niña le jala la manga y le enseña el conejo de
//   madera. Él la mira con ojos vacíos, le da una palmada amable en la cabeza, como a una niña ajena, y vuelve
//   a su tronco. La niña se queda sola con el conejo en las manos.
// Se entiende: con el segundo recuerdo perdido ya no reconoce a su hija.
/**
 * Golpes (ms): un hachazo · la luz del conejo sale y se queda · se va (a él se le vacían los ojos) · ella le jala la
 * manga · él voltea: CORTE a cerrado ×2 de las dos cabezas · ella enseña el conejo · una palmada seca (alza, toca, y la
 * mano se va: no se queda en el pelo) · él la mira, vacío · CORTE: vuelve al tronco · ella baja los brazos.
 */
export const G43 = {
  hacha: 120, luz: { brilla: 650, sale: 800, quieta: 1150, vuela: 2200, fuera: 2800 } as GolpesLuz,
  vacio: 2200, jala: [2500, 2700], voltea: 2900, ensena: 3050, palmada: [3450, 3580, 3700], vuelve: 4150, baja: 4450,
};
/** V15 B23: el cerrado ×2 (de `voltea` a `vuelve`): el punto entre las dos cabezas, en el mundo. */
export const CERRADO_43 = { x: TOCON_CORTAR.x + 36, y: 306 };

export function dibujarP43(l: Lienzo, t: number): void {
  const g = G43, k = Math.floor(t / g.hacha), k2 = Math.floor((t - g.vuelve - 150) / g.hacha), cerca = t >= g.voltea && t < g.vuelve;
  l.cam.x = cerca ? CERRADO_43.x - 103 : CAM_OLVIDO;
  SITIO.t = t; SITIO.lena = 4;
  puesto(l, SITIO);
  EL.espejo = t < g.voltea || t >= g.vuelve; EL.ojos = t < g.vacio ? 'neutro' : 'vacio'; EL.mira = undefined;
  if (k < 5) { EL.pose = 'hachazo'; EL.cuadro = k; }
  else if (t < g.luz.sale) { EL.pose = 'hachazo'; EL.cuadro = 4; }
  else if (t < g.palmada[0]) { EL.pose = 'de_pie'; EL.cuadro = 0; }
  else if (t < g.palmada[2]) { EL.pose = 'palmada'; EL.cuadro = t < g.palmada[1] ? 0 : 1; }   // seca: alza y toca, una vez
  else if (t < g.vuelve) { EL.pose = 'de_pie'; EL.cuadro = 0; }
  else { EL.pose = 'hachazo'; EL.cuadro = k2 < 0 ? 0 : k2 % 9 < 5 ? k2 % 9 : 4; }
  if (t < g.jala[0]) { HIJA.pose = 'conejo'; HIJA.cuadro = 0; }
  else if (t < g.ensena) { HIJA.pose = 'jalar_manga'; HIJA.cuadro = t < g.jala[1] ? 0 : 1; }
  else { HIJA.pose = 'conejo'; HIJA.cuadro = t < g.baja ? 1 : 2; }
  HIJA.ojos = undefined;
  luciaNina(l, NINA.x - (t >= g.jala[0] && t < g.ensena ? 8 : 0), NINA.y, HIJA);
  lenador(l, PADRE.x, PADRE.y, EL);
  luzBase(l, 4);
  if (k === 3 || k === 4) astillas(l, TOCON_CORTAR.x, TOCON_CORTAR.y - 18, t - 3 * g.hacha, 7, -1);
  if (k2 >= 3 && k2 % 9 >= 3 && k2 % 9 <= 4) astillas(l, TOCON_CORTAR.x, TOCON_CORTAR.y - 18, t - g.vuelve - 150 - (k2 - (k2 % 9) + 3) * g.hacha, 7, -1);
  const a = anclasLenador(PADRE.x, PADRE.y, EL);
  lazada(l, a.munecaX, a.munecaY, t, HILO);
  recuerdo(l, t, g.luz, 'conejo', a.pechoX, a.pechoY);
  if (cerca) acercar(l, 103, CERRADO_43.y);
}
