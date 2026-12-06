// Acto V (encargo V12e), segunda parte: P5.2, él encuentra la carta al talar y algo se le enciende en el ojo.
import type { Lienzo } from '../nucleo/tipos';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { entre, mezcla } from '../nucleo/ruido';
import { dibujar as carta, type OpcionesCarta } from '../detalles/d_carta';
import { dibujar as ojo, type OpcionesOjo } from '../detalles/d_ojo';
import { chispas, lazada, resplandorPecho, type OpcionesLazada } from '../efectos/dorado';
import { astillas } from '../efectos/vaho_humo';
import { CONEJO, puesto, TOCON_CORTAR, type EstadoPuesto } from '../escenarios/purgatorio';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { objeto, type OpcionesObjeto } from '../personajes/objetos_2';

// ── P5.2 · 5 s · M lateral y D ─────────────────────────────────────────────────────────────────────
// Se ve: el leñador parte un leño y cae un papel. Lo desdobla: el conejo dibujado. Detalle de su ojo: adentro
//   se enciende una chispa dorada. Mira el conejo de madera que está sobre el poste, y luego hacia la
//   izquierda, bosque adentro.
// Se entiende: la carta le devuelve algo; reconoce el conejo y sabe hacia dónde ir.
/**
 * Golpes (ms): un hachazo (golpe en el cuadro 3) · del leño cae un papel, en zigzag (6 cuadros) · él se queda
 * quieto, lo mira · se inclina · CORTE: la hoja en sus manos, el conejo se enciende · CORTE: su ojo, la pupila
 * se abre y prende una chispa · CORTE: de la hoja sube una chispa a su pecho · se endereza, mano al pecho ·
 * alza la vista al conejo del poste (pausa) · echa a andar a la izquierda.
 */
export const G52 = {
  hacha: 130, cae: [400, 1000], mira: 1000, inclina: 1200, hoja: 1550, ojo: 2750, vuelve: 4000,
  chispa: [4000, 4350], pecho: 4350, conejo: 4450, anda: 4800, ritmoHoja: 1.7, ritmoOjo: 1.6,
};
/** El mismo encuadre del olvido (P4.2, P4.3): aquí perdió los recuerdos y aquí empieza a volver. */
export const CAM_52 = 22;
export const PADRE_52 = { x: TOCON_CORTAR.x + 19, y: 350 };
/** Donde queda el papel: en el suelo, a la izquierda del tocón, a sus pies. */
export const PAPEL_52 = { x: TOCON_CORTAR.x - 20, y: 351 };
const SITIO: EstadoPuesto = { t: 0, mostrador: 3, rayas: 20, lena: 6, hogar: false };
const EL: OpcionesLenador = { espejo: true, lazada: true, color: true }, PAPEL: OpcionesObjeto = { emisivo: true };   // V15 lote 09: color (camisa y barba, en el gris)
const HILO: OpcionesLazada = { rx: 2, ry: 3, cabo: 2 };
const HOJA: OpcionesCarta = { vista: 'leida' }, OJO: OpcionesOjo = { guion: 'chispa' };

export function dibujarP52(l: Lienzo, t: number): void {
  const g = G52;
  if (t >= g.hoja && t < g.ojo) { carta(l, (t - g.hoja) * g.ritmoHoja, HOJA); return; }
  if (t >= g.ojo && t < g.vuelve) { ojo(l, (t - g.ojo) * g.ritmoOjo, OJO); return; }
  const k = Math.floor(t / g.hacha), despierto = t >= g.pecho;
  let x = PADRE_52.x;
  l.cam.x = CAM_52;
  SITIO.t = t;
  puesto(l, SITIO);
  objeto(l, 'conejo', CONEJO.x, CONEJO.y);
  EL.edad = despierto ? 'erguido' : 'viejo'; EL.ojos = t < g.mira ? 'vacio' : 'neutro'; EL.mira = undefined;
  if (t < g.cae[0] + g.hacha) { EL.pose = 'hachazo'; EL.cuadro = Math.min(4, k); }
  else if (t < g.inclina) { EL.pose = 'de_pie'; EL.cuadro = 0; }
  else if (t < g.hoja) { EL.pose = 'inclinarse'; EL.cuadro = Math.min(3, Math.floor((t - g.inclina) / 90)); }
  else if (t < g.pecho) { EL.pose = 'ofrecer_conejo'; EL.cuadro = 2; }
  else if (t < g.anda) { EL.pose = 'mano_pecho'; EL.cuadro = Math.min(2, Math.floor((t - g.pecho) / 90)); if (t >= g.conejo) EL.mira = 'tres'; }
  else { EL.pose = 'caminar'; EL.cuadro = Math.floor((t - g.anda) / 100); x -= Math.round((t - g.anda) * 0.05); }
  lenador(l, x, PADRE_52.y, EL);
  const a = anclasLenador(x, PADRE_52.y, EL);
  // el papel: cae del leño en zigzag, queda en el suelo, y luego va en su palma
  if (t >= g.cae[0] && t < g.hoja) {
    const q = Math.floor(6 * entre(t, g.cae[0], g.cae[1])) / 6;
    objeto(l, 'papel_doblado', PAPEL_52.x + (q < 1 ? Math.round(7 * Math.sin(q * 9.4)) : 0), Math.round(mezcla(TOCON_CORTAR.y - 20, PAPEL_52.y, q)), PAPEL);
  }
  if (t >= g.vuelve && t < g.anda) objeto(l, 'papel', (despierto ? a.lejosX : a.palmaX) - 7, (despierto ? a.lejosY : a.palmaY) + 9, PAPEL);
  luzBase(l, 3);
  if (t >= g.conejo && t < g.anda) luzRedonda(l, CONEJO.x, CONEJO.y - 6, 28);       // lo que mira
  if (t >= g.cae[0] - 10 && t < g.cae[0] + 300) astillas(l, TOCON_CORTAR.x, TOCON_CORTAR.y - 18, t - g.cae[0] + 10, 7, -1);
  lazada(l, a.munecaX, a.munecaY, t, HILO);
  if (t >= g.chispa[0] && t < g.chispa[1]) chispas(l, a.palmaX, a.palmaY - 4, a.pechoX, a.pechoY, entre(t, g.chispa[0], g.chispa[1]), t, 1);
  if (despierto) resplandorPecho(l, a.pechoX, a.pechoY, 1 - entre(t, g.pecho, g.pecho + 500) * 0.6);
}
