// Acto V (encargo V12e; montaje V15 R19), quinta parte: P5.6, la pelea, a escala M en el claro de lado. Lo enorme se
// encoge con cada disparo, cae de rodillas sobre la ceniza de la lumbre y el cuadro final ES el primero de P0.2 y P6.1.
import type { Lienzo } from '../nucleo/tipos';
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { entre, mezcla } from '../nucleo/ruido';
import { frenar } from '../efectos/base';
import { copos, type OpcionesCopos } from '../efectos/nieve';
import { claroM } from '../escenarios/claro';
import { ancla, caballero, hambriento, POSES_CABALLERO, type OpcionesNegro } from '../personajes/negro';
import { golpe } from '../tiempo/camara';
import { destello } from '../tiempo/transiciones';
import { ENCUADRE_CLARO as E } from './acto0';
import { BOCA, CLARO_5, impacto, tiro, viejo5 } from './acto5_d';

// ── P5.6 · 4 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la figura negra ha crecido hasta tocar las ramas: el saco cae hasta el suelo y de la cabeza le salen astas.
//   La lumbre se apagó y queda su mancha de ceniza. El viejo retrocede, dispara dos veces. Con cada disparo la figura
//   se encoge: primero a su tamaño de antes; luego chica y en harapos, con una luz débil en el pecho. Cae de rodillas
//   sobre la mancha de ceniza. El viejo baja la escopeta.
// Se entiende: pelea y gana; lo enorme era apariencia, y debajo hay algo pequeño y hambriento.
/**
 * Golpes (ms). V15 corta B: cada tiro se VE (fogonazo, culatazo, relámpago de 30 ms, humo) y lo que hace se ve DESPUÉS,
 * con una pausa antes del cambio (antes, el cambio de tamaño ocurría escondido dentro del destello):
 * lo enorme, con astas; él retrocede apuntando · TIRO 1: le da en el pecho y las astas le SALTAN (dos mitades por el aire);
 * se tambalea · pausa · se encoge al tamaño de antes · él retrocede otro poco · TIRO 2: le da, abre los brazos y se dobla ·
 * pausa · se encoge a harapos, con la brasa · se tambalea hasta la ceniza y CAE de rodillas (3) · él retrocede a su sitio y
 * baja la escopeta (3) · quietos; la nieve se frena y se queda en el aire: es el primer cuadro de P0.2 y de P6.1.
 */
export const G56 = {
  disparos: [760, 1560], flash: 30, golpe: 260, retro: 180, retrocede: [[120, 620], [1000, 1450], [2150, 2850]],
  cambio: [[1100, 1300], [1850, 2000]], rodillas: [2300, 2450, 2600], baja: [2900, 3100], nieve: 1600,
};
/** Sus pasos atrás: de donde apuntó en P5.5 al sitio de P0.2. */
const XS = [CLARO_5.elX, CLARO_5.elX + 12, CLARO_5.elX + 24, CLARO_5.finX];
/** Los pies de la figura en cada tamaño (todos en el piso del claro) y adónde cae: la mancha, como en P0.2. */
export const PIES_56 = { astado: CLARO_5.negroX, caballero: CLARO_5.negroX, chico: CLARO_5.negroX + 8, ceniza: E.NEGRO_X, y: E.PISO };
/** La nieve de P6.1 (`COPOS_M`): misma semilla y cantidad, para que el último cuadro sea el suyo. */
const NIEVE: OpcionesCopos = { cantidad: 34, capas: 2, semilla: 5 };
const NEGRO: OpcionesNegro = {}, CHICO: OpcionesNegro = { traje: 2, brasa: 1, periodo: 700, t: 0 };
/** La figura con astas: hasta la fila `CORTE_ASTAS` de su matriz son las astas (lo que salta con el tiro). */
const ASTADO = POSES_CABALLERO.astado, CORTE_ASTAS = 46, OPA: OpcionesPegar = { recorte: { x: 0, y: 0, w: 0, h: 0 } };
/** Dónde le pega el último tiro (se reutiliza: nada de memoria nueva por cuadro). */
const PECHO: [number, number] = [0, 0];

function dondeEl(t: number): number {
  let x = XS[0];
  G56.retrocede.forEach(([a, b], i) => { if (t >= a) x = Math.round(mezcla(XS[i], XS[i + 1], entre(t, a, b))); });
  return x;
}

/** La figura con astas, con los pies en (x, y): entera, o sin las astas, que vuelan en dos mitades `e` ms tras el tiro. */
function astado(l: Lienzo, x: number, y: number, e: number, disuelve = 0): void {
  const x0 = x - ASTADO.ax, y0 = y - ASTADO.ay, w = ASTADO.m[0].length, h = ASTADO.m.length, c = OPA.recorte!;
  OPA.disuelve = disuelve;
  c.x = 0; c.y = CORTE_ASTAS; c.w = w; c.h = h - CORTE_ASTAS; pegar(l, ASTADO.m, x0, y0 + CORTE_ASTAS, OPA);
  if (e >= 360) return;
  // saltan de golpe (6 px arriba y 3 a cada lado en el primer cuadro), se abren y se deshacen en 0,36 s
  const salta = e >= 0, dy = salta ? Math.round(-6 - 0.08 * e + 0.0003 * e * e) : 0, dx = salta ? 3 + Math.round(e * 0.07) : 0;
  OPA.disuelve = Math.max(disuelve, salta ? Math.round((16 * e) / 360) : 0);
  for (let lado = 0; lado < 2; lado++) {                                       // cada mitad, a su lado
    c.x = lado * (w >> 1); c.y = 0; c.w = w >> 1; c.h = CORTE_ASTAS;
    pegar(l, ASTADO.m, x0 + c.x + (lado ? dx : -dx), y0 + dy, OPA);
  }
}

export function dibujarP56(l: Lienzo, t: number): void {
  const g = G56, [d1, d2] = g.disparos, p = PIES_56, [c1, c2] = g.cambio, r = g.rodillas;
  const e1 = t - d1, e2 = t - d2, e = e2 >= 0 ? e2 : e1;
  l.cam.x = golpe(t, d1, 160, 1, 3) + golpe(t, d2, 160, 1, 5);   // sacudida de 1 px en cada disparo
  l.cam.y = golpe(t, d1, 160, 1, 4) + golpe(t, d2, 160, 1, 6);
  claroM(l, 'mancha');                                            // la lumbre se apagó: queda su ceniza
  let pecho = false;
  // la figura: con astas → (tiro, las astas saltan, pausa) → como antes → (tiro, se dobla, pausa) → chica → cae
  if (t < c1[1]) {
    const atras = e1 < 0 ? 0 : e1 < 60 ? 2 : 4;
    astado(l, p.astado - atras, p.y, e1, Math.round(16 * entre(t, c1[0], c1[1])));
    ancla(ASTADO, 'pecho', p.astado - atras, p.y, false, PECHO); pecho = e2 < 0;
  }
  if (t >= c1[0] && t < c2[1]) {
    const atras = e2 < 0 ? 0 : e2 < 60 ? 2 : 4, pose = e2 < 0 ? 'de_pie' : e2 < g.golpe ? 'sale_2' : 'inclina';
    NEGRO.disuelve = t < c1[1] ? Math.round(16 * (1 - entre(t, c1[0], c1[1]))) : Math.round(16 * entre(t, c2[0], c2[1]));
    const pose_ = caballero(l, pose, p.caballero - atras, p.y, NEGRO);
    NEGRO.disuelve = 0;
    if (e2 >= 0) { ancla(pose_, 'pecho', p.caballero - atras, p.y, false, PECHO); pecho = true; }
  }
  if (t >= c2[0]) {
    CHICO.t = t; CHICO.tiembla = t < r[0]; CHICO.disuelve = Math.round(16 * (1 - entre(t, c2[0], c2[1])));
    const x = Math.round(mezcla(p.chico, p.ceniza, entre(t, c2[1], r[0])));
    const pose = t < r[0] ? 'encorvado' : t < r[1] ? 'desploma_1' : t < r[2] ? 'desploma_2' : 'rodillas_a';
    hambriento(l, pose, t < r[0] ? x : p.ceniza, p.y, CHICO);
  }
  // él: apunta y retrocede; dos tiros con su culatazo; a su sitio; baja la escopeta
  const x = dondeEl(t), retro = e >= 0 && e < g.retro ? 1 - e / g.retro : 0;
  if (t < g.baja[0]) viejo5(l, x, 'apunta', 0, retro);
  else viejo5(l, x, t < g.baja[1] ? 'medio' : 'baja');
  const quieta = t >= c2[1];
  luzBase(l, quieta ? 4 : 3);
  if (quieta) luzRedonda(l, E.cx, E.cy, 12);                      // la brasa del pecho: lo único que alumbra
  copos(l, frenar(t - g.nieve, 2000), NIEVE);                     // se frena hasta quedar como en P6.1 (tau 1 000)
  if (t < g.baja[0]) tiro(l, BOCA.x, BOCA.y, e);
  if (pecho && e >= 0) impacto(l, PECHO[0], PECHO[1], e);
  for (const d of g.disparos) if (t >= d && t < d + g.flash) destello(l, 'j', 0.6);
}
