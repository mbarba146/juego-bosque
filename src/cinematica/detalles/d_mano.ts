// Una mano grande, por huesos (encargo V11). Se describe con un `TipoMano` (de quién es: medidas y
// tonos) y una `PoseMano` (qué hace: ángulos de cada falange) y se pinta en una `Tela` al cargar el
// módulo. Marco de la mano: `a` corre de la muñeca a los dedos; `b` cruza la palma (el pulgar cae en
// b negativo; con `voltea`, en positivo). Los ángulos de las falanges son relativos a la mano.
import { cadena, giro, marca, masa, raya, type Capsula, type Punto, type Tela, type Tonos } from './d_trazo';

export interface TipoMano {
  piel: Tonos;
  /** Ancho de la palma en px (la del leñador: 46). */
  ancho: number;
  /** Largo de la palma, de la muñeca a los nudillos. */
  palma: number;
  /** Factor de largo y de grosor de los dedos (1 = mano ancha de leñador). */
  dedo: number;
  grosor: number;
  /** Uñas (null = guante). */
  unas: Tonos | null;
  /** Nudillos y pliegues marcados; `arrugas` añade las dos de la mano vieja. */
  nudillos: boolean;
  arrugas: boolean;
  /** La cicatriz del dorso: [a0, b0, a1, b1] en fracciones de palma y ancho. */
  cicatriz: readonly [number, number, number, number] | null;
}

export interface PoseMano {
  /** Índice, medio, anular y meñique: ángulo (rad) de cada una de sus 3 falanges. */
  dedos: readonly (readonly number[])[];
  /** Pulgar: ángulos de sus 2 falanges. */
  pulgar: readonly number[];
  /** Escorzo por dedo (1 = largo entero). */
  escorzo?: readonly number[];
  /** Vista de canto: junta los nudillos (0..1; 1 = mano plana vista desde arriba). */
  abre?: number;
  /** Por defecto se ve el dorso (nudillos, uñas, cicatriz). */
  vista?: 'dorso' | 'palma';
  /** El pulgar se pinta encima de los dedos (agarra algo) o debajo. */
  pulgarEncima?: boolean;
  /** Orden de pintado de los dedos; por defecto del meñique al índice (el índice queda encima). */
  orden?: readonly number[];
  /** Dónde nace el pulgar, en fracciones [a de palma, b de ancho]. */
  pulgarBase?: readonly [number, number];
  /** Dedos sin uña (se ven por la yema). */
  sinUnas?: boolean;
  /** Pinta solo el pulgar (para ponerlo delante de lo que la mano agarra). */
  soloPulgar?: boolean;
}

export interface AnclasMano { muneca: Punto; nudillos: Punto[]; yemas: Punto[]; pulgar: Punto; dorso: Punto }

const LARGOS = [[0.40, 0.26, 0.21], [0.44, 0.29, 0.22], [0.41, 0.27, 0.21], [0.32, 0.20, 0.18]];
const BASE_A = [-0.03, 0.03, -0.02, -0.13];
const BASE_B = [-0.36, -0.12, 0.12, 0.36];
const ORDEN = [3, 2, 1, 0];

/**
 * Pinta la mano con la muñeca en (x, y) y los dedos hacia `ang`. Devuelve sus anclas en la tela.
 * Orden: muñeca y palma, pulgar (si va debajo), dedos, pulgar (si va encima), marcas.
 */
export function mano(
  t: Tela, tipo: TipoMano, pose: PoseMano, x: number, y: number, ang: number, voltea = false,
): AnclasMano {
  const W = tipo.ancho, L = tipo.palma, s = voltea ? -1 : 1, abre = pose.abre ?? 1;
  const dorso = (pose.vista ?? 'dorso') === 'dorso';
  const P = (a: number, b: number): Punto => { const g = giro(a, b * s, ang); return [x + g[0], y + g[1]]; };
  const cap = (a0: number, b0: number, r0: number, a1: number, b1: number, r1: number): Capsula => {
    const p = P(a0, b0), q = P(a1, b1); return [p[0], p[1], r0, q[0], q[1], r1];
  };
  const k = abre * W, todo = !pose.soloPulgar;
  if (todo) masa(t, [
    cap(-0.7 * W, 0, 0.33 * W * (0.6 + 0.4 * abre), 0, 0, 0.36 * W * (0.6 + 0.4 * abre)),
    cap(0, 0, 0.38 * k + 2, L * 0.55, 0, 0.44 * k + 2),
    cap(L * 0.55, 0, 0.44 * k + 2, L - 0.22 * W, 0, 0.4 * k + 2),
    cap(L - 0.14 * W, -0.34 * k, 0.15 * W, L - 0.16 * W, 0.34 * k, 0.14 * W),
    cap(0.22 * L, -0.34 * k, 0.2 * W, 0.62 * L, -0.4 * k, 0.16 * W),
  ], tipo.piel);

  const rd = W * tipo.grosor;
  const pulgar = (): Punto => {
    const pb = pose.pulgarBase ?? [0.3, -0.46];
    const l1 = 0.36 * W * tipo.dedo, l2 = 0.3 * W * tipo.dedo;
    const p0 = P(pb[0] * L, pb[1] * k), a1 = (pose.pulgar[0]) * s + ang, a2 = (pose.pulgar[1]) * s + ang;
    const p1: Punto = [p0[0] + Math.cos(a1) * l1, p0[1] + Math.sin(a1) * l1];
    const p2: Punto = [p1[0] + Math.cos(a2) * l2, p1[1] + Math.sin(a2) * l2];
    masa(t, cadena([p0, p1, p2], [rd * 1.5, rd * 1.25, rd * 1.05]), tipo.piel);
    if (tipo.unas && dorso && !pose.sinUnas) una(t, p1, p2, rd * 1.05, tipo.unas);
    if (tipo.nudillos) pliegue(t, p1, a1, rd * 1.1, tipo.piel.sombra);
    return p2;
  };
  let yemaPulgar: Punto = [x, y];
  if (!pose.pulgarEncima || !todo) yemaPulgar = pulgar();

  const nudillos: Punto[] = [], yemas: Punto[] = [];
  for (let i = 0; i < 4; i++) { nudillos.push(P(L + BASE_A[i] * W, BASE_B[i] * k)); yemas.push([0, 0]); }
  for (const i of todo ? pose.orden ?? ORDEN : []) {
    const an = pose.dedos[i], esc = (pose.escorzo?.[i] ?? 1) * W * tipo.dedo, fino = i === 3 ? 0.86 : 1;
    const pts: Punto[] = [nudillos[i]];
    for (let j = 0; j < 3; j++) {
      const a = an[j] * s + ang, q = pts[j];
      pts.push([q[0] + Math.cos(a) * LARGOS[i][j] * esc, q[1] + Math.sin(a) * LARGOS[i][j] * esc]);
    }
    masa(t, cadena(pts, [rd * 1.04 * fino, rd * fino, rd * 0.94 * fino, rd * 0.84 * fino]), tipo.piel);
    yemas[i] = pts[3];
    if (tipo.unas && dorso && !pose.sinUnas) una(t, pts[2], pts[3], rd * 0.84 * fino, tipo.unas);
    if (tipo.nudillos && dorso) {
      pliegue(t, pts[1], an[0] * s + ang, rd * fino, tipo.piel.sombra);
      if (tipo.arrugas) pliegue(t, [pts[1][0] - Math.cos(ang) * 2, pts[1][1] - Math.sin(ang) * 2], an[0] * s + ang, rd * fino * 0.7, tipo.piel.sombra);
      pliegue(t, pts[2], an[1] * s + ang, rd * 0.7 * fino, tipo.piel.sombra);
    }
  }
  if (pose.pulgarEncima && todo) yemaPulgar = pulgar();

  if (tipo.nudillos && dorso && todo) {                       // el hueso de cada nudillo: un bulto con su luz y su arco
    const pl = tipo.piel, bulto: Tonos = { luz: pl.brillo ?? pl.luz, base: pl.luz, sombra: pl.base, linea: '' };
    const u = giro(1, 0, ang), v = giro(0, 1, ang);
    for (let i = 0; i < 4; i++) {
      const n = nudillos[i], r = rd * (i === 3 ? 0.62 : 0.74), cx = n[0] - u[0] * r * 0.9, cy = n[1] - u[1] * r * 0.9;
      masa(t, [[cx, cy, r, cx, cy, r]], bulto);
      for (let j = -r; j <= r; j++) {
        const f = Math.sqrt(Math.max(0, 1 - (j * j) / (r * r))) * r;
        marca(t, cx + u[0] * f + v[0] * j * s, cy + u[1] * f + v[1] * j * s, pl.sombra);
        if (j > 0) marca(t, cx + u[0] * (f - 1) + v[0] * j * s, cy + u[1] * (f - 1) + v[1] * j * s, pl.sombra);
      }
    }
  }
  const c = tipo.cicatriz;
  if (c && dorso && todo) cicatriz(t, P(c[0] * L, c[1] * k), P(c[2] * L, c[3] * k), tipo.piel);
  if (tipo.arrugas && dorso && todo) {                                // dos arrugas en la muñeca vieja
    for (const a of [0.06, 0.16]) {
      const p = P(a * L, -0.26 * k), q = P(a * L + 1, 0.26 * k);
      raya(t, p[0], p[1], q[0], q[1], tipo.piel.sombra);
    }
  }
  return { muneca: [x, y], nudillos, yemas, pulgar: yemaPulgar, dorso: P(L * 0.5, 0) };
}

/** Uña: una placa clara en la última falange, con su borde. */
function una(t: Tela, p: Punto, q: Punto, r: number, tn: Tonos): void {
  const f = (u: number): Punto => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  masa(t, cadena([f(0.5), f(0.98)], [r * 0.5, r * 0.56]), tn);
}

/** Pliegue de una articulación: raya corta que cruza el dedo. */
function pliegue(t: Tela, p: Punto, a: number, r: number, c: string): void {
  const v = giro(0, 1, a);
  raya(t, p[0] - v[0] * r * 0.7, p[1] - v[1] * r * 0.7, p[0] + v[0] * r * 0.7, p[1] + v[1] * r * 0.7, c);
}

/** La cicatriz: una raya pálida de 2 px entre dos bordes oscuros, con tres puntadas que la cruzan. */
export function cicatriz(t: Tela, p: Punto, q: Punto, piel: Tonos): void {
  const claro = piel.brillo ?? piel.luz;
  for (const d of [-1, 2]) raya(t, p[0], p[1] + d, q[0], q[1] + d, piel.sombra);
  for (const d of [0, 1]) raya(t, p[0], p[1] + d, q[0], q[1] + d, claro);
  const dx = q[0] - p[0], dy = q[1] - p[1], n = Math.hypot(dx, dy) || 1, vx = -dy / n, vy = dx / n;
  for (const u of [0.18, 0.5, 0.82]) {
    const mx = p[0] + dx * u, my = p[1] + dy * u + 0.5;
    raya(t, mx - vx * 4, my - vy * 4, mx + vx * 4, my + vy * 4, piel.sombra);
    raya(t, mx - vx * 4 + 1, my - vy * 4, mx + vx * 4 + 1, my + vy * 4, piel.sombra);
  }
}

/** Manga: tubo que empieza `atras` px detrás de la muñeca y mide `largo`, con su puño. Se pinta después de la mano. */
export function manga(
  t: Tela, x: number, y: number, ang: number, medio: number, largo: number, tn: Tonos, puno?: Tonos, atras = 16, anchoPuno = 3,
): void {
  const P = (a: number, b: number): Punto => { const g = giro(a, b, ang); return [x + g[0], y + g[1]]; };
  const a = P(-atras - 4, 0), b = P(-atras - largo, 0);
  masa(t, [[a[0], a[1], medio, b[0], b[1], medio + 4]], tn);
  if (puno) {
    const p = P(-atras, -medio + 1), q = P(-atras, medio - 1);
    masa(t, [[p[0], p[1], anchoPuno, q[0], q[1], anchoPuno]], puno);
  }
}

/** La misma mano a otro tamaño (un detalle más cerrado): escala ancho y palma. */
export function escalar(tipo: TipoMano, f: number): TipoMano {
  return { ...tipo, ancho: Math.round(tipo.ancho * f), palma: Math.round(tipo.palma * f) };
}
