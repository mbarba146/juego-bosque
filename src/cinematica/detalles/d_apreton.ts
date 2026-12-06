// P3.8 · El apretón y el hilo (encargo V11a; V15 lote 13). La mano curtida aprieta el guante negro, que la
// envuelve. El hilo dorado es un solo trazo: nace del apretón y crece hacia los dos lados; en la muñeca del hombre
// da una vuelta floja (sin nudo) y por el otro lado se mete en la manga negra. Tres luces viajan por él, del hombre
// a la figura; al pasar la tercera se apaga el brillo de la manga del hombre y el puño blanco se enciende. Sin destello.
import { limpiar, pegar, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { entre } from '../nucleo/ruido';
import { ANCHO, BAYER, type Fichas, type Lienzo } from '../nucleo/tipos';
import { cajaManga, cajaPuno, EJE, lenadorApreton, negroAtras, negroFrente } from './d_apreton_piezas';

const OY = 224 - EJE;                                         // la tela se pega en (0, OY): su eje cae en y = 224
const F = [0, 1, 2];
const L = F.map(lenadorApreton), NA = F.map(negroAtras), NF = F.map(negroFrente);

/** Un punto del hilo: x, y y si pasa por detrás de las manos (no se pinta). */
export type PuntoHilo = readonly [number, number, boolean];
const hilo: PuntoHilo[] = [];
const tramo = (n: number, f: (u: number) => [number, number], detras = false): void => {
  for (let i = 0; i < n; i++) { const p = f(i / n); hilo.push([Math.round(p[0]), Math.round(p[1]), detras]); }
};
tramo(22, u => [30 + u * 20, 206 - u * 14]);                                      // sale de la manga roja, por arriba
tramo(76, u => [50 - Math.sin(u * 3.1416) * 9, 192 + u * 72]);                    // la vuelta a la muñeca: floja, cuelga
tramo(30, u => [50 + Math.sin(u * 3.1416) * 5, 264 - u * 72], true);              // y vuelve por detrás
tramo(66, u => [50 + u * 64, 192 + u * 10 + Math.sin(u * 3.1416) * 12]);          // cruza el dorso, sin tensar
const NACE = hilo.length;                                                         // el apretón: de aquí nace
tramo(72, u => [114 + u * 68, 202 - u * 4 + Math.sin(u * 3.1416) * 8]);           // por el guante hasta el puño blanco
tramo(12, u => [182 + u * 22, 198 + u * 2], true);                                // y se mete por la manga negra

/** El hilo completo, en orden, de la manga roja a la negra (coordenadas de pantalla, cuadro 2). Se dibuja desde el apretón. */
export const HILO_APRETON: readonly PuntoHilo[] = hilo;
/** La lazada (centro del ojal), la muñeca que cruza, y por dónde sale y entra el hilo. */
export const ANCLAS = {
  lazada: { x: 46, y: 262 }, muneca: { x: 46, y: 226 }, sale: { x: 30, y: 206 }, entra: { x: 182, y: 198 },
  manos: { x: 114, y: 202 }, puno: { x: 184, y: 204 },
};
/** Momentos (ms) del plano de 6 s. */
export const TIEMPOS_APRETON = { toma: 250, aprieta: 500, hilo: 800, hiloFin: 2300, luces: 2600, cadaLuz: 800, cambio: 5000 };
const T = TIEMPOS_APRETON;

export interface OpcionesApreton {
  /** 0 se acercan, 1 se toman, 2 aprietan. */
  cuadro?: number;
  /** 0..1: cuánto hilo hay dibujado. */
  hilo?: number;
  /** Posición 0..1 de cada luz sobre el hilo (fuera de 0..1 no se pinta). */
  luces?: readonly number[];
  /** El brillo de la manga del leñador y el puño encendido por dentro. */
  brilloManga?: boolean;
  puno?: boolean;
}
const LUCES = [0, 0, 0];
const ROJOS = [idx('o'), idx('e'), idx('d')], BLANCOS = [idx('x'), idx('a'), idx('x')];
/** Enciende una prenda: sus píxeles pasan a oro emisivo y un halo tramado la rodea. Solo toca las claves dadas. */
function enciende(l: Lienzo, c: { x: number; y: number; w: number; h: number }, claves: number[], dy: number): void {
  const x0 = Math.max(0, c.x), y0 = c.y + OY + dy;
  tramado(l, x0 - 3, y0 + 6, c.w + 6, c.h - 12, '.', emi('y'), 3);
  tramado(l, x0 - 6, y0 + 14, c.w + 12, c.h - 28, '.', emi('t'), 2);
  for (let y = y0; y < y0 + c.h; y++) {
    for (let x = x0; x < Math.min(ANCHO, c.x + c.w); x++) {
      const v = l.pix[y * ANCHO + x];
      if (v === claves[0] || v === claves[1] || v === claves[2]) l.pix[y * ANCHO + x] = BAYER[(y & 3) * 4 + (x & 3)] < 5 ? emi('y') : emi('x');
    }
  }
}

export function dibujar(l: Lienzo, t: number, o: OpcionesApreton = {}): void {
  const f = o.cuadro ?? (t < T.toma ? 0 : t < T.aprieta ? 1 : 2);
  const bote = o.cuadro === undefined && t >= T.aprieta && t < T.aprieta + 125 ? 1 : 0;
  limpiar(l, 'p');
  tramado(l, 0, 0, 207, 130, 'k', 'p', 7);
  for (let i = 0; i < 3; i++) tramado(l, 0, 106 + i * 12, 207, 238 - i * 24, 'p', 'c', 2 + i * 2);   // la pared, a franjas tramadas
  tramado(l, 0, 320, 207, 128, 'k', 'p', 7);
  const brillo = o.brilloManga ?? (t >= T.hilo && t < T.cambio), encendido = o.puno ?? t >= T.cambio;
  pegar(l, NA[f], 0, OY + bote);
  pegar(l, L[f], 0, OY + bote);
  pegar(l, NF[f], 0, OY + bote);
  if (brillo) enciende(l, cajaManga(f), ROJOS, bote);          // el puño de la manga del hombre brilla
  if (encendido) enciende(l, cajaPuno(f), BLANCOS, bote);     // el puño blanco, encendido por dentro
  if (f === 2) {
    const hasta = (o.hilo ?? entre(t, T.hilo, T.hiloFin)) * Math.max(NACE, hilo.length - NACE);
    for (let i = 0; i < hilo.length; i++) {
      const p = hilo[i];
      if (p[2] || Math.abs(i - NACE) >= hasta) continue;
      rect(l, p[0], p[1] + bote, 2, 2, emi(i % 7 === 0 ? 'x' : 'y'));
      rect(l, p[0] + 1, p[1] + 1 + bote, 1, 1, emi('t'));
    }
    let luces = o.luces;
    if (!luces) { for (let i = 0; i < 3; i++) LUCES[i] = t < T.luces + i * T.cadaLuz ? -1 : (t - T.luces - i * T.cadaLuz) / T.cadaLuz; luces = LUCES; }
    for (const u of luces) {
      if (u < 0 || u >= 1) continue;
      const p = hilo[Math.floor(u * hilo.length)];
      if (p[2]) continue;
      rect(l, p[0] - 3, p[1] - 1, 8, 4, emi('y')); rect(l, p[0] - 1, p[1] - 3, 4, 8, emi('y'));
      rect(l, p[0] - 1, p[1] - 1, 4, 4, emi('x'));
    }
  }
  const aviva = o.cuadro === undefined && t >= T.aprieta && t < T.aprieta + 400;   // la lumbre se aviva un momento
  luzBase(l, aviva ? 3 : 2);
  luzRedonda(l, 104, 224, 300 + parpadeo(t) * 2, 3);            // borde ancho y tramado: dos discos grandes
  luzRedonda(l, 104, 224, 250 + parpadeo(t) * 2);
}

export const FICHAS: Fichas = {
  /** t en ms (0..6000): se toman, el hilo se dibuja, pasan tres luces, cambia el brillo de dueño. */
  apreton(l, t) { dibujar(l, t); },
};
