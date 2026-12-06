// P6.8 · El aro y la raíz (V15 lote 04, R8 y R9). El giro de la historia, en dos vistas:
//   'muneca': sobre la nieve clara del claro, la muñeca del leñador con un ARO de hilo dorado, holgado: se ve
//             nieve entre el hilo y la piel. Dos dedos de la otra mano lo sacan por encima de los nudillos
//             sin abrirlo, cae y se queda en la nieve, vacío. Nunca hay nudo ni se abre: es un aro cerrado.
//   'raiz':   el otro extremo (`d_raiz.ts`): el hilo entra en el pecho del hambriento y echa raíces.
// El hombre nunca estuvo amarrado; el que estaba atado era el otro.
import { pegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { entre, suave } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { nieveClaro, oro, sombraNieve } from './d_b_comun';
import { BRAZO, BRAZO_Y, MUNECA, PINZA, PINZA_ABRE } from './d_lazada_piezas';
import { ANCLAS_RAIZ, dibujarRaiz, TIEMPO_RAIZ, type OpcionesRaiz } from './d_raiz';

/**
 * Momentos (ms) de la vista 'muneca': (a) el aro puesto hasta `entra`; (b) la otra mano llega, lo toma en
 * `pinza`, lo levanta y de `saca` a `fuera` lo desliza por encima de los nudillos; (c) cae hasta `suelo`;
 * (d) queda en la nieve hasta `fin`. `raiz`: lo que dura la otra vista.
 */
export const TIEMPOS_LAZADA = { entra: 350, pinza: 620, saca: 800, fuera: 1800, suelo: 2200, fin: 3000, raiz: TIEMPO_RAIZ };
const T = TIEMPOS_LAZADA;
/**
 * Puesto, levantado por los dos dedos, ya fuera de la mano y tirado en la nieve: centro y radios del aro. Puesto
 * va de y 190 a 270 y la muñeca de 202 a 243: 12 px de nieve arriba y 27 abajo. Su perímetro (~178 px) es el
 * del aro tirado (radio 28, visto en escorzo): no se estira ni se encoge, solo se tumba.
 */
const PUESTO = { cx: MUNECA.x, cy: 230, rx: 13, ry: 40 }, ALZADO = { cy: 228, ry: 44 }, FUERA_X = 30;
const TIRADO = { cx: 50, cy: 326, rx: 28, ry: 9 }, SALE = { x: -4, y: 366 };
/** Guion: sale en 6 cuadros y cae en 3. Avance (0..1) de cada cuadro de la caída: la gravedad acelera. */
const CAE = [0, 0.25, 0.65, 1];
/** Cuánto se ha tumbado en cada cuadro: alto y flaco, luego ya ancho. Nunca un círculo con rabo (no debe leerse una letra). */
const TUMBA = [0, 0.2, 0.78, 1];
export const ANCLAS = {
  muneca: { x: MUNECA.x, y: MUNECA.y }, lazada: { x: PUESTO.cx, y: PUESTO.cy }, caida: { x: TIRADO.cx, y: TIRADO.cy },
  sale: { x: 0, y: SALE.y }, ...ANCLAS_RAIZ,
};

export interface OpcionesLazada extends OpcionesRaiz {
  vista?: 'muneca' | 'raiz';
  /** El fondo: la nieve del claro de día (el único que hay; queda en la firma para el montaje). */
  fondo?: 'claro';
  /** `false`: sin el brazo ni la otra mano (el hilo solo, para comprobar que el aro está cerrado). */
  manos?: boolean;
}

/** El aro en el instante t (objeto reutilizado): centro, radios y el ángulo del que sale el hilo. */
const A = { cx: 0, cy: 0, rx: 0, ry: 0, cola: 0 };
export function aro(t: number): typeof A {
  const alza = suave(entre(t, T.pinza, T.saca)), sale = suave(Math.min(6, Math.floor(entre(t, T.saca, T.fuera) * 6)) / 6);
  const k = Math.min(3, Math.floor(entre(t, T.fuera, T.suelo) * 3)), c = CAE[k], cae = c, tumba = TUMBA[k];
  const mece = t < T.pinza ? Math.round(Math.sin(t / 170) * 1.4) : 0;
  A.cx = Math.round(PUESTO.cx + (FUERA_X - PUESTO.cx) * sale + (TIRADO.cx - FUERA_X) * cae);
  const arriba = PUESTO.cy + (ALZADO.cy - PUESTO.cy) * alza - Math.sin(sale * Math.PI) * 3 + mece;
  A.cy = Math.round(arriba + (TIRADO.cy - arriba) * cae);
  A.rx = Math.round(PUESTO.rx + (TIRADO.rx - PUESTO.rx) * tumba);
  const ry = PUESTO.ry + (ALZADO.ry - PUESTO.ry) * alza;
  A.ry = Math.round(ry + (TIRADO.ry - ry) * tumba) + (t >= T.suelo && t < T.suelo + 110 ? 1 : 0);
  A.cola = Math.PI / 2 + 0.2 * Math.PI * tumba;                    // el hilo sale de abajo; tirado, de delante a la izquierda
  return A;
}

const N = 260;
/** Medio aro: `lado` −1 = la mitad de atrás (la que el brazo tapa), 1 = la de delante, 0 = entero. */
function medioAro(l: Lienzo, t: number, lado: number, sombra: boolean): void {
  const corre = Math.floor(t / 60);
  for (let pasada = sombra ? -1 : 0; pasada < 2; pasada++) {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, c = Math.cos(a);
      if (lado !== 0 && (c > 0 ? -1 : 1) !== lado) continue;
      const x = Math.round(A.cx + A.rx * c), y = Math.round(A.cy + A.ry * Math.sin(a));
      if (pasada < 0) sombraNieve(l, x + 2, y + 4, 3, 2); else oro(l, x, y, pasada, ((i - corre) % 37 + 37) % 37 < 4);
    }
  }
}
/** El hilo que sigue: sale del aro, cuelga flojo hasta la nieve y se va por la izquierda del cuadro. */
function cola(l: Lienzo, t: number): void {
  const x0 = A.cx + A.rx * Math.cos(A.cola), y0 = A.cy + A.ry * Math.sin(A.cola), corre = Math.floor(t / 60);
  const mx = x0 * 0.55 + 4, my = Math.max(y0 + 10, 356);       // cuelga flojo y se tiende en la nieve
  for (let pasada = -1; pasada < 2; pasada++) {
    for (let i = 0; i <= N; i++) {
      const u = i / N, v = 1 - u;
      const x = Math.round(v * v * x0 + 2 * v * u * mx + u * u * SALE.x), y = Math.round(v * v * y0 + 2 * v * u * my + u * u * SALE.y);
      if (pasada < 0) { if (y > 318) sombraNieve(l, x + 2, y + 4, 3, 2); } else oro(l, x, y, pasada, ((i + corre) % 41 + 41) % 41 < 4);
    }
  }
}

function muneca(l: Lienzo, t: number, o: OpcionesLazada): void {
  nieveClaro(l);
  const manos = o.manos !== false, puesto = t < T.fuera, enSuelo = t >= T.suelo;
  aro(t);
  if (manos) sombraNieve(l, 108, 312, 78, 13);                 // la sombra del brazo, abajo: está en el aire
  if (enSuelo) sombraNieve(l, A.cx + 3, A.cy + 5, A.rx + 5, A.ry + 4);
  if (puesto) medioAro(l, t, -1, false);
  if (manos) pegar(l, BRAZO, 0, BRAZO_Y);
  cola(l, t);
  medioAro(l, t, puesto ? 1 : 0, enSuelo);
  if (manos && t >= T.entra - 250 && t < T.suelo + 300) {      // la otra mano: llega, pinza, desliza, suelta y se va
    const llega = 1 - suave(entre(t, T.entra - 250, T.pinza)), seVa = suave(entre(t, T.fuera + 40, T.suelo + 300));
    const p = t >= T.fuera ? PINZA_ABRE : PINZA;
    // V15 corta A: llega y se va por la DERECHA, casi horizontal (del lado de su cuerpo), no en diagonal desde arriba
    const ax = (t < T.fuera ? A.cx : FUERA_X) + Math.round(llega * 140 + seVa * 220);
    const ay = (t < T.fuera ? A.cy - A.ry : ALZADO.cy - ALZADO.ry) - Math.round(llega * 24 + seVa * 40);
    pegar(l, p.t, ax - p.ancla[0], ay - p.ancla[1]);
    if (t >= T.pinza && t < T.fuera) for (let pasada = 0; pasada < 2; pasada++) {     // el hilo pasa por delante del índice
      for (let i = -9; i <= 9; i++) {
        const a = -Math.PI / 2 + i * 0.035;
        oro(l, Math.round(A.cx + A.rx * Math.cos(a)), Math.round(A.cy + A.ry * Math.sin(a)), pasada);
      }
    }
    pegar(l, p.frente, ax - p.ancla[0], ay - p.ancla[1]);
  }
  luzBase(l, 3);
  luzRedonda(l, 104, 230, 240);
}

export function dibujar(l: Lienzo, t: number, o: OpcionesLazada = {}): void {
  if ((o.vista ?? 'muneca') === 'muneca') muneca(l, t, o); else dibujarRaiz(l, t, o);
}

export const FICHAS: Fichas = {
  /** t en ms (0..3000): el aro puesto, dos dedos lo sacan entero, cae y queda en la nieve. */
  lazada(l, t) { dibujar(l, t, { vista: 'muneca', fondo: 'claro' }); },
  /** Lo mismo sin manos: solo el hilo (el aro, siempre cerrado). */
  lazada_sola(l, t) { dibujar(l, t, { vista: 'muneca', manos: false }); },
  /** t en ms (0..2500): el otro extremo; el hilo flojo entra al hueco y las raíces laten con la brasa. */
  raiz(l, t) { dibujar(l, t, { vista: 'raiz' }); },
  /** t = tensión × 1000 (0..1000), con la brasa quieta: la carne cede, las raíces no. */
  raiz_tension(l, t) { dibujar(l, 0, { vista: 'raiz', tension: t / 1000 }); },
};
