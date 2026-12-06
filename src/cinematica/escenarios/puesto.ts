// El puesto, vista lateral a escala M (encargo V09): el decorado de los actos IV, V (inicio), P6.7 y P7.1.
// Mide 420 px de ancho: a la izquierda el norte (de ahí llega la gente gris); a la derecha, la niebla del
// sur (linde.ts). Se pinta a plena luz, sin emisivos y sin sombras: el ensamblador elige el ambiente
// (`pintado`, `gris`, `amanecer`) por franja. No pinta personajes, llama ni partículas.
import { capa, rect, tramado } from '../nucleo/bufer';
import type { Lienzo } from '../nucleo/tipos';
import { fondoPuesto, PISO, sueloPuesto, type Estacion } from './puesto_fondo';
import { mostrador } from './puesto_mostrador';
import { arbolHueco, hogarPuesto, pilaPuesto, poste, tocon } from './puesto_piezas';

export interface EstadoPuesto {
  /** ms. El puesto no tiene nada que se mueva solo; se guarda por si V12 lo pasa siempre. */
  t: number;
  /** 0 dos tocones · 1 tabla sobre los tocones · 2 mostrador con toldo · 3 con anexos. Por defecto, 2. */
  mostrador?: number;
  /** Con `mostrador` 1: la tabla llegando en 3 cuadros (1 apoyada, 2 en el aire, 3 puesta). Por defecto, 3. */
  tabla?: number;
  /** Rayas talladas en el poste, 0..20. Por defecto, 0. */
  rayas?: number;
  /** Filas de la pila de leña, 0..6 (P4.2: 2; P4.3: 4). Por defecto, 3. */
  lena?: number;
  /** El hogar del puesto (cerco de piedras, vacío). Por defecto: sí desde `mostrador` 2. */
  hogar?: boolean;
  /** `verde` (por defecto) o `nieve`: el mismo bosque sin la pintura (fondo de P4.7). */
  estacion?: Estacion;
  /** Los troncos del primer término de P6.7. Por defecto, no. Para ponerlos tras los personajes: `troncosFrente`. */
  troncos?: boolean;
}

/** Anclajes (mundo; con `cam.x` = `CAM_PUESTO` caen en pantalla en x − 44). Los pies van en y = `PISO`. */
export const POSTE = { x: 110, y: PISO - 2 };
/** Donde se posa el conejo de madera: la testa del poste. */
export const CONEJO = { x: 110, y: POSTE.y - 51 };
export const TOCON_CORTAR = { x: 136, y: PISO - 1 };
/** Centro del pie del mostrador; el tablero queda 30 px arriba (20 si es la tabla). */
export const MOSTRADOR = { x: 198, y: PISO };
/** Base de la llama del puesto (el hogar está en primer término, delante de la fila). */
export const HOGAR_PUESTO = { x: 268, y: 376 };
/** Los pies de las seis almas de la fila, del mostrador hacia la niebla. */
export const FILA = [0, 1, 2, 3, 4, 5].map(i => ({ x: 256 + i * 24, y: PISO }));
/** Donde empieza la niebla del sur. */
export const NIEBLA_X = 392;
/** La grieta del leño rajado y el hueco del árbol: donde la hija esconde las cartas (P5.1). */
export const LENO_RAJADO = { x: 58, y: PISO - 9 };
export const HUECO = { x: 86, y: PISO - 62 };
/**
 * Cámaras: `CAM_LENA` encuadra la pila, el árbol, el poste y el tocón (P4.2, P4.3, P5.1, P5.2);
 * `CAM_PUESTO`, el poste, el tocón y el mostrador (P4.5); `TRAVELLING`, el recorrido de P7.1 (160 px).
 */
export const CAM_LENA = 0;
export const CAM_PUESTO = 44;
export const TRAVELLING = { de: 60, a: 220 };

/** Troncos del primer término (P6.7): tres siluetas gordas que se mueven más que el decorado. */
export function troncosFrente(l: Lienzo): void {
  capa(l, 1.5);
  const izq = Math.round(l.cam.x * 1.5);
  for (const [x, w] of [[-8, 34], [122, 15]]) {
    rect(l, izq + x, 0, w, 448, 'p'); rect(l, izq + x, 0, 3, 448, 'c');
    tramado(l, izq + x + w - 6, 0, 6, 448, 'p', 'k', 8);
    for (let y = 14; y < 448; y += 37) rect(l, izq + x + 7 + ((y * 5) % (w - 12)), y, 2, 9, 'k');
  }
  capa(l, 1);
}

/** El puesto completo, de atrás adelante. Respeta `l.cam.x` con parallax 0,2 / 0,5 / 1. */
export function puesto(l: Lienzo, e: EstadoPuesto): void {
  const estacion = e.estacion ?? 'verde', m = e.mostrador ?? 2;
  fondoPuesto(l, estacion);
  arbolHueco(l, HUECO.x, PISO - 12, estacion === 'nieve');
  sueloPuesto(l, estacion);
  pilaPuesto(l, 6, PISO - 4, e.lena ?? 3, m >= 3);
  poste(l, POSTE.x, POSTE.y, e.rayas ?? 0);
  tocon(l, TOCON_CORTAR.x, TOCON_CORTAR.y, 24, 15, true);
  mostrador(l, MOSTRADOR.x, MOSTRADOR.y, m, e.tabla ?? 3);
  if (e.hogar ?? m >= 2) hogarPuesto(l, HOGAR_PUESTO.x, HOGAR_PUESTO.y + 4);
  if (e.troncos) troncosFrente(l);
}
