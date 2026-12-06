// El alma que echa raíces (encargo V07, P4.7): el hombre gris del sombrero de ala con los pies blancos y
// con raíces, y los 7 pasos del encadenado de persona a árbol con cara.
//   0 pies blancos y raíces · 1 la madera le sube a las rodillas · 2 a la cintura; las piernas son un tronco
//   3 al cuello; el tronco engorda · 4 todo él es madera, una talla con sombrero sobre un tronco de su alto
//   5 el tronco se dispara hacia arriba: el sombrero ya es un nudo y la cara, una talla dormida · 6 abre los huecos de los ojos
// Todo se compone UNA vez al cargar el módulo. La lágrima viene después, con `arbolCara(..., { lagrima })`.
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { ALMAS } from './almas_poses';
import { ARBOL_SOMBRERO, GRANDE, trazaArbol, type PiezaArbol } from './arbol_cara';
import { caja, contorno, hueso, pon, tabla, type Tabla } from './lenador_trazo';

const W = 64, H = 140, CX = 32, PIE = 138;
/** Por paso: hasta qué altura (px sobre el suelo) el cuerpo ya es madera, y hasta dónde y qué tan ancho asoma el tronco. */
const MADERA = [4, 13, 27, 44, 200, 200, 200];
const ALTO_TRONCO = [0, 13, 28, 46, 64, 200, 200];
const MEDIO_TRONCO = [0, 6, 9, 12, 15, 99, 99];
/** De gris a madera: lo claro a `x`, las telas a `C`, lo oscuro a `D`; el contorno `F` queda como veta `G`. */
const A_MADERA: Record<string, string> = { a: 'x', q: 'x', i: 'C', G: 'C', z: 'C', D: 'C', F: 'G' };

/** Raíces que salen de los pies, a los dos lados: `n` 1..6 las alarga. Sin contorno todavía. */
function raices(g: Tabla, n: number): void {
  const largo = 5 + n * 3;
  for (const s of [-1, 1]) {
    const x1 = CX + s * (6 + largo), xm = CX + s * (6 + largo * 0.5);
    hueso(g, CX + s * 6, PIE - 2, xm, PIE, 2, 'C'); hueso(g, xm, PIE, x1, PIE + 1, 1, s < 0 ? 'C' : 'D');     // la raíz larga, que adelgaza
    if (n > 1) { hueso(g, xm, PIE - 1, xm + s * 2, PIE - 3 - (n >> 1), 1, 'C'); }                           // un brote hacia arriba
    if (n > 2) hueso(g, CX + s * 3, PIE, CX + s * (4 + largo * 0.4), PIE + 1, 1, 'D');                      // otra, corta, hacia el frente
  }
  caja(g, CX - 5, PIE - 3, 12, 4, 'C'); caja(g, CX - 5, PIE - 3, 12, 1, 'x'); caja(g, CX + 4, PIE - 2, 3, 3, 'D');           // los pies, blancos
}

function paso(n: number): PiezaArbol {
  const arbol = trazaArbol({ ...GRANDE, cara: n >= 6 ? 1 : 0, sombrero: n >= 5, sinCara: n < 5 }, true).m;
  const g = tabla(W, H), persona = ALMAS.sombrero.de_pie[0];
  // 1) lo que ya asoma del tronco (con la cima redondeada mientras crece), con su contorno
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = arbol[y][x], alto = PIE - y, abre = alto < 10 ? (10 - alto) * n * 0.5 : 0, cima = ALTO_TRONCO[n] - alto;
    if (c === '.' || cima < 0) continue;
    const medio = MEDIO_TRONCO[n] + abre - (cima < 5 ? (5 - cima) * (5 - cima) * 0.3 : 0);
    if (Math.abs(x - CX + 0.5) <= medio) g[y][x] = c;
  }
  if (n < 5) raices(g, n + 1);
  contorno(g);
  // 2) la persona encima: de la línea de la madera para arriba, en gris; para abajo, tallada en la madera
  if (n < 5) {
    const x0 = CX - persona.ax, y0 = PIE - persona.ay;
    persona.m.forEach((fila, j) => {
      for (let i = 0; i < fila.length; i++) {
        const c = fila[i], x = x0 + i, y = y0 + j, alto = PIE - y;
        if (c === '.' || y < 0 || alto < 4) continue;
        const borde = alto === MADERA[n] + 1 || alto === MADERA[n] + 2;
        if (alto > MADERA[n]) g[y][x] = borde && (x + y) % 2 === 0 && c !== 'F' ? 'C' : c;       // la madera sube en tramado
        else g[y][x] = A_MADERA[c] ?? c;
      }
    });
  }
  return { m: g.map((f) => f.join('')), ax: CX, ay: PIE, ojoI: ARBOL_SOMBRERO.ojoI, ojoD: ARBOL_SOMBRERO.ojoD };
}
/** Los 7 pasos, todos de 64 × 140 con el ancla en el pie: se pueden encadenar con `disuelve` sin que salten. */
export const PERSONA_A_ARBOL: PiezaArbol[] = [0, 1, 2, 3, 4, 5, 6].map(paso);

/** Solo los pies blancos con raíces, 3 tamaños, para ponerlos sobre un alma que hace otro gesto de pie. Ancla = entre los pies. */
export const RAICES: PiezaArbol[] = [1, 2, 3].map((n) => {
  const g = tabla(W, 12), dy = PIE - 9;
  const t = tabla(W, H); raices(t, n); contorno(t, 'F');
  for (let y = 0; y < 12; y++) for (let x = 0; x < W; x++) g[y][x] = t[y + dy]?.[x] ?? '.';
  return { m: g.map((f) => f.join('')), ax: CX, ay: 9, ojoI: [0, 0], ojoD: [0, 0] };
});

export interface OpcionesRaiz { espejo?: boolean; disuelve?: number; remapa?: Uint8Array }
const SIN: OpcionesRaiz = {}, OP: OpcionesPegar = {};

/**
 * El encadenado de persona a árbol: `paso` 0..6; (x, y) = el suelo entre los pies. Con decimales encadena:
 * pinta el paso entero y, encima, el siguiente con tramado (2,4 = el 2 y el 3 al 40 %).
 */
export function almaRaiz(l: Lienzo, x: number, y: number, paso: number, o: OpcionesRaiz = SIN): PiezaArbol {
  const p = Math.max(0, Math.min(6, paso)), n = Math.floor(p), resto = p - n, a = PERSONA_A_ARBOL[n];
  const esp = o.espejo === true, x0 = Math.floor(x) - (esp ? W - 1 - a.ax : a.ax), y0 = Math.floor(y) - a.ay;
  OP.espejo = esp; OP.remapa = o.remapa; OP.disuelve = o.disuelve ?? 0;
  pegar(l, a.m, x0, y0, OP);
  if (resto > 0 && n < 6) { OP.disuelve = Math.max(OP.disuelve, Math.round(16 - resto * 16)); pegar(l, PERSONA_A_ARBOL[n + 1].m, x0, y0, OP); }
  return a;
}
/** Pies blancos con raíces sobre un alma ya pintada en (x, y) con `pies: 'enteros'`. `nivel` 0..2. */
export function raicesPies(l: Lienzo, x: number, y: number, nivel = 0, o: OpcionesRaiz = SIN): void {
  const r = RAICES[Math.max(0, Math.min(2, Math.floor(nivel)))], esp = o.espejo === true;
  OP.espejo = esp; OP.remapa = o.remapa; OP.disuelve = o.disuelve ?? 0;
  pegar(l, r.m, Math.floor(x) - (esp ? W - 1 - r.ax : r.ax), Math.floor(y) - r.ay, OP);
}
