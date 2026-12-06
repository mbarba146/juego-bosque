// Objetos trazados por código (encargo V07): la carta desdoblada con el conejito y sus rayitas, la pala, la
// escopeta a escala M, las rayas del poste y la función `objeto` que pinta cualquiera por su nombre.
// Cero texto: los renglones de la carta son rayitas y los inviernos del poste, mordidas de hacha en sus cantos.
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { poste as postePuesto } from '../escenarios/puesto_piezas';
import { caja, contorno, hueso, pon, tabla } from './lenador_trazo';
import {
  ATADO, ATADO_LENA, CONEJO_DIBUJO, CONEJO_MADERA, CRUZ, MONEDA, MONEDA_GRIS, PAJARO, PAPEL_DOBLADO, PLATO, PLATO_LLENO, VASO, VASO_VACIO,
} from './objetos';

/** La carta desdoblada, 20 × 26: papel `x`, los dobleces en cruz `C`, cuatro renglones de rayitas `i` y, abajo, el conejito. */
function trazaPapel(): string[] {
  const g = tabla(20, 26);
  caja(g, 1, 1, 18, 24, 'x');
  caja(g, 1, 12, 18, 1, 'C'); caja(g, 10, 1, 1, 24, 'C'); caja(g, 17, 1, 2, 24, 'a'); caja(g, 1, 23, 18, 2, 'a');
  [[3, 3, 5, 4], [3, 5, 3, 6, 4], [3, 7, 6, 3], [3, 9, 4, 4, 2]].forEach(([x, y, ...tramos]) => {
    let px = x;
    for (const n of tramos) { caja(g, px, y, n, 1, 'i'); px += n + 1; }      // palabras: rayitas con huecos
  });
  CONEJO_DIBUJO.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] !== '.') pon(g, 4 + i, 13 + j, 'p'); });
  pon(g, 1, 1, '.'); pon(g, 18, 24, '.'); pon(g, 17, 24, 'C'); pon(g, 18, 23, 'C');   // una esquina doblada
  contorno(g);
  return g.map((f) => f.join(''));
}
export const PAPEL: string[] = trazaPapel();

/** La pala, 11 × 44, de pie: cabo `m`, hoja de fierro `a`/`i` con el filo abajo. */
function trazaPala(): string[] {
  const g = tabla(11, 44);
  caja(g, 3, 1, 5, 2, 'm'); caja(g, 3, 1, 1, 4, 'm'); caja(g, 7, 1, 1, 4, 'm');           // la agarradera
  caja(g, 5, 3, 1, 28, 'm'); caja(g, 5, 9, 1, 2, 'r'); caja(g, 5, 20, 1, 2, 'c');
  caja(g, 2, 30, 7, 2, 'F');
  for (let j = 0; j < 11; j++) { const m = j < 8 ? 4 : 11 - j; caja(g, 5 - m + 1, 32 + j, m * 2 - 1, 1, 'i'); caja(g, 5 - m + 1, 32 + j, 2, 1, 'a'); }
  caja(g, 5, 32, 1, 7, 'F');
  contorno(g);
  return g.map((f) => f.join(''));
}
export const PALA: string[] = trazaPala();

/** La escopeta a escala M, 44 × 10, apunta a +x: culata `m`, cajón `c`, dos cañones `F` con el lomo `a`. */
function trazaEscopeta(): string[] {
  const g = tabla(44, 10);
  hueso(g, 3, 6, 11, 4, 5, 'm'); caja(g, 1, 5, 2, 4, 'c');
  caja(g, 12, 2, 8, 5, 'c'); caja(g, 12, 2, 8, 1, 'u'); pon(g, 15, 4, 't');
  caja(g, 20, 2, 22, 3, 'F'); caja(g, 20, 2, 22, 1, 'a'); caja(g, 42, 2, 1, 2, 'a');
  caja(g, 20, 5, 11, 2, 'm'); caja(g, 20, 5, 11, 1, 'r');
  pon(g, 14, 7, 'F'); pon(g, 15, 8, 'F'); pon(g, 16, 8, 'F'); pon(g, 17, 7, 'F');                 // el guardamonte
  contorno(g);
  return g.map((f) => f.join(''));
}
export const ESCOPETA_M: string[] = trazaEscopeta();

export interface Raya { x: number; y: number; grupo: number; cruza: boolean }
/**
 * La cuenta vieja de V07 (cuatro palotes y uno que los cruza), ya sin dibujo: se leía "HH". Solo la mira `elenco.test.ts`;
 * el poste cuenta ahora con mordidas en el canto (`MUESCAS` de `puesto_piezas.ts`). Pedido: borrarla con su prueba.
 */
export function rayas(n: number): Raya[] {
  const total = Math.max(0, Math.min(20, Math.floor(n))), out: Raya[] = [];
  for (let i = 0; i < total; i++) {
    const grupo = Math.floor(i / 5), k = i % 5;
    out.push({ x: k < 4 ? 2 + k * 2 : 1, y: 5 + grupo * 9, grupo, cruza: k === 4 });
  }
  return out;
}
/** El poste de V09 con `n` inviernos tallados (mordidas en el canto, V15 corta B): (x, y) = el pie. Es `poste` tal cual. */
export function posteRayas(l: Lienzo, x: number, y: number, n: number): void {
  postePuesto(l, x, y, n);
}

export const OBJETOS = {
  conejo: CONEJO_MADERA, conejo_dibujo: CONEJO_DIBUJO, papel_doblado: PAPEL_DOBLADO, papel: PAPEL, atado: ATADO, atado_lena: ATADO_LENA,
  pala: PALA, cruz: CRUZ, plato: PLATO, plato_lleno: PLATO_LLENO, vaso: VASO, vaso_vacio: VASO_VACIO, moneda: MONEDA, moneda_gris: MONEDA_GRIS,
  escopeta: ESCOPETA_M, pajaro_0: PAJARO[0], pajaro_1: PAJARO[1], pajaro_2: PAJARO[2],
} satisfies Record<string, string[]>;
export type NombreObjeto = keyof typeof OBJETOS;
export const NOMBRES_OBJETO = Object.keys(OBJETOS) as NombreObjeto[];

export interface OpcionesObjeto { espejo?: boolean; remapa?: Uint8Array; disuelve?: number; emisivo?: boolean }
const SIN: OpcionesObjeto = {}, OP: OpcionesPegar = {};
/** Pinta un objeto con su base al centro en (x, y): apoyado en el suelo, en una mano o en una tabla. */
export function objeto(l: Lienzo, nombre: NombreObjeto, x: number, y: number, o: OpcionesObjeto = SIN): void {
  const m = OBJETOS[nombre];
  OP.espejo = o.espejo === true; OP.remapa = o.remapa; OP.disuelve = o.disuelve; OP.emisivo = o.emisivo;
  pegar(l, m, Math.floor(x) - (m[0].length >> 1), Math.floor(y) - m.length + 1, OP);
}
/** Un pájaro del bucle: 3 cuadros de aleteo (0 arriba, 1 media, 2 abajo, 1 media…); (x, y) = el centro. */
export function pajaro(l: Lienzo, x: number, y: number, cuadro: number, o: OpcionesObjeto = SIN): void {
  const k = [0, 1, 2, 1][((Math.floor(cuadro) % 4) + 4) % 4];
  OP.espejo = o.espejo === true; OP.remapa = o.remapa; OP.disuelve = o.disuelve; OP.emisivo = false;
  pegar(l, PAJARO[k], Math.floor(x) - 5, Math.floor(y) - 3, OP);
}
