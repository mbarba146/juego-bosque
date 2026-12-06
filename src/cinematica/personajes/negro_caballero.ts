// El hombre de negro, registro PODEROSO: "el caballero" (encargo V06). 44 × 96 de pie: una línea vertical.
// Cuerpo `k` relleno sin contorno, pliegues `p`, cara `a` 10 × 9 con dos puntos, cuello y puños `x`.
// Las poses se trazan con un esqueleto (negro_trazo.ts): cada una es una línea de ángulos, no 96 filas.
import { suave } from '../nucleo/ruido';
import { cierra, dobla, encima, gira, malla, ovalo, poli, pon, raya, tubo, type Malla, type P2, type Pose } from './negro_trazo';

export type Mano = 'puno' | 'dedo' | 'palma' | 'plana' | 'pinza' | 'nada';
/**
 * Brazo: ángulo del brazo y del antebrazo en grados (0 = cuelga, 90 = horizontal hacia +x, 180 = arriba) y mano.
 * Con 'ik' al final, los dos números son adónde llega la mano (u, v desde la cadera, v hacia arriba) y el codo se dobla solo.
 */
export type Brazo = readonly [number, number, Mano?, 'ik'?];
export interface Cab {
  /** Inclinación del torso en grados (+ = hacia +x, hacia donde mira). */
  inc?: number;
  /** Inclinación extra de la cabeza. */
  cab?: number;
  /** −1..1: hacia dónde mira la cara dentro de la cabeza. */
  mira?: number;
  /** 0 = de pie, 1 = sentado (los pies no se mueven: se sienta hacia atrás). */
  sent?: number;
  /** Píxeles que la cabeza se hunde entre los hombros (frío, cansancio). */
  enc?: number;
  /** Brazo del lado +x (el que actúa) y del lado −x. Sin dato: cuelga pegado al cuerpo. */
  bd?: Brazo;
  bi?: Brazo;
  sonrisa?: boolean;
  /** Las rodillas se meten 1 px (tiemblan). */
  rod?: number;
}

const W = 104, CX = 52, AY = 98, G = Math.PI / 180;
const dir = (a: number): [number, number] => [Math.sin(a * G), Math.cos(a * G)];

const PALMA = ['..k.k.k..', '..k.k.k.k', '..k.k.k.k', '..kkkkkkk', 'k.kkkkkkk', 'kkkkkkkkk', '.kkkkkkk.', '..kkkkk..'];

function mano(b: Malla, h: P2, a: number, tipo: Mano): void {
  const [dx, dy] = dir(a);
  if (tipo === 'nada') return;
  tubo(b, [[h[0] - dx * 2.6, h[1] - dy * 2.6, 2.5], [h[0] - dx * 1.2, h[1] - dy * 1.2, 2.5]], 'x'); // puño blanco
  tubo(b, [[h[0] + dx * 0.6, h[1] + dy * 0.6, 2.4], [h[0] + dx * 2.6, h[1] + dy * 2.6, 2.2]], 'k'); // guante
  if (tipo === 'dedo') {
    for (let i = 3; i < 10; i++) { pon(b, h[0] + dx * i, h[1] + dy * i, 'k'); if (i < 6) pon(b, h[0] + dx * i - dy, h[1] + dy * i + dx, 'k'); }
  } else if (tipo === 'plana') {            // palma arriba: una repisa de 3 px de grueso y el pulgar asomando
    tubo(b, [[h[0] + dx * 2, h[1] + dy * 2 + 0.5, 1.5], [h[0] + dx * 9, h[1] + dy * 9 + 0.5, 1.3]], 'k');
    pon(b, h[0] + dx * 4, h[1] + dy * 4 - 2, 'k'); pon(b, h[0] + dx * 5, h[1] + dy * 5 - 2, 'k');
    raya(b, h[0] + dx * 3, h[1] + dy * 3 - 1, h[0] + dx * 9, h[1] + dy * 9 - 1, 'a', 'k');   // la palma, con su filo claro (B9)
  } else if (tipo === 'palma') {            // palma abierta de frente: sello de 9 × 8, cuatro dedos y pulgar
    const z = Math.sign(dx) || 1;
    PALMA.forEach((f, j) => { for (let i = 0; i < 9; i++) if (f[i] === 'k') pon(b, h[0] + z * (i - 3), h[1] - 9 + j, 'k'); });
  }
}

/** Traza una pose del caballero. La matriz sale recortada; el ancla es el punto del suelo entre los pies. */
export function trazaCaballero(q: Cab): Pose {
  const g = malla(W, AY + 2), s = suave(q.sent ?? 0), inc = (q.inc ?? 0) * G;
  const hip: P2 = [CX - 15 * s, AY - 44 + 37 * s];
  const T = (u: number, v: number): [number, number] => gira(hip[0] + u, hip[1] - v, hip[0], hip[1], inc);
  const anclas: Record<string, P2> = {};
  // piernas: de frente y juntas cuando está de pie; de perfil, con las rodillas altas, sentado
  for (const lado of [-1, 1]) {
    const pie: P2 = [CX + lado * 3.5 * (1 - s) + s * (lado < 0 ? 1 : 4), AY - 2];
    const cad: P2 = [hip[0] + lado * 3.5 * (1 - s), hip[1] - (lado < 0 ? s : 0)];
    const rod = dobla(cad, pie, 21.1, 21.1, -1);
    rod[0] -= (q.rod ?? 0) * lado;
    tubo(g, [[cad[0], cad[1], 3.6], [rod[0], rod[1], 3.5], [pie[0], pie[1], 3.3]], 'k');
    const f = s > 0.5 ? 1 : lado;               // zapatos: hacia fuera de pie; hacia delante sentado
    poli(g, [[pie[0] - 3.6 + (f > 0 ? 0 : -1.4), AY - 1], [pie[0] + 3.6 + (f > 0 ? 1.4 + s * 2 : 0), AY - 1],
      [pie[0] + 3.6 + (f > 0 ? 1.4 + s * 2 : 0), AY + 1], [pie[0] - 3.6 + (f > 0 ? 0 : -1.4), AY + 1]], 'k');
    if (lado > 0) raya(g, rod[0] + 0.5 - s * 2, rod[1] + 2, pie[0] + 0.5 - s * 2, pie[1] - 2, 'p', 'k'); // raya del pantalón
    else if (s < 0.5) raya(g, rod[0] + 3.5, rod[1] - 16, pie[0] + 3.5, pie[1] - 6, 'p', 'k');             // entre las piernas
  }
  if (s > 0.3) ovalo(g, hip[0], hip[1] + 1, 8.5, 5.5, 'k');
  // torso: hombros cuadrados de 26, cintura de 18
  poli(g, [T(-10.5, 32), T(10.5, 32), T(8.6, 13), T(9.4, -3), T(-9.4, -3), T(-8.6, 13)], 'k');
  raya(g, ...T(-3.5, 30), ...T(-0.5, 17), 'p', 'k'); raya(g, ...T(3.5, 30), ...T(0.5, 17), 'p', 'k'); // solapas
  raya(g, ...T(0, 16), ...T(0, 10), 'p', 'k');
  // cabeza: cráneo `k` de 13 × 17 y cara `a` de 10 × 9
  const cu = T(0, 32), a2 = inc + (q.cab ?? 0) * G, mira = q.mira ?? 0, enc = q.enc ?? 0;
  const H = (u: number, v: number): [number, number] => gira(cu[0] + u, cu[1] - v + enc, cu[0], cu[1], a2);
  tubo(g, [[...T(0, 31), 3.4], [...H(0, 3), 3.2]], 'k');
  poli(g, [T(-2, 34.4 - enc), T(2, 34.4 - enc), T(2, 32), T(0.5, 29.5), T(-0.5, 29.5), T(-2, 32)], 'x'); // cuello y pechera
  const oval = (rx: number, ry: number, u: number, v: number): P2[] =>
    Array.from({ length: 24 }, (_, i) => H(u + Math.cos(i * 15 * G) * rx, v + Math.sin(i * 15 * G) * ry));
  poli(g, oval(6.5, 8.5, 0, 10.5), 'k');
  poli(g, oval(5, 4.5, mira * 1.5, 9.5), 'a');
  for (const e of [-2.5, 2.5]) { const o = H(e + mira * 2, 10); pon(g, o[0], o[1], 'k'); pon(g, o[0], o[1] + 1, 'k'); }
  if (q.sonrisa) {
    const b0 = H(-2 + mira * 2, 6.8), b1 = H(3 + mira * 2, 7.8);
    for (let i = 0; i < 4; i++) pon(g, b0[0] + i, b0[1], 'k');
    pon(g, b1[0], b1[1], 'k');
  }
  anclas.cabeza = H(0, 19); anclas.boca = H(mira * 3, 6.5); anclas.pecho = T(0, 23); anclas.asiento = [hip[0], hip[1] + 6];
  // brazos: los dos pasan por encima del saco y dejan su costura `p`
  for (const lado of [-1, 1]) {
    const br = lado > 0 ? q.bd : q.bi, b = malla(g.w, g.h), hom = T(lado * 10.6, 29.4);
    let a1 = br ? br[0] : -(q.inc ?? 0) * 0.6, af = br ? br[1] : -(q.inc ?? 0) * 0.3;
    if (br?.[3]) {                              // la mano va a un punto: el codo sale de 
      const m = T(br[0], br[1]), c = dobla(hom, m, 15, 14, -lado);
      a1 = Math.atan2(c[0] - hom[0], c[1] - hom[1]) / G; af = Math.atan2(m[0] - c[0], m[1] - c[1]) / G;
    }
    const d1 = dir(a1), d2 = dir(af), codo: P2 = [hom[0] + d1[0] * 15, hom[1] + d1[1] * 15];
    const h: P2 = [codo[0] + d2[0] * 14, codo[1] + d2[1] * 14];
    tubo(b, [[hom[0], hom[1], 2.7], [codo[0], codo[1], 2.5], [h[0], h[1], 2.4]], 'k');
    mano(b, h, af, br?.[2] ?? 'puno');
    encima(g, b, br ? 'p' : '');
    if (!br) raya(g, ...T(lado * 7.6, 26), ...T(lado * 7.6, 4), 'p', 'k');   // costura de la manga en reposo
    anclas[lado > 0 ? 'mano' : 'mano_i'] = [h[0] + d2[0] * 4, h[1] + d2[1] * 4];
    anclas[lado > 0 ? 'hombro_d' : 'hombro'] = T(lado * 9, 33);
  }
  return cierra(g, CX, AY, anclas);
}

// ── Poses del acto III (P3.1, P3.2, P3.4, P3.9) ───────────────────────────────────────────────────────
/** El brazo de atrás sube a sujetar las patas del venado sobre el hombro (el venado lo pone V07 en `hombro`). */
const CARGA: Brazo = [-16, -170, 'puno'];
const CRUZA: Brazo = [3, 9, 'puno', 'ik'];       // el brazo doblado sobre la cintura: la reverencia de un señor
export const CABALLERO: Record<string, Pose> = {
  de_pie: trazaCaballero({}),
  carga: trazaCaballero({ bi: CARGA, mira: 1 }),
  reverencia_1: trazaCaballero({ bi: CARGA, mira: 1, inc: 5, cab: 6 }),
  reverencia_2: trazaCaballero({ bi: CARGA, mira: 1, inc: 11, cab: 14, bd: CRUZA }),
  reverencia_3: trazaCaballero({ bi: CARGA, mira: 1, inc: 18, cab: 24, bd: CRUZA }),
  dejar_1: trazaCaballero({ bi: [-40, -150, 'puno'], mira: 1, sent: 0.12, inc: 14, bd: [30, 12, 'puno'] }),
  dejar_2: trazaCaballero({ bi: [10, 30, 'puno'], mira: 1, sent: 0.3, inc: 30, cab: 8, bd: [40, 20, 'puno'] }),
  dejar_3: trazaCaballero({ bi: [4, 14, 'puno'], mira: 1, sent: 0.45, inc: 46, cab: 4, bd: [30, 6, 'puno'] }),
  dedo: trazaCaballero({ mira: 1, bd: [50, 176, 'dedo'] }),
  beber: trazaCaballero({ mira: 1, cab: -14, bd: [9, 37, 'puno', 'ik'] }),
  inclina: trazaCaballero({ mira: 1, inc: 3, cab: 22 }),
  sentarse_1: trazaCaballero({ mira: 1, sent: 0.3, inc: 12 }),
  sentarse_2: trazaCaballero({ mira: 1, sent: 0.7, inc: 14 }),
};
