// P6.8, segunda vista (V15 lote 04, R9): el otro extremo del hilo. El torso del hambriento, de perfil y
// encorvado, en harapos (`k` con flecos), sobre la misma nieve del claro; la cabeza apenas asoma arriba con su
// cara pálida. El hilo entra por la derecha al hueco del pecho y de ahí salen cinco raíces gruesas que se afinan,
// se meten bajo los harapos y reaparecen clavadas en las costillas y en el hombro, como las de un árbol viejo.
// Laten con la brasa. Con `tension` 1 la carne cede 3 px hacia el hilo; las raíces no se mueven.
// V15 corta A: las raíces son DORADAS y emisivas (el mismo oro del hilo, ya dentro de SU pecho; antes, madera, se leían
// «rama» o «cuerno»), y con `manos` sus dos manos negras agarran el hilo y tiran hacia fuera (`d_raiz_manos.ts`).
import { rect } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO, ANCHO, BAYER, EMISIVO, type Lienzo } from '../nucleo/tipos';
import { hebra, muestrea, nieveClaro, sombraNieve } from './d_b_comun';
import { armaManos, manosTiran } from './d_raiz_manos';
import { masa, tela, type Capsula, type Tela, type Tonos } from './d_trazo';

/** Lo que dura la vista (ms). */
export const TIEMPO_RAIZ = 2500;
/** El hueco del pecho: muerde el borde del pecho hundido, abierto hacia el hilo. La brasa, dentro. */
const H = { x: 112, y: 204, rx: 16, ry: 22 }, BR = { x: 110, y: 206, r: 10 };
export const ANCLAS_RAIZ = { raiz: { x: H.x - 14, y: H.y }, brasa: { x: BR.x, y: BR.y }, llega: { x: 207, y: 196 } };

export interface OpcionesRaiz {
  /** 0..1: el hilo flojo, tendido en la nieve (0), o recto y tirante (1). Con 1, la carne cede 3 px; las raíces no. */
  tension?: number;
  /** 0..3: cuánto arde la brasa. Por defecto 0 (baja). */
  brasa?: number;
  /** Sus dos manos agarran el hilo junto al pecho y tiran hacia fuera (P6.9). */
  manos?: boolean;
}

const K = idx('k'), P = idx('p'), G = idx('G'), F = idx('F'), A = idx('a'), C = idx('c'), M = idx('m'), VETA = idx('o');
/** El cuerpo, de cerca: cadera (cortada abajo), vientre, pecho hundido, la joroba alta, el cuello que cuelga y la cabeza. */
const CUERPO_C: Capsula[] = [
  [40, 480, 66, 40, 360, 66], [40, 360, 66, 50, 250, 62], [50, 250, 62, 60, 160, 64],
  [60, 160, 64, 84, 78, 56], [92, 90, 40, 136, 114, 22], [156, 117, 19, 156, 117, 19],
];
/** El muslo de rodillas, que entra por abajo: la rodilla redonda asoma a la derecha; el filo `p` lo despega del vientre. */
const MUSLO: Capsula[] = [[50, 436, 54, 166, 398, 46], [166, 398, 46, 180, 500, 42]];
const NEGRO: Tonos = { luz: 'k', base: 'k', sombra: 'k', linea: '' };
const cabeza = (x: number, y: number): boolean => Math.hypot(x - 156, y - 117) < 21 || (x > 118 && y > 92 && y < 142);
const ruido = (s: number, k: number, a: number): number => (azar(s, k) - 0.5) * a;
/** Los harapos (> 0 dentro): el chal sobre el lomo y el colgajo que cae del hombro, con los bordes comidos. */
function trapo(x: number, y: number): number {
  if (cabeza(x, y)) return -9;
  const chal = 150 - x * 0.5 + ruido(81, x >> 3, 12) + ruido(89, x >> 1, 4) - y;
  const xs = 46 - (y - 120) * 0.05, w = 8 - (y - 120) * 0.012 + ruido(82, y >> 3, 5) + ruido(91, y, 2);
  const fin = 318 + azar(90, x >> 1) * 18 - y;
  return Math.max(chal, y > 110 ? Math.min(w - Math.abs(x - xs), fin) : -9);
}
const bordeH = (a: number): number => 0.82 + 0.3 * azar(88, Math.floor((a + 4) * 2.6));
const enHueco = (x: number, y: number): number => {
  const dx = (x - H.x) / H.rx, dy = (y - H.y) / H.ry;
  return Math.hypot(dx, dy) / bordeH(Math.atan2(dy, dx));
};
/** Forma del carbón: siete caras. */
const cara = (a: number): number => 0.8 + 0.22 * azar(67, Math.floor(((a + Math.PI) / (Math.PI * 2)) * 7) % 7);

/**
 * Las raíces: [inicio, en el borde del hueco; punto de control; punta clavada; radio en la base; raicillas al final].
 * Gruesas y desiguales; cada una acaba abriéndose en dos o tres puntas que se clavan (así termina una raíz, no una pata).
 */
const RUTAS = [
  [104, 188, 94, 152, 80, 126, 4.5, 2],                                         // al hombro
  [100, 195, 72, 176, 26, 172, 6, 2], [98, 206, 58, 204, 16, 240, 7, 3], [100, 216, 76, 254, 34, 294, 6, 2],   // a las costillas
  [107, 222, 104, 270, 82, 318, 4.5, 2],
] as const;
/** El oro del hilo hecho raíz: luz `y`, cuerpo `t`, sombra `o` y filo `x`; contorno negro, metida en la carne. */
const RAIZ_T: Tonos = { luz: 'y', base: 't', sombra: 'o', linea: 'k', filo: 'x' };
/** Centro de cada raíz, punto a punto [x, y, …], para el latido. */
const CENTROS: number[][] = [];

/** Una raíz de (x0, y0) a (x1, y1) por (cx, cy): serpentea sin quiebros, se afina con su veta, y se clava en `puntas`. */
function raiz(t: Tela, carne: Tela, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, g: number, k: number, puntas: number): number[] {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2), c: Capsula[] = [], pts: number[] = [];
  let px = x0, py = y0, pr = g;
  for (let i = 1; i <= n; i++) {
    const u = i / n, v = 1 - u, w = Math.sin(u * 5.5 + k * 1.7) * 2.2 * Math.sin(u * Math.PI);
    const dx = 2 * v * (cx - x0) + 2 * u * (x1 - cx), dy = 2 * v * (cy - y0) + 2 * u * (y1 - cy), dn = Math.hypot(dx, dy) || 1;
    const x = v * v * x0 + 2 * v * u * cx + u * u * x1 - (dy / dn) * w, y = v * v * y0 + 2 * v * u * cy + u * u * y1 + (dx / dn) * w;
    const r = 0.7 + (g - 0.7) * Math.pow(v, 1.15);
    c.push([px, py, pr, x, y, r]); pts.push(Math.round(x), Math.round(y));
    px = x; py = y; pr = r;
  }
  masa(t, c, RAIZ_T);
  for (let i = 4; i < n * 0.7; i++) {                                         // la veta, a lo largo
    const ox = pts[i * 2 + 2] - pts[i * 2 - 2], oy = pts[i * 2 + 3] - pts[i * 2 - 1], on = Math.hypot(ox, oy) || 1, r = c[i][5] * 0.35;
    if (azar(87 + k, i >> 2) < 0.7) t.pix[Math.round(pts[i * 2 + 1] - (ox / on) * r) * ANCHO + Math.round(pts[i * 2] + (oy / on) * r)] = VETA;
  }
  for (const [ex, ey] of [[-4, -3], [4, -3], [-5, 1], [5, 2], [0, 5], [-2, 5]]) {   // clavada: la carne se frunce alrededor de la punta
    for (let j = 2; j <= 4; j++) carne.pix[(y1 + Math.round((ey * j) / 4)) * ANCHO + x1 + Math.round((ex * j) / 4)] = P;
  }
  for (let h = 0; h < puntas - 1; h++) {                                      // las raicillas del final, abiertas en abanico
    const i = Math.round(n * (0.58 + h * 0.16)), mx = pts[i * 2], my = pts[i * 2 + 1];
    const a = Math.atan2(y1 - my, x1 - mx) + (h & 1 ? -0.55 : 0.55) * (k & 1 ? -1 : 1), L = Math.hypot(x1 - mx, y1 - my) * 0.9;
    raiz(t, carne, mx, my, mx + Math.cos(a) * L * 0.5, my + Math.sin(a) * L * 0.5, Math.round(mx + Math.cos(a) * L), Math.round(my + Math.sin(a) * L), c[i][5] * 0.8, k + 7 + h, 1);
  }
  return pts;
}

/** Pinta una vez: el cuerpo (carne con costillas y harapos), solo los harapos, las raíces y el hueco con el carbón. */
function construir(): { cuerpo: Tela; harapos: Tela; raices: Tela; hueco: Tela } {
  const cuerpo = tela(ANCHO, ALTO), harapos = tela(ANCHO, ALTO), raices = tela(ANCHO, ALTO), hueco = tela(ANCHO, ALTO), px = cuerpo.pix;
  masa(cuerpo, CUERPO_C, NEGRO);
  masa(cuerpo, MUSLO, { ...NEGRO, filo: 'p' });
  for (let y = 132; y < ALTO; y++) {                                           // la silueta, deshilachada a tiras
    const fr = Math.floor(azar(83, Math.floor(y / 3)) * 7) - 2;
    let x = ANCHO - 1;
    while (x > 0 && px[y * ANCHO + x] !== K) x--;
    for (let j = 1; j <= fr && x + j < ANCHO && !cabeza(x + j, y); j++) px[y * ANCHO + x + j] = K;
  }
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
    const i = y * ANCHO + x, r = trapo(x, y), b = BAYER[(y & 3) * 4 + (x & 3)];
    if (px[i] !== K) continue;
    if (r > 0) {                                                               // el harapo: negro con pliegues; el canto, roto
      const canto = r < 1.2 && trapo(x - 2, y - 2) <= 0 && azar(84, (y >> 1) * 13 + x) < 0.5;
      const v = canto ? F : Math.sin(x / 6.5 + 3 * Math.sin(y / 40)) > 0.93 && b < 10 ? P : K;
      px[i] = v; harapos.pix[i] = v;
    } else if (x < 104 && y > 176 && y < 340 && enHueco(x, y) > 1.5 && Math.hypot((x - 50) / 56, (y - 258) / 84) < 1) {
      const f = ((y - 176 - (x - 8) * 0.42 - 9 * Math.sin((x - 8) / 34)) % 19 + 19) % 19;   // costillas: filo a ratos, hueso, surco
      px[i] = f < 1 && b < 9 ? G : f < 3 ? P : K;
    }
  }
  for (let x = 0; x < 150; x++) for (let y = 60; y < 360; y++) {               // flecos: del borde de abajo de cada harapo
    if (trapo(x, y) <= 0 || trapo(x, y + 1) > 0 || px[y * ANCHO + x] === 0 || azar(85, x * 7 + y) > 0.55) continue;
    const n = 2 + Math.floor(azar(86, x + y * 3) * 9);
    for (let j = 1; j <= n; j++) { const k = (y + j) * ANCHO + x, v = px[k] === 0 ? K : F; px[k] = v; harapos.pix[k] = v; }
  }
  for (let y = 100; y < 132; y++) for (let x = 150; x < 176; x++) {           // la cara: óvalo pálido con dos puntos, mira abajo
    if (Math.hypot((x - 163.5) / 7.5, (y - 121) / 9) < 1) px[y * ANCHO + x] = A;
  }
  for (const e of [159, 166]) for (let j = 0; j < 6; j++) px[(119 + (j >> 1)) * ANCHO + e + (j & 1)] = K;
  for (let y = H.y - 30; y <= H.y + 30; y++) for (let x = H.x - 24; x <= H.x + 24; x++) {   // el hueco, de borde roto, y el carbón
    const d = enHueco(x, y), b = BAYER[(y & 3) * 4 + (x & 3)], luz = (x - H.x) * -0.6 + (y - H.y) * -0.8 > 0, i = y * ANCHO + x;
    if (d < 1.06) hueco.pix[i] = d > 0.94 ? (luz ? G : P) : d > 0.72 ? (b < (d - 0.72) * 50 ? P : K) : K;
    const a = Math.atan2(y - BR.y, x - BR.x), e = Math.hypot(x - BR.x, y - BR.y) / (BR.r * cara(a));
    if (e < 1) hueco.pix[i] = e > 0.8 ? K : (x - BR.x) + (y - BR.y) < -4 ? (b < 8 ? M : C) : b < 6 ? C : P;
  }
  RUTAS.forEach(([x0, y0, cx, cy, x1, y1, g, h], k) => CENTROS.push(raiz(raices, cuerpo, x0, y0, cx, cy, x1, y1, g, k, h)));
  return { cuerpo, harapos, raices, hueco };
}
const { cuerpo: CUERPO, harapos: HARAPOS, raices: RAICES, hueco: HUECO } = construir();

/** Pega una tela del cuerpo; cerca del hueco, la carne se corre `cede` px hacia el hilo (a la derecha). */
function pegarCede(l: Lienzo, t: Tela, cede: number): void {
  for (let y = 0; y < ALTO; y++) {
    for (let x = 0; x < ANCHO; x++) {
      const d = cede > 0 ? Math.round(cede * Math.max(0, 1 - Math.hypot(x - H.x, (y - H.y) * 0.8) / 70)) : 0;
      const v = x - d >= 0 ? t.pix[y * ANCHO + x - d] : 0;
      if (v) l.pix[y * ANCHO + x] = v;
    }
  }
}

/** El hilo de la tensión 0, ¼, ½, ¾ y 1: del borde derecho al hueco (que se corre con la carne). */
const HILOS: number[][] = [0, 1, 2, 3, 4].map(k => {
  const u = k / 4, e = Math.round(3 * u), m = (a: number, b: number): number => a + (b - a) * u;
  return muestrea([212, m(356, 194), m(178, 194), m(338, 195), m(148, 230), m(262, 199), H.x + 6 + e, H.y - 2]);
});
const OE = emi('o'), TE = emi('t'), YE = emi('y'), DE = emi('d'), XE = emi('x');
/** Los brazos que tiran, una tela por cada cuarto de tensión (sobre `HILOS`). */
const MANOS = armaManos(HILOS);
/** Las grietas del carbón (ángulos): con más `brasa`, más grietas encendidas. */
const GRIETAS = [-2.4, -0.5, 0.9, 2.2, -1.5];

export function dibujarRaiz(l: Lienzo, t: number, o: OpcionesRaiz = {}): void {
  const tension = Math.max(0, Math.min(1, o.tension ?? 0)), paso = Math.max(0, Math.min(3, Math.round(o.brasa ?? 0)));
  const cede = Math.round(3 * tension), fase = ((t % 700) + 700) % 700, late = fase < 245 ? 1 : 0;
  nieveClaro(l, 53);
  sombraNieve(l, 150, 440, 70, 14);
  pegarCede(l, CUERPO, cede);
  for (let i = 0; i < RAICES.pix.length; i++) {                               // las raíces no ceden; brillan como el hilo
    const v = RAICES.pix[i];
    if (v) l.pix[i] = v === K ? K : v | EMISIVO;
  }
  const s = fase / 520;                                                        // el latido corre del hueco a las puntas
  if (s < 1) for (const cen of CENTROS) {
    const n = cen.length >> 1, k = Math.floor(s * n);
    for (let j = Math.max(0, k - 4); j <= k; j++) rect(l, cen[j * 2] - 1, cen[j * 2 + 1] - 1, j === k ? 3 : 2, j === k ? 3 : 2, j === k ? XE : YE);
  }
  pegarCede(l, HARAPOS, cede);
  pegarCede(l, HUECO, cede);
  const bx = BR.x + cede;
  for (let g = 0; g < 2 + paso; g++) {                                          // el carbón late: las grietas se encienden
    const a = GRIETAS[g], largo = BR.r * cara(a) * (0.55 + 0.3 * late);
    for (let j = 0; j < largo; j++) {
      const x = Math.round(bx + Math.cos(a + j * 0.05) * j), y = Math.round(BR.y + Math.sin(a + j * 0.05) * j);
      l.pix[y * ANCHO + x] = j < 3 ? (late ? YE : TE) : j < largo * 0.7 ? OE : DE;
    }
  }
  rect(l, bx - 1, BR.y - 1, 3, 3, late ? YE : OE);
  hebra(l, HILOS[Math.round(tension * 4)], 0, 9999, t, 0, 0, false, 'q');
  if (o.manos) manosTiran(l, MANOS, Math.round(tension * 4));
  luzBase(l, 3);
  luzRedonda(l, 110, 210, 300);
}
