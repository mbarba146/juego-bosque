// El claro (encargo V09): la arena del juego, vacía. Dos vistas:
//   `claroL`: L cenital (P0.1, P5.4–P5.6, P6.1). Las mismas piezas del juego (tile de nieve, mancha de la
//             lumbre, árboles blancos de espaldas y con cara) con las DISTANCIAS a escala 0,8: el radio
//             de 120 px del juego aquí mide 96, para que el claro entero quepa en 207 px. Los sprites
//             van 1:1 (no se mezclan tamaños de píxel).
//   `claroM`: M lateral (P0.2, P6.6, P6.8–P6.11): horizonte de troncos blancos de espaldas, nieve y la
//             mancha de ceniza como una elipse en el suelo.
import { capa, linea, pegar, punto, rect, sprite, tramado } from '../nucleo/bufer';
import { idx } from '../nucleo/paleta_cine';
import { azar, azarEntero } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Lienzo } from '../nucleo/tipos';
import { ARENA_ARBOL_BLANCO_ESPALDAS, ARENA_MANCHA_LUMBRE, ARENA_NIEVE_TILE } from '../../render/arena/matrices_umbral_arena_a';
import { MATRICES_CAMPAMENTO_1 } from '../../render/estructuras/matrices_campamento_1';
import { ARBOL_BLANCO } from '../../render/matrices_v3';
import { mancha } from './cabana_exterior';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_, J = idx('j'), Q = idx('q'), F = idx('f');

/** Escala de las distancias respecto a la arena del juego, y el radio del claro que resulta. */
export const ESCALA_CLARO = 0.8;
export const RADIO_CLARO = 96;
/** Centro del claro = centro de la mancha de la lumbre (vista L). */
export const MANCHA = { x: 103, y: 224 };
/** Vista L: dónde espera el leñador (abajo) y por dónde entra la figura (arriba, de la ventisca). */
export const SUR_CLARO = { x: 103, y: 286 };
export const NORTE_CLARO = { x: 103, y: 150 };

export type Centro = 'nada' | 'lena' | 'mancha';
const NIEBLA_ANCHO = 20, ARBOLES_N = 14;

/** Pega un árbol con el pie en (x, y) recortando lo que caiga dentro del claro (ninguna copa entra). */
function arbolCerco(l: Lienzo, filas: string[], x: number, y: number, espejo: boolean): void {
  const s = sprite(filas), ox = Math.round(l.cam.x), oy = Math.round(l.cam.y), r2 = RADIO_CLARO * RADIO_CLARO;
  for (let j = 0; j < s.h; j++) {
    const wy = y - 78 + j, sy = wy - oy;
    if (sy < 0 || sy >= ALTO) continue;
    for (let i = 0; i < s.w; i++) {
      const v = s.pix[j * s.w + (espejo ? s.w - 1 - i : i)];
      if (!v) continue;
      const wx = x - 32 + i, sx = wx - ox, dx = wx - MANCHA.x + 0.5, dy = wy - MANCHA.y + 0.5;
      if (sx < 0 || sx >= ANCHO || dx * dx + dy * dy < r2) continue;
      l.pix[sy * ANCHO + sx] = v;
    }
  }
}

/** El claro visto desde arriba. `centro`: nada, la leña sin prender (P5.4; la llama es de V10) o la mancha. */
export function claroL(l: Lienzo, centro: Centro = 'mancha'): void {
  capa(l, 1);
  const ox = Math.round(l.cam.x), oy = Math.round(l.cam.y), teja = ARENA_NIEVE_TILE.filas, pix = l.pix;
  for (let sy = 0; sy < ALTO; sy++) {
    const y = sy + oy, v = (y >> 4) & 1 ? 15 - (y & 15) : y & 15, fila = (y & 3) * 4;
    for (let sx = 0; sx < ANCHO; sx++) {
      const x = sx + ox, u = (x >> 4) & 1 ? 15 - (x & 15) : x & 15;
      const d = Math.hypot(x - MANCHA.x + 0.5, y - MANCHA.y + 0.5) - RADIO_CLARO, b = BAYER[fila + (x & 3)];
      let c = teja[v][u] === 'q' ? Q : J;
      // la banda de ventisca: se cierra hacia el borde, un anillo `f` justo afuera, y luego afloja
      if (d >= 14) { if (b < 4) c = Q; }
      else if (d >= 0) c = b < 14 - d ? F : Q;
      else if (d > -NIEBLA_ANCHO && b < ((d + NIEBLA_ANCHO) / NIEBLA_ANCHO) * 15) c = Q;
      pix[sy * ANCHO + sx] = c;
    }
  }
  if (centro === 'mancha') pegar(l, ARENA_MANCHA_LUMBRE.filas, MANCHA.x - 10, MANCHA.y - 10);
  if (centro === 'lena') pegar(l, MATRICES_CAMPAMENTO_1.fogata_fria, MANCHA.x - 8, MANCHA.y - 4);
  for (let paso = 0; paso < 2; paso++) {                                     // primero los del norte (quedan detrás)
    for (let i = 1; i < ARBOLES_N; i++) {
      const a = ((90 + i * (360 / ARBOLES_N)) * Math.PI) / 180, r = (i % 2 ? 166 : 152) * ESCALA_CLARO;
      const sen = Math.sin(a), cara = sen > 0.6;
      if ((sen > 0) !== (paso === 1)) continue;
      arbolCerco(l, cara ? ARBOL_BLANCO[0] : ARENA_ARBOL_BLANCO_ESPALDAS.filas,
        MANCHA.x + Math.round(r * Math.cos(a)), MANCHA.y + Math.round(r * sen), Math.cos(a) > 0);
    }
  }
}

/** Vista M: los pies en 350; la mancha queda bajo la figura negra (a la izquierda, como en P0.2). */
export const PISO_CLARO = 350;
export const MANCHA_M = { x: 66, y: 354 };
const HORIZONTE = 326;

/**
 * Las astas de un tronco (V15, B20): ramas peladas hacia arriba, cada tronco con las suyas. La semilla sale de su x
 * (y de si es del cerco): cuántas son (3–5), a qué altura, de qué lado, qué tan largas y abiertas, y su ramita.
 */
function astas(l: Lienzo, x: number, y: number, m: number, alto: number, lejos: boolean, cuerpo: string): void {
  const s = 811 + x * 13 + (lejos ? 7 : 0), n = (lejos ? 3 : 4) + azarEntero(s, 0, 2), tramo = lejos ? 26 : 30;
  let lado = azar(s, 1) < 0.5 ? -1 : 1;
  for (let k = 0; k < n; k++) {
    if (azar(s, 20 + k) < 0.75) lado = -lado;                                   // casi siempre alterna
    const by = y - alto + 22 + Math.round((k + azar(s, 10 + k) * 0.8) * tramo);
    const largo = Math.round((lejos ? 10 : 16) + azar(s, 30 + k) * (lejos ? 8 : 14));
    const sube = Math.round(largo * (0.6 + azar(s, 40 + k) * 0.7)) + 4, x0 = x + lado * m, x1 = x + lado * (m + largo);
    for (let g = 0; g < (lejos ? 2 : 4); g++) linea(l, x0, by + g, x1, by - sube + g, g || lejos ? cuerpo : 'k');
    if (azar(s, 50 + k) < 0.3) continue;                                         // algunas, sin ramita
    const f = 0.35 + azar(s, 60 + k) * 0.35, fx = Math.round(x0 + (x1 - x0) * f), fy = Math.round(by - sube * f);
    const afuera = azar(s, 70 + k) < 0.5, dx = lado * (afuera ? 3 + azarEntero(s, 80 + k, 5) : -(2 + azarEntero(s, 80 + k, 4)));
    linea(l, fx, fy, fx + dx, fy - 7 - azarEntero(s, 90 + k, 8), cuerpo);
  }
}

/** Un tronco blanco de espaldas (sin cara), con el pie en (x, y): costura de corteza y astas arriba. */
function troncoBlanco(l: Lienzo, x: number, y: number, w: number, lejos: boolean): void {
  const cuerpo = lejos ? 'a' : 'j', luz = lejos ? 'j' : 'x', sombra = lejos ? 'q' : 'q', alto = lejos ? 250 : 300, m = w >> 1;
  rect(l, x - m, y - alto, w, alto, cuerpo); rect(l, x - m, y - alto, Math.max(2, w >> 2), alto, luz);
  rect(l, x + m - Math.max(2, w >> 2), y - alto, Math.max(2, w >> 2), alto, sombra);
  if (!lejos) {
    rect(l, x - m - 1, y - alto, 1, alto, 'k'); rect(l, x + m, y - alto, 1, alto, 'k');
    for (let k = 0; k < 9; k++) rect(l, x - 2 + (k % 3) * 2, y - 24 - k * 27 - (k % 2) * 6, 1, 10 + (k % 3) * 3, 'G');   // la costura
    for (let k = 0; k < 6; k++) rect(l, x - m + 3 + ((k * 7) % (w - 6)), y - 40 - k * 41, 2, 1, 'D');
  }
  astas(l, x, y, m, alto, lejos, cuerpo);
}

/** El claro de lado. La mancha se puede quitar (`centro` = 'nada') o cambiar por la leña sin prender. */
export function claroM(l: Lienzo, centro: Centro = 'mancha'): void {
  capa(l, 0);
  rect(l, 0, 0, ANCHO, HORIZONTE + 6, 'q'); tramado(l, 0, 0, ANCHO, 120, 'q', 'f', 7); tramado(l, 0, 120, ANCHO, 60, 'q', 'f', 3);
  tramado(l, 0, 250, ANCHO, 82, 'q', 'a', 9);
  capa(l, 0.5);
  for (let x = -40; x < 340; x += 26) troncoBlanco(l, x + 9, HORIZONTE - 2, 9, true);              // el cerco, al fondo
  tramado(l, -40, 262, 400, 64, '.', 'q', 9); tramado(l, -40, 300, 400, 26, '.', 'a', 8);
  capa(l, 1);
  for (let x = -90; x < 420; x += 62) troncoBlanco(l, x + 16, HORIZONTE + 3, 23, false);          // y delante, cada 62 px
  const izq = Math.round(l.cam.x);
  rect(l, izq, HORIZONTE + 3, ANCHO, 200, 'j'); tramado(l, izq, HORIZONTE + 3, ANCHO, 2, 'j', 'q', 8);
  for (let fila = 0, y = HORIZONTE + 9; y < 448; fila++, y += 7 + fila * 2) {                      // el moteado, en perspectiva
    for (let x = Math.floor(izq / 32) * 32 - 32 + ((fila * 13) % 32); x < izq + ANCHO + 32; x += 32 + fila * 3) rect(l, x, y, 2 + (fila >> 1), 1, 'q');
  }
  for (let x = -90; x < 420; x += 62) {                                                            // el pie de cada tronco, hundido en la nieve
    mancha(l, x + 16, HORIZONTE + 5, 17, 5, 'j', 16, true);
    tramado(l, x + 22, HORIZONTE + 1, 10, 4, 'j', 'q', 8);
  }
  if (centro === 'mancha') {
    mancha(l, MANCHA_M.x, MANCHA_M.y, 34, 7, 'q'); mancha(l, MANCHA_M.x - 2, MANCHA_M.y, 26, 5, 'i', 6);
    mancha(l, MANCHA_M.x + 4, MANCHA_M.y + 1, 14, 3, 'i', 11);
    for (let k = 0; k < 16; k++) punto(l, MANCHA_M.x - 30 + ((k * 23) % 60), MANCHA_M.y - 4 + ((k * 5) % 9), k % 3 ? 'j' : 'G');
    tramado(l, MANCHA_M.x - 38, MANCHA_M.y - 2, 6, 4, '.', 'q', 7); tramado(l, MANCHA_M.x + 32, MANCHA_M.y - 1, 7, 4, '.', 'q', 7);
  }
  if (centro === 'lena') { for (let g = 0; g < 3; g++) { linea(l, MANCHA_M.x - 10, MANCHA_M.y - g, MANCHA_M.x + 8, MANCHA_M.y - 6 - g, 'c'); linea(l, MANCHA_M.x - 8, MANCHA_M.y - 6 - g, MANCHA_M.x + 10, MANCHA_M.y - g, 'm'); } }
  tramado(l, izq, 410, ANCHO, 60, '.', 'q', 4);
}
