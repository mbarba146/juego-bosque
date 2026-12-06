// Las manos de P1.3 ya pintadas (encargo V11a; rehechas en V15-manos): la que sostiene la madera, la de la
// navaja y las dos manitas que reciben el conejo. Cada tela trae sus anclas.
// V15-manos (design/v4/manos-trucos.md): aquí las manos NO se arman dedo a dedo. Los cuatro dedos son una
// sola masa ("manopla"): sin contorno entre ellos, solo un surco corto de sombra. Los dedos de la mano
// que sostiene quedan DETRÁS del conejo; por delante solo cruza el pulgar (`frente`).
import { cicatriz, manga, type TipoMano } from './d_mano';
import { MANO_NINA } from './d_tipos';
import { cadena, masa, raya, tela, type Capsula, type Punto, type Tela, type Tonos } from './d_trazo';

const HOJA: Tonos = { luz: 'a', base: 'i', sombra: 'F', linea: 'k', brillo: 'x' };
const CABO: Tonos = { luz: 'G', base: 'F', sombra: 'k', linea: 'k' };

/** `frente`: lo que se pega DESPUÉS del conejo (el pulgar que lo sujeta). Misma medida y origen que `t`. */
export interface Pieza { t: Tela; ancla: Punto; frente?: Tela }

/** Dedos juntos: cápsulas paralelas que nacen de la línea de nudillos (centro `o`), hacia `dir`. */
function dedos(o: Punto, dir: number, ancho: number, largos: readonly number[], abre = 0): Capsula[] {
  const n = largos.length, paso = ancho / n, r = paso * 0.62, px = -Math.sin(dir), py = Math.cos(dir), c: Capsula[] = [];
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2, x = o[0] + px * k * paso, y = o[1] + py * k * paso, a = dir + abre * k;
    c.push([x, y, r, x + Math.cos(a) * largos[i], y + Math.sin(a) * largos[i], r * 0.92]);
  }
  return c;
}
/** El surco entre dos dedos vecinos: una raya de sombra que no llega ni al nudillo ni a la punta. */
function surcos(t: Tela, c: readonly Capsula[], tono: string, desde = 0.3, hasta = 0.9): void {
  for (let i = 0; i + 1 < c.length; i++) {
    const a = c[i], b = c[i + 1], x0 = (a[0] + b[0]) / 2, y0 = (a[1] + b[1]) / 2, x1 = (a[3] + b[3]) / 2, y1 = (a[4] + b[4]) / 2;
    raya(t, x0 + (x1 - x0) * desde, y0 + (y1 - y0) * desde, x0 + (x1 - x0) * hasta, y0 + (y1 - y0) * hasta, tono);
  }
}
/** Pulgar: tres puntos, con su uña y el pliegue de la articulación. */
function pulgar(t: Tela, p: readonly Punto[], r: readonly number[], tipo: TipoMano): void {
  masa(t, cadena(p, r), tipo.piel);
  const a = p[1], b = p[2], f = (u: number): Punto => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  if (tipo.unas) masa(t, cadena([f(0.5), f(0.96)], [r[2] * 0.5, r[2] * 0.58]), tipo.unas);
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, vx = (-(b[1] - a[1]) / n) * r[1] * 0.6, vy = ((b[0] - a[0]) / n) * r[1] * 0.6;
  raya(t, a[0] - vx, a[1] - vy, a[0] + vx, a[1] + vy, tipo.piel.sombra);
}

/**
 * Mano izquierda: entra por abajo a la izquierda y hace de cuna. La palma y los dedos van detrás de la
 * madera (asoman las yemas por el otro lado); el pulgar cruza por delante. Ancla = la base del conejo.
 */
export function manoSosten(tipo: TipoMano, tm: Tonos, puno: Tonos): Pieza {
  const t = tela(150, 140), frente = tela(150, 140), W = tipo.ancho, e = W / 55;
  const d = dedos([90, 97], -0.2, 40 * e, [40 * e, 45 * e, 43 * e, 36 * e], 0.03);
  const yemas: Capsula[] = d.map(c => [c[3], c[4], c[5], c[3] + 5 * e, c[4] - 9 * e, c[5] * 0.95]);   // las puntas se curvan hacia arriba
  masa(t, [[44, 106, 0.4 * W, 84, 102, 0.38 * W], ...d, ...yemas], tipo.piel);
  surcos(t, d, tipo.piel.sombra, 0.7, 1);
  manga(t, 40, 106, -0.14, W * 0.46, 70, tm, puno);
  pulgar(frente, [[60, 104], [78, 94], [91, 84]], [12 * e, 9.5 * e, 8 * e], tipo);
  return { t, ancla: [104, 92], frente };
}

/**
 * Mano derecha: un puño cerrado sobre el cabo. Los cuatro dedos, en fila, abrazan el mango; la hoja sale
 * junto al índice, hacia abajo, y el pulgar la empuja por el lomo. Ancla = la punta de la hoja.
 */
export function manoNavaja(tipo: TipoMano, tm: Tonos, puno: Tonos): Pieza {
  const t = tela(210, 170), W = tipo.ancho, e = W / 55, T: Punto = [40, 150];
  const u: Punto = [-0.2, 0.98], v: Punto = [0.98, 0.2], w: Punto = [0.9, -0.436];          // hoja, dorso, muñeca
  const P = (a: number, b: number, c = 0): Punto => [C[0] + (u[0] * a + v[0] * b + w[0] * c) * e, C[1] + (u[1] * a + v[1] * b + w[1] * c) * e];
  const C: Punto = [T[0] - u[0] * 78 * e, T[1] - u[1] * 78 * e];
  const cabo = P(-40, 0), cuello = P(22, 0), lomo = P(46, 2);
  masa(t, [[cabo[0], cabo[1], 6.5 * e, cuello[0], cuello[1], 6 * e]], CABO);
  masa(t, cadena([cuello, lomo, T], [6.5 * e, 7 * e, 1]), HOJA);
  for (const k of [0, 1]) raya(t, lomo[0] - 6 * e + k, lomo[1], T[0] + k, T[1] - 3, 'x');     // el filo, del lado de la madera
  const K = P(0, 13), M = P(0, 13, 42), d = dedos(P(0, 12), Math.atan2(-v[1], -v[0]), 46 * e, [24 * e, 25 * e, 23 * e, 19 * e]);
  masa(t, [[K[0], K[1], 0.42 * W, M[0], M[1], 0.36 * W], [P(-15, 9)[0], P(-15, 9)[1], 11 * e, P(15, 9)[0], P(15, 9)[1], 12 * e], ...d], tipo.piel);
  surcos(t, d, tipo.piel.sombra, 0.15, 0.85);
  if (tipo.cicatriz) cicatriz(t, P(-6, 13, 12), P(6, 13, 34), tipo.piel);
  pulgar(t, [P(12, 22), P(26, 11), P(38, 6)], [9.5 * e, 7.5 * e, 6.5 * e], tipo);
  manga(t, M[0], M[1], Math.atan2(-w[1], -w[0]), W * 0.46, 70, tm, puno);
  return { t, ancla: T };
}

const MANGA_NINA: Tonos = { luz: 'w', base: 'C', sombra: 'D', linea: 'k' };
/**
 * Manita izquierda de la niña (la derecha es su espejo): sube desde abajo. Abierta es una cunita, con los
 * dedos hacia arriba; cerrada, los dedos se doblan hacia el centro, por delante del conejo.
 * Ancla = el hueco entre las dos manos, donde descansa el conejo.
 */
export function manita(cerrada: boolean): Pieza {
  const t = tela(64, 84), piel = MANO_NINA.piel;
  const d = cerrada ? dedos([25, 44], -0.62, 20, [15, 16, 15, 12], 0.04) : dedos([21, 42], -1.72, 21, [12, 16, 17, 15], 0.07);
  masa(t, [[24, 62, 9, 24, 52, 12], ...d], piel);
  surcos(t, d, piel.sombra, 0.35, 0.9);
  masa(t, cadena(cerrada ? [[31, 55], [40, 47]] : [[32, 53], [41, 42]], [6, 4.6]), piel);
  manga(t, 24, 62, -Math.PI / 2, 11, 30, MANGA_NINA, MANGA_NINA, 6);
  return { t, ancla: [42, 54] };
}
