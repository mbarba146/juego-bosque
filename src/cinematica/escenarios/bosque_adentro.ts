// Bosque adentro (encargo V09): L cenital, 207 × 950, para el viaje hacia el norte de P5.3. La cámara
// sube: `cam.y` va de `VIAJE.de` (abajo, el verde) a `VIAJE.a` (arriba, la nieve). Tres tramos encadenados:
//   verde (y 620–950): el `ARBOL` del juego clonado en rejilla exacta y una senda a regla. Pintado.
//   viejo (y 300–620): robles y abetos viejos, ya desordenados; la senda serpea. Un listón amarillo.
//   nieve (y 0–300): los árboles blancos con cara, en dos filas, y la rama de la que cuelga la escopeta.
// Árboles = matrices del juego tal cual. Sin personajes ni copos. V15 (B7): el listón cuelga de una rama y se mece;
// los papeles son hojas dobladas al pie de los troncos que él tala; la escopeta se puede quitar.
import { linea, pegar, punto, rect, tramado } from '../nucleo/bufer';
import { emi, idx } from '../nucleo/paleta_cine';
import { azar, paso } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { ARENA_NIEVE_TILE } from '../../render/arena/matrices_umbral_arena_a';
import { ARBOL } from '../../render/matrices';
import { ABETO, ROBLE_VIEJO, TOCON_VIEJO } from '../../render/matrices_v2';
import { ARBOL_BLANCO } from '../../render/matrices_v3';

export const ALTO_BOSQUE = 950;
/** El viaje de P5.3: 500 px hacia arriba. */
export const VIAJE = { de: 502, a: 2 };
const Y_VIEJO = 620, Y_NIEVE = 300;

/** Centro de la senda en la fila `y`: recta en el verde, serpea en el bosque viejo, se abre en la nieve. */
export function sendaX(y: number): number {
  if (y >= Y_VIEJO) return 103;
  const f = Math.min(1, (Y_VIEJO - y) / 80);
  return 103 + Math.round(f * (15 * Math.sin((Y_VIEJO - y) / 48) + 6 * Math.sin((Y_VIEJO - y) / 19)));
}

/** Anclajes (mundo): el nudo del listón en su rama, y la escopeta colgada (su culata, arriba). */
export const LISTON = { x: 124, y: 431 };
export const ESCOPETA = { x: 82, y: 152 };
/** Los tres troncos que él tala (el pie del tronco, al centro): uno del verde y dos robles viejos. */
export const TALAS = [{ x: 146, y: 742 }, { x: 94, y: 522 }, { x: 116, y: 347 }];
/** Dónde queda cada papel: una hoja doblada en el suelo, al pie de su tronco (centro de su borde de abajo). */
export const PAPELES = TALAS.map(t => ({ x: t.x - 4, y: t.y + 5 }));

export interface OpcionesBosque {
  /** La escopeta colgada de la rama (por defecto, sí). Sin ella, la rama queda vacía. */
  escopeta?: boolean;
  /** ms: mece el listón. */
  t?: number;
  /** 0..3: cuántas hojas dobladas hay ya en el suelo, en `PAPELES` (por defecto, ninguna). */
  papeles?: number;
}
const SIN: OpcionesBosque = {};

/**
 * Una hoja doblada en dos, como las de P5.1 (8 × 6), con el centro de su borde de abajo en (x, y). Emisiva por
 * defecto, para que se vea en el bosque apagado. `espejo`: el pico doblado a la izquierda.
 */
export function hojaDoblada(l: Lienzo, x: number, y: number, espejo = false, emisivo = true): void {
  const X = emisivo ? emi('x') : idx('x'), A = emisivo ? emi('a') : idx('a'), C = emisivo ? emi('C') : idx('C'), x0 = x - 4, y0 = y - 6;
  rect(l, x0 + 1, y0, 6, 1, 'k'); rect(l, x0, y0 + 1, 1, 4, 'k'); rect(l, x0 + 7, y0 + 1, 1, 4, 'k'); rect(l, x0 + 1, y0 + 5, 6, 1, 'k');
  rect(l, x0 + 1, y0 + 1, 6, 4, X); rect(l, x0 + 1, y0 + 3, 6, 1, C);                    // el doblez
  rect(l, x0 + 1, y0 + 4, 6, 1, A); punto(l, espejo ? x0 + 1 : x0 + 6, y0 + 1, C);         // la mitad de abajo, en sombra; el pico
  tramado(l, x0 + 2, y0 + 6, 6, 1, '.', 'k', 8);
}

function suelo(l: Lienzo): void {
  const y0 = Math.max(0, Math.round(l.cam.y) - 2), y1 = Math.min(ALTO_BOSQUE, y0 + 452);
  const teja = ARENA_NIEVE_TILE.filas;
  rect(l, 0, Y_VIEJO, 207, ALTO_BOSQUE - Y_VIEJO + 40, 'h');
  rect(l, 0, Y_NIEVE, 207, Y_VIEJO - Y_NIEVE, 'l');
  rect(l, 0, -40, 207, Y_NIEVE + 40, 'j');
  for (let k = 0; k < 4; k++) {                                              // costuras entre tramos, tramadas
    tramado(l, 0, Y_VIEJO - 40 + k * 14, 207, 14, 'l', 'h', 3 + k * 3);
    tramado(l, 0, Y_NIEVE - 36 + k * 14, 207, 14, 'j', 'l', 3 + k * 3);
  }
  for (let y = y0; y < y1; y++) {
    const cx = sendaX(y);
    if (y >= Y_VIEJO - 20) {                                                 // verde: senda a regla y matas en rejilla
      tramado(l, cx - 13, y, 26, 1, '.', 'C', 9); punto(l, cx - 14, y, 'l'); punto(l, cx + 13, y, 'l');
      if (y % 16 === 4) for (let x = (y % 32 === 4 ? 6 : 14); x < 207; x += 16) if (Math.abs(x - cx) > 16) { rect(l, x, y, 1, 2, 'l'); punto(l, x + 1, y + 1, 'l'); }
    } else if (y >= Y_NIEVE) {                                               // viejo: senda de tierra, hojarasca
      const w = 9 + Math.round(2 * Math.sin(y / 13));
      rect(l, cx - w, y, w * 2, 1, 'u'); punto(l, cx - w, y, 'v'); punto(l, cx + w - 1, y, 'v');
      if (azar(601, y) < 0.5) punto(l, cx - w + 2 + Math.floor(azar(603, y) * (w * 2 - 4)), y, 'c');
      for (let k = 0; k < 2; k++) {
        const x = Math.floor(azar(607 + k, y) * 207);
        if (Math.abs(x - cx) > w) punto(l, x, y, azar(611, y + k) < 0.25 ? 'o' : azar(613, y) < 0.5 ? 'g' : 'v');
      }
      if (y < Y_NIEVE + 70 && azar(617, y) < (Y_NIEVE + 70 - y) / 90) {      // la nieve entra a manchas
        const x = Math.floor(azar(619, y) * 200); rect(l, x, y, 5 + Math.floor(azar(621, y) * 9), 2, 'j');
      }
    } else {                                                                 // nieve: el moteado de la arena
      for (let x = 0; x < 207; x++) {
        const u = (x >> 4) & 1 ? 15 - (x & 15) : x & 15, v = (y >> 4) & 1 ? 15 - (y & 15) : y & 15;
        if (teja[v][u] === 'q') punto(l, x, y, 'q');
      }
      tramado(l, cx - 10, y, 20, 1, '.', 'q', y > 60 ? 3 : 0);               // la senda, apenas un surco
    }
  }
}

/** La rama y, si `arma`, la escopeta que cuelga de ella por la correa, ladeada: culata arriba, cañón abajo. */
function escopeta(l: Lienzo, arma: boolean): void {
  const x = ESCOPETA.x, y = ESCOPETA.y;
  for (let g = 0; g < 4; g++) linea(l, 44, y - 4 + g, x + 12, y - 15 + g, g === 0 || g === 3 ? 'k' : g === 1 ? 'x' : 'q');   // la rama
  linea(l, x - 8, y - 11, x - 12, y - 19, 'k'); linea(l, x - 7, y - 11, x - 11, y - 19, 'j');                 // una ramilla
  if (!arma) return;
  linea(l, x + 3, y - 12, x - 2, y + 4, 'c'); linea(l, x + 3, y - 12, x + 6, y + 18, 'c');                    // la correa, en V
  for (let k = 0; k < 26; k++) {
    const px = x - 4 + Math.round((k * 11) / 25), py = y + 1 + k;
    if (k < 9) { rect(l, px - 1, py, 6 - (k >> 2), 1, 'k'); rect(l, px, py, 4 - (k >> 2), 1, k < 2 ? 'r' : 'm'); }   // culata
    else if (k < 12) { rect(l, px - 1, py, 5, 1, 'k'); rect(l, px, py, 2, 1, 'F'); }                          // caja y guardamonte
    else { rect(l, px, py, 3, 1, 'k'); punto(l, px + 1, py, k & 3 ? 'i' : 'a'); }                             // cañón
  }
}

/**
 * El listón amarillo (emisivo), atado a una rama que sale del roble hacia la izquierda: el nudo y su lazo sobre
 * la rama y una cinta larga que cuelga y se mece con `t` (la otra punta, corta, sale en diagonal). Nada paralelo.
 */
function liston(l: Lienzo, t: number): void {
  const x = LISTON.x, y = LISTON.y, Y = emi('y'), O = emi('o');
  for (let g = 0; g < 2; g++) linea(l, x + 18, y + 4 + g, x - 8, y - 2 + g, g ? 'c' : 'm');                    // la rama, de 2 px
  linea(l, x - 8, y - 2, x - 12, y - 6, 'c'); linea(l, x - 6, y - 1, x - 9, y + 2, 'c');                        // se abre en dos ramillas
  rect(l, x - 1, y - 2, 3, 3, Y); punto(l, x, y - 1, O);                                                        // el nudo
  punto(l, x - 2, y - 3, Y); punto(l, x - 3, y - 2, Y); punto(l, x - 2, y - 1, O);                              // el lazo, a la izquierda
  for (let k = 0; k < 11; k++) {                                                                                // la cinta larga
    const dx = Math.round(Math.sin(t / 380 + k / 3) * (k / 5)) + (k >> 2);
    rect(l, x + dx, y + 1 + k, k < 7 ? 2 : 1, 1, Y); if (k > 2) punto(l, x + dx + (k < 7 ? 1 : 0), y + 1 + k, k & 1 ? Y : O);
  }
  const fx = x + Math.round(Math.sin(t / 380 + 10 / 3) * 2) + 2;
  punto(l, fx - 1, y + 12, Y); punto(l, fx + 1, y + 12, Y);                                                     // la punta en cola de golondrina
  for (let k = 0; k < 4; k++) punto(l, x + 2 + k, y + 1 + k + (paso(t, 380, 2) & k & 1), k === 3 ? O : Y);         // la punta corta, en diagonal
}

/** Los árboles, de arriba abajo (los de más abajo tapan a los de arriba). */
function arboles(l: Lienzo, arma: boolean, t: number): void {
  for (let fila = 0; fila < 3; fila++) {                                     // nieve: dos filas enfrentadas
    const y = 108 + fila * 88;
    pegar(l, ARBOL_BLANCO[fila % 3], -2, y - 78);
    pegar(l, ARBOL_BLANCO[(fila + 1) % 3], 145, y - 78 - 30, MIRA);
    if (fila === 0) escopeta(l, arma);
  }
  for (let i = 0; i < 22; i++) {                                             // viejo: sin orden, apretados
    const y = Y_NIEVE + 34 + i * 13 + Math.floor(azar(631, i) * 9), lado = i & 1 ? 1 : -1;
    const cx = sendaX(y) + lado * (26 + Math.floor(azar(633, i) * 66));
    if (i === 1) pegar(l, ROBLE_VIEJO[0], TALAS[2].x - 20, TALAS[2].y - 55);                 // los robles que él tala, en su fila
    if (i === 15) pegar(l, ROBLE_VIEJO[0], TALAS[1].x - 20, TALAS[1].y - 55);
    if (i === 8) { pegar(l, ROBLE_VIEJO[0], LISTON.x + 12, LISTON.y - 30); continue; }
    if (Math.abs(cx - LISTON.x) < 34 && y > LISTON.y - 10 && y < LISTON.y + 70) continue;   // nada tapa el listón
    if (Math.abs(cx - TALAS[1].x) < 30 && Math.abs(y - TALAS[1].y) < 40) continue;          // ni a los robles que él tala
    if (Math.abs(cx - TALAS[2].x) < 30 && Math.abs(y - TALAS[2].y) < 40) continue;
    if (i % 5 === 3) pegar(l, TOCON_VIEJO[0], cx - 10, y - 12);
    else if (i % 3 === 0) pegar(l, ABETO[0], cx - 14, y - 54);
    else pegar(l, ROBLE_VIEJO[0], cx - 20, y - 54, i % 4 === 1 ? MIRA : undefined);
  }
  liston(l, t);
  for (let fila = 0; fila < 7; fila++) {                                     // verde: el mismo árbol, en rejilla
    const y = Y_VIEJO + 22 + fila * 50;
    for (const x of [4, 44, 131, 171]) pegar(l, ARBOL, x, y - 46);
  }
}
const MIRA = { espejo: true };

/** El bosque completo. Respeta `l.cam.y` (0 = el tramo de nieve; `VIAJE.de` = el arranque en el verde). */
export function bosqueAdentro(l: Lienzo, o: OpcionesBosque = SIN): void {
  suelo(l);
  arboles(l, o.escopeta ?? true, o.t ?? 0);
  for (let k = 0; k < Math.min(3, o.papeles ?? 0); k++) hojaDoblada(l, PAPELES[k].x, PAPELES[k].y, (k & 1) === 1);
  tramado(l, 0, -40, 207, 64, '.', 'f', 6); tramado(l, 0, -40, 207, 44, '.', 'j', 9);   // arriba, la ventisca del claro
}
