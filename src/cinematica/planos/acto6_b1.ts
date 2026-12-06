// Acto VI-b (encargo V12g; montaje V15 lote 08; V15 corta A): lo común del encuadre fijo del claro (el de P0.2:
// copos quietos, el hilo entre los dos, el aro tirado en la nieve y, desde P6.8, los surcos del arrastre).
// P6.8 (el arrastre) está en acto6_b5.ts; P6.9, en acto6_b4.ts.
import type { Lienzo } from '../nucleo/tipos';
import { luzRedonda } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { pm } from '../efectos/base';
import { hilo, type OpcionesHilo } from '../efectos/dorado';
import type { OpcionesCopos } from '../efectos/nieve';
import { objeto } from '../personajes/objetos_2';
import { ENCUADRE_CLARO as E } from './acto0';

/** El tiempo de la nieve donde P0.1 la dejó: los copos siguen quietos hasta P6.11. */
export const QUIETOS = 1000;
export const COPOS_CLARO: OpcionesCopos = { cantidad: 34, capas: 2, semilla: 5 };
/**
 * V15 corta A · el arrastre de P6.8: él da dos pasos de `PASO_68` px alejándose (de `EL_ANTES` a `LENADOR_X`) y en cada
 * uno el hilo, tenso, arrastra a la figura `ARRASTRE[k]` px hacia él. Tras P6.8 queda en `NEGRO_TRAS`; tras su paso
 * de P6.10, él queda en `EL_TRAS`. (Antes de V15 corta A la figura acababa 6 px más cerca por sus propios tirones.)
 */
export const PASO_68 = 11, EL_ANTES = E.LENADOR_X - 2 * PASO_68, ARRASTRE = [9, 9] as const;
export const NEGRO_TRAS = E.NEGRO_X + ARRASTRE[0] + ARRASTRE[1], PASO_610 = 9, EL_TRAS = E.LENADOR_X + PASO_610;
/** Donde queda tirado el aro en la nieve: lo suelta su mano (P6.8) y cae a un paso de sus botas, hacia la figura. */
export const TIRADA = { x: E.LENADOR_X - 22, y: E.PISO + 5 };
/** Radios del aro tirado, a la escala del claro: el mismo aro del detalle (cerrado, sin nudo), visto de lejos. */
export const ARO = { rx: 5, ry: 2 };

const SURCO = idx('F'), BORDE = idx('x'), GARRA = idx('G');
/** Los surcos: [fila bajo el piso, desde (px detrás del ancla), hasta (px delante), grueso]. Rodillas, anchos; garras, finos. */
const SURCOS = [[1, -14, -2, 2], [4, -10, 2, 2], [2, 6, 18, 1], [3, 8, 20, 1], [5, 7, 19, 1]] as const;
/**
 * Los surcos del arrastre (V15 corta A): de donde estaba de rodillas (`NEGRO_X`) a donde la ha llevado el hilo (`x`).
 * Van en la nieve de delante del cuerpo (filas bajo el piso), así se ven aunque el cuerpo esté encima; delante, la
 * nieve que empuja. Con `x` ≤ `NEGRO_X` no hay nada.
 */
export function surcos(l: Lienzo, x: number = NEGRO_TRAS): void {
  const d = Math.round(x) - E.NEGRO_X;
  if (d <= 0) return;
  for (const [fila, desde, hasta, grueso] of SURCOS) {
    const y = E.PISO + fila, x0 = E.NEGRO_X + desde, x1 = E.NEGRO_X + hasta + d;
    for (let sx = x0; sx <= x1; sx++) {
      if (grueso === 1 && (sx * 7 + fila * 3) % 11 === 0) continue;               // la garra salta: rayas, no una cinta
      pm(l, sx, y, grueso === 1 ? GARRA : SURCO);
      if (grueso > 1) pm(l, sx, y + 1, BORDE);                                       // el canto iluminado del surco
    }
    if (grueso > 1) for (let k = 0; k < 3; k++) pm(l, x1 + 1 + k, y - (k === 1 ? 1 : 0), BORDE);   // la nieve que empuja
  }
}

/**
 * La escopeta, que el hombre dejó caer en la nieve a su espalda mientras miraba dentro del hueco, y lo que hay en la
 * nieve del claro: desde P6.8, los surcos del arrastre hasta `arrastre` (por defecto, completos: P6.9–P6.11).
 */
export function escopetaNieve(l: Lienzo, arrastre: number = NEGRO_TRAS): void {
  objeto(l, 'escopeta', E.LENADOR_X + 24, E.PISO + 6);
  surcos(l, arrastre);
}
const HILO: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

/**
 * El hilo entre los dos, flojo: del hueco del pecho negro (`cx, cy`) baja a la nieve, corre por ella y sube hasta
 * (`x`, `y`): la muñeca del hombre o, ya suelto, el borde del aro tirado en la nieve.
 */
export function hiloClaro(l: Lienzo, t: number, cx: number, cy: number, x: number, y: number, avance: number, o?: OpcionesHilo): void {
  const suelo = E.PISO + 4, tirado = y >= E.PISO;
  HILO[0] = cx; HILO[1] = cy;
  HILO[2] = cx + 16; HILO[3] = suelo - 2;
  HILO[4] = (cx + x) / 2; HILO[5] = suelo + 1;
  HILO[6] = x - 12; HILO[7] = tirado ? y : suelo - 1;
  HILO[8] = x; HILO[9] = y;
  hilo(l, HILO, avance, t, o);
  if (avance >= 1) for (let k = 2; k < 8; k += 2) luzRedonda(l, HILO[k], HILO[k + 1], 6);   // alumbra la nieve (radio 6)
}

const TENSO = emi('x'), BAJO = emi('y'), BRILLO = emi('w');
/**
 * El hilo TENSO: recta de 2 px (Bresenham, y su fila de debajo) de (x0, y0) a (x1, y1), más clara que el hilo flojo,
 * con un brillo que corre hacia (x1, y1). P6.8 (de su pecho a la muñeca de él) y P6.9 (del pecho a sus puños).
 */
export function recta(l: Lienzo, t: number, x0: number, y0: number, x1: number, y1: number): void {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, corre = Math.floor(t / 40);
  let e = dx + dy, x = x0, y = y0;
  for (let k = 0; k < 400; k++) {
    pm(l, x, y, (k + 64 - (corre % 64)) % 9 === 0 ? BRILLO : TENSO); pm(l, x, y + 1, BAJO);
    if (x === x1 && y === y1) break;
    const e2 = 2 * e;
    if (e2 >= dy) { e += dy; x += sx; }
    if (e2 <= dx) { e += dx; y += sy; }
  }
}

const AT = emi('t'), AY = emi('y'), AX = emi('x'), AO = emi('o'), SOMBRA = idx('r');
/**
 * El aro tirado en la nieve, a la escala del claro: una elipse CERRADA de 1 px (11 × 5), sin nudo ni cabos, con
 * su sombra debajo; un destello la recorre. `brillo` 0: el hilo ya se aflojó (P6.10, P6.11) y queda en `o`.
 */
export function aroNieve(l: Lienzo, t: number, x = TIRADA.x, y = TIRADA.y, brillo = 1): void {
  const n = 28, corre = Math.floor(t / 90) % n;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, px = Math.round(x + ARO.rx * Math.cos(a)), py = Math.round(y + ARO.ry * Math.sin(a));
    if (Math.sin(a) > 0.5) pm(l, px, py + 1, SOMBRA);
    pm(l, px, py, brillo <= 0 ? AO : i === corre ? AX : (i + 1) % n === corre ? AY : AT);
  }
  if (brillo > 0) luzRedonda(l, x, y, 7);
}
