// Hora pico y combo (design/economia-v2.md §3; ux-v2 §2). Una máquina de estados con tabla explícita:
//
//   idle    --(t >= nextAt y, la primera vez, 3 ventas)--> warning   (suena la campana, "corre a traer lo que tengas")
//   warning --(rush.warning_s)---------------------------> active    (llegan los clientes 3,3 veces más rápido)
//   active  --(rush.duration_s)--------------------------> summary   (cartel de resumen)
//   summary --(rush.summary_s)---------------------------> idle      (el siguiente aviso es `period_s` después del anterior)
//
// El combo vive aparte: sube con cada cliente atendido con más del `fast_threshold` de paciencia y cae a 0
// si se pasan `decay_s` sin vender o si un cliente se va enojado.
import type { GameData, State } from './tipos';

export function rushActive(state: State): boolean {
  return state.rush.phase === 'active';
}

export function updateRush(state: State, data: GameData, dt: number): void {
  const cfg = data.balance.rush;
  const r = state.rush;
  switch (r.phase) {
    case 'idle': {
      const ready = r.count > 0 || state.stats.sales >= cfg.first_needs_sales;
      if (state.t >= r.nextAt && ready) {
        r.phase = 'warning';
        r.t = 0;
        r.served = 0; r.tips = 0; r.lost = 0; r.best = 0;
        r.nextAt = state.t + cfg.period_s;
        state.events.push({ t: 'rush_warning' });
      }
      break;
    }
    case 'warning':
      r.t += dt;
      if (r.t >= cfg.warning_s) { r.phase = 'active'; r.t = 0; state.events.push({ t: 'rush_start' }); }
      break;
    case 'active':
      r.t += dt;
      if (r.t >= cfg.duration_s) {
        r.phase = 'summary'; r.t = 0; r.count++;
        r.last = { served: r.served, tips: r.tips, best: r.best, lost: r.lost };
        state.events.push({ t: 'rush_end', ...r.last });
      }
      break;
    case 'summary':
      r.t += dt;
      if (r.t >= cfg.summary_s) { r.phase = 'idle'; r.t = 0; }
      break;
  }
}

/** Segundos que quedan de la hora pico en curso (o del aviso), para la barra del HUD. */
export function rushRemaining(state: State, data: GameData): number {
  const cfg = data.balance.rush;
  if (state.rush.phase === 'active') return Math.max(0, cfg.duration_s - state.rush.t);
  if (state.rush.phase === 'warning') return Math.max(0, cfg.warning_s - state.rush.t);
  return 0;
}

export function updateCombo(state: State, data: GameData, dt: number): void {
  const c = state.combo;
  if (c.n <= 0) return;
  c.t += dt;
  if (c.t >= data.balance.rush.combo.decay_s) breakCombo(state);
}

export function breakCombo(state: State): void {
  if (state.combo.n > 0) state.events.push({ t: 'combo_break' });
  state.combo.n = 0;
  state.combo.t = 0;
}

export function bumpCombo(state: State, data: GameData): void {
  const c = state.combo;
  c.n = Math.min(data.balance.rush.combo.max, c.n + 1);
  c.t = 0;
  c.best = Math.max(c.best, c.n);
  state.rush.best = Math.max(state.rush.best, c.n);
  state.events.push({ t: 'combo', n: c.n });
}
