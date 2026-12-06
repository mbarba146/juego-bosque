// Exterior de la cabaña (encargo V08): el encuadre de P1.1 por capas con parallax y sus cuatro tiempos:
// `otono` (P1.1), `ventisca` (P2.1), `noche` (P6.2) y `copiado` (P4.1: el mismo sitio, pintado encima).
import { bandas, capa, punto, rect, tramado } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO as ALTO_, ANCHO as ANCHO_, type Lienzo } from '../nucleo/tipos';
import { arroyo, CAUCE, orillaY, rama, tumba } from './cabana_arroyo';
import { arbol, carbonera, casa, humo, mancha, pilaLena, TEMAS, type Tema, type Tiempo } from './cabana_exterior';

const ANCHO = ANCHO_, ALTO = ALTO_;

export interface EstadoExterior {
  tiempo: Tiempo;
  /** ms: mueve el humo y el brillo del agua. */
  t: number;
  /** Pila de leña: 2 entera, 1 media, 0 nada. Por defecto: entera en otoño y copiado, media en la nieve. */
  lena?: number;
  /** La carbonera humea. Por defecto: sí en otoño y copiado; en la nieve está apagada y blanca. */
  carbonera?: boolean;
  /** Hielo del arroyo, 0..5. Por defecto: 0 en otoño y copiado, 5 en la nieve (P2.1 lo anima de 0 a 5). */
  hielo?: number;
  /** La rama: 0 en su sitio, 0..1 cayendo, 1 en el suelo. Por defecto: 0; en `noche`, 1. */
  rama?: number;
  /** La tumba: −1 no hay; 0..6 nieve que la tapa. Por defecto: −1; en `noche`, 4. Nunca sale en `copiado`. */
  tumba?: number;
  /** Puerta abierta (P4.1) y ventana encendida. Por defecto: cerrada; encendida salvo en `copiado`. */
  puerta?: boolean; ventana?: boolean;
}

/** Anclajes del exterior (escala L, sprites de 16 × 20): umbral de la puerta, centro de la ventana, pie de la tumba. */
export const PUERTA_EXT = { x: 119, y: 300 };
export const VENTANA_EXT = { x: 91, y: 281 };
export const TUMBA = { x: 64, y: 336 };
/** Donde caminan las figuras: entre la cabaña y el arroyo. */
export const SENDA_Y = 322;
/** El paneo de P1.1: la cámara va de `cam.y = PANEO` (las copas) a 0 (la cabaña). */
export const PANEO = -120;

function cielo(l: Lienzo, T: Tema): void {
  capa(l, 0);
  if (T.cielo.length === 1) rect(l, 0, 0, ANCHO, ALTO, T.cielo);        // copiado: cielo liso, sin franjas
  else { bandas(l, 0, 300, T.cielo, 12); rect(l, 0, 300, ANCHO, 148, T.cielo[T.cielo.length - 1]); }
}

/** Capa lejana (0,2): una fila de pinos en silueta, y su fondo hacia abajo. */
function lejos(l: Lienzo, T: Tema): void {
  capa(l, 0.2);
  const bruma = T.cielo[T.cielo.length - 1];
  for (let i = 0; i < 13; i++) {
    const cx = 2 + i * 17 + Math.floor(azar(3, i) * 9), punta = 118 + Math.floor(azar(5, i) * 64);
    const c = i & 1 ? T.lejos : T.lejos2;
    for (let k = 0, y = punta; y < 300; k++, y += 9) {
      const w = Math.min(25, 3 + k * 3);
      rect(l, cx - (w >> 1), y, w, 9, c);
      if (T.nieve && k < 9) rect(l, cx - (w >> 1), y, w, 1, 'a');
    }
  }
  rect(l, 0, 278, ANCHO, 200, T.lejos);
  if (T.nieve) { tramado(l, 0, 96, ANCHO, 90, '.', bruma, 5); tramado(l, 0, 186, ANCHO, 114, '.', bruma, 8); }
}

/** Capa media (0,5): seis árboles altos y el matorral que les tapa el pie. */
function medio(l: Lienzo, T: Tema): void {
  capa(l, 0.5);
  for (let i = 0; i < 6; i++) {
    const x = 14 + i * 35 + Math.floor(azar(7, i) * 12), alto = 196 + Math.floor(azar(9, i) * 100);
    arbol(l, x, 304, 5 + (i & 1), alto, 17, 6, T.medioTronco, T.medioTronco, T.medioCopa, 20 + i * 7, T.nieve);
  }
  for (let i = 0; i < 12; i++) {
    const x = i * 19 + Math.floor(azar(11, i) * 10);
    mancha(l, x, 304, 11 + (i % 3) * 2, 9 + (i % 4) * 2, T.medioCopa[i & 1], 16, true);
  }
  rect(l, 0, 302, ANCHO, 110, T.medioCopa[0]);
}

/** Capa cercana (1): el suelo y los árboles grandes. En `copiado`, la mitad derecha es el espejo de la izquierda. */
function cerca(l: Lienzo, T: Tema, espejo: boolean): void {
  capa(l, 1);
  rect(l, 0, 296, ANCHO, 280, T.suelo);
  tramado(l, 0, 296, ANCHO, 3, T.suelo, T.suelo2, 9);
  arbol(l, 36, 300, 7, 352, 25, 6, T.tronco, T.troncoLuz, T.copa, 67, T.nieve);
  arbol(l, 2, 318, 16, 426, 40, 9, T.tronco, T.troncoLuz, T.copa, 61, T.nieve);
  if (espejo) {
    const pix = l.pix;
    for (let i = 0; i < ALTO * ANCHO; i += ANCHO) for (let x = 0; x < 103; x++) pix[i + ANCHO - 1 - x] = pix[i + x];
    return;
  }
  arbol(l, 163, 303, 8, 342, 27, 6, T.tronco, T.troncoLuz, T.copa, 73, T.nieve);
  arbol(l, 188, 320, 17, 436, 42, 9, T.tronco, T.troncoLuz, T.copa, 71, T.nieve);
}

/** Solo el cielo y las tres capas de árboles (lo que la prueba compara en espejo). */
export function arboles(l: Lienzo, tiempo: Tiempo): void {
  const T = TEMAS[tiempo];
  cielo(l, T); lejos(l, T); medio(l, T); cerca(l, T, tiempo === 'copiado');
}

const HOJAS = 'odtoe';
function suelo(l: Lienzo, T: Tema, tiempo: Tiempo): void {
  for (let k = 0; k < 22; k++) {                           // la senda de la puerta al arroyo
    const w = 12 + k, x = 119 - (w >> 1) - (k >> 1);
    tramado(l, x, 300 + k * 2, w, 2, T.suelo, T.suelo2, T.nieve ? 5 : 11);
  }
  for (let i = 0; i < 90; i++) {                           // hojarasca, ventisqueros o pasto limpio
    const x = Math.floor(azar(151, i) * ANCHO), y = 299 + Math.floor(azar(157, i) * 148);
    if (y >= orillaY(x) - 3 && y <= orillaY(x) + CAUCE + 2) continue;
    if (tiempo === 'otono') { rect(l, x, y, 2, 1, HOJAS[i % 5]); if (i % 4 === 0) punto(l, x + 1, y - 1, 'v'); }
    else if (T.nieve) tramado(l, x, y, 9 + (i % 5) * 3, 2, T.suelo, T.suelo2, 7);
    else if (i % 2) { rect(l, x, y, 1, 2, 'l'); punto(l, x + 1, y, 'l'); }
  }
  tramado(l, 0, 388, ANCHO, 20, '.', T.suelo2, 6);         // la orilla de acá, en sombra
  tramado(l, 0, 408, ANCHO, 60, '.', T.suelo2, 12);
  for (let i = 0; i < 16; i++) {                           // matas del primer término, casi en silueta
    const x = i * 14 + Math.floor(azar(163, i) * 8), alto = 8 + Math.floor(azar(167, i) * 12);
    for (let k = -2; k <= 2; k++) rect(l, x + k * 2, 448 - alto + Math.abs(k) * 3, 1, alto, T.orilla);
  }
}

/** El exterior completo, de atrás adelante. Respeta `l.cam` (el paneo vertical) con parallax 0,2 / 0,5 / 1. */
export function exterior(l: Lienzo, e: EstadoExterior): void {
  const T = TEMAS[e.tiempo], frio = T.nieve, noche = e.tiempo === 'noche';
  arboles(l, e.tiempo);
  suelo(l, T, e.tiempo);
  carbonera(l, e.carbonera ?? !frio, frio, e.t);
  casa(l, T, e.ventana ?? e.tiempo !== 'copiado', e.puerta ?? false);
  humo(l, 77, 223, e.t, 9, frio ? 34 : 64);
  if (frio && (e.ventana ?? true)) tramado(l, 80, 301, 24, 7, '.', emi('t'), noche ? 5 : 3);   // la luz cae en la nieve
  pilaLena(l, e.lena ?? (frio ? 1 : 2), frio);
  const nieve = e.tumba ?? (noche ? 4 : -1);
  if (nieve >= 0 && e.tiempo !== 'copiado') tumba(l, TUMBA.x, TUMBA.y, nieve);
  if (e.tiempo !== 'copiado') rama(l, T, e.rama ?? (noche ? 1 : 0));
  arroyo(l, T, e.hielo ?? (frio ? 5 : 0), e.t);
}
