// Acto VI-b (V15 corta A): P6.8, el arrastre. El giro, dicho con el cuerpo: el hilo ata a la figura al hombre, no al
// revés. Él da dos pasos y la arrastra por la nieve sin notarlo; luego se quita el aro con dos dedos: nunca tuvo nudo.
import type { Lienzo } from '../nucleo/tipos';
import { luzRedonda } from '../nucleo/luz';
import { idx } from '../nucleo/paleta_cine';
import { entre, mezcla, paso, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { pm } from '../efectos/base';
import { copos } from '../efectos/nieve';
import { claroM } from '../escenarios/claro';
import { dibujar as detalleLazada, TIEMPOS_LAZADA, type OpcionesLazada } from '../detalles/d_lazada';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, hambriento, type OpcionesNegro } from '../personajes/negro';
import { ENCUADRE_CLARO as E } from './acto0';
import { aroNieve, ARO, ARRASTRE, COPOS_CLARO, EL_ANTES, escopetaNieve, hiloClaro, NEGRO_TRAS, PASO_68, QUIETOS, recta, TIRADA } from './acto6_b1';

// ── P6.8 · 8 s · M lateral, cerrado (×2) y D ──────────────────────────────────────────────────────────
// Se ve: entre los dos aparece el hilo dorado, del pecho de la figura a la muñeca del hombre. Él, con el aro puesto,
//   le da la espalda y da un paso: el hilo se pone recto y tenso y la figura es ARRASTRADA por la nieve: clava las
//   garras, resbala y deja surcos. Él ni se frena. Segundo paso, segundo arrastre: cae de bruces y sigue resbalando.
//   Él se para, vuelve la cabeza, se da la vuelta y se mira la muñeca; lleva la otra mano al aro. Detalle: dos dedos
//   lo sacan entero (no hay nudo) y cae en la nieve. Vuelta al cerrado: el aro en la nieve, ella tendida.
// Se entiende: el hilo ata a la figura al hombre, no al revés; él siempre pudo irse.
/**
 * Golpes (ms): GENERAL: el hilo crece de ella a él (0,6 s) · CERRADO ×2: se da la vuelta (2 cuadros) · dos pasos de
 * 800 ms; en cada uno, desde `+TENSA`, el hilo va recto y ella es arrastrada de `+TIRA` a `+RESBALA` · se para ·
 * vuelve la cabeza · de cara a ella · la otra mano a la muñeca (3 cuadros) · DETALLE del aro (3 s, `d_lazada`) ·
 * CERRADO: el aro en la nieve; él se mira la muñeca libre; ella, tendida.
 */
export const G68 = {
  hilo: [100, 700], corte: 800, gira: 850, pasos: [900, 1700, 2500], para: 2500, cabeza: 2650, vuelve: 2900,
  mano: [3100, 3300, 3500], detalle: 3800, tras: 3800 + TIEMPOS_LAZADA.fin,
};
/** Dentro de cada paso (ms desde su inicio): el hilo se tensa, el tirón la arranca y resbala hasta pararse. */
export const TENSA = 120, TIRA = 200, RESBALA = 600;
/** Cerrado (punto de PANTALLA que se amplía ×2): sigue a los dos mientras se alejan; luego, quieto. */
export const CERRADO_68 = { desde: 94, hasta: 116, tras: 111, cy: 322 };
/** El tramo tenso del último cuadro (mundo): del pecho de ella a la muñeca de él. Lo leen las pruebas. */
export const TRAMO_68 = { x0: 0, y0: 0, x1: 0, y1: 0, tenso: false };

const EL: OpcionesLenador = { edad: 'viejo', espejo: true, lazada: true };
const NEGRO: OpcionesNegro = { traje: 2, brasa: 1, periodo: 900 };
const MUNECA: OpcionesLazada = { vista: 'muneca', fondo: 'claro' };
/** Dónde va cada uno en t (mundo) y la pose de ella. Se reutiliza (sin memoria por cuadro). */
const POS = { el: 0, negro: 0, pose: '' };
export function arrastreP68(t: number): typeof POS {
  const g = G68, p = g.pasos;
  POS.el = EL_ANTES; POS.negro = E.NEGRO_X; POS.pose = Math.floor(t / 900) & 1 ? 'rodillas_b' : 'rodillas_a';
  for (let k = 0; k < 2; k++) {
    if (t < p[k]) break;
    const d = t - p[k], tira = 1 - (1 - entre(d, TIRA, RESBALA)) ** 2;            // el tirón: arranca de golpe y frena
    POS.el = Math.round(EL_ANTES + PASO_68 * (k + suave(Math.min(1, d / (p[k + 1] - p[k])))));
    POS.negro = Math.round(E.NEGRO_X + (k ? ARRASTRE[0] : 0) + ARRASTRE[k] * tira);
    if (k === 0) POS.pose = d < TIRA ? POS.pose : d < TIRA + 120 ? 'arrastra_1' : 'arrastra_2';
    else POS.pose = d < TIRA ? 'arrastra_2' : d < TIRA + 100 ? 'arrastra_1' : d < TIRA + 200 ? 'cae_bruces_1' : 'cae_bruces_2';
  }
  if (t >= g.tras) { POS.negro = NEGRO_TRAS; POS.pose = 'cae_bruces_2'; }
  return POS;
}

const POLVO = [[2, -2], [4, -4], [5, -1], [7, -3], [3, -6], [8, -6], [6, -8]] as const, NIEVE = idx('x');
/** La nieve que levantan las garras al resbalar (`f` 0..1 del resbalón): salta hacia delante y se abre. */
function polvo(l: Lienzo, x: number, y: number, f: number): void {
  if (f <= 0 || f >= 1) return;
  const a = 0.5 + f;
  for (let k = 0; k < POLVO.length; k++) if (k < 3 + f * 5) pm(l, x + Math.round(POLVO[k][0] * a), y + Math.round(POLVO[k][1] * a), NIEVE);
}

/** Él en el cerrado: se da la vuelta, camina, se para, vuelve la cabeza, se vuelve del todo y lleva la mano al aro. */
function el(t: number): void {
  const g = G68;
  EL.lazada = t < g.tras; EL.ojos = undefined; EL.cuadro = 0; EL.espejo = true; EL.pose = 'de_pie';
  if (t < g.corte) { EL.ojos = t >= g.hilo[1] - 100 ? 'angustia' : undefined; return; }
  if (t < g.pasos[0]) { EL.pose = 'espalda'; EL.cuadro = t < g.gira ? 0 : 1; return; }
  if (t < g.para) { EL.pose = 'caminar'; EL.espejo = false; EL.cuadro = paso(t - g.pasos[0], 200, 8); return; }
  if (t < g.cabeza) { EL.espejo = false; return; }                                 // se para: algo pesa
  if (t < g.vuelve) { EL.pose = 'espalda'; EL.cuadro = 1; EL.ojos = 'angustia'; return; }   // vuelve la cabeza, por encima del hombro
  EL.ojos = 'angustia';
  if (t >= g.tras) { EL.pose = 'mirar_muneca'; EL.cuadro = 2; return; }             // se mira la muñeca: libre
  if (t >= g.mano[0]) { EL.pose = 'quitar_lazada'; EL.cuadro = t < g.mano[1] ? 0 : t < g.mano[2] ? 1 : 2; }
}

export function dibujarP68(l: Lienzo, t: number): void {
  const g = G68;
  TRAMO_68.tenso = false;
  if (t >= g.detalle && t < g.tras) { detalleLazada(l, t - g.detalle, MUNECA); return; }
  const { el: x, negro: nx, pose } = arrastreP68(t);
  claroM(l, 'mancha');
  escopetaNieve(l, t < g.tras ? nx : NEGRO_TRAS);
  NEGRO.t = t;
  const q = hambriento(l, pose, nx, E.PISO, NEGRO);
  el(t);
  lenador(l, x, E.PISO, EL);
  copos(l, QUIETOS, COPOS_CLARO);
  const c = ancla(q, 'pecho', nx, E.PISO), cx = c[0], cy = c[1];
  luzRedonda(l, cx, cy, 12);
  for (let k = 0; k < 2; k++) {                                                    // resbala: la nieve salta de sus garras
    const d = t - g.pasos[k], m = ancla(q, 'mano', nx, E.PISO);
    polvo(l, m[0] + 1, E.PISO, entre(d, TIRA, RESBALA));
  }
  const a = anclasLenador(x, E.PISO, EL);
  if (t >= g.tras) {                                                               // el aro en la nieve; el hilo, flojo, es solo de ella
    hiloClaro(l, t, cx, cy, TIRADA.x - ARO.rx, TIRADA.y, 1);
    aroNieve(l, t);
  } else if (t >= g.pasos[0] + TENSA && t < g.vuelve) {                            // tenso y RECTO: él tira de ella sin querer
    recta(l, t, cx + 1, cy, a.munecaX, a.munecaY + 1);
    luzRedonda(l, (cx + a.munecaX) / 2, (cy + a.munecaY) / 2, 10);
    TRAMO_68.x0 = cx + 1; TRAMO_68.y0 = cy; TRAMO_68.x1 = a.munecaX; TRAMO_68.y1 = a.munecaY + 1; TRAMO_68.tenso = true;
  } else {
    const av = entre(t, g.hilo[0], g.hilo[1]);
    hiloClaro(l, t, cx, cy, a.munecaX, a.munecaY + 1, av);
    if (av >= 1) luzRedonda(l, a.munecaX, a.munecaY, 9);
  }
  if (t >= g.corte) acercar(l, centroP68(t), CERRADO_68.cy);
}
/** La x de pantalla que el cerrado amplía en t: sigue a los dos mientras él se aleja; tras el detalle, fija. */
export const centroP68 = (t: number): number => {
  const f = CERRADO_68;
  return t >= G68.tras ? f.tras : Math.round(mezcla(f.desde, f.hasta, suave(entre(t, G68.pasos[0], G68.para))));
};
