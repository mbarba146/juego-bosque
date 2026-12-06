// La linde del sur (encargo V09): el borde derecho del puesto y su niebla, en dos modos.
//   `pared`: como la ve él. Densa, lisa, de canto recto y franjas rectas: un muro pintado. No se mueve.
//   `vaho`:  como es. Delgada, de orilla ondulada, deja ver el bosque detrás y se aparta `abre` px
//            alrededor de quien la cruza (P4.4: 12 px ante la niña; P7.2: 20 px ante él).
import { capa, punto, rect, tramado } from '../nucleo/bufer';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Lienzo } from '../nucleo/tipos';
import { idx } from '../nucleo/paleta_cine';
import { NIEBLA_X, puesto, type EstadoPuesto } from './puesto';
import { poste as posteDe } from './puesto_piezas';
import { PISO } from './puesto_fondo';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_, J = idx('j'), A = idx('a');

export type ModoNiebla = 'pared' | 'vaho';
export interface Quien { x: number; y: number; w?: number }
export interface EstadoLinde extends EstadoPuesto {
  /** Por defecto, `pared`. */
  niebla?: ModoNiebla;
  /** Solo en `vaho`: cuántos px se aparta la niebla a cada lado de `quien`. 0 = cerrada. */
  abre?: number;
  /** Los pies de quien la cruza (mundo) y su ancho (por defecto 28). Por defecto: (`NIEBLA_X` + 14, `PISO`). */
  quien?: Quien;
  /** En `vaho`: 0..1, la niebla entera se deshace (P7.2, 6 pasos). Por defecto, 0. */
  disuelve?: number;
  /** Un segundo poste, sin rayas, al borde de la niebla (el del conejo en P4.4, si V12 lo quiere ahí). */
  mojon?: boolean;
}

/** La cámara de los planos de la linde (P4.4, P4.8, P5.1, P7.2): la niebla ocupa el tercio derecho. */
export const CAM_LINDE = 250;
/** El poste del borde, si se pide con `mojon`. */
export const MOJON = { x: NIEBLA_X - 34, y: PISO - 2 };
const QUIEN: Quien = { x: NIEBLA_X + 14, y: PISO };

/** El muro: cinco franjas verticales de canto recto, cada una más cerrada, y detrás un blanco liso. */
function pared(l: Lienzo): void {
  const y0 = Math.round(l.cam.y), fin = Math.round(l.cam.x) + ANCHO;
  for (let k = 0; k < 5; k++) tramado(l, NIEBLA_X + k * 6, y0, 6, ALTO, '.', k < 3 ? 'a' : 'j', 2 + k * 3);
  tramado(l, NIEBLA_X + 18, y0, 12, ALTO, 'a', 'j', 10);
  if (fin <= NIEBLA_X + 30) return;
  rect(l, NIEBLA_X + 30, y0, fin - NIEBLA_X - 30, ALTO, 'j');
  for (let y = y0 - (((y0 % 64) + 64) % 64); y < y0 + ALTO; y += 64) {      // vetas rectas, a regla
    tramado(l, NIEBLA_X + 30, y + 30, fin - NIEBLA_X - 30, 3, 'j', 'a', 5);
  }
  tramado(l, NIEBLA_X + 30, PISO + 40, fin - NIEBLA_X - 30, ALTO, 'j', 'a', 4);   // abajo, apenas más gris
}

/** El vaho: densidad por píxel (0..16), ondulada y con el hueco alrededor de `quien`. */
function vaho(l: Lienzo, t: number, abre: number, q: Quien, disuelve: number): void {
  const ox = Math.round(l.cam.x), oy = Math.round(l.cam.y), pix = l.pix;
  const medio = (q.w ?? 28) >> 1;
  const menos = Math.round(Math.max(0, Math.min(1, disuelve)) * 6) * 3;      // 6 pasos
  for (let sy = 0; sy < ALTO; sy++) {
    const y = sy + oy;
    const orilla = NIEBLA_X + Math.round(7 * Math.sin(y / 23 + t / 900) + 3 * Math.sin(y / 9 - t / 600));
    const jiron = Math.sin(y / 15 + t / 1300) + Math.sin(y / 37 - t / 2100);  // −2..2: mechones horizontales
    // el hueco: una cápsula de la altura de una persona, con los pies en q
    const dyq = y > q.y ? y - q.y : y < q.y - 62 ? q.y - 62 - y : 0;
    for (let sx = Math.max(0, orilla - 14 - ox); sx < ANCHO; sx++) {
      const x = sx + ox, hondo = x - orilla;
      let d = hondo < 0 ? 3 + (hondo >> 2) : Math.min(9, 3 + (hondo >> 2));
      d += Math.round(jiron * 1.5) - menos;
      if (abre > 0) {
        const dist = Math.hypot(x - q.x, dyq * 0.6) - abre - medio;
        if (dist < 0) continue;
        if (dist < 8) d -= 8 - Math.round(dist);
      }
      if (d > 0 && BAYER[(y & 3) * 4 + (x & 3)] < d) pix[sy * ANCHO + sx] = (y + (x >> 2)) % 23 < 19 ? J : A;
    }
  }
}

/** Solo la niebla, sobre lo que ya esté pintado (el puesto u otro fondo). Coordenadas del mundo del puesto. */
export function niebla(l: Lienzo, modo: ModoNiebla, t = 0, abre = 0, quien: Quien = QUIEN, disuelve = 0): void {
  capa(l, 1);
  if (modo === 'pared') pared(l); else vaho(l, t, abre, quien, disuelve);
}

/** El borde derecho del puesto con su niebla. Usa la cámara que le pongan (`CAM_LINDE` para los planos fijos). */
export function linde(l: Lienzo, e: EstadoLinde): void {
  puesto(l, e);
  if (e.mojon) { posteDe(l, MOJON.x, MOJON.y, 0); punto(l, MOJON.x, MOJON.y - 51, 'r'); }
  niebla(l, e.niebla ?? 'pared', e.t, e.abre ?? 0, e.quien ?? QUIEN, e.disuelve ?? 0);
}
