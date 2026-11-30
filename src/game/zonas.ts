// Celebración al abrir una zona (design/ux-v2.md §3; decisión 10): el juego se congela hasta 4 s y se puede saltar con un toque.
// La cámara y los textos los dibuja la escena a partir de `state.celebration.t`; aquí solo corre el reloj.
// Estados: zone --(t >= zone_total_s)--> resume --(zone_resume_s)--> play. skipCelebration salta al tramo final.
import { beginResume } from './cartas';
import type { GameData, State } from './tipos';

export type CelebrationPhase = 'pan' | 'hold' | 'return' | 'end';

/** Tramo de la celebración en el instante t, según los tiempos de mundo_layout.json (ui.zone_*). */
export function celebrationPhase(data: GameData, t: number): CelebrationPhase {
  const u = data.layout.ui;
  if (t < u.zone_pan_start_s) return 'hold';
  if (t < u.zone_pan_end_s) return 'pan';
  if (t < u.zone_hold_end_s) return 'hold';
  if (t < u.zone_return_end_s) return 'return';
  return 'end';
}

/** Avanza el reloj de la celebración; al terminar empieza la cuenta corta de reanudar. */
export function updateCelebration(state: State, data: GameData, dt: number): void {
  const c = state.celebration;
  if (!c) { beginResume(state, data, data.layout.ui.zone_resume_s); return; }
  c.t += dt;
  if (c.t >= data.layout.ui.zone_total_s) {
    state.celebration = null;
    beginResume(state, data, data.layout.ui.zone_resume_s);
  }
}

/** Un toque que salta la celebración (solo después de la guarda de 300 ms): salta al regreso exprés. Devuelve si saltó. */
export function skipCelebration(state: State, data: GameData): boolean {
  const c = state.celebration;
  const u = data.layout.ui;
  if (!c || state.mode !== 'zone' || c.t < u.zone_skip_guard_s) return false;
  c.t = Math.max(c.t, u.zone_total_s - u.zone_express_s);
  return true;
}
