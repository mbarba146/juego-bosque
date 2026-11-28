// Mostrador, clientes y monedas (design/economia.md §3, spec-maqueta "Venta" y "Clientes").
import { dist, makeCustomer, queueOf, queueSlotX } from './estado';
import type { GameData, Item, State, Stats } from './tipos';

function nearCounter(state: State, data: GameData): boolean {
  const c = data.layout.counter;
  return dist(state.player.x, state.player.y, c.x, c.y) <= data.balance.player.counter_range;
}

/** Precio de una pieza de carne según balance.json. */
export function priceOf(data: GameData, item: Item): number {
  return data.balance.resources[item]?.price ?? 0;
}

function lastMeatIndex(carry: Item[]): number {
  for (let i = carry.length - 1; i >= 0; i--) if (carry[i] !== 'wood') return i;
  return -1;
}

/** El jugador deja la carne de su espalda en el mostrador al entrar en counter_range. */
function dropMeat(state: State, data: GameData, dt: number): void {
  const p = data.balance.player;
  const cap = data.balance.shop.counter_capacity;
  const near = nearCounter(state, data);
  if (!near || state.counter.meat.length >= cap || lastMeatIndex(state.carry) < 0) {
    state.player.dropT = Math.min(state.player.dropT + dt, p.drop_item_s);
    return;
  }
  state.player.dropT += dt;
  while (state.player.dropT >= p.drop_item_s && lastMeatIndex(state.carry) >= 0 && state.counter.meat.length < cap) {
    state.player.dropT -= p.drop_item_s;
    // Sale la carne de más arriba de la pila (la última que se cargó).
    const [item] = state.carry.splice(lastMeatIndex(state.carry), 1);
    state.counter.meat.push(item);
    state.idleT = 0;
    state.events.push({ t: 'drop', item });
  }
}

function updateCustomers(state: State, data: GameData, stats: Stats, dt: number): void {
  const q = data.layout.queue;
  // Llegada: uno cada spawn_interval_s mientras haya hueco en la fila.
  state.spawnT -= dt;
  if (state.spawnT <= 0) {
    if (queueOf(state).length < stats.queueMax) {
      const c = makeCustomer(state, data, q.spawn_x, 'arriving');
      state.customers.push(c);
      state.events.push({ t: 'customer', id: c.id });
      state.spawnT = stats.spawnInterval;
    } else {
      state.spawnT = 0; // fila llena: en cuanto salga uno, llega el siguiente
    }
  }
  // Movimiento hacia su lugar en la fila.
  queueOf(state).forEach((c, i) => {
    const tx = queueSlotX(data, i);
    const stepPx = q.walk_speed * dt;
    if (Math.abs(c.x - tx) <= stepPx) {
      c.x = tx;
      c.phase = 'waiting';
      c.face = -1;
    } else {
      c.face = tx < c.x ? -1 : 1;
      c.x += Math.sign(tx - c.x) * stepPx;
      c.phase = 'arriving';
    }
  });
  for (const c of state.customers) {
    if (c.phase !== 'leaving') continue;
    c.x += q.walk_speed * dt;
    c.face = 1;
  }
  state.customers = state.customers.filter(c => !(c.phase === 'leaving' && c.x >= q.exit_x));
}

/** Atiende al primero de la fila: una pieza cada serve_item_s (o cada seller_serve_item_s con vendedor). */
function serve(state: State, data: GameData, stats: Stats, dt: number): void {
  const front = queueOf(state)[0];
  // La clienta de la bufanda no toma carne: espera un momento, deja una moneda y se va (sin jugador ni vendedor).
  if (front !== undefined && front.scarf) {
    if (front.phase !== 'waiting') { state.counter.serveT = 0; return; }
    state.counter.serveT += dt;
    if (state.counter.serveT >= data.layout.customers.scarf_pause_s) {
      const coins = data.balance.customers.scarf_coin;
      state.groundCoins += coins;
      front.phase = 'leaving';
      state.counter.serveT = 0;
      state.events.push({ t: 'scarf_coin', customerId: front.id, coins });
    }
    return;
  }
  const ready = front !== undefined && front.phase === 'waiting' && state.counter.meat.length > 0;
  let interval: number | null = nearCounter(state, data) ? data.balance.player.serve_item_s : null;
  if (stats.seller) {
    const s = data.balance.shop.seller_serve_item_s;
    interval = interval === null ? s : Math.min(interval, s);
  }
  if (!ready || interval === null) {
    state.counter.serveT = 0;
    return;
  }
  state.counter.serveT += dt;
  while (state.counter.serveT >= interval && front.served < front.wants && state.counter.meat.length > 0) {
    state.counter.serveT -= interval;
    const item = state.counter.meat.shift() as Item; // sale primero la carne más vieja
    const coins = priceOf(data, item);
    state.groundCoins += coins;
    front.served++;
    state.idleT = 0;
    state.events.push({ t: 'sale', customerId: front.id, coins, item });
  }
  if (front.served >= front.wants) {
    front.phase = 'leaving';
    state.stats.sales++;
    state.counter.serveT = 0;
  }
}

/** El jugador recoge las monedas apiladas al pasar junto al mostrador. */
function pickCoins(state: State, data: GameData): void {
  if (state.groundCoins <= 0) return;
  const c = data.layout.counter;
  if (dist(state.player.x, state.player.y, c.coin_x, c.coin_y) > data.balance.player.coin_pickup_range) return;
  const amount = state.groundCoins;
  state.coins += amount;
  state.groundCoins = 0;
  state.idleT = 0;
  state.events.push({ t: 'coins', amount });
}

export function updateShop(state: State, data: GameData, stats: Stats, dt: number): void {
  dropMeat(state, data, dt);
  updateCustomers(state, data, stats, dt);
  serve(state, data, stats, dt);
  pickCoins(state, data);
}
