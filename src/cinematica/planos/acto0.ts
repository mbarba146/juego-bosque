// Acto 0 · El claro (encargo V12a). P0.1 abre en la arena del juego vista desde arriba y corta al claro de lado;
// P0.2 está en acto0_b.ts.
import type { Lienzo, Plano } from '../nucleo/tipos';
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzRedonda } from '../nucleo/luz';
import { acercar } from '../nucleo/zoom';
import { entre, paso } from '../nucleo/ruido';
import { frenar } from '../efectos/base';
import { copos } from '../efectos/nieve';
import { claroL, claroM, MANCHA, PISO_CLARO, SUR_CLARO } from '../escenarios/claro';
import { lejos, type OpcionesLejos } from '../personajes/lejos';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { hambriento, type OpcionesNegro } from '../personajes/negro';
import { ESCOPETA_M } from '../personajes/objetos_2';
import { plano } from './tiempos';
import { CENTRO_HUECO, COPOS_CLARO, DESDE_02, dibujarP02, luces, NEGRO_02, NIEVE_QUIETA } from './acto0_b';

/**
 * Encuadre fijo del claro M (P0.2, P6.1, P6.8–P6.11): hambriento en `NEGRO_X` mirando a +x, leñador en
 * `LENADOR_X` con `espejo`, pies en `PISO`. `cx, cy` = el hueco del pecho (centro de los iris).
 */
export const ENCUADRE_CLARO = { NEGRO_X: 66, LENADOR_X: 150, PISO: PISO_CLARO, cx: CENTRO_HUECO[0], cy: CENTRO_HUECO[1] } as const;

// ── P0.1 · 4 s · L cenital (1,2 s) → M lateral ─────────────────────────────────────────────────────
// Se ve: desde arriba, un claro redondo de nieve cercado por árboles blancos con cara; en el centro, una figura negra
//   de rodillas. Nieva. Un viejo sube por la nieve dejando huellas, se planta y alza la escopeta. Corte al claro de
//   lado: él la encañona; ella, con la cabeza caída, tiembla; de cerca, alza la cabeza y lo mira; se le ve una brasa
//   en el pecho. Él baja la escopeta y los copos se frenan hasta quedarse quietos en el aire.
// Se entiende: la pelea terminó; el viejo ganó y no dispara; el tiempo se detuvo.
/**
 * Golpes (ms): sube por la nieve (huellas) · se planta y alza la escopeta · CORTE al claro de lado: apunta; ella
 * tiembla con la cabeza caída · CORTE a cerrado ×2 sobre ella, el cañón a la derecha: alza la cabeza en 3 cuadros y
 * se le ve la brasa · CORTE al lateral: él baja el arma (medio, baja) · la nieve se frena y queda como en P0.2 y
 * P6.1. El último cuadro es el primero de P0.2.
 */
export const G01 = {
  camina: [0, 640], alza: 720, corte: 1200, cerrado: [1900, 2700], cabeza: [2050, 2200, 2350], baja: [2900, 3050], frena: [2750, 3750],
};
/** El cerrado ×2 sobre ella (la cabeza en y ~200 de pantalla); el cañón entra por la derecha, a la altura de su cara. */
export const CERRADO_01 = { x: 96, y: 330 };
/** La vista cenital va 30 px más abajo en pantalla (V15 B20): la figura cae en el centro de la zona segura. */
export const BAJA_CLARO = 30;
/** Desde dónde sube (px por debajo de su sitio) y hasta dónde llegan sus huellas (el borde del claro). */
export const SUBE_01 = 26;
const HUELLAS_HASTA = MANCHA.y + 98;
const COPOS_L = { cantidad: 60, sombra: true };
const NEGRO_L: OpcionesLejos = {}, HOMBRE_L: OpcionesLejos = { viejo: true };
const EL: OpcionesLenador = { edad: 'viejo', espejo: true }, NEGRO: OpcionesNegro = { ...NEGRO_02 };
const OP: OpcionesPegar = { espejo: true };

/** Las huellas de sus botas, de dos en dos y alternadas, desde sus pies hasta el borde del claro. */
function huellas(l: Lienzo, x: number, desde: number): void {
  for (let y = desde, k = 0; y < HUELLAS_HASTA; y += 5, k++) pegar(l, HUELLA, x + (k & 1 ? 1 : -3), y);
}
const HUELLA = ['ff', 'GG'];

/** Él, de cara a la izquierda, con la escopeta horizontal al hombro (`medio`: 3 px más baja, a media bajada). */
function apunta(l: Lienzo, x: number, medio: boolean): void {
  EL.pose = 'quitar_lazada'; EL.cuadro = 3; EL.capa = 'fondo';
  const a = anclasLenador(x, PISO_CLARO, EL), gx = a.palmaX - 28, gy = a.palmaY - 7 + (medio ? 3 : 0);
  lenador(l, x, PISO_CLARO, EL);
  pegar(l, ESCOPETA_M, gx, gy, OP);
  EL.capa = 'brazo'; lenador(l, x, PISO_CLARO, EL);
}

function cenital(l: Lienzo, t: number): void {
  const g = G01, c = entre(t, g.camina[0], g.camina[1]), y = SUR_CLARO.y + Math.round(SUBE_01 * (1 - c));
  l.cam.y = -BAJA_CLARO;
  claroL(l, 'nada');                                           // sin la mancha ni la ceniza: nada gris bajo la figura
  huellas(l, SUR_CLARO.x, y + 2);
  lejos(l, 'negro_f3_rendido', MANCHA.x + (Math.floor(t / 83) & 1), MANCHA.y + 4, NEGRO_L);   // tiembla 1 px
  if (t < g.alza) { HOMBRE_L.cuadro = c < 1 ? 1 + paso(t, 130, 2) : 0; lejos(l, 'lenador_espaldas', SUR_CLARO.x, y, HOMBRE_L); }
  else { HOMBRE_L.cuadro = 4; lejos(l, 'lenador_disparo', SUR_CLARO.x, SUR_CLARO.y, HOMBRE_L); }
  copos(l, t, COPOS_L);
}

function lateral(l: Lienzo, t: number): void {
  const g = G01, [c0, c1, c2] = g.cabeza;
  claroM(l, 'mancha');
  NEGRO.t = t; NEGRO.tiembla = t < c0;
  hambriento(l, t < c0 ? 'cabeza_caida' : t < c1 ? 'mira_abajo' : t < c2 ? 'cabeza_baja' : 'rodillas_a', ENCUADRE_CLARO.NEGRO_X, PISO_CLARO, NEGRO);
  if (t < g.baja[1]) apunta(l, DESDE_02, t >= g.baja[0]);
  else { EL.pose = 'escopeta_baja'; EL.cuadro = 0; EL.capa = 'todo'; lenador(l, DESDE_02, PISO_CLARO, EL); }
  // nieva; cuando baja el arma, los copos se frenan hasta quedar donde los encuentra P0.2
  const d = g.frena[1] - g.frena[0];
  copos(l, NIEVE_QUIETA - d / 2 + frenar(t - g.frena[0], d), COPOS_CLARO);
  if (t >= c0) luzRedonda(l, CENTRO_HUECO[0], CENTRO_HUECO[1], 12);   // la brasa, en cuanto se endereza
  if (t >= c2) luces(l, CENTRO_HUECO[0], CENTRO_HUECO[1], t, 3, 0, false);   // y las luces del pecho, como al abrir P0.2
  if (t >= g.cerrado[0] && t < g.cerrado[1]) acercar(l, CERRADO_01.x, CERRADO_01.y);
}

function dibujarP01(l: Lienzo, t: number): void {
  if (t < G01.corte) cenital(l, t); else lateral(l, t);
}

export const ACTO_0: Plano[] = [
  plano('P0.1', 'claro', dibujarP01),
  plano('P0.2', 'claro', dibujarP02, { salida: { tipo: 'iris', ms: 600, cx: CENTRO_HUECO[0], cy: CENTRO_HUECO[1], clave: 'y', abre: true } }),
];
/** Instantes clave (p) de cada plano: zona segura y capturas oficiales. */
export const CLAVES_0: Record<string, number[]> = { 'P0.1': [0.2, 0.6, 0.85], 'P0.2': [0.15, 0.55, 0.8] };
