// Personajes por piezas con anclas (arte-cinematica.md §3): una pose nueva cuesta una pieza, no un dibujo.
//
// Cada pieza es una matriz de texto con un ANCLA (ax, ay): el píxel de la pieza que se engancha a su padre.
// Las piezas que sostienen a otras dicen además DÓNDE (en sus propios píxeles) se engancha la siguiente:
//
//   (x, y) del mundo = el punto del suelo entre los pies
//     └ piernas: su ancla va en (x, y).            `cadera` = dónde se engancha el torso
//         └ torso: su ancla va en la cadera.        `cuello` = dónde va la cabeza; `hombro` = dónde van los brazos
//             ├ cabeza: su ancla va en el cuello.   `ojos`   = dónde va la esquina del parche de ojos
//             │    └ ojos: su ancla va en `ojos` de la cabeza
//             ├ brazos: su ancla va en el hombro (se pintan DELANTE del torso)
//             └ brazoAtras: igual, pero se pinta DETRÁS de todo
import { pegar, sprite, type OpcionesPegar } from './bufer';
import type { Caja, Lienzo } from './tipos';

export type Punto = readonly [number, number];

export interface Pieza {
  m: string[];
  /** Ancla: píxel de esta pieza que se engancha al padre. */
  ax: number;
  ay: number;
}
export interface Piernas extends Pieza { cadera: Punto }
export interface Torso extends Pieza { cuello: Punto; hombro: Punto }
export interface Cabeza extends Pieza { ojos?: Punto }

export interface Piezas {
  piernas?: Piernas;
  torso: Torso;
  cabeza?: Cabeza;
  brazos?: Pieza;
  brazoAtras?: Pieza;
  ojos?: Pieza;
}

export interface OpcionesFigura {
  /** Mira al otro lado: toda la figura se voltea alrededor de x. */
  espejo?: boolean;
  /** Sube (−) o baja (+) torso, cabeza y brazos: respirar, el rebote al caminar, la espalda del viejo. */
  torsoDy?: number;
  /** Mueve la cabeza (y los ojos) respecto al torso. dx positivo = hacia donde mira. */
  cabezaDx?: number;
  cabezaDy?: number;
  /** Mueve solo los brazos de delante (temblor, gesto corto). */
  brazosDx?: number;
  brazosDy?: number;
  /** Se pasan tal cual a `pegar` para todas las piezas. */
  emisivo?: boolean;
  remapa?: Uint8Array;
  disuelve?: number;
  /** Si se da, la caja ocupada se escribe aquí (y es lo que se devuelve). */
  caja?: Caja;
}

const SIN: OpcionesFigura = {};
const CAJA: Caja = { x: 0, y: 0, w: 0, h: 0 };
const OP: OpcionesPegar = {};
// Caja en curso (extremos). Variables de trabajo de una sola llamada; no guardan nada entre cuadros.
let x0 = 0, y0 = 0, x1 = 0, y1 = 0;

/** Pega una pieza cuya esquina, en coordenadas de la figura sin voltear, está en (lx, ly) respecto a (x, y). */
function pieza(l: Lienzo, m: string[], x: number, y: number, lx: number, ly: number, espejo: boolean): void {
  const s = sprite(m);
  const px = espejo ? x - lx - s.w + 1 : x + lx, py = y + ly;
  pegar(l, s, px, py, OP);
  if (px < x0) x0 = px;
  if (py < y0) y0 = py;
  if (px + s.w > x1) x1 = px + s.w;
  if (py + s.h > y1) y1 = py + s.h;
}

/**
 * Dibuja un personaje armado por piezas, con los pies en (x, y) del mundo. Devuelve la caja que ocupó
 * (en coordenadas del mundo). OJO: la caja devuelta es un objeto que se reutiliza en cada llamada; si
 * la necesitas después, pásale tu propia `opciones.caja` o copia sus números.
 * Sin `piernas` (sentado, en cama, busto), el ancla del torso va directamente en (x, y).
 */
export function figura(l: Lienzo, p: Piezas, x: number, y: number, o: OpcionesFigura = SIN): Caja {
  const esp = o.espejo === true;
  OP.espejo = esp; OP.emisivo = o.emisivo; OP.remapa = o.remapa; OP.disuelve = o.disuelve;
  x = Math.floor(x); y = Math.floor(y);
  x0 = 1e9; y0 = 1e9; x1 = -1e9; y1 = -1e9;

  // Esquina de cada pieza respecto a (x, y), sin voltear.
  let cx = 0, cy = 0; // cadera
  if (p.piernas) { cx = p.piernas.cadera[0] - p.piernas.ax; cy = p.piernas.cadera[1] - p.piernas.ay; }
  const tx = cx - p.torso.ax, ty = cy - p.torso.ay + (o.torsoDy ?? 0);
  const hx = tx + p.torso.hombro[0], hy = ty + p.torso.hombro[1];

  if (p.brazoAtras) pieza(l, p.brazoAtras.m, x, y, hx - p.brazoAtras.ax, hy - p.brazoAtras.ay, esp);
  if (p.piernas) pieza(l, p.piernas.m, x, y, -p.piernas.ax, -p.piernas.ay, esp);
  pieza(l, p.torso.m, x, y, tx, ty, esp);
  if (p.cabeza) {
    const kx = tx + p.torso.cuello[0] - p.cabeza.ax + (o.cabezaDx ?? 0);
    const ky = ty + p.torso.cuello[1] - p.cabeza.ay + (o.cabezaDy ?? 0);
    pieza(l, p.cabeza.m, x, y, kx, ky, esp);
    if (p.ojos && p.cabeza.ojos) {
      pieza(l, p.ojos.m, x, y, kx + p.cabeza.ojos[0] - p.ojos.ax, ky + p.cabeza.ojos[1] - p.ojos.ay, esp);
    }
  }
  if (p.brazos) {
    pieza(l, p.brazos.m, x, y, hx - p.brazos.ax + (o.brazosDx ?? 0), hy - p.brazos.ay + (o.brazosDy ?? 0), esp);
  }

  const c = o.caja ?? CAJA;
  c.x = x0; c.y = y0; c.w = x1 - x0; c.h = y1 - y0;
  return c;
}
