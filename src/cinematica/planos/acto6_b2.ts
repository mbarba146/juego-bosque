// Acto VI-b (encargo V12g; V15 lote 08), segunda parte: P6.11 (se hace ceniza). P6.9 pasó a acto6_b4.ts.
import type { Lienzo } from '../nucleo/tipos';
import { luzRedonda } from '../nucleo/luz';
import { entre } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { reanudar } from '../efectos/base';
import { ceniza } from '../efectos/ceniza_niebla';
import { copos } from '../efectos/nieve';
import { claroM } from '../escenarios/claro';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, disolver, hambriento, POSES_HAMBRIENTO, type OpcionesNegro } from '../personajes/negro';
import { ENCUADRE_CLARO as E } from './acto0';
import { aroNieve, COPOS_CLARO, EL_TRAS, escopetaNieve, NEGRO_TRAS, QUIETOS, TIRADA } from './acto6_b1';

// ── P6.11 · 5 s · M lateral, y cerrado ────────────────────────────────────────────────────────────────────────
// Se ve: la brasa del pecho se apaga. La figura negra se deshace en ceniza que el viento se lleva hacia la
//   izquierda. Vuelve a nevar, suave. Sobre la mancha de ceniza no queda nada. El hombre se mira la muñeca, ya
//   sin hilo, y levanta la vista hacia la derecha.
// Se entiende: la figura muere de hambre; el hombre queda libre y mira hacia la salida.
/**
 * Golpes (ms): GENERAL: la brasa late por última vez y se apaga · CORTE a CERRADO (×2: la figura, la mancha, el aro y
 * él) · la cabeza cae · se deshace en 8 pasos, con 30 granos al viento · los copos reanudan su caída · VACÍO 1 s: la
 * mancha y, al lado, el aro apagado; nada más · él adelanta la muñeca desnuda y la mira (3 cuadros, el gesto de P6.8) ·
 * CORTE a GENERAL (1 s): alza la vista y se vuelve hacia la derecha, hacia la salida.
 */
export const G611 = {
  apaga: 500, corte: 800, cae: 900, deshace: [1000, 2200], nieva: 1500, vacia: [2300, 3300],
  muneca: [3300, 3450, 3600], sur: [4000, 4150],
};
/** El cerrado (punto de pantalla que se amplía ×2): la figura que se deshace, la mancha, el aro y él, de cara a ella. */
export const CERRADO_611 = { cx: 117, cy: 322 };
const VACIO = POSES_HAMBRIENTO.cabeza_caida[2];
const MUERE: OpcionesNegro = { traje: 2, brasa: 1, periodo: 1400 };
const LIBRE: OpcionesLenador = { edad: 'erguido', espejo: true };

export function dibujarP611(l: Lienzo, t: number): void {
  const g = G611, paso8 = Math.floor(entre(t, g.deshace[0], g.deshace[1]) * 8);
  claroM(l, 'mancha');
  escopetaNieve(l);
  aroNieve(l, t, TIRADA.x, TIRADA.y, 0);                                   // su aro, ya sin hilo, se queda en la nieve
  if (t < g.deshace[0]) {
    MUERE.t = t; MUERE.brasa = t < g.apaga ? 1 : 0;
    const q = hambriento(l, t < g.cae ? 'pecho_abierto' : 'cabeza_caida', NEGRO_TRAS, E.PISO, MUERE);
    const c = ancla(q, 'pecho', NEGRO_TRAS, E.PISO);
    if (t < g.apaga && t % 1400 < 400) luzRedonda(l, c[0], c[1], 10);
  } else disolver(l, VACIO, NEGRO_TRAS, E.PISO, paso8, 'ceniza', -1);
  // el hombre, ya derecho y con la camisa roja: quieto el segundo vacío; se mira la muñeca libre; mira al sur
  LIBRE.espejo = true; LIBRE.ojos = undefined; LIBRE.pose = 'de_pie'; LIBRE.cuadro = 0;
  if (t >= g.muneca[0] && t < g.sur[0]) { LIBRE.pose = 'tender_mano'; LIBRE.cuadro = t < g.muneca[1] ? 0 : t < g.muneca[2] ? 1 : 2; }
  else if (t >= g.sur[0]) { LIBRE.espejo = t < g.sur[1]; LIBRE.ojos = 'neutro'; }
  lenador(l, EL_TRAS, E.PISO, LIBRE);
  ceniza(l, NEGRO_TRAS, E.PISO - 20, entre(t, g.deshace[0], g.vacia[0]), t, 30, 26, 40, -1);
  // los copos, detenidos desde P0.1, vuelven a caer
  copos(l, t < g.nieva ? QUIETOS : reanudar(t - g.nieva, 1800), COPOS_CLARO);
  if (t >= g.corte && t < g.sur[0]) acercar(l, CERRADO_611.cx, CERRADO_611.cy);
}
