// Guardado: serializar y deserializar el estado completo (clave bosque.save.v2, design/ux.md §5, spec-v2).
//
// El texto guardado NO es de confianza: el localStorage se comparte con cualquier otra página del
// mismo origen, y cualquiera puede editarlo. Por eso deserialize no devuelve el objeto leído:
// arma un estado NUEVO campo por campo, con tipos, rangos, longitudes y claves conocidas.
// Lo que no pasa se descarta entero (null) y el juego empieza una partida nueva.
// Un guardado de la v1 (clave bosque.save.v1) no se lee: se descarta sin error (ver main.ts).
import { arenaUnlocked, normalizarPeleaCargada } from './arena';
import { derive, deepestZone, lastWalkZone, zoneNumber, zoneSlots } from './estado';
import { totalPaid } from './mejoras';
import type {
  Animal, ArenaState, Customer, Employee, GameData, Item, Progress, State, Tree,
} from './tipos';

export const SAVE_KEY = 'bosque.save.v2';
export const OLD_SAVE_KEY = 'bosque.save.v1';
export const SAVE_BACKUP_KEY = 'bosque.save.backup';
export const SAVE_VERSION = 2;

// Límites de seguridad de la validación (no son valores de juego): cotas holgadas que una
// partida real nunca alcanza y que impiden que un guardado manipulado cuelgue la página.
/** Largo máximo del texto guardado; una partida real pesa unos pocos KB. */
export const MAX_SAVE_CHARS = 300_000;
const MAX_ENTITIES = 256; // árboles o animales
const MAX_CUSTOMERS = 64;
const MAX_EMPLOYEES = 16;
const MAX_COUNT = 1e9; // monedas, contadores, ids
const MAX_STOCK = 1e6; // piezas de un recurso en el almacén
const MAX_TIME = 1e9; // segundos
const MAX_TICK = 1e12;
const COORD_MARGIN = 1000; // píxeles fuera del mundo que se toleran (los clientes entran desde fuera)

/** Texto JSON de la partida. Los eventos pendientes del paso son efímeros y no se guardan. */
export function serialize(state: State): string {
  return JSON.stringify({ version: SAVE_VERSION, state: { ...state, mode: state.mode === 'final' ? 'play' : state.mode, final: undefined, events: [] } });
}

class Invalido extends Error {}
const fail = (): never => { throw new Invalido(); };

const PROHIBIDAS: readonly string[] = ['__proto__', 'constructor', 'prototype'];

/** Un objeto plano con exactamente las claves dadas: ni de más, ni de menos, ni heredadas. */
function obj(v: unknown, keys: readonly string[]): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail();
  const own = Object.keys(v);
  for (const k of own) if (PROHIBIDAS.includes(k) || !keys.includes(k)) return fail();
  for (const k of keys) if (!Object.hasOwn(v, k)) return fail();
  return v as Record<string, unknown>;
}

/** Un diccionario cuyas claves salen de una lista permitida y cuyos valores valida `f`. */
function dict<T>(v: unknown, allowed: readonly string[], f: (x: unknown) => T): Record<string, T> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail();
  const out: Record<string, T> = {};
  for (const k of Object.keys(v)) {
    if (PROHIBIDAS.includes(k) || !allowed.includes(k)) return fail();
    out[k] = f((v as Record<string, unknown>)[k]);
  }
  return out;
}

function num(v: unknown, lo: number, hi: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) return fail();
  return v;
}

function int(v: unknown, lo: number, hi: number): number {
  if (!Number.isInteger(v)) return fail();
  return num(v, lo, hi);
}

function bool(v: unknown): boolean {
  if (typeof v !== 'boolean') return fail();
  return v;
}

function oneOf<T extends string | number>(v: unknown, options: readonly T[]): T {
  if (!options.includes(v as T)) return fail();
  return v as T;
}

function arr(v: unknown, max: number): unknown[] {
  if (!Array.isArray(v) || v.length > max) return fail();
  return v;
}

/** Una lista de exactamente n elementos. */
function fixed(v: unknown, n: number): unknown[] {
  if (!Array.isArray(v) || v.length !== n) return fail();
  return v;
}

const face = (v: unknown): 1 | -1 => oneOf(v, [1, -1] as const);

function unique<T>(list: T[]): T[] {
  if (new Set(list).size !== list.length) return fail();
  return list;
}

const STATE_KEYS = [
  'mode', 't', 'tick', 'seed', 'rng', 'resumeT', 'player', 'carry', 'coins', 'groundCoins', 'earned', 'stock', 'regT',
  'customers', 'nextCustomerId', 'spawnT', 'spawned', 'scarfPending', 'trees', 'animals', 'upgrades', 'cards', 'stats',
  'world', 'rush', 'combo', 'sinceBuyT', 'employees', 'nextEmployeeId', 'dropBox', 'arena', 'celebration', 'idleT',
  'settings', 'events',
] as const;

/** Un pago parcial: las claves de los recursos salen de las que cobra esa puerta. */
function progreso(v: unknown, coinsMax: number, itemMax: Record<string, number>): Progress {
  const o = obj(v, ['coins', 'items', 'accC', 'acc']);
  const keys = Object.keys(itemMax);
  return {
    coins: int(o.coins, 0, coinsMax),
    // Lo pagado de un recurso nunca pasa de lo que cobra la puerta.
    items: Object.fromEntries(Object.entries(dict(o.items, keys, x => x)).map(([k, x]) => [k, int(x, 0, itemMax[k])])),
    accC: num(o.accC, 0, 1),
    acc: dict(o.acc, keys, x => num(x, 0, 1)),
  };
}

function validar(raw: unknown, data: GameData): State {
  const b = data.balance;
  const top = obj(raw, ['version', 'state']);
  if (top.version !== SAVE_VERSION) return fail();
  const s = obj(top.state, STATE_KEYS);

  // Lo que se permite sale de los datos del juego.
  const upgradeIds = b.upgrades.map(u => u.id);
  const cardIds = data.cartas.map(c => c.id);
  const zones = Object.keys(b.zones).map(zoneNumber);
  const treeKinds = Object.keys(b.trees);
  const animalKinds = Object.keys(b.animals);
  const items = Object.keys(b.resources) as Item[];
  const empKinds = ['lenador', 'cazador', 'carretero'] as const;
  let maxCarry = b.player.carry_capacity;
  for (const u of b.upgrades) if (typeof u.effect.carry_capacity === 'number') maxCarry = Math.max(maxCarry, u.effect.carry_capacity);
  const maxEmpCarry = Math.max(b.employees.carretero.carry, ...b.employees.lenador.levels.map(l => l.carry), ...b.employees.cazador.levels.map(l => l.carry));

  const x = (v: unknown): number => num(v, -COORD_MARGIN, b.world.width + COORD_MARGIN);
  const y = (v: unknown): number => num(v, -COORD_MARGIN, b.world.height + COORD_MARGIN);
  const time = (v: unknown): number => num(v, -MAX_TIME, MAX_TIME);
  const count = (v: unknown): number => int(v, 0, MAX_COUNT);

  const p = obj(s.player, ['x', 'y', 'face', 'moving', 'hitT', 'dropT', 'stunT']);
  const player: State['player'] = {
    x: num(p.x, 0, b.world.width), y: num(p.y, 0, b.world.height), face: face(p.face), moving: bool(p.moving),
    hitT: time(p.hitT), dropT: time(p.dropT), stunT: num(p.stunT, 0, MAX_TIME),
  };

  const carry = arr(s.carry, maxCarry).map(i => oneOf(i, items));
  const stock = dict(s.stock, items, v => int(v, 0, MAX_STOCK));
  const regT = fixed(s.regT, 3).map(v => num(v, 0, MAX_TIME));

  const customers = arr(s.customers, MAX_CUSTOMERS).map((v): Customer => {
    const o = obj(v, ['id', 'x', 'y', 'cat', 'wants', 'served', 'phase', 'variant', 'scarf', 'face', 'patience', 'patienceMax', 'opened', 'serving', 'angry', 'spent']);
    const maxWants = Math.max(...Object.values(b.zones).map(z => z.buy_max));
    const wants = int(o.wants, 0, maxWants);
    return {
      id: count(o.id), x: x(o.x), y: y(o.y), cat: oneOf(o.cat, ['firewood', 'meat'] as const), wants, served: int(o.served, 0, wants),
      phase: oneOf(o.phase, ['arriving', 'waiting', 'leaving'] as const),
      variant: int(o.variant, 0, data.layout.customers.variants - 1), scarf: bool(o.scarf), face: face(o.face),
      patience: num(o.patience, -MAX_TIME, MAX_TIME), patienceMax: num(o.patienceMax, 0, MAX_TIME),
      opened: bool(o.opened), serving: bool(o.serving), angry: bool(o.angry), spent: count(o.spent),
    };
  });
  unique(customers.map(k => k.id));

  const trees = arr(s.trees, MAX_ENTITIES).map((v): Tree => {
    const o = obj(v, ['id', 'kind', 'x', 'y', 'hp', 'alive', 'respawnT', 'zone', 'variant']);
    const kind = oneOf(o.kind, treeKinds);
    return {
      id: count(o.id), kind, x: x(o.x), y: y(o.y), hp: num(o.hp, -MAX_COUNT, b.trees[kind].hp), alive: bool(o.alive),
      respawnT: time(o.respawnT), zone: oneOf(o.zone, zones), variant: int(o.variant, 0, data.layout.placement.tree_variants - 1),
    };
  });
  unique(trees.map(k => k.id));

  const animals = arr(s.animals, MAX_ENTITIES).map((v): Animal => {
    const o = obj(v, ['id', 'kind', 'x', 'y', 'homeX', 'homeY', 'hp', 'alive', 'respawnT', 'fleeT', 'fx', 'fy', 'face', 'zone', 'stunCd']);
    const kind = oneOf(o.kind, animalKinds);
    return {
      id: count(o.id), kind, x: x(o.x), y: y(o.y), homeX: x(o.homeX), homeY: y(o.homeY),
      hp: num(o.hp, -MAX_COUNT, b.animals[kind].hp), alive: bool(o.alive), respawnT: time(o.respawnT),
      fleeT: time(o.fleeT), fx: num(o.fx, -2, 2), fy: num(o.fy, -2, 2), face: face(o.face), zone: oneOf(o.zone, zones),
      stunCd: num(o.stunCd, 0, MAX_TIME),
    };
  });
  unique(animals.map(k => k.id));

  const u = obj(s.upgrades, ['bought', 'progress']);
  const bought = unique(arr(u.bought, upgradeIds.length).map(id => oneOf(id, upgradeIds)));
  const progress = dict(u.progress, upgradeIds, v => v);
  const progressOut: Record<string, Progress> = {};
  for (const id of Object.keys(progress)) {
    const up = b.upgrades.find(k => k.id === id)!;
    const itemMax: Record<string, number> = { ...(up.items ?? {}) };
    if (up.wood > 0 && up.wood_item) itemMax[up.wood_item] = up.wood;
    progressOut[id] = progreso(progress[id], up.coins, itemMax);
  }

  const k = obj(s.cards, ['found', 'sinceDropT', 'actions', 'loot', 'open', 'eligActions', 'jitter']);
  const found = unique(arr(k.found, cardIds.length).map(id => oneOf(id, cardIds)));
  let loot: State['cards']['loot'] = null;
  if (k.loot !== null) {
    const o = obj(k.loot, ['id', 'x', 'y']);
    loot = { id: oneOf(o.id, cardIds), x: x(o.x), y: y(o.y) };
  }
  const open = k.open === null ? null : oneOf(k.open, cardIds);
  // Las cartas se encuentran en orden: el sobre del suelo es la siguiente y la abierta es la última encontrada.
  if (found.some((id, i) => id !== i + 1)) return fail();
  if (loot !== null && loot.id !== found.length + 1) return fail();
  if (open !== null && open !== found[found.length - 1]) return fail();
  const jitter = fixed(k.jitter, b.card_drops.cards.length).map(v => num(v, 0.5, 1.5));

  const st = obj(s.stats, ['trees', 'animals', 'sales', 'angry', 'kills', 'zoneActions', 'zoneKills']);
  const stats: State['stats'] = {
    trees: count(st.trees), animals: count(st.animals), sales: count(st.sales), angry: count(st.angry),
    kills: dict(st.kills, animalKinds, v => count(v)),
    zoneActions: fixed(st.zoneActions, zoneSlots(data)).map(count), zoneKills: fixed(st.zoneKills, zoneSlots(data)).map(count),
  };

  const w = obj(s.world, ['deepest', 'earnedAt']);
  const world: State['world'] = { deepest: int(w.deepest, 1, lastWalkZone(data)), earnedAt: fixed(w.earnedAt, zoneSlots(data)).map(count) };

  const r = obj(s.rush, ['phase', 't', 'nextAt', 'count', 'served', 'tips', 'lost', 'best', 'last']);
  let last: State['rush']['last'] = null;
  if (r.last !== null) {
    const o = obj(r.last, ['served', 'tips', 'best', 'lost']);
    last = { served: count(o.served), tips: count(o.tips), best: count(o.best), lost: count(o.lost) };
  }
  const rush: State['rush'] = {
    phase: oneOf(r.phase, ['idle', 'warning', 'active', 'summary'] as const), t: num(r.t, 0, MAX_TIME), nextAt: time(r.nextAt),
    count: count(r.count), served: count(r.served), tips: count(r.tips), lost: count(r.lost), best: count(r.best), last,
  };

  const cb = obj(s.combo, ['n', 't', 'best']);
  const combo: State['combo'] = { n: int(cb.n, 0, b.rush.combo.max), t: num(cb.t, 0, MAX_TIME), best: int(cb.best, 0, b.rush.combo.max) };

  const employees = arr(s.employees, MAX_EMPLOYEES).map((v): Employee => {
    const o = obj(v, ['id', 'kind', 'idx', 'x', 'y', 'face', 'phase', 'target', 'hitT', 'chaseT', 't', 'carry']);
    return {
      id: count(o.id), kind: oneOf(o.kind, empKinds), idx: int(o.idx, 0, MAX_EMPLOYEES), x: x(o.x), y: y(o.y), face: face(o.face),
      phase: oneOf(o.phase, ['seek', 'walk', 'work', 'return', 'rest', 'wait', 'down', 'up'] as const),
      target: count(o.target), hitT: time(o.hitT), chaseT: time(o.chaseT), t: time(o.t),
      carry: arr(o.carry, maxEmpCarry).map(i => oneOf(i, items)),
    };
  });
  unique(employees.map(e => e.id));
  const dropBox = arr(s.dropBox, b.employees.carretero.box_cap).map(i => oneOf(i, items));

  const a = obj({ terminado: false, ...(s.arena as object) }, ['paid', 'progress', 'deaths', 'inside', 'won', 'cabinAt', 'terminado']);
  const arena: ArenaState = {
    paid: bool(a.paid),
    progress: progreso(a.progress, 0, b.arena.entry.items),
    deaths: count(a.deaths), inside: bool(a.inside), won: bool(a.won),
    cabinAt: a.cabinAt === null ? null : count(a.cabinAt), terminado: bool(a.terminado),
  };
  if (arena.terminado && !arena.won) return fail();
  if (arena.cabinAt !== null && arena.cabinAt > arena.deaths) return fail();
  if (arena.inside && arena.won) return fail();

  const settings = obj(s.settings, ['muted']);
  arr(s.events, 0); // los eventos no se guardan: solo se acepta la lista vacía

  // El modo: pausa, diario, cuenta y celebración se cargan como juego en curso. Una carta abierta es una carta
  // ya encontrada. El modo arena solo vale con la pelea marcada como en curso, y al final se normaliza (la pelea no se guarda).
  let mode = oneOf(s.mode, ['play', 'card', 'diary', 'pause', 'resume', 'zone', 'arena'] as const);
  if (mode === 'diary' || mode === 'pause' || mode === 'resume' || mode === 'zone') mode = 'play';
  if ((mode === 'card') !== (open !== null)) return fail();
  if (open !== null && !found.includes(open)) return fail();
  if ((mode === 'arena') !== arena.inside) return fail();
  if (s.celebration !== null) {
    const o = obj(s.celebration, ['zone', 't']);
    oneOf(o.zone, zones);
    num(o.t, 0, MAX_TIME);
  }
  num(s.resumeT, 0, MAX_TIME);

  const out: State = {
    mode, t: num(s.t, 0, MAX_TIME), tick: int(s.tick, 0, MAX_TICK),
    seed: num(s.seed, -Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), rng: int(s.rng, -(2 ** 31), 2 ** 31 - 1),
    resumeT: 0, player, carry, coins: count(s.coins), groundCoins: count(s.groundCoins), earned: count(s.earned),
    stock, regT, customers, nextCustomerId: count(s.nextCustomerId), spawnT: time(s.spawnT), spawned: count(s.spawned),
    scarfPending: bool(s.scarfPending), trees, animals, upgrades: { bought, progress: progressOut },
    cards: { found, sinceDropT: num(k.sinceDropT, 0, MAX_TIME), actions: count(k.actions), loot, open, eligActions: count(k.eligActions), jitter },
    stats, world, rush, combo, sinceBuyT: num(s.sinceBuyT, 0, MAX_TIME), employees, nextEmployeeId: count(s.nextEmployeeId), dropBox, arena,
    celebration: null, final: null, idleT: num(s.idleT, 0, MAX_TIME), settings: { muted: bool(settings.muted) }, events: [],
  };
  // La arena pagada, dentro o ganada exige la escopeta y la carta de la puerta leída; pagada, la ofrenda no queda a medias.
  if ((arena.paid || arena.inside || arena.won) && !arenaUnlocked(out, data)) return fail();
  if (arena.paid && totalPaid(arena.progress) > 0) return fail();
  // Coherencia: la zona más honda guardada es la que dicen las mejoras compradas.
  if (out.world.deepest !== Math.min(lastWalkZone(data), deepestZone(derive(out, data)))) return fail();
  // La pelea no se guarda (decisión 14): con la pelea a medias se carga con la entrada pagada y sin caída nueva.
  normalizarPeleaCargada(out, data);
  return out;
}

/**
 * Devuelve un estado nuevo armado desde el texto guardado, o null si el texto está dañado,
 * es de otra versión o trae cualquier cosa fuera de lo esperado. Nunca lanza.
 */
export function deserialize(text: string, data: GameData): State | null {
  if (typeof text !== 'string' || text.length > MAX_SAVE_CHARS) return null;
  try {
    return validar(JSON.parse(text), data);
  } catch {
    return null;
  }
}
