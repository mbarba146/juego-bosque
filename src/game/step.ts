// Un paso de simulación: movimiento, tala/caza automática, animales, mostrador, mejoras y cartas.
// Todo con dt (nunca por cuadro) y con el azar del estado (rand). Implementa design/spec-maqueta.md.
import { pickupCard, registerAction } from './cartas';
import { clamp, derive, dist, freeSpace, minWalkY, zoneAt } from './estado';
import { updateUpgrades } from './mejoras';
import { updateShop } from './mostrador';
import { STEP } from './rules';
import type { Animal, GameData, Input, Item, State, Stats, Tree } from './tipos';

function movePlayer(state: State, data: GameData, stats: Stats, input: Input, dt: number): void {
  const pl = state.player;
  let { dx, dy } = input;
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  pl.moving = len > 0.001;
  const w = data.balance.world;
  pl.x = clamp(pl.x + dx * stats.speed * dt, 8, w.width - 8);
  pl.y = clamp(pl.y + dy * stats.speed * dt, minWalkY(data, stats), w.height - 2);
  if (Math.abs(dx) > 0.15) pl.face = dx > 0 ? 1 : -1;
}

type Target = { kind: 'tree'; e: Tree } | { kind: 'animal'; e: Animal };

/** El objetivo vivo más cercano dentro de action_range al que le cabe el botín en la espalda. */
function nearestTarget(state: State, data: GameData, stats: Stats): Target | null {
  const range = data.balance.player.action_range;
  const free = freeSpace(state, stats);
  let best: Target | null = null;
  let bestD = Infinity;
  for (const t of state.trees) {
    if (!t.alive || data.balance.trees[t.kind].wood > free) continue;
    const d = dist(state.player.x, state.player.y, t.x, t.y);
    if (d <= range && d < bestD) { best = { kind: 'tree', e: t }; bestD = d; }
  }
  for (const a of state.animals) {
    if (!a.alive || data.balance.animals[a.kind].meat > free) continue;
    const d = dist(state.player.x, state.player.y, a.x, a.y);
    if (d <= range && d < bestD) { best = { kind: 'animal', e: a }; bestD = d; }
  }
  return best;
}

function harvest(state: State, data: GameData, stats: Stats, dt: number): void {
  const pl = state.player;
  pl.hitT = Math.max(0, pl.hitT - dt);
  const target = nearestTarget(state, data, stats);
  if (!target || pl.hitT > 0) return;
  pl.hitT = data.balance.player.hit_interval_s;
  const e = target.e;
  pl.face = e.x >= pl.x ? 1 : -1;
  e.hp -= stats.damage;
  state.idleT = 0;
  state.events.push({ t: 'hit', kind: target.kind, id: e.id, x: e.x, y: e.y, face: pl.face });
  if (e.hp > 0) return;

  e.alive = false;
  if (target.kind === 'tree') {
    const cfg = data.balance.trees[target.e.kind];
    for (let i = 0; i < cfg.wood; i++) state.carry.push('wood');
    target.e.respawnT = cfg.respawn_s;
    state.stats.trees++;
    state.events.push({ t: 'felled', id: e.id, x: e.x, y: e.y, wood: cfg.wood });
  } else {
    const cfg = data.balance.animals[target.e.kind];
    const item = cfg.meat_type as Item;
    for (let i = 0; i < cfg.meat; i++) state.carry.push(item);
    target.e.respawnT = cfg.respawn_s;
    state.stats.animals++;
    state.events.push({ t: 'caught', id: e.id, x: e.x, y: e.y, item, n: cfg.meat });
  }
  registerAction(state, data, zoneAt(data, e.y), e.x, e.y);
}

function updateWorld(state: State, data: GameData, dt: number): void {
  const w = data.balance.world;
  for (const t of state.trees) {
    if (t.alive) continue;
    t.respawnT -= dt;
    if (t.respawnT <= 0) {
      t.alive = true;
      t.hp = data.balance.trees[t.kind].hp;
      state.events.push({ t: 'respawn', kind: 'tree', id: t.id });
    }
  }
  for (const a of state.animals) {
    const cfg = data.balance.animals[a.kind];
    if (!a.alive) {
      a.respawnT -= dt;
      if (a.respawnT <= 0) {
        a.alive = true; a.hp = cfg.hp; a.x = a.homeX; a.y = a.homeY; a.fleeT = 0;
        state.events.push({ t: 'respawn', kind: 'animal', id: a.id });
      }
      continue;
    }
    const d = dist(state.player.x, state.player.y, a.x, a.y);
    if (a.fleeT <= 0 && d < cfg.flee_radius && d > 0.001) {
      a.fleeT = cfg.flee_time_s;
      a.fx = (a.x - state.player.x) / d;
      a.fy = (a.y - state.player.y) / d;
      a.face = a.fx >= 0 ? 1 : -1;
    }
    if (a.fleeT > 0) {
      a.fleeT -= dt;
      const z = data.balance.zones[`zone_${a.zone}`];
      a.x = clamp(a.x + a.fx * cfg.flee_speed * dt, 8, w.width - 8);
      a.y = clamp(a.y + a.fy * cfg.flee_speed * dt, z.y_min + 30, Math.min(z.y_max, data.layout.placement.base_clear_y + 20));
    }
  }
}

/**
 * Avanza la simulación un paso de `dt` segundos (por defecto STEP = 1/60).
 * No hace nada si el juego está en pausa (carta o diario abiertos).
 */
export function step(state: State, input: Input, data: GameData, dt: number = STEP): void {
  if (state.mode !== 'play') return;
  const stats = derive(state, data);
  state.t += dt;
  state.tick++;
  state.cards.sinceDropT += dt;
  state.idleT += dt;
  movePlayer(state, data, stats, input, dt);
  updateWorld(state, data, dt);
  harvest(state, data, stats, dt);
  updateShop(state, data, stats, dt);
  updateUpgrades(state, data, dt);
  pickupCard(state, data);
}
