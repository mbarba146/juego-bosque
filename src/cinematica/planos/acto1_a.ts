// Acto I · La lumbre (encargo V12a), primera parte: P1.1 (la cabaña en otoño) y P1.2 (la familia).
import type { Lienzo } from '../nucleo/tipos';
import { luzBase, luzCaja, luzRedonda } from '../nucleo/luz';
import { remapa } from '../nucleo/paleta_cine';
import { entre, mezcla, paso, suave } from '../nucleo/ruido';
import { pan } from '../tiempo/camara';
import { hojas, type OpcionesHojas } from '../efectos/nieve';
import { exterior, HUECO_PUERTA, interior, PANEO, primerTermino, SUELO_Y, VENTANA_EXT, type EstadoExterior, type EstadoInterior } from '../escenarios/cabana';
import { esposa, luciaNina, type OpcionesEsposa, type OpcionesNina } from '../personajes/familia';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { objeto } from '../personajes/objetos_2';
import { AUX, limpiaAux, lumbreHogar, SILUETA, sombras } from './acto1_luz';

// ── P1.1 · 5 s · L lateral, exterior ───────────────────────────────────────────────────────────────
// Se ve: atardecer de otoño. Una cabaña chica entre árboles altos, con la ventana encendida y humo en la
//   chimenea. Junto a ella, una pila de leña, un montón de carbón que humea y un arroyo que corre en primer
//   término. Hojas que caen.
// Se entiende: aquí vive alguien que trabaja la madera; es un hogar.
/** Golpes (ms): las copas, quietas · la cámara baja 120 px · la cabaña, quieta (el fundido sale por la ventana). */
const G11 = { baja: 500, llega: 3400 };
const OTONO: EstadoExterior = { tiempo: 'otono', t: 0 };
const HOJAS: OpcionesHojas = { cantidad: 20 };

export function dibujarP11(l: Lienzo, t: number): void {
  l.cam.y = pan(t, G11.baja, G11.llega, PANEO, 0);
  OTONO.t = t;
  exterior(l, OTONO);
  luzBase(l, 3);
  luzRedonda(l, VENTANA_EXT.x, VENTANA_EXT.y, 46 + (Math.floor(t / 250) & 1));   // la ventana encendida alumbra el patio
  hojas(l, t, HOJAS);
}

// ── P1.2 · 5 s · M lateral, interior ───────────────────────────────────────────────────────────────
// Se ve: junto a la chimenea, una mujer de chal verde mueve una olla. Se abre la puerta y entra el hombre,
//   joven y de barba castaña, con una carga de leña. Una niña de trenzas corre hacia él y se le abraza a la
//   pierna. Sobre la puerta cuelga una escopeta. En la pared, las tres sombras, grandes, se juntan en una sola.
// Se entiende: padre, madre e hija; se quieren.
/** Golpes (ms). Un gesto por vez: puerta · él entra · ella corre · él deja la leña · abrazo · palmada · la madre voltea. */
const G12 = {
  puerta: [350, 750], entra: [700, 1900], mira: 850, corre: [1150, 2050], deja: [1950, 2450],
  aprieta: 2300, palmada: [2800, 3175], voltea: [3300, 3675], madreVa: [3700, 4500],
};
const PADRE_X0 = 186, PADRE_X = 128, NINA_X0 = 88, NINA_X = PADRE_X - 17, MADRE_X = 60, MADRE_X1 = 90;
const CASA: EstadoInterior = { t: 0, afuera: 'atardecer', puerta: 0, primerTermino: false };
/** Todavía no lleva la bufanda (se la anudan en P1.4): la vuelta del cuello pasa a ser el cuello del vestido. */
const SIN_BUFANDA = remapa({ y: 'x', o: 'D' });
const EL: OpcionesLenador = { espejo: true }, ELLA: OpcionesEsposa = {}, HIJA: OpcionesNina = {};

/** Los tres, en su instante; `sil` los pinta en silueta (para las sombras de la pared). */
function familiaP12(l: Lienzo, t: number, sil: boolean): void {
  const tabla = sil ? SILUETA : undefined;
  // la madre: mueve la olla; al final voltea, sonríe y se acerca a los dos
  const va = suave(entre(t, G12.madreVa[0], G12.madreVa[1]));
  ELLA.remapa = tabla; ELLA.espejo = t < G12.madreVa[0];
  if (t < G12.voltea[0]) { ELLA.pose = 'mover_olla'; ELLA.cuadro = paso(t, 180, 4); ELLA.ojos = 'neutro'; }
  else if (t < G12.madreVa[0]) { ELLA.pose = 'voltear'; ELLA.cuadro = Math.min(2, Math.floor((t - G12.voltea[0]) / 125)); ELLA.ojos = 'sonrie'; }
  else { ELLA.pose = 'de_pie'; ELLA.cuadro = paso(t, 900, 2); ELLA.ojos = 'sonrie'; }
  esposa(l, mezcla(MADRE_X, MADRE_X1, va), SUELO_Y, ELLA);
  // el padre: entra cargando, deja la leña, le revuelve el pelo
  const pe = entre(t, G12.entra[0], G12.entra[1]), px = mezcla(PADRE_X0, PADRE_X, pe);
  EL.remapa = tabla; EL.ojos = t >= G12.mira + 300 ? 'sonrie' : 'neutro';
  if (t < G12.entra[1]) { EL.pose = 'cargar'; EL.cuadro = Math.floor((t - G12.entra[0]) / 83); }
  else if (t < G12.palmada[0]) { EL.pose = 'dejar_carga'; EL.cuadro = Math.max(0, Math.min(3, Math.floor((t - G12.deja[0]) / 125))); }
  else { EL.pose = 'palmada'; EL.cuadro = t < G12.palmada[1] ? Math.floor((t - G12.palmada[0]) / 125) : 1 + (paso(t, 250, 2)); }
  if (t >= G12.entra[0]) lenador(l, px, SUELO_Y, EL);
  if (!sil && t >= G12.deja[1]) objeto(l, 'atado_lena', PADRE_X + 24, SUELO_Y + 1);
  // la niña: lo ve, corre y se le abraza a la pierna
  const ce = entre(t, G12.corre[0], G12.corre[1]);
  HIJA.remapa = tabla ?? SIN_BUFANDA; HIJA.ojos = t >= G12.mira ? 'sonrie' : 'neutro'; HIJA.punta = -1;
  if (t < G12.corre[0]) { HIJA.pose = 'de_pie'; HIJA.cuadro = paso(t, 900, 2); }
  else if (t < G12.corre[1]) { HIJA.pose = 'correr'; HIJA.cuadro = Math.floor((t - G12.corre[0]) / 83) % 6; }
  else { HIJA.pose = 'abrazo_pierna'; HIJA.cuadro = t >= G12.aprieta ? 1 : 0; }
  luciaNina(l, mezcla(NINA_X0, NINA_X, ce), SUELO_Y, HIJA);
}

export function dibujarP12(l: Lienzo, t: number): void {
  CASA.t = t; CASA.puerta = Math.round(3 * entre(t, G12.puerta[0], G12.puerta[1]));
  interior(l, CASA);
  familiaP12(l, t, false);
  primerTermino(l);
  lumbreHogar(l, t, 170, 2, 2);
  if (CASA.puerta > 0) luzCaja(l, HUECO_PUERTA.x - 12, HUECO_PUERTA.y, HUECO_PUERTA.w + 12, HUECO_PUERTA.h + 24, 2);   // la tarde entra por la puerta
  limpiaAux(); familiaP12(AUX, t, true);
  sombras(l);
}
