// P4.7 · La mano del leñador sobre el mostrador (encargo V11a): yemas blancas con veta de corteza y
// la lazada de la muñeca mitad dorada, mitad gris. V15 (A15): la mano ya no va por huesos; es una masa (dorso y
// cuatro dedos juntos con surcos, pulgar aparte: manos-trucos.md), grande, con la manga saliendo del cuadro.
import { limpiar, pegar, rect, tramado, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi, idx, siluetaDe } from '../nucleo/paleta_cine';
import { azar, entre } from '../nucleo/ruido';
import { ANCHO, EMISIVO, type Fichas, type Lienzo } from '../nucleo/tipos';
import { cicatriz, escalar, manga } from './d_mano';
import { dedos, pulgar, surcos } from './d_apreton_piezas';
import { MANO_LENADOR } from './d_talla';
import { giro, masa, raya, tela, type Punto, type Tela } from './d_trazo';

const TW = 207, TH = 200, OX = 0, OY = 130;                   // la tela y dónde se pega
const ANG = 0.12, MX = 44, MY = 92;                           // la muñeca dentro de la tela
const TIPO = escalar(MANO_LENADOR.vieja, 1.5), W = TIPO.ancho, PIEL = TIPO.piel;
const P = (a: number, b: number): Punto => { const g = giro(a, b, ANG); return [MX + g[0], MY + g[1]]; };
/** Vuelve corteza la piel a menos de `r` px de cada yema: blanco `x`/`C` con veta `D` y grietas `G`. */
function corteza(t: Tela, puntas: readonly Punto[], r: number): void {
  const piel = [idx('w'), idx('s'), idx('C'), idx('r'), idx('u'), idx('m')];
  for (let y = 0; y < t.h; y++) {
    for (let x = 0; x < t.w; x++) {
      const i = y * t.w + x, cual = piel.indexOf(t.pix[i]);
      if (cual < 0) continue;
      let d = 1e9, n = 0;
      puntas.forEach((p, j) => { const e = Math.hypot(x - p[0], y - p[1]); if (e < d) { d = e; n = j; } });
      const borde = r + (azar(31 + n, (y >> 1) * 7 + (x >> 2)) - 0.5) * 9;
      if (d > borde) continue;
      const fila = y + n * 3, largo = azar(5 + n, (fila >> 1) * 31 + (x >> 3));
      const veta = fila % 3 === 0 && largo > 0.2;
      const grieta = fila % 3 === 1 && largo > 0.6;
      t.pix[i] = idx(grieta ? 'G' : veta ? 'D' : cual === 5 ? 'G' : cual < 3 ? 'x' : cual === 3 ? 'C' : 'D');
    }
  }
}
const SOMBRA = siluetaDe('k');
const BLANCO = idx('x'), VETA = idx('D'), GRIETA = idx('G');
const SOMBRA_O: OpcionesPegar = { disuelve: 6 };
/** La mano, posada sobre la madera y vista desde arriba: dorso, manopla de cuatro dedos apenas abierta y el pulgar. */
const MANOS: Tela[] = [16, 34, 54].map(r => {
  const t = tela(TW, TH), d = dedos(P(60, 2), ANG, W * 0.92, [64, 74, 69, 54].map(v => (v * W) / 69), 0.032);
  const m = P(0, 0), n = P(44, 0);
  masa(t, [[m[0], m[1], 0.4 * W, n[0], n[1], 0.49 * W], ...d], PIEL);
  surcos(t, d, PIEL.sombra, -0.05, 0.94);
  for (const c of d) {                                        // un pliegue en cada dedo, a media falange
    const x = c[0] + (c[3] - c[0]) * 0.46, y = c[1] + (c[4] - c[1]) * 0.46, v = giro(0, c[2] * 0.6, ANG);
    raya(t, x - v[0], y - v[1], x + v[0], y + v[1], PIEL.sombra);
  }
  for (const a of [5, 11]) raya(t, P(a, -17)[0], P(a, -17)[1], P(a + 1, 17)[0], P(a + 1, 17)[1], PIEL.sombra);   // las arrugas de la muñeca vieja
  cicatriz(t, P(18, -10), P(46, 10), PIEL);
  const yema = P(66, -62);
  pulgar(t, [P(12, -24), P(42, -48), yema], [0.2 * W, 0.16 * W, 0.135 * W], TIPO);
  manga(t, MX, MY, ANG, W * 0.44, 150, MANO_LENADOR.manga.vieja, MANO_LENADOR.puno.vieja);
  corteza(t, [...d.map((c): Punto => [c[3], c[4]]), yema], r);
  return t;
});

/** Muñeca (centro de la lazada), por dónde se va el hilo y el centro de las yemas. */
export const ANCLAS = { muneca: { x: OX + MX + 9, y: OY + MY }, hilo: { x: 0, y: OY + 150 }, yemas: { x: OX + 184, y: OY + 112 } };
export interface OpcionesCorteza {
  /** 0..1: cuánto de la lazada es ya gris (0,5 en el guion). */
  gris?: number;
  /** 0..2: avance de la corteza. */
  corteza?: number;
}

/** La lazada: una vuelta floja a la muñeca, un ojal que cuelga y la punta que se va. Sin nudo. */
const LAZO: Punto[] = [];
const VUELTA = 56;                                            // puntos de la vuelta: ahí se reparte el oro y el gris
for (let i = 0; i <= VUELTA; i++) {
  const u = i / VUELTA, g = giro(8 + Math.sin(u * Math.PI) * 7, (u - 0.5) * 64, ANG);
  LAZO.push([MX + g[0], MY + g[1]]);
}
const FIN = LAZO[VUELTA];
for (let i = 1; i <= 44; i++) {                               // ojal que cuelga por delante
  const a = (i / 44) * Math.PI * 2;
  LAZO.push([FIN[0] + Math.sin(a) * 9 + (1 - Math.cos(a)) * 3, FIN[1] + (1 - Math.cos(a)) * 11]);
}
for (let i = 1; i <= 46; i++) LAZO.push([FIN[0] - i * 1.3, FIN[1] + 3 + Math.sin(i / 6) * 3 + i * 0.75]);   // la punta suelta

export function dibujar(l: Lienzo, t: number, o: OpcionesCorteza = {}): void {
  limpiar(l, 'p');
  tramado(l, 0, 0, 207, 120, 'k', 'p', 6);                    // detrás del mostrador: sombra
  for (let i = 0; i < 6; i++) {                               // tablas del mostrador, de lado a lado
    const y = 120 + i * 56;
    rect(l, 0, y, 207, 56, i % 2 ? 'c' : 'u');
    tramado(l, 0, y + 30, 207, 26, i % 2 ? 'c' : 'u', 'p', 5);
    rect(l, 0, y, 207, 1, 'p');
    for (let j = 0; j < 9; j++) {
      rect(l, Math.floor(azar(40 + i, j) * 190), y + 6 + Math.floor(azar(50 + i, j) * 44), 8 + Math.floor(azar(60 + i, j) * 22), 1, 'p');
    }
  }
  const paso = Math.min(2, Math.max(0, Math.floor(o.corteza ?? (t < 1400 ? 0 : t < 2800 ? 1 : 2))));
  SOMBRA_O.remapa = SOMBRA;
  pegar(l, MANOS[0], OX + 5, OY + 8, SOMBRA_O);               // sombra de la mano en la madera
  pegar(l, MANOS[paso], OX, OY);
  for (let i = OY * ANCHO; i < (OY + TH) * ANCHO; i++) {      // la corteza no se tiñe con el gris del ambiente: es lo más blanco del cuadro
    const v = l.pix[i];
    if (v === BLANCO || v === VETA || v === GRIETA) l.pix[i] = v | EMISIVO;
  }
  const gris = o.gris ?? 0.35 + 0.2 * entre(t, 600, 3600);
  const corte = Math.round((1 - gris) * VUELTA);
  for (let i = 0; i < LAZO.length; i++) {                     // el hilo: dorado del lado de la manga, gris hacia la punta
    const p = LAZO[i], x = OX + Math.round(p[0]), y = OY + Math.round(p[1]);
    const dorado = i < corte;
    if (dorado) { rect(l, x - 1, y, 4, 2, emi('t')); rect(l, x, y, 2, 2, emi(i % 6 < 2 ? 'x' : 'y')); }
    else { rect(l, x, y, 2, 2, 'i'); rect(l, x + 1, y + 1, 1, 1, 'G'); }
  }
  luzBase(l, 2);
  luzRedonda(l, 104, 224, 170);
}

export const FICHAS: Fichas = {
  /** t en ms: la corteza avanza y la lazada se apaga. */
  mano_corteza(l, t) { dibujar(l, t); },
};
