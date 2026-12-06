// P5.2 y P7.4 · El ojo del leñador viejo (encargo V11b), de 124 px de ancho: ceja gris, arrugas, párpado.
// La pupila se dilata, se enciende una chispa dorada, el iris refleja lo que se le diga (por defecto, la hija:
// de niña a mujer, con la misma bufanda en el mismo sitio), el ojo se llena de agua y cae una lágrima en 5 cuadros.
import { limpiar, pegar, rect, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { azar, entre, suave } from '../nucleo/ruido';
import { ANCHO, BAYER, type Fichas, type Lienzo } from '../nucleo/tipos';
import { abajo, arriba, BUSTO_MUJER, BUSTO_NINA, CARA, CEJA, CEJA_X, CEJA_Y, EX, EY, MEDIO, NUDO_MUJER, NUDO_NINA, R_IRIS } from './d_ojo_piezas';

/** Pinta el reflejo dentro del iris: centro (cx, cy) y radio r. Lo que caiga fuera del iris se recorta solo. */
export type Reflejo = (l: Lienzo, cx: number, cy: number, r: number, t: number) => void;
export interface OpcionesOjo {
  /** Qué momento actúa si no se dan valores: 'chispa' (P5.2, 2 s) o 'reflejo' (P7.4, 5 s). */
  guion?: 'chispa' | 'reflejo';
  /** 0..1: cuánto abre el párpado (0,6 = cansado; 1 = abierto del todo). */
  abre?: number;
  /** 0..1: dilatación de la pupila. */
  pupila?: number;
  /** 0..1: la chispa dorada (0,6 = chispa de P5.2; 1 = entera, con el aro de la pupila encendido). */
  chispa?: number;
  /** −1..1: hacia dónde mira (−1 = izquierda de la pantalla). */
  mira?: number;
  /** Reflejo propio. Si no se da, se usa el de la hija según `hija`. */
  reflejo?: Reflejo;
  /** 0..1: de la niña (0) a la mujer (1), encadenado por tramado. `undefined` y sin `reflejo`: sin reflejo. */
  hija?: number;
  /** 0..1: agua en el párpado de abajo.  */
  agua?: number;
  /** 0..1: la lágrima (5 cuadros); con 1 ya corrió y queda el rastro. */
  lagrima?: number;
  /** De qué lado viene la luz: −1 izquierda (por defecto), 1 derecha (el sol de P7.4). */
  sol?: -1 | 1;
}
/** Momentos (ms) de cada guion. */
export const TIEMPOS_OJO = {
  chispa: { abre: 450, dilata: 600, dilatada: 1300, chispa: 900, fin: 2000 },
  reflejo: { nina: 0, cambia: 1500, mujer: 3000, agua: 2700, llena: 3700, lagrima: 3800, cuadro: 125, fin: 5000 },
};
/** Centro del iris mirando de frente, la pupila y dónde nace la lágrima. */
export const ANCLAS = { ojo: { x: EX, y: EY - 3 }, lagrima: { x: EX - 20, y: Math.round(abajo(EX - 20)) }, ancho: MEDIO * 2 };

const K = idx('k'), P = idx('p'), C = idx('c'), M = idx('m'), U = idx('u'), RR = idx('r'), J = idx('j'), A = idx('a'), N = idx('N');
const CC = idx('C'), X = idx('x'), EX_ = emi('x'), EY_ = emi('y'), ET = emi('t'), EL = emi('L'), EQ = emi('Q');
const FUNDE: OpcionesPegar = { emisivo: true }, ENTERO: OpcionesPegar = { emisivo: true };
const GOTA = [1, 3, 3, 5, 7, 7, 9, 9, 9, 7, 5];

function iris(l: Lienzo, ix: number, iy: number, rp: number, aro: boolean): void {
  for (let y = iy - R_IRIS; y <= iy + R_IRIS; y++) for (let x = ix - R_IRIS; x <= ix + R_IRIS; x++) {
    const d = Math.hypot(x - ix, y - iy);
    if (d > R_IRIS) continue;
    const fibra = azar(7, Math.floor((Math.atan2(y - iy, x - ix) + 4) * 14)), b = BAYER[(y & 3) * 4 + (x & 3)];
    let v = d > R_IRIS - 2 ? K : d > R_IRIS * 0.8 ? (fibra > 0.5 ? P : C) : fibra > 0.62 ? U : fibra < 0.25 ? C : M;
    if (d < rp + 5 && d >= rp && b < 9) v = RR;                 // el collar claro junto a la pupila
    if (d < rp) v = K;
    if (aro && d >= rp - 1 && d < rp + 1.5) v = b < 8 ? EY_ : ET;   // la chispa entera: el borde de la pupila, encendido
    l.pix[y * ANCHO + x] = v;
  }
}

function hija(l: Lienzo, cx: number, cy: number, p: number): void {
  const x = cx, y = cy + 6;                                    // el nudo de la bufanda: el mismo punto del iris en las dos
  if (p < 1) pegar(l, BUSTO_NINA, x - NUDO_NINA.x, y - NUDO_NINA.y, ENTERO);
  if (p > 0) { FUNDE.disuelve = Math.round(16 * (1 - suave(p))); pegar(l, BUSTO_MUJER, x - NUDO_MUJER.x, y - NUDO_MUJER.y, FUNDE); }
}

export function dibujar(l: Lienzo, t: number, o: OpcionesOjo = {}): void {
  const g = o.guion ?? 'chispa', TC = TIEMPOS_OJO.chispa, TR = TIEMPOS_OJO.reflejo, ch = g === 'chispa';
  const abre = o.abre ?? (ch ? 0.62 + 0.38 * suave(entre(t, TC.abre, TC.abre + 250)) : 1 - 0.1 * suave(entre(t, TR.agua, TR.llena)));
  const pupila = o.pupila ?? (ch ? suave(entre(t, TC.dilata, TC.dilatada)) : 0.8);
  const chispa = o.chispa ?? (ch ? 0.6 * entre(t, TC.chispa, TC.chispa + 350) : 1);
  const refl = o.hija ?? (ch || o.reflejo ? undefined : entre(t, TR.cambia, TR.mujer));
  const agua = o.agua ?? (ch ? 0 : entre(t, TR.agua, TR.llena));
  const lag = o.lagrima ?? (ch ? 0 : t < TR.lagrima ? 0 : Math.min(1, (Math.floor((t - TR.lagrima) / TR.cuadro) + 0.5) / 5));
  const ix = EX + Math.round((o.mira ?? 0) * 14), iy = EY - 3, rp = Math.round(8 + 6 * pupila);

  limpiar(l, 'r');
  pegar(l, CARA, 0, 0);
  iris(l, ix, iy, rp, chispa >= 1);
  if (o.reflejo) o.reflejo(l, ix, iy, R_IRIS, t); else if (refl !== undefined) hija(l, ix, iy, refl);
  if (chispa > 0) {                                           // la chispa: una estrella de oro en la pupila
    const s = Math.round(2 + chispa * 5), sx = refl !== undefined || o.reflejo ? ix + rp - 2 : ix + 2, sy = refl !== undefined || o.reflejo ? iy + rp - 3 : iy + 1;
    const late = Math.floor(t / 160) % 2;
    rect(l, sx - s - late, sy, 2 * (s + late) + 2, 2, ET); rect(l, sx, sy - s - late, 2, 2 * (s + late) + 2, ET);
    rect(l, sx - s + 2, sy, 2 * s - 2, 2, EY_); rect(l, sx, sy - s + 2, 2, 2 * s - 2, EY_);
    rect(l, sx - 1, sy - 1, 4, 4, EY_); rect(l, sx, sy, 2, 2, EX_);
  }
  if (refl === undefined && !o.reflejo) { rect(l, ix - 11, iy - 13, 5, 4, X); rect(l, ix - 5, iy - 14, 2, 2, X); }   // el brillo del ojo
  else rect(l, ix - 17, iy - 9, 2, 3, X);
  if (o.reflejo) for (let i = 0; i < l.pix.length; i++) {   // un reflejo ajeno pudo salirse de la ventana del ojo
    const x = i % ANCHO, y = (i - x) / ANCHO;
    if (Math.abs(x - EX) > MEDIO + 16 || y < EY - 44 || y > EY + 34) l.pix[i] = CARA.pix[i];
  }
  // Recorte: fuera de la abertura vuelve la cara; dentro y fuera del iris, el blanco del ojo.
  for (let x = EX - MEDIO - 16; x <= EX + MEDIO + 16; x++) {
    const xc = Math.max(EX - MEDIO, Math.min(EX + MEDIO, x)), dentro = x >= EX - MEDIO && x <= EX + MEDIO;
    const yl = Math.round(abajo(xc)), yu = Math.round(yl - (yl - arriba(xc)) * abre), u = Math.abs(x - EX) / MEDIO;
    const pliegue = Math.round(arriba(xc)) - 8;
    for (let y = EY - 44; y <= EY + 34; y++) {
      const i = y * ANCHO + x, b = BAYER[(y & 3) * 4 + (x & 3)];
      if (!dentro || y < yu || y > yl) {
        l.pix[i] = dentro && y >= pliegue && y < yu ? (y > yu - 4 && b < 8 ? RR : yu - y > 10 && b < 5 ? X : CC) : CARA.pix[i];   // el párpado: piel clara que baja
        continue;
      }
      const sombra = y - yu < 3 || (y - yu < 6 && b < 8);
      if (Math.hypot(x - ix, y - iy) <= R_IRIS) { if (y - yu < 3) l.pix[i] = K; continue; }
      l.pix[i] = u > 0.8 && b < (u - 0.8) * 80 ? N : sombra ? A : yl - y < 2 ? CC : J;
    }
    if (!dentro) continue;
    rect(l, x, yu - 1, 1, u > 0.9 ? 2 : 3, K);                  // la línea de las pestañas
    if ((x & 3) === 0 && u < 0.92) rect(l, x - 1, yu - 3, 1, 2, K);
    l.pix[(yl + 1) * ANCHO + x] = U; if (u < 0.85) l.pix[yl * ANCHO + x] = N;
    if (agua > 0) {                                           // el agua que se junta en el párpado de abajo
      const h = Math.round(agua * 7 * Math.sqrt(Math.max(0, 1 - u * u))), brilla = (x + Math.floor(t / 90)) % 17;
      for (let j = 0; j <= h; j++) if (BAYER[((yl - j) & 3) * 4 + (x & 3)] < 11) l.pix[(yl - j) * ANCHO + x] = j === h ? (brilla < 3 ? EX_ : EL) : j === 0 ? EQ : EL;
    }
  }
  if (lag > 0) {                                              // la lágrima: se hincha, cuelga, se suelta y corre por la mejilla
    const f = Math.min(5, Math.floor(lag * 5)), baja = [1, 4, 20, 50, 88, 118][f], a = ANCLAS.lagrima;
    for (let dy = 0; dy < baja; dy++) {
      const x = a.x - Math.round((dy * dy) / 1100), y = a.y + dy;
      if (BAYER[(y & 3) * 4 + (x & 3)] < 16 - (baja - dy) / 9) { l.pix[y * ANCHO + x] = EL; l.pix[y * ANCHO + x + 1] = EQ; }
    }
    const gx = a.x - Math.round((baja * baja) / 1100), n = f === 0 ? 5 : 11;
    for (let j = 0; j < n; j++) {
      const w = GOTA[f === 0 ? j * 2 : j];
      rect(l, gx + 1 - (w >> 1), a.y + baja - 2 + j, w, 1, EL);
      if (w > 2) { rect(l, gx + 1 + (w >> 1) - 1, a.y + baja - 2 + j, 1, 1, EQ); if (j > 3 && j < 8) rect(l, gx - (w >> 1) + 2, a.y + baja - 2 + j, 2, 1, EX_); }
    }
  }
  pegar(l, CEJA, CEJA_X, CEJA_Y - Math.round(4 * entre(abre, 0.62, 1)));
  luzBase(l, 2);
  luzRedonda(l, (o.sol ?? -1) > 0 ? 190 : 40, 200, 300);
}

export const FICHAS: Fichas = {
  /** P5.2 · t en ms (0..2000): el ojo cansado se abre, la pupila se dilata y prende la chispa. */
  ojo_chispa(l, t) { dibujar(l, t, { guion: 'chispa' }); },
  /** P7.4 · t en ms (0..5000): la niña en el iris, que cambia a la mujer; se llena de agua; cae la lágrima. */
  ojo_reflejo(l, t) { dibujar(l, t, { guion: 'reflejo', sol: 1 }); },
};
