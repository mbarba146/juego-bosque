// Acto IV (encargo V12d; P4.8 montada en V15 lote 09), tercera parte: P4.5 (el primer cliente gris; nace el puesto) y P4.8 (la niebla que él cree pared).
import { ALTO, type Lienzo } from '../nucleo/tipos';
import { punto, rect, tramado } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import { acercar } from '../nucleo/zoom';
import { luzLumbre, prender, radioPrender } from '../efectos/lumbre';
import { entre, mezcla, paso } from '../nucleo/ruido';
import { ALTO_TABLA, CONEJO, FILA, HOGAR_PUESTO, linde, MOSTRADOR, NIEBLA_X, PISO, puesto, type EstadoLinde, type EstadoPuesto } from '../escenarios/purgatorio';
import { alma, anclasAlma, type OpcionesAlma } from '../personajes/almas';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { objeto } from '../personajes/objetos_2';

// ── P4.5 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: por la izquierda, de entre los árboles repetidos, llega un hombre gris de sombrero de ala, con los
//   ojos vacíos; en la muñeca lleva una lazada como la del leñador, pero gris y apagada, con un hilo gris que
//   se pierde hacia el bosque. Alarga una moneda. El leñador pone una tabla sobre dos tocones, y sobre ella un
//   atado de leña; el gris lo toma y se va por donde vino. Enseguida vuelve a llegar, idéntico, con la misma
//   moneda y el mismo gesto.
// Se entiende: otros hicieron el mismo trato antes y ya están vacíos; así empieza el puesto, y la rutina.
/**
 * Golpes (ms). V15 corta B: un general corto (el sitio: el poste con el conejo, él cortando, el gris que sale del bosque)
 * y, en el corte, un cerrado ×2 sobre la tabla hasta el final: los dos de cuerpo entero y grandes, cara a cara.
 * La visita del gris es UNA función de su propio reloj (`visita`): llega, saca la moneda y la alarga, toma el atado a dos
 * manos, se lo lleva al pecho, da la vuelta y se va; la moneda se queda en la tabla. Las demás visitas son la misma función
 * con el reloj corrido `otra` ms: idénticas (en la hoja, el cuadro de 1 s y el de 3 s son el mismo gesto).
 * Él: corta · voltea · pone la tabla (3) · deja el atado encima (en cada visita).
 */
export const G45 = {
  llega: 700, alarga: 800, toma: 1500, pecho: 1650, vuelta: 1700, fuera: 2000, otra: 2000,
  mira: 500, corte: 800, tabla: [800, 900, 1000], deja: 1050, atado: 1200,
};
export const CAM_45 = 68;
/** Donde se para el gris (ante la punta izquierda de la tabla) y de dónde sale; el leñador, en la otra punta. */
export const GRIS_45 = { x: MOSTRADOR.x - 36, x0: 80, y: 350 }, PADRE_45 = { x: MOSTRADOR.x + 42, y: 350 };
/** El cerrado ×2 (mundo): la tabla al centro, los dos de cuerpo entero (cabezas en y ≈ 188, pies en y ≈ 304 de pantalla). */
export const CERRADO_45 = { x: MOSTRADOR.x, y: 310 };
const SITIO: EstadoPuesto = { t: 0, mostrador: 0, tabla: 3, lena: 4, hogar: false };
const GRIS: OpcionesAlma = {}, EL: OpcionesLenador = { espejo: true, lazada: true, ojos: 'vacio' };
/** La y de lo que se apoya en la tabla puesta (su canto de arriba está en 350 − 20 − 4). */
const SOBRE = 350 - ALTO_TABLA - 5;
/** Dónde queda cada moneda que deja (no se las lleva nadie): en la tabla, bajo la mano que la alargó. */
const MANO_45 = anclasAlma('sombrero', GRIS_45.x, GRIS_45.y, { pose: 'moneda', cuadro: 1 }).manoX, MONEDAS_X = [MANO_45 + 2, MANO_45 + 8];

/** El hilo gris, oscuro para que se vea sobre la senda clara: cuelga `cuelga` px; con `pierde`, se deshilacha al final. */
function hilo(l: Lienzo, x0: number, y0: number, x1: number, y1: number, cuelga: number, pierde: boolean): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    if (pierde && p > 0.5 && ((i * 5) & 7) < (p - 0.5) * 16) continue;
    punto(l, Math.round(x0 + (x1 - x0) * p), Math.round(y0 + (y1 - y0) * p + cuelga * 4 * p * (1 - p)), 'F');
  }
}

/** El cliente gris en el instante `v` de su visita (ms), con su hilo, su moneda y, al final, el atado. */
function visita(l: Lienzo, v: number): void {
  const g = G45;
  if (v < 0 || v >= g.fuera) return;
  let x = GRIS_45.x;
  GRIS.espejo = false;
  if (v < g.llega) { x = Math.round(mezcla(GRIS_45.x0, GRIS_45.x, v / g.llega)); GRIS.pose = 'caminar'; GRIS.cuadro = paso(v, 95, 8); }
  else if (v < g.vuelta) { GRIS.pose = 'moneda'; GRIS.cuadro = v < g.alarga ? 0 : v < g.toma ? 1 : v < g.pecho ? 2 : 3; }
  else { x = Math.round(GRIS_45.x - (v - g.vuelta) * 0.09); GRIS.pose = 'caminar'; GRIS.cuadro = paso(v, 110, 8); GRIS.espejo = true; }
  const a = anclasAlma('sombrero', x, GRIS_45.y, GRIS);
  // el hilo le cae de la muñeca al suelo y se arrastra hacia el bosque (a la altura de la tabla se leía "un cable")
  hilo(l, a.munecaX, a.munecaY, a.munecaX - 14, PISO - 1, 4, false);         // siempre hacia la izquierda: de donde vino
  hilo(l, a.munecaX - 14, PISO - 1, a.munecaX - 124, PISO + 2, 0, true);
  alma(l, 'sombrero', x, GRIS_45.y, GRIS);
  if (v >= g.llega && v < g.toma) objeto(l, 'moneda_gris', a.manoX, a.manoY);
  if (v >= g.toma) objeto(l, 'atado_lena', a.manoX, a.manoY + 4);
}

export function dibujarP45(l: Lienzo, t: number): void {
  const g = G45, v = t % g.otra, k = Math.floor(t / 130) % 10, cerca = t >= g.corte;
  l.cam.x = cerca ? CERRADO_45.x - 103 : CAM_45;
  SITIO.t = t; SITIO.mostrador = t < g.tabla[0] ? 0 : 1; SITIO.tabla = t < g.tabla[1] ? 1 : t < g.tabla[2] ? 2 : 3;
  puesto(l, SITIO);
  objeto(l, 'conejo', CONEJO.x, CONEJO.y);                      // el que dejó la niña sigue en el poste
  for (let i = 0; i < MONEDAS_X.length; i++) if (t >= g.toma + i * g.otra) objeto(l, 'moneda_gris', MONEDAS_X[i], SOBRE);
  if (t >= g.atado && !(v >= g.toma || v < g.atado)) objeto(l, 'atado_lena', MOSTRADOR.x + 4, SOBRE);
  const d = v - g.deja;
  if (t < g.mira) { EL.pose = 'hachazo'; EL.cuadro = Math.min(4, k); }
  else if (t < g.tabla[0]) { EL.pose = 'de_pie'; EL.cuadro = 0; }
  else if (t < g.deja) { EL.pose = 'poner_tabla'; EL.cuadro = t < g.tabla[1] ? 0 : t < g.tabla[2] ? 1 : 2; }
  else if (d >= 0 && d < 300) { EL.pose = 'dejar_carga'; EL.cuadro = Math.min(3, Math.floor(d / 100)); }
  else { EL.pose = 'de_pie'; EL.cuadro = paso(t, 900, 2); }
  lenador(l, PADRE_45.x, PADRE_45.y, EL);
  visita(l, v);
  luzBase(l, 4);
  if (cerca) acercar(l, 103, CERRADO_45.y);
}

// ── P4.8 · 5 s · M lateral, con cerrado ×2 ────────────────────────────────────────────────────────
// Se ve: el leñador, de barba gris, camina hasta la niebla. Cerca: alza la mano hacia ella, el brazo tendido. La niebla
//   se ve densa y lisa como una pared, de canto recto. Su mano se detiene a un palmo: no llega a tocarla. A su espalda
//   se enciende de golpe la lumbre del puesto (la luz le llega por detrás); voltea. De lejos otra vez: la lumbre y una
//   fila de gente gris que ya lo espera. Él baja la mano y regresa.
// Se entiende: quiso irse, creyó que no se podía sin probarlo, y algo lo llamó de vuelta.
/**
 * Golpes (ms): camina, lento (general, 1,3 s) · CORTE a cerrado ×2 · alza la mano (3) · PAUSA de 1,2 s a un palmo · a su
 * espalda prende la lumbre (3 pasos) · voltea la cabeza · baja la mano · CORTE al general (1,5 s): la lumbre y la fila;
 * regresa.
 */
export const G48 = { llega: 1300, mano: [1300, 1500, 1700], lumbre: [2450, 2900], voltea: 2950, baja: [3250, 3400], vuelve: 3500, regresa: 3550 };
/** La lumbre al borde izquierdo y la pared ocupando el cuarto derecho (17 px más que la cámara 215 de V09, para que la pared pese). */
export const CAM_48 = 232;
/** Donde se detiene: su mano tendida queda a un palmo (5 px) de la pared. */
export const ALTO_48 = { x0: NIEBLA_X - 86, x: NIEBLA_X - 28, y: 350 };
/** El punto del cerrado ×2 (mundo): él a la izquierda, su mano en medio, la pared en el tercio derecho. */
export const CERRADO_48 = { x: NIEBLA_X - 14, y: 326 };
const BORDE: EstadoLinde = { t: 0, mostrador: 3, rayas: 20, lena: 6, niebla: 'pared' };
const VIEJO: OpcionesLenador = { edad: 'viejo', lazada: true, ojos: 'vacio', color: true }, COLA: OpcionesAlma = { espejo: true, pose: 'gesto' };
const QUIENES_48 = ['sombrero', 'panoleta', 'muchacho'] as const;

/**
 * V15 A14: la pared como él la ve, de canto recto y nítido. Tapa las franjas tramadas con que `linde` empieza la niebla
 * (de lejos se leía blanda) con el mismo blanco liso y sus vetas a regla; el canto, una raya gris de arriba abajo.
 */
function paredNitida(l: Lienzo): void {
  const y0 = Math.round(l.cam.y);
  rect(l, NIEBLA_X, y0, 30, ALTO, 'j');
  for (let y = y0 - (((y0 % 64) + 64) % 64); y < y0 + ALTO; y += 64) tramado(l, NIEBLA_X, y + 30, 30, 3, 'j', 'a', 5);
  tramado(l, NIEBLA_X, PISO + 40, 30, ALTO, 'j', 'a', 4);
  rect(l, NIEBLA_X, y0, 1, ALTO, 'a');
}

export function dibujarP48(l: Lienzo, t: number): void {
  const g = G48, fuego = entre(t, g.lumbre[0], g.lumbre[1]), cerca = t >= g.llega && t < g.vuelve;
  l.cam.x = cerca ? CERRADO_48.x - 103 : CAM_48;
  BORDE.t = t;
  linde(l, BORDE);
  paredNitida(l);
  if (fuego > 0) {                                              // la fila, que ya lo espera: aparece con la lumbre
    COLA.cuadro = paso(t, 250, 4); COLA.disuelve = Math.round(12 * (1 - fuego));
    for (let i = 0; i < 3; i++) alma(l, QUIENES_48[i], FILA[i].x - 8, PISO, COLA);
  }
  let x = ALTO_48.x;
  VIEJO.espejo = false; VIEJO.mira = undefined;
  if (t < g.llega) { x = Math.round(mezcla(ALTO_48.x0, ALTO_48.x, t / g.llega)); VIEJO.pose = 'caminar'; VIEJO.cuadro = paso(t, 160, 8); }
  else if (t < g.regresa) {
    VIEJO.pose = 'mano_niebla'; VIEJO.cuadro = t < g.mano[1] ? 0 : t < g.mano[2] ? 1 : t < g.baja[0] ? 2 : t < g.baja[1] ? 1 : 0;
    if (t >= g.voltea) VIEJO.mira = 'tres';
  } else { x = Math.round(ALTO_48.x - (t - g.regresa) * 0.034); VIEJO.pose = 'caminar'; VIEJO.cuadro = paso(t, 160, 8); VIEJO.espejo = true; }
  lenador(l, x, ALTO_48.y, VIEJO);
  luzBase(l, 2);
  if (fuego > 0) luzLumbre(l, HOGAR_PUESTO.x, HOGAR_PUESTO.y - 30, Math.round(150 * radioPrender(fuego)), t);
  if (fuego > 0 && cerca) luzLumbre(l, x - 34, ALTO_48.y - 24, Math.round(44 * radioPrender(fuego)), t);   // de cerca: le llega a la espalda
  prender(l, HOGAR_PUESTO.x, HOGAR_PUESTO.y, t, fuego, 3);
  if (cerca) acercar(l, 103, CERRADO_48.y);
}
