// Poses del oso que no existen en OSO (osos-v3 §11). Se arman con el pintor: mismo contorno y volumen que OSO.
// `caminar` sale de OSO tal cual (matrices_v2). El aspecto (claro, oscuro, cano) es solo recolor más mella y cicatriz.
import { OSO } from '../matrices_v2';
import { pintar, type Caja, type OpcionesPintura, type Pieza } from './pintor_oso';

export type PoseOso =
  | 'caminar' | 'olfatear' | 'acecho' | 'rugir' | 'aviso_zarpazo' | 'zarpazo' | 'aviso_embestida' | 'carrera'
  | 'derrape' | 'resoplar' | 'aturdido' | 'aviso_aplastar' | 'aplastar' | 'cojear' | 'muerto' | 'aviso_salto' | 'salto';

/** Tamaño de cada pose, de osos-v3 §11 (y las dos del salto de R8e). */
export const TAMANO_POSE: Record<PoseOso, { w: number; h: number; frames: number }> = {
  caminar: { w: 30, h: 26, frames: 2 }, olfatear: { w: 30, h: 26, frames: 1 }, acecho: { w: 30, h: 24, frames: 2 },
  rugir: { w: 28, h: 36, frames: 2 }, aviso_zarpazo: { w: 30, h: 30, frames: 1 }, zarpazo: { w: 34, h: 28, frames: 1 },
  aviso_embestida: { w: 30, h: 22, frames: 2 }, carrera: { w: 34, h: 22, frames: 2 }, derrape: { w: 32, h: 24, frames: 1 },
  resoplar: { w: 30, h: 26, frames: 2 }, aturdido: { w: 28, h: 28, frames: 2 }, aviso_aplastar: { w: 28, h: 38, frames: 1 },
  aplastar: { w: 34, h: 22, frames: 1 }, cojear: { w: 30, h: 26, frames: 2 }, muerto: { w: 32, h: 16, frames: 1 },
  aviso_salto: { w: 30, h: 18, frames: 1 }, salto: { w: 34, h: 22, frames: 1 },
};

/** Cuatro patas de pie: x de las cuatro, y de las zarpas, alto. */
function cuatroPatas(xs: [number, number, number, number], yTop: number, alto: number, dy: [number, number, number, number] = [0, 0, 0, 0]): { patas: Caja[]; patasLejanas: Caja[] } {
  return {
    patasLejanas: [[xs[0], yTop + dy[0], 4, alto - dy[0]], [xs[2], yTop + dy[2], 4, alto - dy[2]]],
    patas: [[xs[1], yTop + dy[1], 4, alto - dy[1]], [xs[3], yTop + dy[3], 4, alto - dy[3]]],
  };
}

function olfatear(): Pieza {
  return {
    w: 30, h: 26, cuerpo: { cx: 13, cy: 12, rx: 12, ry: 7 }, cabeza: { cx: 25, cy: 15, rx: 5, ry: 4.5 },
    ...cuatroPatas([5, 9, 17, 22], 17, 8), oreja: [22, 10], ojo: [26, 13], hocico: [27, 16, 3, 3],
  };
}

function acecho(f: number): Pieza {
  return {
    w: 30, h: 24, cuerpo: { cx: 13, cy: 9, rx: 12, ry: 7 }, cabeza: { cx: 25, cy: 14, rx: 5, ry: 4.5 }, lomo: 0.45,
    ...cuatroPatas([5, 9, 17, 22], 14, 9, f ? [0, 2, 2, 0] : [2, 0, 0, 2]), oreja: [22, 9], ojo: [26, 12], hocico: [27, 15, 3, 3],
  };
}

function rugir(f: number): Pieza {
  return {
    w: 28, h: 36, cuerpo: { cx: 12, cy: 24, rx: 8, ry: 11 }, cabeza: { cx: 17, cy: 8, rx: 6, ry: 6 },
    patas: [[8, 31, 5, 5], [15, 31, 5, 5]],
    brazos: [{ x0: 14, y0: 17, x1: 24, y1: 15 + f, grosor: 3, garras: true }, { x0: 8, y0: 17, x1: 4, y1: 12, grosor: 3 }],
    oreja: [13, 1], ojo: [20, 6], hocico: [21, 9, 3, 3], boca: [19, 11, 5, 3 + f * 2],
  };
}

function avisoZarpazo(): Pieza {
  return {
    w: 30, h: 30, cuerpo: { cx: 11, cy: 19, rx: 9, ry: 9 }, cabeza: { cx: 21, cy: 10, rx: 5.5, ry: 5 },
    patas: [[7, 25, 5, 5], [14, 25, 5, 5]],
    brazos: [{ x0: 10, y0: 15, x1: 3, y1: 6, grosor: 3, garras: false }, { x0: 16, y0: 18, x1: 24, y1: 22, grosor: 3 }],
    oreja: [18, 4], ojo: [23, 8], hocico: [24, 11, 3, 3],
  };
}

function zarpazo(): Pieza {
  return {
    w: 34, h: 28, cuerpo: { cx: 12, cy: 17, rx: 10, ry: 8 }, cabeza: { cx: 24, cy: 12, rx: 5.5, ry: 5 },
    patas: [[6, 22, 5, 6], [13, 22, 5, 6]],
    brazos: [{ x0: 20, y0: 15, x1: 31, y1: 21, grosor: 4, garras: true }, { x0: 8, y0: 12, x1: 3, y1: 9, grosor: 3 }],
    oreja: [21, 5], ojo: [26, 10], hocico: [27, 13, 3, 3], boca: [27, 16, 3, 1],
  };
}

function avisoEmbestida(f: number): Pieza {
  const p: Pieza = {
    w: 30, h: 22, cuerpo: { cx: 13, cy: 12, rx: 12, ry: 6 }, cabeza: { cx: 25, cy: 14, rx: 5, ry: 4.5 }, lomo: 0.5,
    ...cuatroPatas([5, 9, 17, 21], 15, 7), oreja: [22, 9], ojo: [26, 12], hocico: [27, 15, 3, 3],
  };
  // Escarba: la pata delantera sube y baja sobre la nieve.
  p.brazos = [{ x0: 22, y0: 15, x1: f ? 28 : 26, y1: f ? 20 : 15, grosor: 3 }];
  return p;
}

function carrera(f: number): Pieza {
  const abre = f === 0;
  return {
    w: 34, h: 22, cuerpo: { cx: 16, cy: 9, rx: 14, ry: 5.5 }, cabeza: { cx: 29, cy: 10, rx: 4.5, ry: 4 }, lomo: 0.5,
    patasLejanas: abre ? [[3, 12, 3, 8], [20, 12, 3, 8]] : [[8, 13, 4, 7], [22, 13, 4, 7]],
    patas: abre ? [[7, 13, 3, 7], [26, 12, 3, 8]] : [[2, 12, 3, 8], [27, 13, 3, 7]],
    oreja: [25, 4], ojo: [30, 8], hocico: [31, 11, 3, 3], cola: [0, 6],
  };
}

function derrape(): Pieza {
  return {
    w: 32, h: 24, cuerpo: { cx: 14, cy: 13, rx: 12, ry: 6.5 }, cabeza: { cx: 26, cy: 14, rx: 5, ry: 4.5 }, lomo: 0.5,
    patasLejanas: [[16, 15, 4, 8], [23, 15, 4, 8]], patas: [[19, 16, 4, 7], [25, 17, 4, 6]],
    oreja: [23, 8], ojo: [27, 12], hocico: [28, 15, 3, 3],
  };
}

function resoplar(f: number): Pieza {
  return {
    w: 30, h: 26, cuerpo: { cx: 13, cy: 12 + f, rx: 12, ry: 7 }, cabeza: { cx: 25, cy: 16, rx: 5, ry: 4.5 }, lomo: 0.3,
    ...cuatroPatas([5, 9, 17, 22], 17, 8), oreja: [22, 11], ojo: [26, 14], hocico: [27, 17, 3, 3],
  };
}

function aturdido(f: number): Pieza {
  const dx = f ? 2 : -1;
  return {
    w: 28, h: 28, cuerpo: { cx: 12, cy: 19, rx: 8.5, ry: 8 }, cabeza: { cx: 14 + dx, cy: 9, rx: 6, ry: 6 },
    patas: [[17, 23, 7, 4], [4, 24, 5, 3]], oreja: [10 + dx, 2], ojo: [16 + dx, 8], ojoX: true,
    hocico: [18 + dx, 11, 3, 3], cola: [2, 23],
  };
}

function avisoAplastar(): Pieza {
  return {
    w: 28, h: 38, cuerpo: { cx: 13, cy: 26, rx: 8, ry: 10 }, cabeza: { cx: 14, cy: 12, rx: 5.5, ry: 5.5 },
    patas: [[8, 33, 5, 5], [15, 33, 5, 5]],
    brazos: [{ x0: 8, y0: 19, x1: 5, y1: 3, grosor: 3, garras: true }, { x0: 18, y0: 19, x1: 22, y1: 3, grosor: 3, garras: true }],
    oreja: [11, 5], ojo: [17, 10], hocico: [18, 13, 3, 3], boca: [18, 16, 3, 2],
  };
}

function aplastar(): Pieza {
  return {
    w: 34, h: 22, cuerpo: { cx: 13, cy: 13, rx: 12, ry: 6.5 }, cabeza: { cx: 25, cy: 14, rx: 5, ry: 4.5 }, lomo: 0.4,
    patas: [[4, 15, 5, 7]],
    brazos: [{ x0: 20, y0: 15, x1: 31, y1: 18, grosor: 4, garras: true }, { x0: 17, y0: 17, x1: 28, y1: 20, grosor: 3 }],
    oreja: [22, 8], ojo: [27, 12], hocico: [28, 15, 3, 3],
  };
}

/** Recogido antes del salto: más bajo que el acecho, ancas plegadas y la cabeza gacha mirando al punto de caída. */
function avisoSalto(): Pieza {
  return {
    w: 30, h: 18, cuerpo: { cx: 13, cy: 9, rx: 12, ry: 6 }, cabeza: { cx: 25, cy: 12, rx: 5, ry: 4.5 }, lomo: 0.6,
    patasLejanas: [[3, 12, 6, 6], [19, 13, 4, 5]], patas: [[7, 13, 6, 5], [22, 13, 4, 5]],
    oreja: [22, 7], ojo: [26, 10], hocico: [27, 13, 3, 3], cola: [0, 8],
  };
}

/** En el aire: estirado, las manos por delante con las garras abiertas y las patas de atrás tendidas. */
function salto(): Pieza {
  return {
    w: 34, h: 22, cuerpo: { cx: 16, cy: 9, rx: 13, ry: 5.5 }, cabeza: { cx: 28, cy: 8, rx: 4.5, ry: 4 }, lomo: 0.5,
    brazos: [{ x0: 23, y0: 12, x1: 30, y1: 18, grosor: 3, garras: true }, { x0: 8, y0: 11, x1: 2, y1: 18, grosor: 3 }],
    patasLejanas: [[19, 13, 3, 6]], patas: [[11, 13, 3, 6]],
    oreja: [24, 2], ojo: [29, 6], hocico: [30, 9, 3, 3], boca: [30, 12, 3, 2], cola: [1, 5],
  };
}

function cojear(f: number): Pieza {
  return {
    w: 30, h: 26, cuerpo: { cx: 13, cy: 13, rx: 12, ry: 7 }, cabeza: { cx: 25, cy: 16, rx: 5, ry: 4.5 }, lomo: 0.3,
    ...cuatroPatas([5, 9, 17, 22], 18, 7, f ? [0, 0, 0, 4] : [4, 0, 0, 0]), oreja: [22, 11], ojo: [26, 14], hocico: [27, 17, 3, 3],
  };
}

function muerto(): Pieza {
  return {
    w: 32, h: 16, cuerpo: { cx: 14, cy: 9, rx: 13, ry: 6 }, cabeza: { cx: 27, cy: 10, rx: 4.5, ry: 4 }, lomo: 0.3,
    patas: [[8, 12, 4, 3], [16, 12, 4, 3]], oreja: [24, 4], ojo: [28, 8], ojoX: true, hocico: [29, 11, 3, 3],
  };
}

/** Las 17 poses con sus frames. `o` fija la mella y la cicatriz de cada aspecto. */
export function posesOso(o: OpcionesPintura = {}): Record<PoseOso, string[][]> {
  const dos = (f: (i: number) => Pieza): string[][] => [pintar(f(0), o), pintar(f(1), o)];
  const uno = (p: Pieza): string[][] => [pintar(p, o)];
  return {
    caminar: OSO.map(f => [...f]),
    olfatear: uno(olfatear()), acecho: dos(acecho), rugir: dos(rugir), aviso_zarpazo: uno(avisoZarpazo()),
    zarpazo: uno(zarpazo()), aviso_embestida: dos(avisoEmbestida), carrera: dos(carrera), derrape: uno(derrape()),
    resoplar: dos(resoplar), aturdido: dos(aturdido), aviso_aplastar: uno(avisoAplastar()), aplastar: uno(aplastar()),
    cojear: dos(cojear), muerto: uno(muerto()), aviso_salto: uno(avisoSalto()), salto: uno(salto()),
  };
}
