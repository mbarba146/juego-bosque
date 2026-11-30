// Cartas: cuándo caen, en qué orden y cómo se recogen. Implementa design/economia-v2.md §9 (balance.card_drops):
// cae SIEMPRE la siguiente en orden, evaluada al terminar una acción del jugador (tala o caza; los empleados no cuentan), si
//   1. la zona más honda abierta es >= min_zone;
//   2. pasaron min_gap_s desde la anterior (la primera no espera);
//   3. y además: la puerta que abre ya se puede pagar salvo por la carta (cae en la siguiente acción, la historia no atasca),
//      o se cumple su disparador (o su respaldo de monedas) y las monedas ganadas en la zona superan su umbral (±15 % fijo
//      por partida). Entonces cae con chance_when_eligible por acción y seguro en la pity_actions-ésima.
// La carta 15 no cae nunca por este sorteo: la entrega el jefe (constructor 2).
import { dist, readCards } from './estado';
import { baseCost, isBought, progressOf, requiresMet } from './mejoras';
import { rand } from './rules';
import type { CardDrop, GameData, State } from './tipos';

export { readCards };

/** Cuántos empleados distintos hay contratados (mejoras con efecto `hire`). */
export function hiredCount(state: State, data: GameData): number {
  return state.upgrades.bought.filter(id => data.balance.upgrades.find(u => u.id === id)?.effect.hire !== undefined).length;
}

/** Monedas ganadas desde que abrió la zona más honda. */
export function earnedInZone(state: State): number {
  return state.earned - state.world.earnedAt[state.world.deepest];
}

/** La puerta de la carta se puede pagar salvo por la carta: requisitos, monedas y recursos juntos (carga + almacén + lo ya pagado). */
export function doorPayable(state: State, data: GameData, doorFor: string): boolean {
  if (doorFor === 'ARENA') return isBought(state, data.balance.arena.requires_upgrade);
  const up = data.balance.upgrades.find(u => u.id === doorFor);
  if (!up || !requiresMet(state, up)) return false;
  const p = progressOf(state, up.id);
  const cost = baseCost(up);
  if (state.coins + p.coins < cost.coins) return false;
  for (const [k, need] of Object.entries(cost.items)) {
    const have = (p.items[k] ?? 0) + (state.stock[k] ?? 0) + state.carry.filter(i => i === k).length;
    if (have < need) return false;
  }
  return true;
}

function triggerMet(state: State, data: GameData, d: CardDrop): boolean {
  switch (d.trigger) {
    case 'action_count': return state.cards.actions >= Number(d.value);
    case 'after_rush': return state.rush.count >= Number(d.value);
    case 'earned': return true; // el umbral de monedas lo comprueba moneyMet
    case 'first_kill_zone': return state.stats.zoneKills[Number(String(d.value).replace('zone_', ''))] > 0;
    case 'first_kill': return (state.stats.kills[String(d.value)] ?? 0) > 0;
    case 'first_action_zone': return state.stats.zoneActions[Number(String(d.value).replace('zone_', ''))] > 0;
    case 'hired_count': return hiredCount(state, data) >= Number(d.value);
    case 'bought': return isBought(state, String(d.value));
    default: return false; // boss_defeated: no cae por sorteo
  }
}

/** Es elegible por hito: disparador (o respaldo de monedas) y umbral de monedas de la zona. */
function milestoneMet(state: State, data: GameData, d: CardDrop, index: number): boolean {
  const jit = state.cards.jitter[index] ?? 1;
  const earned = earnedInZone(state);
  const fallback = d.fallback_earned !== undefined && earned >= d.fallback_earned * jit;
  if (!(triggerMet(state, data, d) || fallback)) return false;
  return d.earned_in_zone === undefined || earned >= d.earned_in_zone * jit;
}

/**
 * Registra una acción (árbol talado o animal cazado por el jugador, no cada golpe) en (x, y) de la zona dada.
 * Devuelve el id de la carta que cae, o null.
 */
export function registerAction(state: State, data: GameData, zone: number, x: number, y: number): number | null {
  const c = state.cards;
  const cfg = data.balance.card_drops;
  c.actions++;
  state.stats.zoneActions[zone] = (state.stats.zoneActions[zone] ?? 0) + 1;
  const id = c.found.length + 1;
  if (c.loot) return null; // ya hay un sobre en el suelo
  const index = cfg.cards.findIndex(d => d.id === id);
  if (index < 0 || !data.cartas.some(k => k.id === id)) return null;
  const def = cfg.cards[index];
  if (def.trigger === 'boss_defeated') return null;
  if (state.world.deepest < def.min_zone) return null;

  let drop: boolean;
  if (id === 1) {
    drop = triggerMet(state, data, def);
  } else {
    if (c.sinceDropT < cfg.min_gap_s) return null;
    // La puerta de esta carta, o la de la siguiente carta de puerta: una carta intermedia no la hace esperar (economia-v2 §10).
    const doorFor = def.door_for ?? cfg.cards.find(d => d.id > id && d.door_for !== undefined)?.door_for;
    const door = doorFor !== undefined && doorPayable(state, data, doorFor);
    if (!door && !milestoneMet(state, data, def, index)) return null;
    c.eligActions++;
    drop = door || c.eligActions >= cfg.pity_actions || rand(state) < cfg.chance_when_eligible;
  }
  if (!drop) return null;

  c.loot = { id, x, y: y + data.layout.cards.drop_offset_y };
  c.sinceDropT = 0;
  c.eligActions = 0;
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

/** Empieza la cuenta de reanudar: la lógica sigue congelada `pause_resume_s` más (ux-v2 §1.4). */
export function beginResume(state: State, data: GameData, seconds: number = data.layout.ui.pause_resume_s): void {
  state.mode = 'resume';
  state.resumeT = seconds;
}

/** Cierra la carta y reanuda el juego tras la cuenta. Aquí, y no al recogerla, reacciona el mundo a lo leído. */
export function closeCard(state: State, data: GameData): void {
  const read = state.cards.open;
  // Después de leer la carta 5, el siguiente cliente que llegue lleva la bufanda amarilla.
  if (read === 5) state.scarfPending = true;
  state.cards.open = null;
  beginResume(state, data);
}

/**
 * Entrega la carta del final (fuera del sorteo): la que da el jefe al vencer. Se abre con la interfaz de cartas de siempre.
 * Devuelve false si no existe en los datos o ya se tiene.
 */
export function entregarCartaFinal(state: State, data: GameData): boolean {
  const id = data.balance.card_drops.cards.find(d => d.trigger === 'boss_defeated')?.id;
  if (id === undefined || !data.cartas.some(k => k.id === id) || state.cards.found.includes(id)) return false;
  state.cards.found.push(id);
  state.cards.loot = null;
  state.cards.sinceDropT = 0;
  state.cards.open = id;
  state.mode = 'card';
  state.events.push({ t: 'card_open', id });
  return true;
}

/** Id de la carta que entrega el jefe (la del disparador `boss_defeated`). */
export function idCartaFinal(data: GameData): number | null {
  return data.balance.card_drops.cards.find(d => d.trigger === 'boss_defeated')?.id ?? null;
}
