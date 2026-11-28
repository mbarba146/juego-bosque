// Cartas: cuándo caen, en qué orden y cómo se recogen (design/economia.md §5, spec-maqueta).
import { dist, zoneNumber } from './estado';
import { rand } from './rules';
import type { GameData, State } from './tipos';

/** Zona mínima en la que puede caer una carta: la puerta de balance.json o, si no hay, la de cartas.json. */
export function requiredZone(data: GameData, id: number): number {
  const gate = data.balance.cards.zone_gate[String(id)];
  if (gate) return zoneNumber(gate);
  return data.cartas.find(c => c.id === id)?.zona_minima ?? 1;
}

/**
 * Registra una acción (árbol talado o animal cazado, no cada golpe) en (x, y) de la zona dada.
 * Devuelve el id de la carta que cae, o null. El orden es fijo: siempre cae la siguiente.
 */
export function registerAction(state: State, data: GameData, zone: number, x: number, y: number): number | null {
  const c = state.cards;
  const cfg = data.balance.cards;
  c.actions++;
  const id = c.found.length + 1;
  if (c.loot || id > cfg.total_in_prototype) return null; // ya hay una sobre en el suelo, o no quedan
  if (!data.cartas.some(k => k.id === id)) return null;
  if (zone < requiredZone(data, id)) return null;

  let drop: boolean;
  if (id === 1) {
    drop = c.actions >= cfg.first_card_at_action;
  } else if (c.sinceDropT < cfg.min_gap_s) {
    drop = false;
  } else if (c.sinceDropT >= cfg.pity_s) {
    drop = true; // garantía: la siguiente acción la suelta
  } else {
    drop = rand(state) < cfg.drop_chance;
  }
  if (!drop) return null;

  c.loot = { id, x, y: y + data.layout.cards.drop_offset_y };
  c.sinceDropT = 0;
  state.events.push({ t: 'card_drop', id, x: c.loot.x, y: c.loot.y });
  return id;
}

/** Recoge el sobre si el jugador camina encima: pausa el juego y abre la vista de carta. */
export function pickupCard(state: State, data: GameData): void {
  const loot = state.cards.loot;
  if (!loot) return;
  if (dist(state.player.x, state.player.y, loot.x, loot.y) > data.layout.cards.pickup_range) return;
  state.cards.found.push(loot.id);
  state.cards.loot = null;
  state.cards.sinceDropT = 0;
  state.cards.open = loot.id;
  state.mode = 'card';
  state.events.push({ t: 'card_open', id: loot.id });
}

/** Cartas que el jugador ya leyó: las encontradas menos la que sigue abierta. Las reacciones del mundo van contra estas. */
export function readCards(state: State): number[] {
  return state.cards.found.filter(id => id !== state.cards.open);
}

/** Cierra la carta (o el diario) y reanuda el juego. Aquí, y no al recogerla, reacciona el mundo a lo leído. */
export function closeCard(state: State): void {
  const read = state.cards.open;
  // Después de leer la carta 5, el siguiente cliente que llegue lleva la bufanda amarilla.
  if (read === 5) state.scarfPending = true;
  state.cards.open = null;
  state.mode = 'play';
}
