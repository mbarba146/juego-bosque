// Lo que la interfaz del combate dibuja. El módulo que la monte arma esto desde el estado; aquí no se lee el juego.

export interface VistaCombate {
  vida: number;
  vidaMax: number;
  /** Segmentos de stamina llenos (admite fracción: el que se recarga se llena por dentro). */
  stamina: number;
  staminaMax: number;
  cartuchos: number;
  cartuchosMax: number;
  recargando: boolean;
  frascos: number;
  /** Rayas que le quedan al jefe, contando la actual. */
  rayasJefe: number;
  rayasTotal: number;
  /** Cuánto queda de la raya actual, de 0 a 1. */
  restoRaya: number;
  /** Rótulo de la fase (puede ser cadena vacía). */
  fase: string;
  /** Fracción de stamina que falta para cada botón (0 = alcanza; 0,4 = falta el 40 %). */
  faltaStamina: { rodar: number; disparar: number };
}

export type EstadoRaya = 'llena' | 'actual' | 'vacia';
export interface RayaVista { estado: EstadoRaya; opacidad: number }

export const OPACIDAD_MIN_ACTUAL = 0.25;

/** Convierte la vista a una lista de rayas: llenas, la actual más tenue según el daño, y vacías. */
export function vistaARayas(v: Pick<VistaCombate, 'rayasJefe' | 'rayasTotal' | 'restoRaya'>): RayaVista[] {
  const total = Math.max(0, Math.floor(v.rayasTotal));
  const quedan = Math.min(total, Math.max(0, Math.floor(v.rayasJefe)));
  const resto = Math.min(1, Math.max(0, v.restoRaya));
  const out: RayaVista[] = [];
  for (let i = 0; i < total; i++) {
    if (i < quedan - 1) out.push({ estado: 'llena', opacidad: 1 });
    else if (i === quedan - 1) {
      out.push({ estado: 'actual', opacidad: OPACIDAD_MIN_ACTUAL + (1 - OPACIDAD_MIN_ACTUAL) * resto });
    } else out.push({ estado: 'vacia', opacidad: 0 });
  }
  return out;
}

/** Vida por debajo del 25 %: latido y corazón agrietado. */
export function vidaCritica(vida: number, vidaMax: number): boolean {
  return vidaMax > 0 && vida > 0 && vida / vidaMax < 0.25;
}
