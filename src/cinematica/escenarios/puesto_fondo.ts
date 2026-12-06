// El fondo del puesto (encargo V09): cielo liso, tres capas de árboles CLONADOS y el suelo sin sombras.
// "Pintado": cada capa repite el mismo árbol a distancias exactas. Los periodos (16, 32 y 64) se dividen
// entre sí, así que con la cámara en 0 el fondo entero se repite cada `PERIODO` px.
import { capa, punto, rect, tramado } from '../nucleo/bufer';
import { ALTO as ALTO_, ANCHO as ANCHO_, type Lienzo } from '../nucleo/tipos';
import { arbol, mancha } from './cabana_exterior';

const ANCHO = ANCHO_, ALTO = ALTO_;

/** Cada cuántos px se repite el fondo completo del puesto (con `cam.x` = 0). */
export const PERIODO = 64;
/** Línea del horizonte (donde nacen los troncos) y línea de los pies de los personajes M. */
export const HORIZONTE = 330;
export const PISO = 350;
/** Ancho del decorado: de 0 a `ANCHO_PUESTO`; a la derecha de `NIEBLA_X` solo hay niebla. */
export const ANCHO_PUESTO = 420;

export type Estacion = 'verde' | 'nieve';
interface TemaPuesto {
  cielo: string; lejos: string; medioTronco: string; medioCopa: string; seto: string;
  tronco: string; troncoLuz: string; copa: string;
  suelo: string; suelo2: string; mata: string; senda: string; orilla: string; nieve: boolean;
}
/** `verde`: el bosque copiado del acto IV. `nieve`: el mismo, sin pintura (fondo de P4.7). */
export const TEMAS_PUESTO: Record<Estacion, TemaPuesto> = {
  verde: {
    cielo: 'Q', lejos: 'L', medioTronco: 'u', medioCopa: 'gMl', seto: 'M', tronco: 'm', troncoLuz: 'r',
    copa: 'glh', suelo: 'h', suelo2: 'l', mata: 'l', senda: 'C', orilla: 'g', nieve: false,
  },
  nieve: {
    cielo: 'a', lejos: 'q', medioTronco: 'i', medioCopa: 'fqj', seto: 'q', tronco: 'C', troncoLuz: 'x',
    copa: 'Dqj', suelo: 'j', suelo2: 'q', mata: 'q', senda: 'q', orilla: 'f', nieve: true,
  },
};

/** Primer múltiplo de `paso` visible en la capa actual (con margen), en coordenadas del mundo. */
function primero(l: Lienzo, paso: number, margen: number): number {
  const izq = Math.round(l.cam.x * l.par) - margen;
  return Math.floor(izq / paso) * paso;
}

/** Capa lejana (0,2): el mismo pino en silueta, cada 16 px, todos de la misma altura. */
function lejos(l: Lienzo, T: TemaPuesto): void {
  capa(l, 0.2);
  for (let x = primero(l, 16, 16); x < primero(l, 16, 16) + ANCHO + 48; x += 16) {
    for (let k = 0, y = 150; y < HORIZONTE; k++, y += 10) {
      const w = Math.min(15, 1 + k * 2);
      rect(l, x + 8 - (w >> 1), y, w, 10, T.lejos);
    }
  }
  rect(l, 0 + Math.round(l.cam.x * 0.2), 300, ANCHO, 60, T.lejos);
}

/** Capa media (0,5): el mismo árbol delgado cada 32 px y un seto de domos idénticos cada 16. */
function medio(l: Lienzo, T: TemaPuesto): void {
  capa(l, 0.5);
  const x0 = primero(l, 32, 40);
  for (let x = x0; x < x0 + ANCHO + 96; x += 32) {
    arbol(l, x + 11, 322, 7, 214, 15, 5, T.medioTronco, T.medioTronco, T.medioCopa, 31, T.nieve);
  }
  for (let x = x0; x < x0 + ANCHO + 96; x += 16) mancha(l, x + 6, 326, 9, 11, T.seto, 16, true);
  rect(l, Math.round(l.cam.x * 0.5), 324, ANCHO, 40, T.seto);
}

/** Capa cercana (1): el mismo tronco grande cada 64 px, con la misma copa. */
function cerca(l: Lienzo, T: TemaPuesto): void {
  capa(l, 1);
  const x0 = primero(l, 64, 64);
  for (let x = x0; x < x0 + ANCHO + 160; x += 64) {
    arbol(l, x + 35, HORIZONTE + 3, 17, 262, 25, 7, T.tronco, T.troncoLuz, T.copa, 83, T.nieve);
  }
}

/** Solo el cielo y las tres capas de árboles: lo que la prueba comprueba que es periódico. */
export function fondoPuesto(l: Lienzo, estacion: Estacion = 'verde'): void {
  const T = TEMAS_PUESTO[estacion];
  capa(l, 0);
  rect(l, 0, 0, ANCHO, ALTO, T.cielo);
  lejos(l, T); medio(l, T); cerca(l, T);
  capa(l, 1);
}

/**
 * El suelo: liso, sin sombras, con matas en rejilla exacta y una senda recta como una regla.
 * Va después de `fondoPuesto` (tapa el pie de los troncos con una franja de pasto).
 */
export function sueloPuesto(l: Lienzo, estacion: Estacion = 'verde'): void {
  const T = TEMAS_PUESTO[estacion], izq = Math.round(l.cam.x);
  capa(l, 1);
  rect(l, izq, HORIZONTE, ANCHO, ALTO - HORIZONTE + 40, T.suelo);
  tramado(l, izq, HORIZONTE, ANCHO, 2, T.suelo, T.suelo2, 8);
  tramado(l, izq, PISO - 6, ANCHO, 2, T.suelo, T.senda, 5);          // la senda: tres franjas rectas
  tramado(l, izq, PISO - 4, ANCHO, 12, T.suelo, T.senda, 9);
  tramado(l, izq, PISO + 8, ANCHO, 2, T.suelo, T.senda, 5);
  const x0 = Math.floor(izq / 16) * 16 - 16;
  for (let fila = 0; fila < 6; fila++) {                              // matas idénticas, al tresbolillo
    const y = HORIZONTE + 6 + fila * 16;
    if (y > PISO - 10 && y < PISO + 12) continue;
    for (let x = x0 + (fila & 1) * 8; x < x0 + ANCHO + 32; x += 16) {
      rect(l, x, y, 1, 3, T.mata); punto(l, x + 1, y + 1, T.mata); punto(l, x - 1, y + 2, T.mata);
    }
  }
  if (!T.nieve) {                                                     // una flor blanca cada 32 px: la misma
    for (let x = x0; x < x0 + ANCHO + 32; x += 32) { punto(l, x + 5, HORIZONTE + 9, 'x'); punto(l, x + 21, PISO + 26, 'x'); }
  }
  tramado(l, izq, 404, ANCHO, 16, '.', T.suelo2, 6);                  // el borde de acá, más oscuro
  tramado(l, izq, 420, ANCHO, 40, '.', T.suelo2, 12);
  for (let x = x0; x < x0 + ANCHO + 32; x += 16) {                    // matas del primer término, clonadas
    for (let k = -2; k <= 2; k++) rect(l, x + 8 + k * 2, 436 + Math.abs(k) * 3, 1, 14, T.orilla);
  }
}
