// Interfaz con la arena (design/spec-v2.md, constructor 1 punto 2): la puerta de la zona 6 con su costo, y las
// funciones que conecta el constructor 2: enterArena, fallInArena y winArena. Aquí NO hay combate.
//
// Estados de la puerta (arenaStatus):
//   locked  --(carta 14 leída + escopeta comprada)--> payable --(entrada pagada)--> open --(enterArena)--> inside
//   inside  --(fallInArena)--> locked/payable (la entrada se pierde, hay que volver a juntarla)
//   inside  --(winArena)-----> won (la puerta queda cerrada para siempre; la base sigue viva)
import { addStock, itemsOf } from './almacen';
import type { MejorasCombate } from './combate/tipos';
import { derive, dist, emptyProgress, makeCustomer, queueSlotX, readCards } from './estado';
import { payTick, totalCost, totalPaid } from './mejoras';
import type { Cost, GameData, State } from './tipos';

export type ArenaStatus = 'locked' | 'payable' | 'open' | 'inside' | 'won';

/** La puerta ya puede pagarse: escopeta comprada y carta de la puerta leída. */
export function arenaUnlocked(state: State, data: GameData): boolean {
  const a = data.balance.arena;
  return state.upgrades.bought.includes(a.requires_upgrade) && readCards(state).includes(a.requires_card);
}

export function arenaStatus(state: State, data: GameData): ArenaStatus {
  if (state.arena.won) return 'won';
  if (state.arena.inside) return 'inside';
  if (state.arena.paid) return 'open';
  return arenaUnlocked(state, data) ? 'payable' : 'locked';
}

/** Costo de la entrada: balance.arena.entry, con la cabaña (-25 %) y la perilla de misericordia si está encendida. */
export function entryCost(state: State, data: GameData): Cost {
  const a = data.balance.arena;
  const stats = derive(state, data);
  let mult = stats.arenaEntryMult;
  if (a.optional_mercy.enabled && state.arena.deaths >= a.optional_mercy.after_deaths) mult *= a.optional_mercy.entry_mult;
  const items: Record<string, number> = {};
  for (const [k, n] of Object.entries(a.entry.items)) items[k] = Math.ceil(n * mult);
  return { coins: 0, items };
}

/** Lo que falta por pagar de la ofrenda (0 si ya está pagada o la arena no está en pago). */
export function arenaRemaining(state: State, data: GameData): number {
  if (state.arena.paid) return 0;
  return Math.max(0, totalCost(entryCost(state, data)) - totalPaid(state.arena.progress));
}

/** Paga la ofrenda del portón mientras el jugador está en el círculo. Devuelve true el paso en que se completa. */
export function updateArenaEntry(state: State, data: GameData, dt: number): boolean {
  if (arenaStatus(state, data) !== 'payable') return false;
  const c = data.layout.landmarks.arena_circle;
  if (dist(state.player.x, state.player.y, c[0], c[1]) > data.layout.buy.radius) return false;
  if (!payTick(state, data, state.arena.progress, entryCost(state, data), dt)) return false;
  // Si el costo bajó con lo ya pagado (la cabaña), el sobrante vuelve al almacén; la leña cualquiera, como la más barata.
  const cost = entryCost(state, data);
  for (const [k, paid] of Object.entries(state.arena.progress.items)) {
    const extra = paid - (cost.items[k] ?? 0);
    if (extra <= 0) continue;
    addStock(state, k === 'firewood_any' ? (itemsOf(data, 'firewood', 'asc')[0] ?? k) : k, extra);
  }
  state.arena.paid = true;
  state.arena.progress = emptyProgress();
  state.events.push({ t: 'arena_open' });
  return true;
}

/** Entra a la arena (la llama el constructor 2 al cruzar el portón con la entrada pagada). La economía queda congelada. */
export function enterArena(state: State, data: GameData): boolean {
  if (arenaStatus(state, data) !== 'open') return false;
  state.arena.inside = true;
  state.mode = 'arena';
  state.player.moving = false;
  state.events.push({ t: 'arena_enter' });
  return true;
}

/** Una caída: la entrada se pierde, la arena se cierra, la carga vuelve al almacén y se reaparece en la base (o la cabaña). */
export function fallInArena(state: State, data: GameData): void {
  if (!state.arena.inside) return;
  state.arena.inside = false;
  state.arena.paid = false;
  state.arena.progress = emptyProgress();
  state.arena.deaths++;
  for (const item of state.carry) addStock(state, item);
  state.carry = [];
  const stats = derive(state, data);
  const spawn = stats.respawnAt === 'cabana' ? data.layout.landmarks.cabin_respawn : data.layout.player.start;
  state.player.x = spawn[0];
  state.player.y = spawn[1];
  state.mode = 'play';
  clientaPrimera(state, data);
  state.events.push({ t: 'arena_fall', deaths: state.arena.deaths });
}

/** Al despertar, la clienta recurrente (la de la bufanda) pasa al primer lugar de la fila; si no estaba, llega. */
export function clientaPrimera(state: State, data: GameData): void {
  const i = state.customers.findIndex(c => c.scarf && c.phase !== 'leaving');
  let clienta;
  if (i >= 0) [clienta] = state.customers.splice(i, 1);
  else {
    clienta = makeCustomer(state, data, queueSlotX(data, 0), 'waiting');
    clienta.scarf = true;
    clienta.wants = 0;
  }
  state.customers.unshift(clienta);
}

/** Las mejoras de combate compradas, por línea, para crear el combate. */
export function mejorasCombate(state: State, data: GameData): MejorasCombate {
  const c = derive(state, data).combat;
  return { vida: c.vida ?? 0, dano: c.dano ?? 0, recarga: c.recarga ?? 0, frascos: c.frascos ?? 0 };
}

/** Semilla de una pelea: sale de la de la partida y de las caídas, así que cada intento es distinto y repetible. */
export function semillaArena(state: State): number {
  return (Math.imul(state.seed | 0, 2654435761) ^ Math.imul(state.arena.deaths + 1, 40503)) | 0;
}

/** El jugador cruza el portón: la entrada está pagada y pisa el umbral de la puerta. */
export function cruzaPortal(state: State, data: GameData): boolean {
  if (arenaStatus(state, data) !== 'open' || state.mode !== 'play') return false;
  const [dx, dy] = data.layout.landmarks.arena_door;
  const c = data.layout.landmarks.arena_cross;
  return state.player.y <= dy + c.dy && Math.abs(state.player.x - dx) <= c.half_w;
}

/** Un guardado con la pelea a medias: la pelea no se guarda, la entrada sigue pagada y no cuenta como caída (decisión 14). */
export function normalizarPeleaCargada(state: State, data: GameData): void {
  if (!state.arena.inside) return;
  state.arena.inside = false;
  state.arena.paid = true;
  state.arena.progress = emptyProgress();
  state.mode = 'play';
  const [x, y] = data.layout.landmarks.arena_circle;
  state.player.x = x;
  state.player.y = y;
  state.player.moving = false;
}

/** Victoria: la puerta no vuelve a cobrar y el juego sigue vivo en la base. La carta 15 y la escena final son del constructor 2. */
export function winArena(state: State, data: GameData): void {
  if (!state.arena.inside) return;
  state.arena.inside = false;
  state.arena.won = true;
  state.mode = 'play';
  const [x, y] = data.layout.landmarks.arena_circle;
  state.player.x = x;
  state.player.y = y;
  state.events.push({ t: 'arena_win' });
}

/**
 * Al cargar: si se cerró el juego a media escena final (ganada, sin terminar y jugando), la escena se repite desde
 * el principio. No toca una partida con carta abierta (esa carta abre el final al cerrarse). Devuelve si la relanzó.
 */
export function reanudarAlCargar(state: State): boolean {
  if (!state.arena.won || state.arena.terminado || state.mode !== 'play') return false;
  iniciarFinal(state);
  return true;
}

/**
 * PUNTO DE ENTRADA DE LA ESCENA FINAL. Se llama al cerrar la carta que entrega el jefe. La escena vive en src/game/final.ts
 * (modo 'final'); main.ts la llama desde onCardClosed DESPUÉS de cerrar la carta. Es idempotente.
 */
export function iniciarFinal(state: State): void {
  state.arena.inside = false;
  state.arena.won = true;
  if (state.arena.terminado) { state.mode = 'play'; return; }
  if (state.final) return;
  // Paso 0 (la carta) dura 0 ms: el primer paso de reloj pasa al siguiente. Aquí no se leen textos (esto lo importan las pruebas e2e).
  state.mode = 'final';
  state.player.moving = false;
  state.final = { paso: 0, ms: 0 };
  state.events.push({ t: 'final_inicio' });
}
