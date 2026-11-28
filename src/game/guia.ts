// Flecha guía del onboarding: talar, cazar, vender, primera mejora; después solo si el jugador se atora
// (design/ux.md §3). Devuelve a dónde apuntar, o null si no hace falta flecha.
import { dist } from './estado';
import { circlePos, visibleUpgrades } from './mejoras';
import type { GameData, State } from './tipos';

export interface GuideTarget {
  x: number;
  y: number;
  /** Qué se señala, para el dibujo y para las pruebas. */
  kind: 'tree' | 'animal' | 'counter' | 'upgrade';
}

function nearest<T extends { x: number; y: number }>(state: State, list: T[]): T | null {
  let best: T | null = null;
  let bestD = Infinity;
  for (const e of list) {
    const d = dist(state.player.x, state.player.y, e.x, e.y);
    if (d < bestD) { best = e; bestD = d; }
  }
  return best;
}

function firstUpgradeTarget(state: State, data: GameData): GuideTarget | null {
  const v = visibleUpgrades(state, data).find(u => u.status === 'available');
  const pos = v && circlePos(data, v.up.id);
  return pos ? { x: pos[0], y: pos[1], kind: 'upgrade' } : null;
}

export function guideTarget(state: State, data: GameData): GuideTarget | null {
  if (state.mode !== 'play') return null;
  const s = state.stats;
  const hasMeat = state.carry.some(i => i !== 'wood');
  const counter = { x: data.layout.counter.stand_x, y: data.layout.counter.stand_y, kind: 'counter' as const };

  if (s.trees === 0) {
    const t = nearest(state, state.trees.filter(e => e.alive && e.zone === 1));
    return t ? { x: t.x, y: t.y, kind: 'tree' } : null;
  }
  if (s.animals === 0) {
    const a = nearest(state, state.animals.filter(e => e.alive && e.kind === 'rabbit' && e.zone === 1));
    return a ? { x: a.x, y: a.y, kind: 'animal' } : null;
  }
  if (s.sales === 0) return counter;
  if (state.upgrades.bought.length === 0) return firstUpgradeTarget(state, data);

  // Después del minuto, solo si lleva un rato sin progresar.
  if (state.idleT < data.layout.guide.idle_s) return null;
  if (hasMeat) return counter;
  if (state.coins > 0 || state.carry.includes('wood')) {
    const up = firstUpgradeTarget(state, data);
    if (up) return up;
  }
  const t = nearest(state, state.trees.filter(e => e.alive && e.zone === 1));
  return t ? { x: t.x, y: t.y, kind: 'tree' } : null;
}
