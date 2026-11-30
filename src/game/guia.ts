// Flecha guía del onboarding: talar, vender, primera mejora, el primer conejo al abrir el Claro; después solo si el jugador
// se atora (design/ux.md §3, ux-v2 §6.2: sin carne en la Linde, la primera venta es de leña). Devuelve a dónde apuntar o null.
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
  const counter = { x: data.layout.counter.stand_x, y: data.layout.counter.stand_y, kind: 'counter' as const };
  const treeNear = (): GuideTarget | null => {
    const t = nearest(state, state.trees.filter(e => e.alive && e.zone === 1));
    return t ? { x: t.x, y: t.y, kind: 'tree' } : null;
  };

  if (s.trees === 0) return treeNear();
  if (s.sales === 0) return counter;
  if (state.upgrades.bought.length === 0) return firstUpgradeTarget(state, data);
  // Al abrir el Claro, el primer conejo (el paso del conejo se mudó a la zona 2).
  if (state.world.deepest >= 2 && s.animals === 0) {
    const a = nearest(state, state.animals.filter(e => e.alive && e.kind === 'rabbit' && e.zone === 2));
    if (a) return { x: a.x, y: a.y, kind: 'animal' };
  }

  // Después, solo si lleva un rato sin progresar.
  if (state.idleT < data.layout.guide.idle_s) return null;
  if (state.carry.length > 0) return counter;
  if (state.coins > 0) {
    const up = firstUpgradeTarget(state, data);
    if (up) return up;
  }
  const t = nearest(state, state.trees.filter(e => e.alive && e.zone === Math.min(state.world.deepest, 2)));
  return t ? { x: t.x, y: t.y, kind: 'tree' } : treeNear();
}
