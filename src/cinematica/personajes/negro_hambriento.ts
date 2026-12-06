// El hombre de negro, registro DÉBIL: "el hambriento" (encargo V06). 36 × 52 como mucho: un bulto encorvado,
// de perfil. Todo `k` con costuras `p`; lo único claro es la cara (V15 R10): un óvalo pálido `a` de 7 × 8 con dos
// puntos, en una cabeza que se despega del lomo por la nuca. Mira hacia +x.
// Tres estados de traje (0 impecable, 1 gastado, 2 harapos) por máscara de borde (`raer`) y un cuerpo más flaco.
import { cierra, encima, lee, malla, ovalo, pon, raer, raya, tubo, type Malla, type P2, type P3, type Pose } from './negro_trazo';

export type ManoH = 'manga' | 'garra' | 'plana' | 'puno';
export interface Ham {
  /** Centro de la cabeza (un bulto de 12 × 12; se separa de los hombros al menos 10 px). */
  cab: P2;
  /** Hacia dónde mira la cara dentro de la cabeza (px; [0, 0] = al frente). `null` = de espaldas, sin cara. */
  cara?: P2 | null;
  /** Espalda: de la cadera a los hombros, con su grosor (la joroba). */
  esp: P3[];
  /** Brazo de delante y de atrás: hombro, codo, mano. Pierna de delante y de atrás: cadera, rodilla, pie. */
  bf?: P2[]; ba?: P2[]; pf?: P2[]; pa?: P2[];
  mano?: ManoH; manoA?: ManoH;
  /** Centro del hueco del pecho, si se ve. */
  pecho?: P2;
  /** Otras anclas (plato, boca…). */
  mas?: Record<string, P2>;
}
export const AYH = 58;

function brazo(b: Malla, pts: P2[], f: number, tipo: ManoH): void {
  const n = pts.length, [hx, hy] = pts[n - 1], [cx, cy] = pts[n - 2];
  const d = Math.hypot(hx - cx, hy - cy) || 1, dx = (hx - cx) / d, dy = (hy - cy) / d;
  tubo(b, pts.map((p, i): P3 => [p[0], p[1], (i === 0 ? 2.5 : i === n - 1 ? 2.3 : 2.1) * f]), 'k');
  if (tipo === 'manga') {                      // la manga le queda larga: cuelga un pico más allá de la mano
    pon(b, hx + dx * 3, hy + dy * 3, 'k'); pon(b, hx + dx * 3 - dy, hy + dy * 3 + dx, 'k'); pon(b, hx + dx * 4.4, hy + dy * 4.4 + 0.5, 'k');
  } else if (tipo === 'garra') {               // dedos flacos y abiertos
    for (const a of [-0.6, 0, 0.6]) {
      raya(b, hx + dx * 2, hy + dy * 2, hx + (dx * Math.cos(a) - dy * Math.sin(a)) * 6, hy + (dx * Math.sin(a) + dy * Math.cos(a)) * 6, 'k');
    }
  } else if (tipo === 'puno') {                // puño cerrado sobre el hilo
    ovalo(b, hx + dx * 1.5, hy + dy * 1.5, 2.9 * f, 2.9 * f, 'k');
  } else {                                     // la misma repisa de "la mano tendida" del caballero, sin puño blanco
    ovalo(b, hx + dx * 4.5, hy + dy * 4.5 + 0.5, 4, 2.8, 'k');                     // la palma: más ancha que la muñeca, para que sea mano y no palo
    tubo(b, [[hx + dx * 6, hy + dy * 6 + 0.5, 2.2], [hx + dx * 12 + dy * 1.5, hy + dy * 12 - dx * 1.5 + 0.5, 1.5]], 'k');   // los dedos juntos, que suben un poco
    tubo(b, [[hx + dx * 3 + dy * 2, hy + dy * 3 - dx * 2, 1.2], [hx + dx * 5.5 + dy * 6.5, hy + dy * 5.5 - dx * 6.5, 1]], 'k');   // el pulgar, levantado y aparte
    for (let x = Math.floor(hx + dx * 8); x <= hx + dx * 12; x++) {              // la palma, con su filo claro arriba (B9)
      let y = 0;
      while (y < b.h && lee(b, x, y) === '.') y++;
      if (y < b.h && lee(b, x, y + 1) === 'k') pon(b, x, lee(b, x - 1, y) === '.' && lee(b, x + 1, y) === '.' ? y + 1 : y, 'a');
    }
  }
}
/** Cabeza: bulto `k` despegado del lomo (cuello fino, nuca a la vista) y la cara pálida con dos puntos. */
function cabeza(g: Malla, q: Ham, hom: P3): P2 {
  const dx = q.cab[0] - hom[0], dy = q.cab[1] - hom[1], d = Math.hypot(dx, dy) || 1, k = Math.max(1, 10.5 / d);
  const c: P2 = [hom[0] + dx * k, hom[1] + dy * k];
  tubo(g, [[hom[0], hom[1], 3.4], [c[0], c[1], 3.2]], 'k');
  ovalo(g, c[0], c[1], 6, 6, 'k');
  if (q.cara === null) return c;
  const [mx, my] = q.cara ?? [0, 0], fx = Math.floor(c[0] + 1.6 + mx) + 0.5, fy = Math.round(c[1] + 0.8 + my);
  ovalo(g, fx, fy, 3.5, 4, 'a');
  for (const e of [-2, 1]) pon(g, fx + e + mx * 0.7, fy - 0.5 + my * 1.2, 'k');
  return c;
}
function pierna(b: Malla, pts: P2[], f: number): void {
  const [px, py] = pts[pts.length - 1];
  tubo(b, pts.map((p, i): P3 => [p[0], p[1], (3.3 - i * 0.4) * f]), 'k');
  if (py > AYH - 6) tubo(b, [[px, AYH - 1.6, 1.7], [px + 3.5, AYH - 1.4, 1.5]], 'k');   // pie, si apoya
}

/** Traza una pose del hambriento con el traje dado. El ancla es el punto del suelo bajo el cuerpo (x = 40). */
export function trazaHambriento(q: Ham, traje = 2, semilla = 3): Pose {
  const g = malla(96, AYH + 3), f = 1 - 0.1 * traje;
  if (q.pa) pierna(g, q.pa, f);
  if (q.ba) brazo(g, q.ba, f, q.manoA ?? 'manga');
  tubo(g, q.esp.map((p): P3 => [p[0], p[1], p[2] * f]), 'k');
  const hom = q.esp[q.esp.length - 1], cad = q.esp[0];
  const cab = cabeza(g, q, hom);
  raya(g, hom[0] - 5, hom[1] - 2, (hom[0] + cad[0]) / 2 - 4, (hom[1] + cad[1]) / 2 - 2, 'p', 'k');                    // la costura de la espalda
  if (q.pf) { const b = malla(g.w, g.h); pierna(b, q.pf, f); encima(g, b); }
  if (q.bf) { const b = malla(g.w, g.h); brazo(b, q.bf, f, q.mano ?? 'manga'); encima(g, b); }
  const anclas: Record<string, P2> = { cabeza: cab, ...q.mas };
  if (q.pecho) anclas.pecho = q.pecho;
  if (q.bf) anclas.mano = q.bf[q.bf.length - 1];
  const pose = cierra(g, 40, AYH, anclas);
  pose.m = raer(pose.m, traje, semilla);
  return pose;
}

// ── Poses (suelo en y = 58; el cuerpo ronda x = 40) ───────────────────────────────────────────────────
type Dic = Record<string, Ham>;
/** De rodillas, sentado sobre los talones: la pose del presente (P0.1, P0.2, P6.1, P6.8). */
export const RODILLAS: Ham = {
  cab: [48, 27], esp: [[31, 46, 6.4], [35, 37, 6.8], [40, 29, 7.6]],
  pa: [[32, 49], [45, 55], [29, 56]], pf: [[31, 50], [43, 56], [27, 56.5]],
  ba: [[42, 30], [47, 40], [50, 50]], bf: [[40, 31], [44, 42], [46, 53]], pecho: [43, 37],
};
/** Gateo (V15 B13): lomo alto y recto, brazos largos y derechos, rodillas atrás con luz bajo la panza; la cabeza, baja y por delante. */
const gatas = (i: number): Ham => {
  const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sube = (v: number): number => Math.max(0, v) * 3;
  return {
    cab: [59 + c * 0.6, 43 + Math.abs(s) * 1.5], cara: [0, 1.5], esp: [[27, 40 - Math.abs(c), 5.4], [37, 38, 5.6], [46, 38 + Math.abs(s), 6]],
    bf: [[47, 40], [50 + c * 3, 48 - sube(s)], [51 + c * 6, 56 - sube(s)]],
    ba: [[48, 40], [52 - c * 3, 48 - sube(-s)], [53 - c * 6, 56 - sube(-s)]],
    pf: [[27, 42], [35 - c * 4, 55 - sube(-s) * 0.5], [22 - c * 5, 56]],
    pa: [[28, 42], [36 + c * 4, 55 - sube(s) * 0.5], [23 + c * 5, 56]],
    mano: 'garra', manoA: 'garra', pecho: [46, 43],
  };
};
/** Sentado en la nieve, rodillas arriba, espalda en curva. */
const SENTADO = {
  esp: [[30, 50, 6.4], [31, 41, 6.8], [34, 33, 7.4]], pf: [[31, 52], [43, 44], [47, 56]], pa: [[32, 52], [45, 45], [50, 56]],
  pecho: [37, 40], mas: { plato: [45, 40] },
} satisfies Partial<Ham>;
const TENDIDO = { pf: [[25, 53], [17, 55], [9, 56]], pa: [[26, 53], [19, 54], [12, 56]], mano: 'garra' } satisfies Partial<Ham>;
export const HAMBRIENTO_A: Dic = {
  rodillas_a: RODILLAS,
  rodillas_b: { ...RODILLAS, cab: [48, 28], esp: [[31, 46, 7], [35, 37.5, 7.6], [40.6, 29.6, 8]], bf: [[40, 31], [45, 42], [46, 53]] },
  /** De pie como puede: rodillas dobladas, brazos colgando. Es de donde arranca el estirón de P6.3. */
  encorvado: {
    cab: [50, 15], esp: [[35, 37, 6.6], [38, 28, 7.4], [42, 19, 8]],
    pa: [[36, 40], [43, 48], [38, 56]], pf: [[34, 40], [40, 49], [33, 56]],
    ba: [[44, 21], [48, 31], [50, 41]], bf: [[42, 22], [45, 33], [46, 44]], pecho: [45, 27],
  },
  /** P6.3: hunde las manos en su sombra y la levanta (la sombra la pone `sombraSube`). */
  hunde: { ...RODILLAS, cab: [50, 33], esp: [[31, 46, 6.4], [36, 39, 6.8], [42, 33, 7.6]], bf: [[43, 35], [48, 45], [53, 55]], ba: [[44, 34], [51, 44], [57, 54]], pecho: undefined },
  alza: { ...RODILLAS, cab: [45, 21], esp: [[31, 46, 6.4], [34, 37, 6.8], [38, 28, 7.4]], bf: [[39, 29], [47, 24], [54, 17]], ba: [[40, 28], [49, 22], [57, 14]], mano: 'garra', manoA: 'garra', pecho: undefined },
  gatas_1: gatas(0), gatas_2: gatas(1), gatas_3: gatas(2), gatas_4: gatas(3), gatas_5: gatas(4), gatas_6: gatas(5),
  gatear_1: gatas(0), gatear_2: gatas(1), gatear_3: gatas(2), gatear_4: gatas(3), gatear_5: gatas(4), gatear_6: gatas(5),
  /** Caer de bruces: se le doblan los brazos, da con el pecho, queda tendido. `cae_mira` levanta la cabeza. */
  cae_1: {
    cab: [56, 48], esp: [[27, 43, 6.4], [36, 43, 7], [45, 46, 7.4]], bf: [[46, 48], [52, 53], [57, 56]],
    pf: [[26, 45], [34, 55], [22, 56]], pa: [[27, 45], [31, 55], [20, 56]], mano: 'garra',
  },
  cae_2: {
    cab: [57, 52], esp: [[27, 44, 6.4], [36, 47, 6.8], [46, 50, 7]], bf: [[47, 52], [55, 55], [63, 56]],
    pf: [[26, 47], [30, 55], [18, 56]], pa: [[27, 47], [28, 55], [17, 56]], mano: 'garra',
  },
  cae_3: { ...TENDIDO, cab: [58, 53], esp: [[26, 51, 5.6], [36, 51, 6], [47, 51.5, 6.4]], bf: [[48, 53], [57, 56], [67, 56]], pecho: [46, 53] },
  cae_mira: { ...TENDIDO, cab: [57, 45], esp: [[26, 51, 5.6], [36, 51, 6], [47, 50, 6.6]], bf: [[48, 52], [55, 56], [63, 56]], cara: [1, -1], pecho: [46, 52] },
  /** Sentado en la nieve con el plato en las rodillas (P6.6). El plato va en el ancla `plato`; la luz, en `mano`. */
  plato: { ...SENTADO, cab: [40, 29], bf: [[35, 35], [38, 43], [43, 40]] },
  come_1: { ...SENTADO, cab: [41, 30], bf: [[35, 35], [39, 42], [45, 38]], mano: 'garra' },
  come_2: { ...SENTADO, cab: [41, 29], bf: [[35, 35], [41, 40], [46, 34]], mano: 'garra' },
  come_3: { ...SENTADO, cab: [42, 29], bf: [[35, 35], [42, 38], [46, 30]], mano: 'garra' },
  come_4: { ...SENTADO, cab: [38, 26], bf: [[35, 35], [42, 37], [44, 28]], mano: 'garra' },
  come_5: { ...SENTADO, esp: [[30, 50, 6.4], [31, 42, 6.8], [34, 35, 7.4]], cab: [40, 32], bf: [[35, 37], [38, 44], [43, 41]] },
  /** Lamer el plato: lo sube a la cara con las dos manos, mete la cabeza, y levanta la vista con miedo. */
  lame_1: { ...SENTADO, cab: [41, 29], bf: [[35, 35], [41, 39], [46, 34]], ba: [[36, 35], [43, 39], [48, 33]], mas: { plato: [48, 31] } },
  lame_2: { ...SENTADO, cab: [43, 31], bf: [[35, 35], [41, 40], [46, 35]], ba: [[36, 35], [43, 40], [48, 34]], mas: { plato: [48, 32] } },
  lame_3: { ...SENTADO, esp: [[30, 50, 6.4], [30, 41, 6.8], [32, 32, 7.2]], cab: [38, 25], bf: [[33, 34], [38, 42], [43, 40]], ba: [[34, 34], [40, 41], [45, 39]] },
};
/** El plato: 11 × 3. Sobre la nieve lo dibuja su borde `k`. */
export const PLATO: string[] = ['kaaaaaaaaak', '.kxxxxxxxk.', '..kkkkkkk..'];
