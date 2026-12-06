// Acto II · El invierno (encargo V12b), primera parte: los dos exteriores, P2.1 (la helada) y P2.4 (el entierro).
import type { Lienzo } from '../nucleo/tipos';
import { bandas, pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import { entre, paso, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { golpe } from '../tiempo/camara';
import { copos, ventisca, type OpcionesCopos } from '../efectos/nieve';
import { exterior, type EstadoExterior } from '../escenarios/cabana';
import { campo } from '../escenarios/afuera';
import { cabanaLejos, tumbaGrande, type OpcionesTumba } from '../escenarios/tumba_grande';
import { anclasFamilia, luciaNina, VAIVEN, type OpcionesNina } from '../personajes/familia';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { PALA } from '../personajes/objetos_2';
import { luzOvalo } from './acto2_luz';

// ── P2.1 · 4 s · L lateral, exterior ───────────────────────────────────────────────────────────────
// Se ve: la misma cabaña bajo una ventisca. El arroyo se congela de orilla a orilla. Una rama gruesa se
//   quiebra y cae. La pila de leña es la mitad; el montón de carbón está apagado y blanco.
// Se entiende: llegó un invierno que rompe todo, y se acaba la leña.
/** Golpes (ms): el hielo avanza en 5 pasos · la rama cruje (sacudida de 1 px) · cae · queda en la nieve. */
export const G21 = { hielo: [300, 2300], cruje: 2150, cae: [2350, 2850] };
const HELADA: EstadoExterior = { tiempo: 'ventisca', t: 0, lena: 1, carbonera: false, hielo: 0, rama: 0 };

export function dibujarP21(l: Lienzo, t: number): void {
  l.cam.x = golpe(t, G21.cruje, 220, 1, 3);
  l.cam.y = golpe(t, G21.cae[1], 160, 1, 5);                 // el golpe sordo de la rama en la nieve
  HELADA.t = t;
  HELADA.hielo = Math.floor(entre(t, G21.hielo[0], G21.hielo[1]) * 5);
  HELADA.rama = entre(t, G21.cae[0], G21.cae[1]);
  exterior(l, HELADA);
  luzBase(l, 2);
  ventisca(l, t, 0.8, -1);
}

// ── P2.4 · 4 s · L lateral, exterior ───────────────────────────────────────────────────────────────
// Se ve: en la nieve, un montículo de piedras con una cruz de dos palos; el chal verde está atado a la cruz
//   y el viento lo sacude. El hombre, de pie, con una pala; la niña a su lado, de bufanda amarilla. La nieve
//   sube y va tapando las piedras.
// Se entiende: la enterraron; quedan dos.
/**
 * Golpes (ms): general (la tumba delante, los dos detrás, la cabaña lejos) · corte al cerrado ×2 sobre la cruz y los dos ·
 * él agacha la cabeza · ella se le arrima y se le abraza a la pierna (como en P1.2).
 */
export const G24 = { cerca: 1400, agacha: 1700, arrima: [2000, 2600], abraza: 2600, aprieta: 2900 };
/**
 * V15 A11: la tumba grande en primer término (M, sin flores), los dos detrás, a escala M, y la cabaña lejos y chica tras
 * la ventisca, con su ventana encendida. Así ningún hombre sale más alto que su casa.
 */
export const TUMBA_24 = { x: 62, y: 390 }, CABANA_24 = { x: 30, y: 336 }, CERCA_24 = { x: 100, y: 336 };
export const PISO_24 = 362, PADRE_24 = 112, NINA_24 = 140;
const EL: OpcionesLenador = { espejo: true, pose: 'de_pie', cuadro: 0, ojos: 'angustia' };
const HIJA: OpcionesNina = { espejo: true, pose: 'de_pie', ojos: 'neutro', punta: 0 };
const HOJA: OpcionesPegar = { recorte: { x: 0, y: 0, w: 11, h: 38 } };
const RACHA: OpcionesCopos = { cantidad: 46, viento: 150, rayas: true, capas: 2 };
const LOSA: OpcionesTumba = { viento: true, nieve: 0.5, t: 0, flores: 0 };

export function dibujarP24(l: Lienzo, t: number): void {
  bandas(l, 0, CABANA_24.y + 4, 'Ffqqqaa', 20);                       // el cielo de ventisca
  campo(l, CABANA_24.y, -10, 220, 0);                                  // la nieve hasta el horizonte, lisa
  cabanaLejos(l, CABANA_24.x, CABANA_24.y, true);
  luzBase(l, 2);
  ventisca(l, t, 0.75, 1);                                             // la cortina: la cabaña queda detrás; los dos y la cruz, nítidos
  pegar(l, PALA, PADRE_24 - 26, PISO_24 - 37, HOJA);                   // la pala, clavada junto al montículo
  EL.ojos = t < G24.agacha ? 'angustia' : 'cerrados';
  lenador(l, PADRE_24, PISO_24, EL);
  const va = suave(entre(t, G24.arrima[0], G24.arrima[1]));
  HIJA.punta = VAIVEN[paso(t, 160, 4)];
  HIJA.pose = t < G24.arrima[0] ? 'de_pie' : t < G24.abraza ? 'andar' : 'abrazo_pierna';
  HIJA.cuadro = t < G24.abraza ? paso(t - G24.arrima[0], 100, 6) : t < G24.aprieta ? 0 : 1;
  HIJA.ojos = t < G24.abraza ? 'neutro' : 'cerrado';
  const nx = Math.round(NINA_24 - va * 11);
  luciaNina(l, nx, PISO_24, HIJA);
  LOSA.t = t; LOSA.nieve = 0.5 + 0.5 * entre(t, 0, 4000);              // la nieve sube y va tapando las piedras
  tumbaGrande(l, TUMBA_24.x, TUMBA_24.y, LOSA);
  const a = anclasLenador(PADRE_24, PISO_24, EL), b = anclasFamilia('nina', nx, PISO_24, HIJA);
  luzOvalo(l, a.ojosX + 3, a.ojosY + 2, 9, 8, 3);                      // las dos caras, a luz 3 (B1)
  luzOvalo(l, b.ojoX - 1, b.ojoY + 1, 9, 8, 3);
  copos(l, t, RACHA);
  if (t >= G24.cerca) acercar(l, CERCA_24.x, CERCA_24.y);
}
