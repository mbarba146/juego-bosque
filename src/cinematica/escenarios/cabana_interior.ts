// Interior de la cabaña: la arquitectura fija (encargo V08). Vista lateral, escala M, 207 × 448.
// Se pinta a plena luz; la penumbra la pone el motor por niveles. Sin personajes y sin llama.
import { elipse, linea, pegar, rect, sprite, tramado } from '../nucleo/bufer';
import { azar } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { escarcha, vista, type Afuera, type EstadoAfuera } from './cabana_ventana';

export interface EstadoInterior {
  /** ms: mueve los copos de la ventana. */
  t: number;
  /** Lo que se ve por la ventana y por el vano. Por defecto, `atardecer`. */
  afuera?: Afuera;
  /** Copos en la ventana (sin dar, lo propio del clima). */
  copos?: number;
  /** 0..1: el verde que avanza por la ventana (P3.10). */
  pintado?: number;
  /** 0..1: escarcha en el vidrio. */
  escarcha?: number;
  /** 0 cerrada, 1 y 2 abriéndose, 3 abierta de par en par. */
  puerta?: number;
  /** La escopeta sobre el dintel (actos I–III). Por defecto, colgada. */
  escopeta?: boolean;
  /** 0..5 mantas en la cama. Por defecto, 1. */
  mantas?: number;
  /** Pila de leña: 3 llena, 2 media, 1 un leño, 0 nada. Por defecto, 3. */
  lena?: number;
  /** Estante lleno (por defecto) o vacío. */
  estante?: boolean;
  /** Olla colgada en el hogar (por defecto, sí), espetón (no) y jarra en la mesa (sí). */
  olla?: boolean; espeton?: boolean; jarra?: boolean;
  /** Dónde va la mesa: `centro` (por defecto, delante del pie de la cama), `lumbre` (junto a la chimenea) o `no`. */
  mesa?: 'centro' | 'lumbre' | 'no';
  /** Siluetas del primer término (por defecto, sí). */
  primerTermino?: boolean;
}

/** Base de la pared: ahí se apoyan la chimenea, la cama y el umbral de la puerta. */
export const PARED_Y = 330;
/** El vidrio de la ventana y el vano de la puerta; `hy` es el horizonte que se ve por cada uno. */
export const HUECO_VENTANA = { x: 113, y: 149, w: 34, h: 50, hy: 185 };
export const HUECO_PUERTA = { x: 165, y: 201, w: 32, h: 129, hy: 296 };

const TRONCO = 15;                       // alto de cada tronco de la pared
const HOJA = [32, 23, 12, 4];            // ancho visible de la hoja de la puerta en cada cuadro
const LENOS = [-3, 424, 11, 18, 430, 12, 42, 440, 11, 6, 446, 12, 30, 414, 9];   // x, y, radio
const JUNTAS = [340, 352, 367, 386, 410, 448];
const AF: EstadoAfuera = { clima: 'atardecer', t: 0, copos: undefined, pintado: 0 };

const ESCOPETA = sprite([
  '.ccc................................',
  'cmmmccc......iiiiiiiiiiiiiiiiiiiiiii',
  'cmmmmmmccccccFFFFFFFFFFFFFFFFFFFFFFF',
  'cmmmmmmmmmmmmmcccccccccccccc........',
  '.ccmmmmcccckkk......................',
  '...cccc....k.k......................',
  '............k.......................',
]);

function vigas(l: Lienzo): void {
  rect(l, 0, 0, 207, 120, 'p');
  tramado(l, 0, 0, 207, 50, 'p', 'k', 9);                 // lo alto del techo se pierde en lo oscuro
  tramado(l, 0, 50, 207, 14, 'p', 'k', 4);
  for (let x = 28; x < 207; x += 74) {                     // tres pendolones con sus jabalcones
    rect(l, x, 0, 9, 106, 'c'); rect(l, x, 0, 2, 106, 'u'); rect(l, x + 7, 0, 2, 106, 'p');
    for (let g = 0; g < 3; g++) {
      linea(l, x - 1, 58 + g, x - 26, 86 + g, 'c'); linea(l, x + 9, 58 + g, x + 34, 86 + g, 'c');
    }
  }
  rect(l, 0, 64, 207, 9, 'c'); rect(l, 0, 64, 207, 1, 'u'); rect(l, 0, 72, 207, 1, 'k');   // viga alta
  for (let i = 0; i < 6; i++) {                            // manojos de hierbas colgados de la viga alta
    const x = 12 + i * 35 + Math.floor(azar(11, i) * 8), largo = 3 + Math.floor(azar(13, i) * 4);
    const hoja = i % 3 === 1 ? 'u' : i % 3 === 2 ? 'D' : 'v', luz = i % 3 === 1 ? 'm' : i % 3 === 2 ? 'C' : 'l';
    rect(l, x, 73, 1, largo + 2, 'D');
    for (let k = 0; k < 12; k++) {                         // un abanico que se abre hacia abajo
      const w = 1 + (k >> 1);
      rect(l, x - (w >> 1), 74 + largo + k, w, 1, hoja);
      if (k > 2 && (k & 1)) rect(l, x - (w >> 1) + (k % 3), 74 + largo + k, 1, 1, luz);
    }
    rect(l, x - 1, 75 + largo, 3, 1, 'r');
  }
  rect(l, 0, 104, 207, 16, 'c');                           // viga maestra, sobre la pared
  rect(l, 0, 104, 207, 2, 'm'); tramado(l, 0, 106, 207, 3, 'c', 'm', 5); rect(l, 0, 117, 207, 3, 'p');
  for (let x = 20; x < 207; x += 55) rect(l, x, 109, 14 + (x % 9), 1, 'p');   // vetas
}

function pared(l: Lienzo): void {
  rect(l, 0, 120, 207, PARED_Y - 120, 'r');
  for (let y = 120, i = 0; y < PARED_Y; y += TRONCO, i++) {
    tramado(l, 0, y, 207, 1, 'r', 't', 5);                 // lomo del tronco
    tramado(l, 0, y + TRONCO - 3, 207, 2, 'r', 'm', 7);    // vientre
    rect(l, 0, y + TRONCO - 1, 207, 1, 'm');               // junta
    for (let k = 0; k < 2; k++) {                          // vetas cortas, pocas: la pared es una pantalla
      const x = Math.floor(azar(17 + k, i) * 190);
      rect(l, x, y + 5 + k * 3, 6 + Math.floor(azar(19, i * 2 + k) * 8), 1, 'm');
    }
  }
  tramado(l, 0, 120, 207, 4, 'r', 'm', 8);                 // sombra de la viga
}

function ventana(l: Lienzo, e: EstadoInterior): void {
  const v = HUECO_VENTANA;
  rect(l, v.x - 3, v.y - 3, v.w + 6, v.h + 6, 'c');
  rect(l, v.x - 3, v.y - 3, v.w + 6, 1, 'm'); rect(l, v.x - 3, v.y - 3, 1, v.h + 6, 'm');
  AF.clima = e.afuera ?? 'atardecer'; AF.t = e.t; AF.copos = e.copos; AF.pintado = e.pintado ?? 0;
  vista(l, v.x, v.y, v.w, v.h, v.hy, AF);
  escarcha(l, v.x, v.y, v.w, v.h, e.escarcha ?? 0);
  rect(l, v.x + 16, v.y, 2, v.h, 'c'); rect(l, v.x, v.y + 23, v.w, 2, 'c');     // cruz del vidrio
  rect(l, v.x - 6, v.y + v.h + 3, v.w + 12, 3, 'm');                             // repisa
  rect(l, v.x - 6, v.y + v.h + 3, v.w + 12, 1, 't'); rect(l, v.x - 5, v.y + v.h + 6, v.w + 10, 1, 'c');
}

function puerta(l: Lienzo, e: EstadoInterior): void {
  const h = HUECO_PUERTA, k = Math.max(0, Math.min(3, Math.round(e.puerta ?? 0)));
  rect(l, h.x - 3, h.y - 1, h.w + 6, h.h + 1, 'c');                              // jambas
  rect(l, h.x - 5, h.y - 5, h.w + 10, 5, 'c'); rect(l, h.x - 5, h.y - 5, h.w + 10, 1, 'm');   // dintel
  rect(l, h.x - 3, h.y - 1, 1, h.h + 1, 'm');
  const w = HOJA[k], x = h.x + h.w - w;                                          // bisagras a la derecha
  if (k > 0) {
    AF.clima = e.afuera ?? 'atardecer'; AF.t = e.t; AF.copos = undefined; AF.pintado = e.pintado ?? 0;
    vista(l, h.x, h.y, h.w, h.h, h.hy, AF);
  }
  if (k === 3) { rect(l, x, h.y, w, h.h, 'c'); rect(l, x, h.y, 1, h.h, 'm'); return; }   // de canto
  rect(l, x, h.y, w, h.h, k > 0 ? 'u' : 'm');                                    // al girar, se oscurece
  const tabla = Math.max(3, Math.round((8 * w) / 32));
  for (let i = tabla; i < w; i += tabla) rect(l, x + i, h.y, 1, h.h, 'c');
  for (let i = 0; i < 2; i++) {                                                  // travesaños
    const y = h.y + 20 + i * 80;
    rect(l, x, y, w, 6, k > 0 ? 'c' : 'u'); rect(l, x, y + 6, w, 1, 'c'); rect(l, x, y, w, 1, k > 0 ? 'm' : 'r');
  }
  if (k > 0) rect(l, x, h.y, 2, h.h, 'c');                                       // el canto de la hoja
  rect(l, x + 3, h.y + 66, 2, 7, 't'); rect(l, x + 2, h.y + 73, 4, 1, 'c');     // tirador
  rect(l, x + w - 2, h.y + 14, 2, 6, 'F'); rect(l, x + w - 2, h.y + 104, 2, 6, 'F');   // bisagras
}

function escopeta(l: Lienzo): void {
  pegar(l, ESCOPETA, 163, 185);
  rect(l, 170, 191, 2, 3, 'k'); rect(l, 191, 190, 2, 3, 'k');                    // las dos alcayatas
}

function piso(l: Lienzo): void {
  rect(l, 0, PARED_Y, 207, 448 - PARED_Y, 'm');
  rect(l, 0, PARED_Y, 207, 2, 'c');
  for (let i = 0, y0 = PARED_Y + 2; i < JUNTAS.length; i++) {
    const y1 = JUNTAS[i];
    if (i & 1) tramado(l, 0, y0, 207, y1 - y0, 'm', 'u', 6);                     // tablas alternas
    rect(l, 0, y1, 207, 1, 'c');
    rect(l, 0, y0, 207, 1, 'r');                                                 // canto alumbrado
    for (let k = 0; k < 3; k++) {                                                // testas
      rect(l, Math.floor(azar(23 + i, k) * 69) + k * 69, y0, 1, y1 - y0, 'c');
    }
    y0 = y1 + 1;
  }
  tramado(l, 0, 396, 207, 20, '.', 'c', 5);                                      // hacia el frente, más oscuro
  tramado(l, 0, 416, 207, 32, '.', 'c', 10);
}

/** Siluetas del primer término: leños a la izquierda, tajo con el hacha clavada a la derecha. */
export function primerTermino(l: Lienzo): void {
  for (let i = 0; i < LENOS.length; i += 3) {
    const x = LENOS[i], y = LENOS[i + 1], radio = LENOS[i + 2];
    elipse(l, x, y, radio, radio, 'k'); elipse(l, x, y, radio - 3, radio - 3, 'p');
    elipse(l, x, y, radio - 5, radio - 5, 'k');
  }
  rect(l, 150, 426, 44, 22, 'k'); elipse(l, 172, 426, 22, 5, 'k'); elipse(l, 172, 425, 18, 3, 'p');
  for (let g = 0; g < 3; g++) linea(l, 176 + g, 420, 197 + g, 386, 'k');         // mango
  rect(l, 168, 411, 13, 9, 'k'); rect(l, 164, 409, 5, 14, 'k'); rect(l, 162, 407, 3, 18, 'k');   // cabeza y filo
}

/** La arquitectura completa, de atrás adelante. Los muebles (cabana_muebles) van después de esto. */
export function arquitectura(l: Lienzo, e: EstadoInterior): void {
  vigas(l);
  pared(l);
  ventana(l, e);
  puerta(l, e);
  if (e.escopeta ?? true) escopeta(l);
  piso(l);
}
