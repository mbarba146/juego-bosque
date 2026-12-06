// Acto I (encargo V12a), tercera parte: P1.5 (la cena de los tres y el primer copo).
import type { Lienzo } from '../nucleo/tipos';
import { rect } from '../nucleo/bufer';
import { luzCaja, vineta } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, mezcla, paso, suave } from '../nucleo/ruido';
import { pan } from '../tiempo/camara';
import { BANCO_1, BANCO_2, HUECO_VENTANA, interior, MESA, primerTermino, SUELO_Y, type EstadoInterior } from '../escenarios/cabana';
import { esposa, luciaNina, type OpcionesEsposa, type OpcionesNina } from '../personajes/familia';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { objeto } from '../personajes/objetos_2';
import { AUX, limpiaAux, lumbreHogar, SILUETA, sombras } from './acto1_luz';

// ── P1.5 · 4 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: los tres cenan en la mesa junto a la lumbre y ríen; en la pared, tres sombras juntas. La cámara
//   sube a la ventana: afuera cae el primer copo de nieve.
// Se entiende: son felices; algo empieza a cambiar afuera. (Estampa 3: la cena.)
/** Golpes (ms): la cena y las risas · la cámara sube · un copo · cinco copos (la escarcha sale en los últimos 800). */
export const G15 = { sube: [1300, 2500], copo: 2300, cinco: 3100 };
/** Cuánto más abajo empieza la cámara (la mesa al centro) antes de subir a la ventana. */
export const BAJA_15 = 40;
const CASA: EstadoInterior = { t: 0, afuera: 'atardecer', copos: 0, primerTermino: false };
const COPO = emi('j');
const EL: OpcionesLenador = { pose: 'sentado', ojos: 'sonrie' };
const ELLA: OpcionesEsposa = { pose: 'sentada', ojos: 'sonrie', espejo: true }, HIJA: OpcionesNina = { pose: 'comer' };

function familiaP15(l: Lienzo, t: number, sil: boolean): void {
  const tabla = sil ? SILUETA : undefined, risa = paso(t, 250, 4);          // risas alternadas: él, ella, la niña
  EL.remapa = tabla; lenador(l, BANCO_1.x, SUELO_Y - (risa === 0 ? 1 : 0), EL);
  ELLA.remapa = tabla; ELLA.cuadro = risa === 2 ? 1 : 0; esposa(l, BANCO_2.x, SUELO_Y, ELLA);
  HIJA.remapa = tabla; HIJA.cuadro = paso(t, 200, 4); HIJA.ojos = 'sonrie'; luciaNina(l, MESA.x + 4, SUELO_Y, HIJA);
  if (sil) return;
  objeto(l, 'plato_lleno', MESA.x - 16, MESA.y); objeto(l, 'plato_lleno', MESA.x + 18, MESA.y);
}

export function dibujarP15(l: Lienzo, t: number): void {
  l.cam.y = pan(t, G15.sube[0], G15.sube[1], BAJA_15, 0);
  CASA.t = t; CASA.copos = t >= G15.cinco ? 5 : t >= G15.copo ? 1 : 0;
  rect(l, 0, 448, 207, BAJA_15, 'c');
  interior(l, CASA);
  familiaP15(l, t, false);
  primerTermino(l);
  lumbreHogar(l, t, 180, 2, 2);
  limpiaAux(); familiaP15(AUX, t, true);
  sombras(l);
  // el primer copo: grande y lento, solo, dentro del vidrio; el cuarto se apaga un poco y la mirada sube a la ventana
  const cae = entre(t, G15.copo, G15.copo + 1500), v = HUECO_VENTANA;
  if (cae > 0 && cae < 1) rect(l, v.x + 15 + Math.round(Math.sin(cae * 5) * 2), v.y + 2 + Math.round(cae * (v.h - 6)), 2, 2, COPO);
  const cierra = suave(entre(t, G15.copo - 300, G15.copo + 500));
  if (cierra > 0) vineta(l, v.x + (v.w >> 1), v.y + (v.h >> 1) - l.cam.y, mezcla(260, 64, cierra), 230);
  for (let k = 0; k < 4; k++) luzCaja(l, 0, 418 + k * 8, 207, 80, 0);         // el piso se pierde en lo oscuro, abajo
}
