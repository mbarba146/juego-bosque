// Mostrador, clientes, paciencia, cajas y monedas. Implementa design/economia-v2.md §3 (rush: paciencia, combo, propinas),
// §4 (el mostrador acepta todo, la leña se vende, lo apartado no se vende) y §6 (vendedora y cajero).
import { addStock, nextSale, priceOfItem, sellableCount, type Reserve } from './almacen';
import { arenaStatus, entryCost } from './arena';
import { dist, lastWalkZone, makeCustomer, queueOf, queueSlotX } from './estado';
import { reserveNeeds } from './mejoras';
import { breakCombo, bumpCombo, rushActive } from './rush';
import type { Category, Customer, GameData, Item, State, Stats } from './tipos';

function nearCounter(state: State, data: GameData): boolean {
  const c = data.layout.counter;
  return dist(state.player.x, state.player.y, c.x, c.y) <= data.balance.player.counter_range;
}

function nearDropBox(state: State, data: GameData): boolean {
  const d = data.layout.landmarks;
  return dist(state.player.x, state.player.y, d.drop_box[0], d.drop_box[1]) <= d.drop_range;
}

/** Lo apartado ahora mismo (puertas, entrada de la arena, cabaña). */
export function currentReserve(state: State, data: GameData): Reserve {
  const arena = arenaStatus(state, data) === 'payable' || state.upgrades.bought.includes(data.balance.arena.requires_upgrade)
    ? entryCost(state, data) : null;
  return reserveNeeds(state, data, arena);
}

/** Precio de una pieza en el mostrador: el del balance, con el ahumadero para la carne. */
export function salePrice(data: GameData, stats: Stats, item: Item): number {
  const base = priceOfItem(data, item);
  return data.balance.resources[item].category === 'meat' ? Math.round(base * stats.meatMult) : base;
}

/** El jugador suelta TODA su carga, leña y carne, al llegar al mostrador (o al puesto de acopio con el carretero). */
function dropAll(state: State, data: GameData, stats: Stats, dt: number): void {
  const p = data.balance.player;
  const toStock = nearCounter(state, data);
  const toBox = !toStock && (stats.hires.carretero ?? 0) > 0 && nearDropBox(state, data);
  if ((!toStock && !toBox) || state.carry.length === 0) {
    state.player.dropT = Math.min(state.player.dropT + dt, p.drop_item_s);
    return;
  }
  state.player.dropT += dt;
  // Puesto de acopio lleno (box_cap): lo que no cabe se queda en la carga hasta que el carretero baje una tanda.
  const boxCap = data.balance.employees.carretero.box_cap;
  while (state.player.dropT >= p.drop_item_s && state.carry.length > 0 && (toStock || state.dropBox.length < boxCap)) {
    state.player.dropT -= p.drop_item_s;
    const item = state.carry.pop() as Item; // sale primero lo de más arriba de la pila
    if (toStock) addStock(state, item); else state.dropBox.push(item);
    state.idleT = 0;
    state.events.push({ t: 'drop', item, to: toStock ? 'stock' : 'box' });
  }
}

function zoneSpawn(state: State, data: GameData, stats: Stats): number {
  const z = data.balance.zones[`zone_${Math.min(lastWalkZone(data), state.world.deepest)}`];
  return z.customer_spawn_s * stats.spawnMult * (rushActive(state) ? data.balance.rush.spawn_mult : 1);
}

function leaveAngry(state: State, data: GameData, c: Customer): void {
  c.phase = 'leaving';
  c.angry = true;
  c.serving = false;
  state.stats.angry++;
  if (state.rush.phase === 'active' || state.rush.phase === 'warning') state.rush.lost++;
  if (data.balance.rush.angry_leave.resets_combo) breakCombo(state);
  state.events.push({ t: 'angry', customerId: c.id });
}

function updateCustomers(state: State, data: GameData, stats: Stats, dt: number): void {
  const q = data.layout.queue;
  const b = data.balance;
  const qMax = rushActive(state) ? b.rush.queue_overflow_max : stats.queueMax;
  // Llegada: uno cada customer_spawn_s (con la hora pico, mucho más rápido) mientras haya hueco en la fila.
  state.spawnT -= dt;
  if (state.spawnT <= 0) {
    if (queueOf(state).length < qMax) {
      const c = makeCustomer(state, data, q.spawn_x, 'arriving', undefined, currentReserve(state, data));
      state.customers.push(c);
      state.events.push({ t: 'customer', id: c.id });
      state.spawnT = zoneSpawn(state, data, stats);
    } else {
      state.spawnT = 0; // fila llena: en cuanto salga uno, llega el siguiente
    }
  }
  // Paciencia (se congela mientras lo atienden) y salida enojada.
  const crit = data.layout.ui.patience_critical;
  for (const c of queueOf(state)) {
    if (c.scarf) continue;
    if (c.serving && b.customers.patience_pauses_while_served) continue;
    const before = c.patience / c.patienceMax;
    c.patience -= dt;
    if (before > crit && c.patience / c.patienceMax <= crit) state.events.push({ t: 'patience_critical', customerId: c.id });
    if (c.patience <= 0) leaveAngry(state, data, c);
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
    c.x += q.walk_speed * dt * (c.angry ? b.customers.angry_leave_walk_mult : 1);
    c.face = 1;
  }
  state.customers = state.customers.filter(c => !(c.phase === 'leaving' && c.x >= q.exit_x));
}

/** Tiempo de atención de la caja `r` ahora: [por cliente, por pieza] o null si nadie la atiende. */
function rates(state: State, data: GameData, stats: Stats, r: number): [number, number] | null {
  const e = data.balance.employees;
  if (r === 0) {
    const out: [number, number][] = [];
    if (nearCounter(state, data)) out.push([data.balance.player.serve_customer_s, data.balance.player.serve_item_s]);
    if (stats.seller > 0) {
      const lv = e.vendedor.levels[stats.seller - 1];
      out.push([lv.serve_customer_s, lv.serve_item_s]);
    }
    if (out.length === 0) return null;
    return [Math.min(...out.map(o => o[0])), Math.min(...out.map(o => o[1]))];
  }
  const lvl = stats.hires.cajera ?? 0;
  if (lvl <= 0 || r >= stats.registers) return null;
  const lv = e.cajera.levels[lvl - 1];
  return [lv.serve_customer_s, lv.serve_item_s];
}

/** Termina la venta de un cliente: combo, propina y cuenta de la hora pico. */
function complete(state: State, data: GameData, c: Customer): void {
  c.phase = 'leaving';
  c.serving = false;
  state.stats.sales++;
  const cfg = data.balance.rush;
  const fast = c.patience / c.patienceMax > cfg.combo.fast_threshold;
  if (fast) bumpCombo(state, data); else state.combo.t = 0;
  if (rushActive(state)) state.rush.served++;
  const tip = Math.round(c.spent * cfg.combo.tip_per_level * state.combo.n) + (rushActive(state) ? cfg.tip_coins : 0);
  if (tip > 0) {
    state.groundCoins += tip;
    state.earned += tip;
    state.rush.tips += rushActive(state) ? tip : 0;
    state.events.push({ t: 'tip', customerId: c.id, coins: tip, combo: state.combo.n });
  }
}

/** Atiende a los primeros de la fila: una caja por cliente (la 1 la llevas tú o la vendedora; la 2 y la 3, el cajero). */
function serve(state: State, data: GameData, stats: Stats, dt: number): void {
  const q = queueOf(state);
  const subBelow = data.balance.firewood.substitute_when_patience_below;
  let reserve: Reserve | null = null;
  for (let r = 0; r < stats.registers; r++) {
    const c = q[r];
    // La clienta de la bufanda no toma nada: espera un momento en la caja 0, deja una moneda y se va (sin jugador ni
    // vendedora). Solo ocupa esa caja: las demás siguen atendiendo mientras ella camina o espera.
    if (c !== undefined && c.scarf && r === 0) {
      if (c.phase !== 'waiting') { state.regT[0] = 0; continue; }
      state.regT[0] += dt;
      if (state.regT[0] >= data.layout.customers.scarf_pause_s) {
        const coins = data.balance.customers.scarf_coin;
        state.groundCoins += coins;
        state.earned += coins;
        c.phase = 'leaving';
        state.regT[0] = 0;
        state.events.push({ t: 'scarf_coin', customerId: c.id, coins });
      }
      continue;
    }
    if (c === undefined || c.scarf || c.phase !== 'waiting') { state.regT[r] = 0; if (c) c.serving = false; continue; }
    const rate = rates(state, data, stats, r);
    if (!rate) { state.regT[r] = 0; c.serving = false; continue; }
    reserve ??= currentReserve(state, data);
    let item = nextSale(state, data, c.cat, reserve);
    // El cliente se conforma: si lo que pidió no hay y ya perdió paciencia, acepta la otra categoría.
    if (!item && c.patience / c.patienceMax < subBelow) {
      const other: Category = c.cat === 'firewood' ? 'meat' : 'firewood';
      if (sellableCount(state, data, other, reserve) > 0) { c.cat = other; item = nextSale(state, data, other, reserve); }
    }
    c.serving = item !== null;
    if (!item) { state.regT[r] = Math.min(state.regT[r], rate[1]); continue; }
    state.regT[r] += dt;
    if (!c.opened) {
      if (state.regT[r] < rate[0]) continue;
      state.regT[r] -= rate[0];
      c.opened = true;
    }
    while (state.regT[r] >= rate[1] && c.served < c.wants) {
      const it = nextSale(state, data, c.cat, reserve);
      if (!it) break;
      state.regT[r] -= rate[1];
      state.stock[it]--;
      if (state.stock[it] <= 0) delete state.stock[it];
      const coins = salePrice(data, stats, it);
      state.groundCoins += coins;
      state.earned += coins;
      c.spent += coins;
      c.served++;
      state.idleT = 0;
      state.events.push({ t: 'sale', customerId: c.id, coins, item: it });
    }
    if (c.served >= c.wants) complete(state, data, c);
  }
}

/** Las monedas apiladas las recoge el jugador al pasar; con vendedora suben solas (balance.shop.auto_collect_with_seller). */
function pickCoins(state: State, data: GameData, stats: Stats): void {
  if (state.groundCoins <= 0) return;
  const c = data.layout.counter;
  const auto = data.balance.shop.auto_collect_with_seller && stats.seller > 0;
  if (!auto && dist(state.player.x, state.player.y, c.coin_x, c.coin_y) > data.balance.player.coin_pickup_range) return;
  const amount = state.groundCoins;
  state.coins += amount;
  state.groundCoins = 0;
  state.idleT = 0;
  state.events.push({ t: 'coins', amount });
}

export function updateShop(state: State, data: GameData, stats: Stats, dt: number): void {
  dropAll(state, data, stats, dt);
  updateCustomers(state, data, stats, dt);
  serve(state, data, stats, dt);
  pickCoins(state, data, stats);
}
