// El verde que «pinta» la primavera falsa (encargo V10; decisión V4 del director): una mano de pintura que
// avanza sobre la nieve (P3.10) y que, al final, se apaga al paso del leñador (P7.1). No es un fundido: es
// una brocha. El borde va despeinado en cerdas, deja goterones y lleva un filo húmedo de 2 px.
// Trabaja sobre lo YA pintado (píxeles de pantalla): cambia unas claves por otras. Lo emisivo no se toca.
import { idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, type Caja, type Lienzo } from '../nucleo/tipos';

const ANCHO = ANCHO_, ALTO = ALTO_;

function tabla(cambios: Record<string, string>): Uint8Array {
  const t = new Uint8Array(64);
  for (const [de, a] of Object.entries(cambios)) t[idx(de)] = idx(a);
  return t;
}
/** Nieve y grises → verdes limpios (el invierno tapado). Lo que no está en la tabla se queda como está. */
export const VERDE = tabla({ j: 'h', x: 'h', a: 'l', q: 'l', N: 'h', f: 'M', F: 'g', C: 'h', G: 'v', i: 'v', z: 'g' });
/** Verdes → invierno gris (la pintura se apaga). */
export const APAGADO = tabla({ h: 'a', l: 'i', g: 'G', M: 'F', v: 'G', L: 'a', n: 'F', Q: 'a', A: 'f' });
const FILO_VERDE = idx('L'), FILO_CLARO = idx('x'), FILO_GRIS = idx('j');

/** Cuánto se adelanta (+) o se atrasa (−) el borde de la brocha en la fila `y`: cerdas de 3 px y goterones. */
export function cerda(y: number, semilla = 1): number {
  const banda = Math.floor(y / 3), fina = azar(semilla, banda) * 7 - 3.5;
  const gruesa = Math.sin(y * 0.045 + semilla) * 9 + Math.sin(y * 0.11 + semilla * 2) * 4;
  const gota = azar(semilla + 1, Math.floor(y / 2)) > 0.93 ? 9 : 0;     // un pelo suelto que se adelanta
  return Math.round(fina + gruesa + gota);
}

export interface OpcionesBrocha {
  /** +1: la brocha avanza hacia la derecha (pinta lo que queda a su izquierda). −1: hacia la izquierda. */
  dir?: number;
  /** Tabla de cambios (`VERDE`, `APAGADO` o una propia). */
  tabla?: Uint8Array;
  /** Zona de pantalla (por defecto, toda): la ventana, el suelo… */
  caja?: Caja;
  /** Sin filo húmedo. */
  sinFilo?: boolean;
  semilla?: number;
}
const SIN: OpcionesBrocha = {};

/**
 * Pasa la brocha hasta la x de pantalla `frente` (más las cerdas): todo lo que ya quedó atrás cambia de
 * clave según la tabla. En el borde, 2 px de filo húmedo (más claro) sobre lo recién pintado.
 * Devuelve cuántos píxeles cambió. Para llenar la pantalla: `frente` de −20 a 227 (con `dir` +1).
 */
export function brocha(l: Lienzo, frente: number, o: OpcionesBrocha = SIN): number {
  const dir = o.dir ?? 1, tb = o.tabla ?? VERDE, c = o.caja, s = o.semilla ?? 1, pix = l.pix;
  const x0 = Math.max(0, c ? c.x : 0), x1 = Math.min(ANCHO, c ? c.x + c.w : ANCHO);
  const y0 = Math.max(0, c ? c.y : 0), y1 = Math.min(ALTO, c ? c.y + c.h : ALTO);
  const verde = tb === VERDE, filo = o.sinFilo !== true;
  let n = 0;
  for (let sy = y0; sy < y1; sy++) {
    const borde = Math.round(frente) + cerda(sy, s) * dir;
    const a = dir > 0 ? x0 : Math.max(x0, borde), b = dir > 0 ? Math.min(x1, borde) : x1;
    for (let sx = a, i = sy * ANCHO + a; sx < b; sx++, i++) {
      const v = pix[i];
      if (v >= 128) continue;                                           // lo emisivo no se pinta
      const w = tb[v];
      if (w === 0) continue;
      const lejos = dir > 0 ? borde - 1 - sx : sx - borde;
      pix[i] = filo && lejos < 2 ? (verde ? (lejos === 0 ? FILO_CLARO : FILO_VERDE) : FILO_GRIS) : w;
      n++;
    }
  }
  return n;
}

const OP: OpcionesBrocha = {};
/** P3.10: el verde avanza sobre la nieve. `p` 0..1 cruza la zona de izquierda a derecha (o al revés con `dir` −1). */
export function pintarVerde(l: Lienzo, p: number, dir = 1, caja?: Caja): number {
  if (p <= 0) return 0;
  const x0 = caja ? caja.x : 0, w = caja ? caja.w : ANCHO;
  OP.dir = dir; OP.tabla = VERDE; OP.caja = caja; OP.sinFilo = p >= 1; OP.semilla = 1;
  return brocha(l, dir > 0 ? x0 - 22 + (w + 44) * p : x0 + w + 22 - (w + 44) * p, OP);
}
/**
 * P7.1: el verde se apaga detrás del leñador. Todo lo que queda a la izquierda de la x de pantalla `frente`
 * (él camina hacia la derecha) vuelve a ser invierno gris, con el mismo borde de brocha.
 */
export function apagarVerde(l: Lienzo, frente: number, caja?: Caja): number {
  OP.dir = 1; OP.tabla = APAGADO; OP.caja = caja; OP.sinFilo = false; OP.semilla = 3;
  return brocha(l, frente, OP);
}
