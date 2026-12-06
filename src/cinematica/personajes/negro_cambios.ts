// Lo que el hombre de negro hace por código (encargo V06): la brasa del pecho (4 estados), levantar la sombra
// del suelo (6 pasos), estirarse de hambriento a caballero (5), deshacerse en humo o ceniza (8 pasos de
// tramado) y las astas de su sombra de pared (5 pasos). Todo es función de `t` o de un `paso` entero.
import { elipse, pegar, punto, rect, sprite, tramado, type OpcionesPegar } from '../nucleo/bufer';
import { sombraPared } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import type { Lienzo, Sprite } from '../nucleo/tipos';
import { trazaCaballero } from './negro_caballero';
import { cierra, malla, ovalo, poli, pon, raya, tubo, type P3, type Pose } from './negro_trazo';

// ── La brasa ─────────────────────────────────────────────────────────────────────────────────────────
export const BRASA = { apagada: 0, baja: 1, media: 2, viva: 3 } as const;
const O = emi('o'), T = emi('t'), Y = emi('y');
/** Hueco de 8 × 8 con las esquinas comidas. */
function hueco(l: Lienzo, x: number, y: number): void {
  rect(l, x - 3, y - 4, 6, 8, 'p'); rect(l, x - 4, y - 3, 8, 6, 'p');
  punto(l, x - 3, y - 4, 'k'); punto(l, x + 3, y + 2, 'k'); punto(l, x - 4, y + 1, 'k');   // el borde, irregular
}
/**
 * La brasa en el hueco del pecho, centrada en (x, y) (el ancla `pecho` de la pose). Estados: 0 apagada (solo el
 * hueco `p`), 1 baja (`o` con 1 px `t`, late cada `periodo` ms y casi se va), 2 media (`t` con borde `o`),
 * 3 viva (centro `y`, `t`, halo `o` que respira). Es emisiva: no la oscurece ni la tiñe ningún ambiente.
 * La luz que echa (radio 12 en el guion) la pone quien arma el plano con `luzRedonda`.
 */
export function brasa(l: Lienzo, x: number, y: number, estado: number, t: number, periodo = 700): void {
  x = Math.round(x); y = Math.round(y);
  hueco(l, x, y);
  if (estado <= 0) return;
  const c = Math.floor(t / 120), vivo = azar(11, c) < 0.5 ? 1 : 0;
  if (estado === 1) {
    const fase = ((t % periodo) + periodo) % periodo / periodo;      // late: 35 % encendida, luego un rescoldo
    if (fase < 0.35) { rect(l, x - 1, y - 1, 2, 2, O); punto(l, x - 1 + vivo, y - 1, T); } else punto(l, x - 1, y, O);
    return;
  }
  if (estado === 2) {
    rect(l, x - 2, y - 1, 4, 3, O); rect(l, x - 1, y - 2, 2, 4, O);
    rect(l, x - 1, y - 1, 2, 2, T); punto(l, x + vivo - 1, y - 2 + vivo * 3, T);
    return;
  }
  rect(l, x - 3, y - 2, 6, 4, O); rect(l, x - 2, y - 3, 4, 6, O);
  rect(l, x - 2, y - 1, 4, 2, T); rect(l, x - 1, y - 2, 2, 4, T);
  rect(l, x - 1, y - 1, 2, 2, Y);
  punto(l, x - 3 + vivo * 5, y - 3, O); punto(l, x + 2 - vivo * 5, y + 2, O);   // el halo respira por las esquinas
}
/** La brasa tapada por las manos (P6.10): solo lo que se escapa entre los dedos, tres rendijas que titilan. */
export function brasaTapada(l: Lienzo, x: number, y: number, t: number): void {
  const c = Math.floor(t / 90);
  for (let i = 0; i < 3; i++) if (azar(23 + i, c) < 0.7) punto(l, Math.round(x) - 3 + i * 3, Math.round(y) - 2 + ((i * 2 + c) % 3), i === 1 ? T : O);
}

// ── Levantar la sombra del suelo (P6.3) ──────────────────────────────────────────────────────────────
/** paso 0..6: un charco negro bajo (x, y) que se encoge mientras de él sube una columna de sombra. */
export function sombraSube(l: Lienzo, x: number, y: number, paso: number): void {
  const n = Math.max(0, Math.min(6, Math.round(paso)));
  elipse(l, x, y, 17 - n * 1.5, 3.2 - n * 0.3, 'k');
  const h = n * 7;
  for (let j = 0; j < h; j++) {
    const p = j / h, w = Math.round(3 + (1 - p) * (1 - p) * (11 - n)), dx = Math.round((azar(5, j >> 2) - 0.5) * 3 * p);
    if (j >= h - 4) tramado(l, x - w + dx, y - j, w * 2, 1, '.', 'k', 16 - (j - (h - 5)) * 3); else rect(l, x - w + dx, y - j, w * 2, 1, 'k');
  }
}

// ── El estirón: de bulto a caballero (P6.3) ──────────────────────────────────────────────────────────
/** 5 poses con los mismos pies: agachado dentro de la sombra, y arriba vértebra a vértebra. La última tiembla de rodillas. */
export const ESTIRON: Pose[] = [
  trazaCaballero({ sent: 0.66, inc: 40, enc: 5, cab: 22, mira: 1 }),
  trazaCaballero({ sent: 0.5, inc: 30, enc: 4, cab: 16, mira: 1 }),
  trazaCaballero({ sent: 0.32, inc: 18, enc: 3, cab: 10, mira: 1 }),
  trazaCaballero({ sent: 0.12, inc: 7, enc: 1, cab: 4, mira: 1 }),
  trazaCaballero({ rod: 1, mira: 1 }),
];

// ── Deshacerse (P3.9 humo, P6.11 ceniza) ─────────────────────────────────────────────────────────────
const OP: OpcionesPegar & { recorte: { x: number; y: number; w: number; h: number } } = { espejo: false, disuelve: 0, recorte: { x: 0, y: 0, w: 0, h: 0 } };
const FRANJA = 3;
/**
 * Deshace una pose en 8 pasos de tramado. paso 0 = entera; 8 = no queda ni un píxel. `modo` 'humo': las franjas
 * de arriba suben y se van hacia `dir`; 'ceniza': se desmoronan y el viento las arrastra hacia `dir`.
 * Suelta además 20 puntos de humo o 30 granos de ceniza (`k`, `p`, `G`). (x, y) = ancla de apoyo de la pose.
 */
export function disolver(l: Lienzo, p: Pose, x: number, y: number, paso: number, modo: 'humo' | 'ceniza' = 'humo', dir = 1, espejo = false): void {
  const n = Math.max(0, Math.min(8, Math.round(paso)));
  if (n >= 8) return;
  const s: Sprite = sprite(p.m), x0 = Math.round(espejo ? x - (s.w - 1 - p.ax) : x - p.ax), y0 = Math.round(y - p.ay);
  OP.espejo = espejo; OP.disuelve = n * 2; OP.recorte.x = 0; OP.recorte.w = s.w; OP.recorte.h = FRANJA;
  for (let b = 0; b * FRANJA < s.h; b++) {
    const alto = 1 - (b * FRANJA) / s.h, vaiven = n > 0 ? Math.round((azar(31 + n, b) - 0.5) * 2) : 0;
    const dx = Math.round(dir * n * alto * (modo === 'humo' ? 1.3 : 2.4)) + vaiven;
    const dy = modo === 'humo' ? -Math.round(n * alto * 0.9) : Math.round(n * alto * 0.7);
    OP.recorte.y = b * FRANJA;
    pegar(l, s, x0 + dx, y0 + b * FRANJA + dy, OP);
  }
  if (n === 0) return;
  const granos = modo === 'humo' ? 20 : 30;
  for (let i = 0; i < granos; i++) {
    if (azar(41, i) > n / 5) continue;                               // van saliendo de a pocos
    const gx = x0 + azar(43, i) * s.w + dir * n * (2 + azar(47, i) * 5);
    const gy = y0 + azar(53, i) * s.h + (modo === 'humo' ? -n * (1 + azar(59, i) * 3) : n * (azar(59, i) * 2 - 0.6));
    punto(l, gx, gy, modo === 'ceniza' && i % 3 === 0 ? 'G' : i % 4 === 1 ? 'p' : 'k');
  }
}

// ── Las astas de la sombra (P3.5) ────────────────────────────────────────────────────────────────────
/** Una rama: de dónde sale (fracción de la viga), hacia dónde (dx, dy) y en qué paso aparece. */
const RAMAS: readonly (readonly [number, number, number, number])[] = [
  [0.22, 5, -9, 2], [0.45, 6, -11, 3], [0.68, 6, -10, 4], [0.86, 4, -9, 5], [0.34, -6, -6, 5], [0.58, -6, -8, 5],
];
function trazaAstas(paso: number): Pose {
  const g = malla(72, 60), cx = 36, base = 58, largo = [0, 0.3, 0.52, 0.74, 0.92, 1][paso];
  for (const lado of [-1, 1]) {
    const viga = (f: number): [number, number] => [cx + lado * (3 + 22 * Math.sin(f * 1.9) - 7 * f * f), base - 50 * f];
    const pts: P3[] = [];
    for (let f = 0; f <= largo + 0.001; f += 0.04) pts.push([...viga(f), 2.1 - 1.3 * (f / largo)]);
    tubo(g, pts, 'k');
    for (const [f, dx, dy, desde] of RAMAS) {
      if (paso < desde || f > largo) continue;
      const o = viga(f), crece = Math.min(1, (paso - desde + 1) / 2);
      tubo(g, [[o[0], o[1], 1.5], [o[0] - lado * dx * crece * 0.5, o[1] + dy * crece * 0.6, 1.1], [o[0] - lado * dx * crece, o[1] + dy * crece, 0.6]], 'k');
    }
  }
  return cierra(g, cx, base);
}
const OS = { escala: 2, baja: 2 };
/** Máscaras de las astas: `ASTAS[1]` = dos muñones … `ASTAS[5]` = cornamenta completa. `ASTAS[0]` está vacía. */
export const ASTAS: Pose[] = [{ m: ['.'], ax: 0, ay: 0, anclas: {} }, ...[1, 2, 3, 4, 5].map(trazaAstas)];
/**
 * Astas en la sombra de pared: (x, y) = punto de la pared donde está la coronilla de la sombra (el ancla
 * `cabeza` de la pose, ya ampliada). Baja la luz igual que `sombraPared`. Llámala después de las luces.
 */
export function sombraAstas(l: Lienzo, paso: number, x: number, y: number, escala = 2, baja = 2): void {
  const n = Math.max(0, Math.min(5, Math.round(paso)));
  if (n === 0) return;
  const a = ASTAS[n];
  OS.escala = escala; OS.baja = baja;
  sombraPared(l, a.m, x - a.ax * escala, y - a.ay * escala, OS);
}

// ── La figura con astas (P5.6, escala M): el más grande de sus tres tamaños ──────────────────────────
/**
 * `ASTADO`: ~155 de alto con la cornamenta, hombros de 36 y el saco hasta el suelo, sin piernas a la vista. La misma
 * cara pálida de dos puntos. Sus otros dos tamaños ya existen: el caballero (96) y el hambriento de rodillas (~36).
 * Se dibuja con `caballero(l, 'astado', x, y)`; anclas `cabeza`, `pecho`, `mano` (el puño del lado +x).
 */
function trazaAstado(): Pose {
  const g = malla(84, 160), cx = 42, ay = 157;
  poli(g, [[cx - 16, 66], [cx + 16, 66], [cx + 18, 100], [cx + 21, ay + 1], [cx - 21, ay + 1], [cx - 18, 100]], 'k');   // el saco, hasta el suelo
  tubo(g, [[cx - 13, 67, 5], [cx + 13, 67, 5]], 'k');                                                         // hombros
  for (const s of [-1, 1]) {
    tubo(g, [[cx + s * 16, 69, 4.2], [cx + s * 19, 96, 3.8], [cx + s * 19, 120, 3.4]], 'k');                   // brazos largos, caídos
    tubo(g, [[cx + s * 19, 123, 3.2], [cx + s * 19, 124, 3.2]], 'x'); ovalo(g, cx + s * 19, 129, 3.4, 3.6, 'k');   // puño blanco y guante
    raya(g, cx + s * 14, 74, cx + s * 15, 118, 'p', 'k');                                                     // costura de la manga
    raya(g, cx + s * 4, 66, cx + s, 84, 'p', 'k');                                                            // solapas
    for (let i = 0; i < 3; i++) raya(g, cx + s * (6 + i * 5), 134 + i * 3, cx + s * (7 + i * 5), ay, 'p', 'k'); // pliegues del faldón
  }
  raya(g, cx, 84, cx, ay, 'p', 'k');
  poli(g, [[cx - 2, 62], [cx + 2, 62], [cx + 2, 66], [cx + 0.5, 69], [cx - 0.5, 69], [cx - 2, 66]], 'x');     // cuello y pechera
  ovalo(g, cx, 53, 6.5, 8.5, 'k'); ovalo(g, cx, 54.5, 5, 4.5, 'a');
  for (const e of [-3, 2]) { pon(g, cx + e, 54, 'k'); pon(g, cx + e, 55, 'k'); }
  const a = ASTAS[5];
  a.m.forEach((f, j) => { for (let i = 0; i < f.length; i++) if (f[i] !== '.') pon(g, cx - a.ax + i, 48 - a.ay + j, 'k'); });
  return cierra(g, cx, ay, { cabeza: [cx, 44], pecho: [cx, 84], mano: [cx + 19, 130] });
}
export const ASTADO: Pose = trazaAstado();
