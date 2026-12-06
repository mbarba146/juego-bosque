// P2.6 · Inserto D (V15 lote 04, R5): "va a cortarse la pierna". 1,5 s, ambiente `helada` con la lumbre baja.
// La pantorrilla desnuda, casi horizontal, sobre el banquito; arriba a la derecha la rodilla con el pantalón
// enrollado y el cinturón apretado. El hacha del leñador baja despacio, el filo se posa sobre la piel 0,4 s
// (midiendo: un toque, se separa un pelo y vuelve) y sube hasta salir del cuadro. Sin golpe y sin sangre.
// La pierna es lo más claro del cuadro; la sombra del hacha crece sobre ella antes de que el filo la toque.
import { limpiar, pegar, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { azar, entre } from '../nucleo/ruido';
import { ALTO, ANCHO, BAYER, EMISIVO, type Fichas, type Lienzo } from '../nucleo/tipos';
import { BANQUITO, CINTURON, enFilo, ESPINILLA, HACHA, HACHA_O, PIERNA, RODILLA } from './d_pierna_piezas';

/** Momentos (ms): baja hasta `posa`; posado 0,4 s, con el toque de medir en `mide`; sube desde `sube` y sale en `fuera`. */
export const TIEMPOS_PIERNA = { posa: 380, mide: 540, sube: 780, fuera: 1380, fin: 1500 };
const T = TIEMPOS_PIERNA;
/** Lo esencial: la pantorrilla, el filo posado, la rodilla, el cinturón y el banquito. */
export const ANCLAS = {
  pantorrilla: { x: ESPINILLA.x, y: ESPINILLA.y + 22 }, filo: ESPINILLA, rodilla: RODILLA, cinturon: CINTURON, banquito: BANQUITO,
};

export interface OpcionesPierna {
  /** Altura del filo sobre la piel en px (0 = posado). Sin ella, sale de `t`. */
  alto?: number;
  /** Voltea el cuadro entero, para casar con la dirección de pantalla del plano general (el montaje decide). */
  espejo?: boolean;
}

/** Píxeles que recorre el hacha de posada a fuera del cuadro. */
const RECORRIDO = 240;
/** Altura del filo sobre la piel (px) en el instante t: baja frenando, posado (con el toque) y sube acelerando. */
export function altura(t: number): number {
  if (t < T.posa) { const p = 1 - entre(t, 0, T.posa); return Math.round(RECORRIDO * p * p); }
  if (t < T.sube) return t >= T.mide && t < T.mide + 80 ? 2 : 0;
  const p = entre(t, T.sube, T.fuera);
  return Math.round(RECORRIDO * p * p);
}

const PIEL = [idx('x'), idx('w'), idx('s'), idx('r')], CUERO = [idx('t'), idx('r'), idx('m'), idx('a'), idx('i')], OSCURO = [idx('w'), idx('s'), idx('r'), idx('m')];
/** Oscurece la piel un tono dentro de un óvalo, tramado según `fuerza` (0..1): la sombra del hacha. */
function sombraPiel(l: Lienzo, cx: number, cy: number, rx: number, ry: number, fuerza: number): void {
  for (let y = Math.max(0, cy - ry); y <= Math.min(ALTO - 1, cy + ry); y++) for (let x = Math.max(0, cx - rx); x <= Math.min(ANCHO - 1, cx + rx); x++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry), i = y * ANCHO + x, v = l.pix[i], k = PIEL.indexOf(v & ~EMISIVO);
    if (d < 1 && k >= 0 && BAYER[(y & 3) * 4 + (x & 3)] < (1 - d * d) * 16 * fuerza) l.pix[i] = OSCURO[k] | (v & EMISIVO);
  }
}

/** La pared de tablas de la cabaña y el suelo, en penumbra (no deben competir con la pierna). */
function fondo(l: Lienzo): void {
  limpiar(l, 'k');
  for (let i = 0; i < 10; i++) {
    const x = i * 22 - 5;
    tramado(l, x, 0, 21, 330, 'p', 'k', 5 + (i % 3) * 2);
    for (let j = 0; j < 3; j++) rect(l, x + 4 + Math.floor(azar(41, i * 3 + j) * 12), Math.floor(azar(42, i * 3 + j) * 300), 3, 2, 'c');   // nudos
  }
  rect(l, 0, 330, ANCHO, 118, 'p');
  tramado(l, 0, 330, ANCHO, 118, 'p', 'c', 5);
  for (let y = 344; y < ALTO; y += 15) rect(l, 0, y, ANCHO, 1, 'k');
  rect(l, 0, 329, ANCHO, 2, 'k');
}

export function dibujar(l: Lienzo, t: number, o: OpcionesPierna = {}): void {
  fondo(l);
  pegar(l, PIERNA, 0, 0);
  for (let y = 120; y < 236; y++) for (let x = 0; x < ANCHO; x++) {        // la lumbre calienta la piel: color puro, el más claro
    const i = y * ANCHO + x, d = Math.hypot(x - 100, (y - 200) * 1.3) / 96;
    if (d < 1 && PIEL.includes(l.pix[i]) && BAYER[(y & 3) * 4 + (x & 3)] < (1 - d) * 40) l.pix[i] |= EMISIVO;
    if (x > 176 && x < 207 && y < 192 && CUERO.includes(l.pix[i])) l.pix[i] |= EMISIVO;   // y el cinturón: cuero y hebilla
  }
  const h = Math.max(0, Math.round(o.alto ?? altura(t))), ox = ESPINILLA.x - HACHA_O.x, oy = ESPINILLA.y - h - HACHA_O.y;
  if (h < 110) sombraPiel(l, ESPINILLA.x + 6, ESPINILLA.y + 7, 24 + (h >> 3), 6, 1 - h / 110);
  if (h === 0) for (let u = -19; u <= 19; u++) {                              // posado: la piel se hunde un pelo bajo el filo
    const [x, y] = enFilo(u, -1.5), i = (y + oy) * ANCHO + x + ox;
    if (PIEL.includes(l.pix[i] & ~EMISIVO)) l.pix[i] = idx('r') | (l.pix[i] & EMISIVO);
  }
  pegar(l, HACHA, ox, oy);
  if (t >= T.posa + 40 && t < T.sube - 40 && o.alto === undefined) {        // un brillo recorre el filo
    const [x, y] = enFilo(-19 + 38 * entre(t, T.posa + 40, T.sube - 40), 2.5);
    rect(l, x + ox, y + oy, 2, 1, emi('x')); rect(l, x + ox, y + oy + 1, 1, 1, emi('x'));
  }
  luzBase(l, 1);
  luzRedonda(l, 100, 200, 128 + parpadeo(t));                                // la lumbre, baja, sobre la pierna
  if (o.espejo) {
    for (let y = 0; y < ALTO; y++) for (let a = y * ANCHO, b = a + ANCHO - 1; a < b; a++, b--) {
      const p = l.pix[a], q = l.luz[a];
      l.pix[a] = l.pix[b]; l.pix[b] = p; l.luz[a] = l.luz[b]; l.luz[b] = q;
    }
  }
}

export const FICHAS: Fichas = {
  /** t en ms (0..1500): el filo baja, se posa en la espinilla, mide y sube hasta salir. */
  pierna(l, t) { dibujar(l, t); },
  /** El filo a t px de la piel (0 = posado), sin brillo. */
  pierna_alto(l, t) { dibujar(l, 0, { alto: t }); },
  /** Lo mismo, volteado. */
  pierna_espejo(l, t) { dibujar(l, t, { espejo: true }); },
};
