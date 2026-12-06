// El caballero sentado junto a la lumbre (P3.4–P3.9, P6.4): la manta, el vaso y los cuatro gestos del trato.
// Cada gesto tiene su contorno: dedo hacia abajo (el venado), brazo largo y recto (la niña, al fondo),
// palma abierta en alto (el pecho del hombre) y repisa baja con la palma arriba (la mano tendida).
import { trazaCaballero, type Brazo, type Cab } from './negro_caballero';
import { ASTADO } from './negro_cambios';
import { cierra, malla, ovalo, poli, pon, raya, tubo, type P2, type Pose } from './negro_trazo';

/** Postura sentada: se sienta hacia atrás (−x) sin mover los pies; espalda recta, rodillas altas. */
const SENT: Cab = { sent: 1, inc: 6, mira: 1 };
const CARGA: Brazo = [-16, -170, 'puno'];
export const CABALLERO_2: Record<string, Pose> = {
  sentado: trazaCaballero({ ...SENT, bd: [9, 9, 'puno', 'ik'], bi: [-1, 8, 'puno', 'ik'] }),
  /** Compuesto: el vaso sostenido con dos dedos, lejos del cuerpo (el vaso va en el ancla `mano`). */
  sentado_vaso: trazaCaballero({ ...SENT, bd: [28, 104, 'pinza'], bi: [-1, 8, 'puno', 'ik'] }),
  senala_abajo: trazaCaballero({ ...SENT, inc: 8, bd: [46, 46, 'dedo'], bi: [-1, 8, 'puno', 'ik'] }),
  senala_fondo: trazaCaballero({ ...SENT, inc: 2, cab: -4, bd: [96, 100, 'dedo'], bi: [-1, 8, 'puno', 'ik'] }),
  palma_pecho: trazaCaballero({ ...SENT, inc: 6, bd: [48, 104, 'palma'], bi: [-1, 8, 'puno', 'ik'] }),
  ofrece: trazaCaballero({ ...SENT, inc: 10, cab: 4, bd: [6, 92, 'plana'], bi: [-1, 8, 'puno', 'ik'], sonrisa: true }),
  /** Los mismos gestos de pie (P5.5 a escala M, si hiciera falta) y la salida. */
  ofrece_pie: trazaCaballero({ mira: 1, inc: 6, cab: 4, bd: [6, 92, 'plana'], sonrisa: true }),
  sale_1: trazaCaballero({ mira: 1, cab: 18 }),
  sale_2: trazaCaballero({ mira: 1, inc: 3, bd: [14, 6, 'puno'], bi: [-14, -4, 'puno'] }),
  /** P6.3 (V15 B14): tocar a la puerta con el venado al hombro (recoge el puño; golpea). Las rodillas le tiemblan. */
  toca_1: trazaCaballero({ bi: CARGA, mira: 1, rod: 1, bd: [38, 150, 'puno'] }),
  toca_2: trazaCaballero({ bi: CARGA, mira: 1, rod: 1, inc: 2, bd: [74, 96, 'puno'] }),
  /** P5.6: la figura con astas, el mayor de los tres tamaños (ver `ASTADO`). */
  astado: ASTADO,
};
/**
 * P6.3 (V15 B14): la sombra, pegada a los pies, le sube por las piernas y lo envuelve; arriba se vuelve saco y, sobre el
 * hombro de atrás, el bulto del venado. `alto` = hasta dónde ha subido (px); `bulto` 0..1 = cuánto venado hay ya.
 */
function envuelve(q: Cab, alto: number, bulto: number, ancho = 11): Pose {
  const p = trazaCaballero(q), g = malla(110, 106), ox = 55 - p.ax, oy = 102 - p.ay;
  ovalo(g, 55, 102, 21 - alto * 0.14, 2.6, 'k');                                   // el charco, que se va gastando
  for (let j = 0; j < alto; j++) {                                                 // la sombra que trepa: ancha abajo, lenguas arriba
    const f = j / alto, w = 4.5 + (1 - f) * (1 - f) * ancho, dx = Math.sin(j * 0.45) * 1.6 * f - 15 * (q.sent ?? 0) * f;
    for (let x = Math.round(55 + dx - w); x <= 55 + dx + w; x++) if (f < 0.8 || ((x + j) & 1) === 0) pon(g, x, 101 - j, 'k');
  }
  if (bulto > 0 && p.anclas.hombro) {                                              // lo que sobra se junta en el hombro: lomo, patas, cabeza con astas
    const hx = p.anclas.hombro[0] + ox - 5 * bulto, hy = p.anclas.hombro[1] + oy - 1 - bulto * 3;
    ovalo(g, hx, hy, 4 + bulto * 9, 2 + bulto * 3.4, 'k');
    if (bulto >= 1) {
      for (const d of [-3, -7]) tubo(g, [[hx + d, hy + 2, 1.5], [hx + d - 1, hy + 10, 1], [hx + d + 1, hy + 17, 0.8]], 'k');   // las patas cuelgan a su espalda
      tubo(g, [[hx - 11, hy - 1, 2.8], [hx - 17, hy + 2, 2.2], [hx - 20, hy + 9, 2.5], [hx - 21, hy + 12, 1.6]], 'k');     // cuello y cabeza, colgando
      for (const d of [0, 4]) tubo(g, [[hx - 19, hy + 6, 0.9], [hx - 25 - d, hy + 3 + d, 0.7], [hx - 27 - d, hy - 3 + d * 2, 0.6]], 'k');
    }
  }
  p.m.forEach((fila, j) => { for (let i = 0; i < fila.length; i++) if (fila[i] !== '.') pon(g, ox + i, oy + j, fila[i]); });
  return cierra(g, 55, 102, Object.fromEntries(Object.entries(p.anclas).map(([k, v]) => [k, [v[0] + ox, v[1] + oy] as P2])));
}
CABALLERO_2.envuelve_1 = envuelve({ sent: 0.5, inc: 30, enc: 4, cab: 16, mira: 1 }, 30, 0);
CABALLERO_2.envuelve_2 = envuelve({ sent: 0.3, inc: 18, enc: 3, cab: 10, mira: 1 }, 56, 0.55, 9);
CABALLERO_2.envuelve_3 = envuelve({ sent: 0.1, inc: 6, enc: 1, mira: 1, bi: CARGA }, 70, 1, 6);

/** El vaso: 6 × 9, marco `k`, agua `f`, un brillo `a`. `VASO_VACIO` para P6.4 después del trago. */
export const VASO: string[] = ['k....k', 'k....k', 'kffffk', 'kfaffk', 'kfaffk', 'kffffk', 'kffffk', 'kffffk', '.kkkk.'];
export const VASO_VACIO: string[] = ['k....k', 'k....k', 'k....k', 'k.a..k', 'k.a..k', 'k....k', 'k....k', 'kffffk', '.kkkk.'];

/**
 * La manta del leñador sobre los hombros del caballero sentado: los colores de la de V04: `D`, pliegues `u` y franja `C`.
 * Se pega encima de la pose con el mismo ancla de apoyo; el brazo que actúa se vuelve a pegar encima (negro.ts).
 */
function trazaManta(): Pose {
  const g = malla(104, 100), o: P2 = [39, 58];       // o = el cuello de la pose sentada
  poli(g, [[o[0] - 3, o[1] - 3], [o[0] + 6, o[1] - 2], [o[0] + 13, o[1] + 4], [o[0] + 14, o[1] + 22], [o[0] + 9, o[1] + 34],
    [o[0] - 12, o[1] + 38], [o[0] - 17, o[1] + 20], [o[0] - 13, o[1] + 3]], 'D');
  poli(g, [[o[0] - 13, o[1] + 3], [o[0] - 17, o[1] + 20], [o[0] - 12, o[1] + 38], [o[0] - 8, o[1] + 37], [o[0] - 12, o[1] + 20], [o[0] - 9, o[1] + 5]], 'u');
  raya(g, o[0] + 2, o[1], o[0] + 4, o[1] + 34, 'u', 'D');                       // el borde que cruza el pecho
  for (let i = 0; i < 3; i++) raya(g, o[0] - 13 + i, o[1] + 28 + i * 3, o[0] + 11, o[1] + 25 + i * 3, i === 1 ? 'C' : 'u', 'D');
  return cierra(g, 52, 98);
}
export const MANTA: Pose = trazaManta();
