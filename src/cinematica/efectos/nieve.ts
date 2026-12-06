// La nieve y lo que cae (encargo V10): nevada en 3 capas con parallax, ventisca, polvo de nieve de la
// puerta, nieve que entra por el suelo y hojas de otoño. Cada partícula es f(semilla, i, tiempo): para
// frenar o reanudar la nevada se le pasa un tiempo ya frenado (`frenar` y `reanudar`, en base.ts).
// La nieve NO es emisiva: toma la luz del sitio por donde pasa.
import { idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Lienzo } from '../nucleo/tipos';
import { mod, pm, px } from './base';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;
const X = idx('x'), J = idx('j'), Q = idx('q'), A = idx('a'), F = idx('f');
export const MAX_COPOS = 140;
/** Velocidad y parallax de cada capa: lejos, media, cerca. */
const RITMO = [0.42, 0.68, 1], PAR = [0.3, 0.6, 1];
const CAMPO_W = ANCHO + 24, CAMPO_H = ALTO + 24;

export interface OpcionesCopos {
  /** Cuántos copos (máximo 140). Por defecto 60. */
  cantidad?: number;
  /** Viento en px/s de la capa cercana; negativo = hacia la izquierda. Por defecto 6. */
  viento?: number;
  /** 1, 2 o 3 capas de profundidad. Por defecto 3. */
  capas?: number;
  /** Caída en px/s de la capa cercana. Por defecto 34. */
  caida?: number;
  semilla?: number;
  /** Ventisca: los copos cercanos son rayas en la dirección del viento y hay rachas que los empujan. */
  rayas?: boolean;
  /** Vista cenital sobre nieve clara: cada copo echa un punto de sombra en el suelo (se ven suspendidos). */
  sombra?: boolean;
  /** Solo se pintan los copos por encima de esta y de pantalla (un suelo, un alféizar). */
  hastaY?: number;
}
const SIN: OpcionesCopos = {};

/**
 * Nevada. `tau` es el tiempo de la nieve en ms: pasa `t` para que caiga normal, `frenar(t)` para que se
 * detenga (P0.1) o `reanudar(t)` para que vuelva a caer (P6.11). Con el mismo `tau`, el mismo cuadro.
 */
export function copos(l: Lienzo, tau: number, o: OpcionesCopos = SIN): void {
  const n = Math.min(MAX_COPOS, o.cantidad ?? 60), capas = Math.max(1, Math.min(3, o.capas ?? 3));
  const viento = o.viento ?? 6, caida = o.caida ?? 34, s = o.semilla ?? 1, T = tau / 1000;
  const rayas = o.rayas === true, sombra = o.sombra === true, tope = o.hastaY ?? ALTO;
  const cx = l.cam.x, cy = l.cam.y, dir = viento < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    // De cada 6 copos: 3 lejos, 2 a media distancia y 1 cerca (con menos capas, se quedan los de cerca).
    const r = i % 6, k = Math.max(3 - capas, r < 3 ? 0 : r < 5 ? 1 : 2), f = RITMO[k];
    const propio = 0.8 + azar(s + 2, i) * 0.4, fase = azar(s + 3, i) * 6.2832;
    const y0 = azar(s + 1, i) * CAMPO_H;
    let x = azar(s, i) * CAMPO_W + viento * f * propio * T - cx * PAR[k];
    const y = y0 + caida * f * propio * T - cy * PAR[k];
    // Mecerse: en calma el copo oscila; en ventisca, rachas largas que arrastran a todos los de una zona.
    x += rayas ? Math.sin(T * 1.7 + y0 * 0.012) * 9 * f : Math.sin(T * (0.9 + propio) + fase) * (2 + k);
    const sx = Math.floor(mod(x, CAMPO_W)) - 12, sy = Math.floor(mod(y, CAMPO_H)) - 12;
    if (sy >= tope) continue;
    if (sombra) {
      // Sobre nieve un copo blanco no se ve: se le pone un filo de sombra abajo a la derecha (una cuenta en
      // relieve) y, a los de cerca, la sombra que echan en el suelo, más lejos cuanto más alto vuelan.
      const g = k + 1;                                                 // cuenta de 1, 2 o 3 px de lado
      for (let j = 0; j <= g; j++) { px(l, sx + g, sy + j, F); px(l, sx + j, sy + g, F); }
      for (let j = 0; j < g * g; j++) px(l, sx + (j % g), sy + Math.floor(j / g), X);
      if (k > 0) { px(l, sx + 4 + k, sy + 7 + k * 3, Q); px(l, sx + 5 + k, sy + 7 + k * 3, Q); }
      continue;
    }
    if (k === 0) { px(l, sx, sy, rayas ? J : Q); if (rayas) px(l, sx - dir, sy, J); continue; }
    if (!rayas) {
      px(l, sx, sy, X);
      if (k === 2) { px(l, sx + 1, sy, X); px(l, sx, sy + 1, X); px(l, sx + 1, sy + 1, J); }
      continue;
    }
    // Raya: 5 px (media) o 9 px (cerca), tendida según el viento, con la cola más apagada.
    const largo = k === 1 ? 5 : 9;
    for (let j = 0; j < largo; j++) px(l, sx - dir * j, sy - (j >> 1), j < largo - 3 ? X : J);
  }
}

const VENTISCA: OpcionesCopos = { cantidad: 140, viento: -150, caida: 62, rayas: true };
/** Perfil de las cortinas de ventisca: dos ondas (de 256 y 128 px) ya calculadas, en dieciseisavos. */
const ONDA_A = new Int8Array(256), ONDA_B = new Int8Array(128);
for (let i = 0; i < 256; i++) ONDA_A[i] = Math.round(Math.sin((i / 256) * 6.2832) * 5);
for (let i = 0; i < 128; i++) ONDA_B[i] = Math.round(Math.sin((i / 128) * 6.2832) * 3);
/**
 * Ventisca: cortinas de nieve en polvo que cruzan la pantalla tendidas por el viento (velos tramados que
 * se espesan y se abren) y, encima, 140 copos hechos rayas. `fuerza` 0..1 la amaina; `dir` −1 = sopla
 * hacia la izquierda. Es de PANTALLA: no mira la cámara.
 */
export function ventisca(l: Lienzo, t: number, fuerza = 1, dir = -1): void {
  if (fuerza <= 0) return;
  const T = t / 1000, pix = l.pix, a = Math.floor(T * 230), b = Math.floor(T * 390), nivel = 8 * fuerza - 6;
  for (let sy = 0; sy < ALTO; sy++) {
    const fila = (sy & 3) * 4, base = sy * ANCHO;
    // Cada fila va corrida respecto a la de arriba (la cortina cae tendida) y además ondea.
    const ua = a + sy + (sy >> 1) + Math.round(Math.sin(sy * 0.017 + T * 1.1) * 22), ub = b + sy * 3 + 40;
    for (let sx = 0; sx < ANCHO; sx++) {
      const u = sx * -dir;
      const d = ONDA_A[(u + ua) & 255] + ONDA_B[(u * 2 + ub) & 127] + nivel;
      if (d > 0 && BAYER[fila + (sx & 3)] < d) pix[base + sx] = d > 7 ? X : J;
    }
  }
  VENTISCA.viento = 150 * dir; VENTISCA.cantidad = Math.round(MAX_COPOS * fuerza);
  copos(l, t, VENTISCA);
}

/**
 * Polvo de nieve que se desprende con un golpe (P2.7): `n` puntos que saltan desde una franja de `ancho`
 * px centrada en (x, y) y caen. `edad` = ms desde el golpe; dura 650 ms.
 */
export function polvoNieve(l: Lienzo, x: number, y: number, edad: number, n = 6, ancho = 22, semilla = 9): void {
  if (edad < 0 || edad >= 650) return;
  const T = edad / 1000;
  for (let i = 0; i < n; i++) {
    const fin = 0.38 + azar(semilla + 3, i) * 0.27;
    if (T >= fin) continue;
    const px0 = x + (azar(semilla, i) - 0.5) * ancho, vx = (azar(semilla + 1, i) - 0.5) * 26;
    const vy = -14 - azar(semilla + 2, i) * 16;
    pm(l, px0 + vx * T, y + vy * T + 150 * T * T, T < fin * 0.5 ? X : T < fin * 0.8 ? J : A, 3);
    if (i % 3 === 0 && T < fin * 0.4) pm(l, px0 + vx * T + 1, y + vy * T + 150 * T * T, J, 3);
  }
}

/**
 * Nieve que el viento mete por el suelo desde una puerta abierta (P3.1): una cuña baja que se adelgaza
 * desde (x, y) hacia `dir`, y regueros que corren a ras del piso. `fuerza` 0..1 la hace crecer.
 */
export function nieveEntra(l: Lienzo, x: number, y: number, t: number, fuerza = 1, dir = -1, alcance = 64): void {
  if (fuerza <= 0) return;
  const largo = Math.round(alcance * Math.min(1, fuerza));
  for (let d = 0; d < largo; d++) {                                    // la cuña
    const p = d / largo, alto = Math.round(5 * (1 - p) * (1 - p) * fuerza + 0.6);
    const roto = azar(41, d) < p * p * 0.8;
    if (alto <= 0 || roto) continue;
    for (let j = 0; j < alto; j++) pm(l, x + dir * d, y - j, j === alto - 1 ? X : J, 3);
    if (d % 3 === 1) pm(l, x + dir * d, y + 1, Q, 2);                  // la cuña se derrama hacia el frente
    if (d % 7 === 2 && p < 0.7) pm(l, x + dir * d - 1, y + 2, Q, 2);
  }
  const T = t / 1000;
  for (let i = 0; i < 9; i++) {                                        // regueros
    const rec = mod(azar(42, i) * alcance + T * (38 + azar(43, i) * 40), alcance * 1.3);
    if (rec > largo * 1.25) continue;
    const wy = y - 1 - (i % 4) - Math.round(Math.sin(rec * 0.2 + i)), wx = x + dir * rec;
    pm(l, wx, wy, X, 4); pm(l, wx - dir, wy, X, 3); pm(l, wx - dir * 2, wy, J, 3);
    if (i & 1) pm(l, wx - dir * 3, wy, Q, 2);
  }
}

export interface OpcionesHojas {
  /** Por defecto 20. */
  cantidad?: number;
  /** Deriva en px/s. Por defecto 12. */
  viento?: number;
  semilla?: number;
  /** Solo por encima de esta y de pantalla (el suelo). */
  hastaY?: number;
}
const SIN_HOJAS: OpcionesHojas = {};
const HOJA = [idx('y'), idx('o'), idx('t'), idx('e'), idx('y')], NERVIO = [idx('o'), idx('d'), idx('r'), idx('d'), idx('m')];

/**
 * Hojas de otoño (P1.1): caen meciéndose como un péndulo y giran: tendidas en el centro del vaivén y de
 * canto en los extremos. Dos capas de profundidad. Cada hoja son 2 o 3 px con su nervio más oscuro.
 */
export function hojas(l: Lienzo, t: number, o: OpcionesHojas = SIN_HOJAS): void {
  const n = Math.min(60, o.cantidad ?? 20), viento = o.viento ?? 12, s = o.semilla ?? 4, T = t / 1000;
  const tope = o.hastaY ?? ALTO, cx = l.cam.x, cy = l.cam.y;
  for (let i = 0; i < n; i++) {
    const cerca = i % 3 !== 0, f = cerca ? 1 : 0.6, par = cerca ? 1 : 0.5;
    const w = 1.6 + azar(s + 2, i) * 1.4, ang = T * w + azar(s + 3, i) * 6.2832;
    const vaiven = Math.sin(ang), amp = (5 + azar(s + 4, i) * 7) * f;
    const x = azar(s, i) * CAMPO_W + viento * f * T + vaiven * amp - cx * par;
    // Cae más despacio en los extremos del vaivén (donde la hoja planea) y más deprisa al cruzar el centro.
    const y = azar(s + 1, i) * CAMPO_H + (17 + azar(s + 5, i) * 12) * f * T - Math.cos(ang * 2) * 1.5 - cy * par;
    const sx = Math.floor(mod(x, CAMPO_W)) - 12, sy = Math.floor(mod(y, CAMPO_H)) - 12;
    if (sy >= tope) continue;
    const c = HOJA[i % 5], nv = NERVIO[i % 5], sube = Math.cos(ang) > 0 ? 1 : -1;
    if (vaiven > 0.7 || vaiven < -0.7) {                              // extremo: de canto, inclinada
      px(l, sx, sy, c); px(l, sx + sube, sy + 1, c); px(l, sx + sube, sy + 2, nv);
      if (cerca) { px(l, sx, sy + 1, c); px(l, sx + sube * 2, sy + 2, c); px(l, sx + sube * 2, sy + 3, nv); }
    } else {                                                           // centro: tendida, con su rabo
      px(l, sx, sy, c); px(l, sx + 1, sy, c); px(l, sx + 2, sy, nv);
      if (cerca) { px(l, sx + 1, sy - 1, c); px(l, sx + 2, sy - 1, c); px(l, sx + 3, sy, c); px(l, sx + 4, sy + 1, nv); }
    }
  }
}
