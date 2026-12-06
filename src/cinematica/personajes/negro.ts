// El hombre de negro a escala M (encargo V06). API para los ensambladores (V10, V11, V12):
//   caballero(l, pose, x, y, { espejo, manta, vaso, filo, remapa, disuelve })       → la Pose usada (para anclas)
//   hambriento(l, pose, x, y, { traje, espejo, brasa, t, periodo, tiembla, filo })  → la Pose usada
//   brasa(l, x, y, estado, t, periodo)   sombraAstas(l, paso, x, y, escala)   disolver(l, pose, x, y, paso, modo, dir)
//   sombraSube(l, x, y, paso)   ESTIRON[0..4]   ancla(pose, nombre, x, y, espejo) → [x, y] del mundo
// (x, y) = el punto del suelo bajo el cuerpo. Las poses miran y gesticulan hacia +x; `espejo` las voltea.
import { pegar, punto, sprite, type OpcionesPegar } from '../nucleo/bufer';
import { paso } from '../nucleo/ruido';
import type { Lienzo } from '../nucleo/tipos';
import { CABALLERO } from './negro_caballero';
import { CABALLERO_2, MANTA, VASO, VASO_VACIO } from './negro_caballero_2';
import { brasa, brasaTapada, ESTIRON } from './negro_cambios';
import { HAMBRIENTO_A, trazaHambriento } from './negro_hambriento';
import { HAMBRIENTO_B, TIRITA } from './negro_hambriento_2';
import type { Pose } from './negro_trazo';

export { ASTAS, BRASA, brasa, brasaTapada, disolver, ESTIRON, sombraAstas, sombraSube } from './negro_cambios';
export { MANTA, VASO, VASO_VACIO } from './negro_caballero_2';
export { PLATO } from './negro_hambriento';
export { FICHAS } from './negro_fichas';
export type { Pose } from './negro_trazo';

/** 0 = impecable, 1 = gastado (bordes rotos), 2 = harapos (y más flaco). */
export type Traje = 0 | 1 | 2;
/** Poses del cuerpo alto: las del caballero, las de P6.4 (`bebe`, `tirita_a`, `tirita_b`) y `estiron_1`…`estiron_5`. */
export const POSES_CABALLERO: Record<string, Pose> = { ...CABALLERO, ...CABALLERO_2, ...TIRITA };
ESTIRON.forEach((p, i) => { POSES_CABALLERO[`estiron_${i + 1}`] = p; });
/** Poses del bulto chico, cada una en sus tres trajes: `POSES_HAMBRIENTO.rodillas_a[2]` = en harapos. */
export const POSES_HAMBRIENTO: Record<string, readonly [Pose, Pose, Pose]> = {};
for (const [nombre, q] of Object.entries({ ...HAMBRIENTO_A, ...HAMBRIENTO_B })) {
  POSES_HAMBRIENTO[nombre] = [trazaHambriento(q, 0), trazaHambriento(q, 1), trazaHambriento(q, 2)];
}

export interface OpcionesNegro {
  espejo?: boolean;
  /** Filo de luz de 1 px del lado que se indique (−1 izquierda, 1 derecha), para fondos oscuros. Clave: `p`, o `d` junto a la lumbre. */
  filo?: -1 | 0 | 1;
  filoClave?: string;
  remapa?: Uint8Array;
  disuelve?: number;
  /** Solo el caballero sentado: la manta del leñador sobre los hombros y el vaso en la mano que actúa. */
  manta?: boolean;
  vaso?: 'lleno' | 'vacio';
  /** Solo el hambriento: traje (por defecto 2, harapos). */
  traje?: Traje;
  /** Solo el hambriento: estado de la brasa (0..3, ver `BRASA`). Sin dato no se dibuja ni el hueco (traje cerrado). */
  brasa?: number;
  /** Tiempo en ms, para el latido de la brasa y el temblor. */
  t?: number;
  periodo?: number;
  /** Tiembla: 1 px a un lado en cuadros alternos, 12 por segundo. */
  tiembla?: boolean;
}
const SIN: OpcionesNegro = {};
const OP: OpcionesPegar = {};
const SAL: [number, number] = [0, 0];

/** Dónde cae en el mundo un ancla de la pose (`mano`, `pecho`, `hombro`, `cabeza`, `boca`, `plato`…). El arreglo devuelto se reutiliza. */
export function ancla(p: Pose, nombre: string, x: number, y: number, espejo = false, sal: [number, number] = SAL): [number, number] {
  const a = p.anclas[nombre] ?? [p.ax, p.ay];
  sal[0] = Math.round(x) + (espejo ? p.ax - a[0] : a[0] - p.ax);
  sal[1] = Math.round(y) + a[1] - p.ay;
  return sal;
}
function pinta(l: Lienzo, p: Pose, x: number, y: number, o: OpcionesNegro): void {
  const esp = o.espejo === true, w = p.m[0].length, x0 = Math.round(x) - (esp ? w - 1 - p.ax : p.ax), y0 = Math.round(y) - p.ay;
  OP.espejo = esp; OP.remapa = o.remapa; OP.disuelve = o.disuelve;
  pegar(l, p.m, x0, y0, OP);
  if (!o.filo) return;
  const s = sprite(p.m), lado = esp ? -o.filo : o.filo, clave = o.filoClave ?? 'p';
  for (let v = 0; v < s.h; v++) {
    for (let u = 0; u < s.w; u++) {
      if (s.pix[v * s.w + u] === 0) continue;
      const n = u + lado;
      if (n < 0 || n >= s.w || s.pix[v * s.w + n] === 0) punto(l, x0 + (esp ? s.w - 1 - u : u), y0 + v, clave);
    }
  }
}

/** Dibuja al caballero (o al cuerpo alto de P6.4 y del estirón). Devuelve la Pose, para pedirle anclas. */
export function caballero(l: Lienzo, pose: string, x: number, y: number, o: OpcionesNegro = SIN): Pose {
  const p = POSES_CABALLERO[pose];
  if (!p) throw new Error(`caballero: no existe la pose '${pose}'`);
  pinta(l, p, x, y, o);
  if (o.manta) pinta(l, MANTA, x, y, o);
  if (o.vaso) {
    const m = ancla(p, 'mano', x, y, o.espejo === true);
    OP.espejo = false; OP.remapa = o.remapa; OP.disuelve = o.disuelve;
    pegar(l, o.vaso === 'lleno' ? VASO : VASO_VACIO, m[0] - 3, m[1] - 8, OP);
  }
  return p;
}

/** Dibuja al hambriento con su traje y, si se pide, la brasa en el hueco del pecho. Devuelve la Pose. */
export function hambriento(l: Lienzo, pose: string, x: number, y: number, o: OpcionesNegro = SIN): Pose {
  const tres = POSES_HAMBRIENTO[pose];
  if (!tres) throw new Error(`hambriento: no existe la pose '${pose}'`);
  const p = tres[o.traje ?? 2], t = o.t ?? 0;
  if (o.tiembla) x += paso(t, 83, 2);
  pinta(l, p, x, y, o);
  if (o.brasa !== undefined && p.anclas.pecho) {
    const c = ancla(p, 'pecho', x, y, o.espejo === true);
    if (pose.startsWith('aprieta')) brasaTapada(l, c[0], c[1], t); else brasa(l, c[0], c[1], o.brasa, t, o.periodo);
  }
  return p;
}
