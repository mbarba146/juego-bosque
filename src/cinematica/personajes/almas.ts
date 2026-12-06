// La gente gris (encargo V07): almas que firmaron el mismo trato y repiten su gesto. Tres cuerpos de
// ~36 × 58 en grises, con los ojos vacíos, los pies deshechos en el suelo y, en la muñeca, una lazada gris
// apagada con un hilo gris que se pierde hacia el bosque.
//
//   alma(l, 'sombrero', x, y, { pose: 'gesto', cuadro: paso(t, 250, 4), espejo: true });
//   const a = anclasAlma('sombrero', x, y, o);  hiloGris(l, a.munecaX, a.munecaY, a.munecaX - 90, a.munecaY + 6);
//
// (x, y) = el suelo entre los pies. Miran a +x; `espejo` las voltea. Nada aquí es emisivo ni lleva color.
import { pegar, punto, type OpcionesPegar } from '../nucleo/bufer';
import type { Caja, Lienzo } from '../nucleo/tipos';
import { ALMAS, CICLICAS, type PoseAlma } from './almas_poses';
import type { CuadroAlma, Quien } from './almas_cuerpos';

export { ALMAS, POSES_ALMA, GESTO, type PoseAlma } from './almas_poses';
export { QUIENES, type CuadroAlma, type Quien } from './almas_cuerpos';

export interface OpcionesAlma {
  pose?: PoseAlma;
  cuadro?: number;
  espejo?: boolean;
  /** La lazada gris en la muñeca. Por defecto la lleva; `false` cuando ya se le cayó (P7.1). */
  lazada?: boolean;
  /** `tramados` (por defecto): de la rodilla al suelo se deshacen. `enteros`: pisan (para `almas_raiz`). */
  pies?: 'tramados' | 'enteros';
  remapa?: Uint8Array;
  /** 0..16, para aparecer o deshacerse entera. */
  disuelve?: number;
}
export interface AnclasAlma { munecaX: number; munecaY: number; manoX: number; manoY: number; ojoX: number; ojoY: number; coronillaX: number; coronillaY: number }

const SIN: OpcionesAlma = {}, OP: OpcionesPegar = {}, RECORTE: Caja = { x: 0, y: 0, w: 0, h: 0 };
const ANCLAS: AnclasAlma = { munecaX: 0, munecaY: 0, manoX: 0, manoY: 0, ojoX: 0, ojoY: 0, coronillaX: 0, coronillaY: 0 };
/** Altura de la rodilla: desde aquí hacia abajo el cuerpo se deshace en dos franjas (6 y 9 de 16). */
export const RODILLA = 12;

export function cuadroAlma(quien: Quien, o: OpcionesAlma = SIN): CuadroAlma {
  const pose = o.pose ?? 'de_pie', lista = ALMAS[quien][pose], k = Math.max(0, Math.floor(o.cuadro ?? 0));
  return lista[CICLICAS.has(pose) ? k % lista.length : Math.min(k, lista.length - 1)];
}

/**
 * La lazada sola (V15 B6): el mismo aro abierto de 3 × 2 que la del leñador (`lenador.ts`), pero gris apagado (nunca
 * brilla). Antes era un lazo de 3 × 3 con un cabo colgando, sobre la mano, que se leía como un "8". La mano de las almas
 * es del mismo gris claro que el aro, así que el aro va en la manga, un píxel antes de la mano: la tira, del lado del
 * codo; las dos puntas, del lado de la mano. (x, y) = la muñeca; (ux, uy) = hacia dónde queda la mano.
 */
export function lazadaGris(l: Lienzo, x: number, y: number, ux = 0, uy = 1): void {
  const n = Math.hypot(ux, uy) || 1, vx = ux / n, vy = uy / n;
  const bx = x - Math.round(vx * 2.5), by = y - Math.round(vy * 2.5), px = x - Math.round(vx * 1.5), py = y - Math.round(vy * 1.5);
  if (Math.abs(vx) > Math.abs(vy)) {                                  // brazo tendido: el aro, de pie
    punto(l, bx, by - 1, 'a'); punto(l, bx, by, 'a'); punto(l, bx, by + 1, 'a'); punto(l, px, by - 1, 'a'); punto(l, px, by + 1, 'a');
  } else {                                                            // brazo caído: el aro, tumbado
    punto(l, bx - 1, by, 'a'); punto(l, bx, by, 'a'); punto(l, bx + 1, by, 'a'); punto(l, bx - 1, py, 'a'); punto(l, bx + 1, py, 'a');
  }
}

/** Dibuja un alma. Devuelve su cuadro (matriz y puntos), por si hace falta la máscara. */
export function alma(l: Lienzo, quien: Quien, x: number, y: number, o: OpcionesAlma = SIN): CuadroAlma {
  const c = cuadroAlma(quien, o), esp = o.espejo === true, w = c.m[0].length, h = c.m.length;
  x = Math.floor(x); y = Math.floor(y);
  const x0 = x - (esp ? w - 1 - c.ax : c.ax), y0 = y - c.ay, dis = o.disuelve ?? 0;
  OP.espejo = esp; OP.remapa = o.remapa; OP.emisivo = false;
  if (o.pies === 'enteros') {
    OP.recorte = undefined; OP.disuelve = dis;
    pegar(l, c.m, x0, y0, OP);
  } else {
    const corte = Math.max(0, c.ay + 1 - RODILLA), medio = Math.min(h, corte + 6);
    OP.recorte = RECORTE; RECORTE.x = 0; RECORTE.w = w;
    RECORTE.y = 0; RECORTE.h = corte; OP.disuelve = dis;
    pegar(l, c.m, x0, y0, OP);
    RECORTE.y = corte; RECORTE.h = medio - corte; OP.disuelve = Math.max(dis, 6);
    pegar(l, c.m, x0, y0 + corte, OP);
    RECORTE.y = medio; RECORTE.h = h - medio; OP.disuelve = Math.max(dis, 9);
    pegar(l, c.m, x0, y0 + medio, OP);
    OP.recorte = undefined;
  }
  if (o.lazada !== false && dis < 8) {
    const s = esp ? -1 : 1;
    lazadaGris(l, x + s * c.muneca[0], y + c.muneca[1], s * (c.mano[0] - c.muneca[0]), c.mano[1] - c.muneca[1]);
  }
  return c;
}

/** Puntos de enganche en el mundo. OJO: sin `sal`, devuelve un objeto que se reutiliza. */
export function anclasAlma(quien: Quien, x: number, y: number, o: OpcionesAlma = SIN, sal: AnclasAlma = ANCLAS): AnclasAlma {
  const c = cuadroAlma(quien, o), s = o.espejo ? -1 : 1;
  x = Math.floor(x); y = Math.floor(y);
  sal.munecaX = x + s * c.muneca[0]; sal.munecaY = y + c.muneca[1];
  sal.manoX = x + s * c.mano[0]; sal.manoY = y + c.mano[1];
  sal.ojoX = x + s * c.ojo[0]; sal.ojoY = y + c.ojo[1];
  sal.coronillaX = x + s * c.coronilla[0]; sal.coronillaY = y + c.coronilla[1];
  return sal;
}

/**
 * El hilo gris: de la muñeca (x0, y0) hasta (x1, y1), colgando `cuelga` px en el medio (0 = tenso, cuando
 * lo jalan). Con `pierde`, se va deshaciendo en puntos hacia el extremo (x1, y1): se pierde en el bosque.
 */
export function hiloGris(l: Lienzo, x0: number, y0: number, x1: number, y1: number, cuelga = 5, pierde = true): void {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) {
    const p = i / n;
    if (pierde && p > 0.45 && ((i * 5) & 7) < (p - 0.45) * 15) continue;
    punto(l, Math.round(x0 + (x1 - x0) * p), Math.round(y0 + (y1 - y0) * p + cuelga * 4 * p * (1 - p)), 'i');
  }
}

const CAE: string[][] = [
  ['.i.', 'i.i', 'i.i', '.i.', '.i.', '..i'],          // se afloja: el lazo se abre y cuelga
  ['.ii.', 'i..i', '.ii.', '..i.', '.i..'],            // en el aire
  ['i......', '.iii.ii', '....i..'],                   // en el suelo, tendida
];
/**
 * La lazada que se cae (3 cuadros, P7.1): (x, y) = la muñeca, `suelo` = la y del piso.
 * 0 se afloja en la muñeca · 1 a media caída · 2 tendida en el suelo (se queda ahí).
 */
export function lazadaCae(l: Lienzo, x: number, y: number, cuadro: number, suelo: number): void {
  const k = Math.max(0, Math.min(2, Math.floor(cuadro))), m = CAE[k];
  const py = k === 0 ? y : k === 1 ? Math.round((y + suelo) / 2) : suelo - m.length + 1;
  OP.espejo = false; OP.remapa = undefined; OP.emisivo = false; OP.disuelve = 0; OP.recorte = undefined;
  pegar(l, m, Math.floor(x) - 1, py, OP);
}
