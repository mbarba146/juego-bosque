// Lo que comparten los detalles del segundo lote (encargo V11b): la mano de Lucía adulta, la manga de su
// abrigo, la hebra dorada gruesa de los planos detalle y el recorte emisivo de una zona del lienzo.
import { enCurva, PT } from '../efectos/hilo';
import { rect, tramado } from '../nucleo/bufer';
import { azar } from '../nucleo/ruido';
import { emi, idx } from '../nucleo/paleta_cine';
import { ANCHO, BAYER, EMISIVO, type Color, type Lienzo } from '../nucleo/tipos';
import type { PoseMano, TipoMano } from './d_mano';
import type { Tonos } from './d_trazo';

/** La mano de Lucía adulta: más fina y clara que la del padre, uñas cortas, sin cicatriz. */
export const MANO_LUCIA: TipoMano = {
  piel: { luz: 'w', base: 's', sombra: 'r', linea: 'k', brillo: 'x' },
  ancho: 36, palma: 36, dedo: 1.16, grosor: 0.112,
  unas: { luz: 'x', base: 'w', sombra: 's', linea: 'r' }, nudillos: true, arrugas: false, cicatriz: null,
};
/** Su abrigo gris lila (`z`/`G`, como en V05) y el puño de lana clara. */
export const ABRIGO: Tonos = { luz: 'z', base: 'z', sombra: 'G', linea: 'k', filo: 'i' };
export const PUNO_LANA: Tonos = { luz: 'a', base: 'i', sombra: 'G', linea: 'k' };

/** Puño flojo visto por el dorso (dedos recogidos). */
export const RECOGIDA: PoseMano = {
  dedos: [[0.05, 0.6, 1.3], [0.08, 0.62, 1.35], [0.14, 0.7, 1.4], [0.24, 0.8, 1.5]],
  escorzo: [0.7, 0.7, 0.68, 0.66], pulgar: [-0.7, -0.2],
};

/** Curva ([x, y, …], Catmull-Rom) → puntos enteros sin repetir, a ~1 px: [x0, y0, x1, y1, …]. Fuera de `dibujar`. */
export function muestrea(curva: readonly number[], paso = 1): number[] {
  let largo = 0;
  for (let i = 2; i < curva.length; i += 2) largo += Math.hypot(curva[i] - curva[i - 2], curva[i + 1] - curva[i - 1]);
  const n = Math.max(2, Math.ceil((largo * 1.4) / paso)), sal: number[] = [];
  for (let i = 0; i <= n; i++) {
    enCurva(curva, i / n);
    const x = Math.round(PT.x), y = Math.round(PT.y), k = sal.length;
    if (k === 0 || Math.abs(x - sal[k - 2]) + Math.abs(y - sal[k - 1]) >= paso) sal.push(x, y);
  }
  return sal;
}

const T = emi('t'), Y = emi('y'), X = emi('x'), O = emi('o'), NIEVE = idx('j');
/**
 * La hebra del plano detalle: 2 px de oro emisivo con su canto `t` y un destello que la recorre.
 * `pts` = [x, y, …] ya muestreados; pinta de `desde` a `hasta` (en puntos). `gris`: apagada, sin emisión.
 * `sombra`: clave que pone 2 px debajo, solo donde hay nieve (`j`), para despegarla; '' = sin sombra.
 */
export function hebra(
  l: Lienzo, pts: readonly number[], desde: number, hasta: number, t: number, dx = 0, dy = 0, gris = false, sombra = '',
): void {
  const corre = Math.floor(t / 60), fin = Math.min(pts.length >> 1, hasta);
  for (let i = Math.max(0, desde); i < fin; i++) {
    const x = pts[i * 2] + dx, y = pts[i * 2 + 1] + dy;
    if (sombra && y > 0 && y < l.alto - 4 && x >= 0 && x < ANCHO && l.pix[(y + 3) * ANCHO + x] === NIEVE) rect(l, x, y + 2, 3, 2, sombra);
    if (gris) { rect(l, x, y, 2, 2, 'i'); rect(l, x + 1, y + 1, 1, 1, 'G'); continue; }
    rect(l, x - 1, y, 4, 2, O); rect(l, x, y - 1, 2, 4, T);
    rect(l, x, y, 2, 2, ((i - corre) % 23 + 23) % 23 < 3 ? X : Y);
  }
}

/** Marca como emisivo todo lo pintado en una caja que no sea de las claves `menos` (el fondo). */
export function enciende(l: Lienzo, x0: number, y0: number, w: number, h: number, menos: readonly number[]): void {
  for (let y = Math.max(0, y0); y < Math.min(l.alto, y0 + h); y++) {
    for (let x = Math.max(0, x0); x < Math.min(ANCHO, x0 + w); x++) {
      const v = l.pix[y * ANCHO + x];
      if (v !== 0 && v < EMISIVO && !menos.includes(v)) l.pix[y * ANCHO + x] = v | EMISIVO;
    }
  }
}

/** Disco tramado de una clave (halos y charcos de luz): denso en el centro, se deshace hacia el borde. */
export function halo(l: Lienzo, cx: number, cy: number, r: number, c: Color, fuerza = 1): void {
  const v = typeof c === 'number' ? c : emi(c), B = BAYER;
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(l.alto - 1, cy + r); y++) {
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(ANCHO - 1, cx + r); x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1 && B[(y & 3) * 4 + (x & 3)] < (1 - d) * (1 - d) * 16 * fuerza) l.pix[y * ANCHO + x] = v;
    }
  }
}

/** La nieve del claro de día, vista de cerca (V15 lote 04): `j` lisa, lejos algo azulada y con ventisqueros `q`. */
export function nieveClaro(l: Lienzo, semilla = 41): void {
  rect(l, 0, 0, ANCHO, l.alto, 'j');
  tramado(l, 0, 0, ANCHO, 44, 'j', 'q', 7); tramado(l, 0, 44, ANCHO, 36, 'j', 'q', 3);
  for (let i = 0; i < 11; i++) {
    const x = Math.floor(azar(semilla, i) * 190) - 20, y = 96 + i * 33 + Math.floor(azar(semilla + 1, i) * 14);
    const w = 34 + Math.floor(azar(semilla + 2, i) * 60);
    tramado(l, x, y, w, 3, 'j', 'q', 5); tramado(l, x + 8, y + 3, w - 14, 2, 'j', 'q', 3);
  }
}

/** Sombra azulada y blanda sobre la nieve: un óvalo tramado `q` (más denso al centro). Solo pinta sobre nieve. */
export function sombraNieve(l: Lienzo, cx: number, cy: number, rx: number, ry: number): void {
  const Q = idx('q');
  for (let y = Math.max(0, cy - ry); y <= Math.min(l.alto - 1, cy + ry); y++) {
    for (let x = Math.max(0, cx - rx); x <= Math.min(ANCHO - 1, cx + rx); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      if (d < 1 && l.pix[y * ANCHO + x] === NIEVE && BAYER[(y & 3) * 4 + (x & 3)] < (1 - d * d) * 14) l.pix[y * ANCHO + x] = Q;
    }
  }
}

/** Un punto de hebra gruesa, en dos pasadas para que el canto no muerda el corazón: 0 = canto `o`/`t`, 1 = oro. */
export function oro(l: Lienzo, x: number, y: number, pasada: number, brilla = false): void {
  if (pasada === 0) { rect(l, x - 1, y, 4, 2, O); rect(l, x, y - 1, 2, 4, T); } else rect(l, x, y, 2, 2, brilla ? X : Y);
}
