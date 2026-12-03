// Empleados de la zona 3 en adelante, trabajando a la vista (design/economia-v2.md §6). Lógica pura.
// La vendedora y el cajero no son figuras que caminen: son niveles del mostrador (mostrador.ts) que el dibujo pinta en su caja.
// Aquí viven los que se mueven por el mundo:
//   leñador y cazadora: seek -> walk -> work -> (return si la carga está llena) -> seek; rest si el almacén ya está lleno
//   carretero:          wait -> down -> unload -> up -> wait (recoge lo que dejas en el puesto de acopio y lo baja a la base por su carril)
// Los empleados NO sueltan cartas: ninguna de sus acciones llama a registerAction.
import { addStock, sellableCount } from './almacen';
import { dist } from './estado';
import { currentReserve } from './mostrador';
import type { Animal, Employee, EmployeeKind, GameData, Item, State, Stats, Tree, WorkerCfg } from './tipos';

const KINDS: EmployeeKind[] = ['lenador', 'cazador', 'carretero'];

function workerCfg(data: GameData, kind: 'lenador' | 'cazador'): WorkerCfg {
  return data.balance.employees[kind];
}

/** Cuántos trabajadores de cada tipo hay según el nivel contratado. */
export function workersOf(data: GameData, stats: Stats, kind: EmployeeKind): number {
  const lvl = stats.hires[kind] ?? 0;
  if (lvl <= 0) return 0;
  const levels = data.balance.employees[kind].levels;
  return levels[Math.min(lvl, levels.length) - 1].workers;
}

/** Crea los empleados que faltan (al contratar o subir de nivel) en el círculo donde se contrataron. */
export function syncEmployees(state: State, data: GameData, stats: Stats): void {
  for (const kind of KINDS) {
    const want = workersOf(data, stats, kind);
    const have = state.employees.filter(e => e.kind === kind).length;
    const pos = data.layout.upgrade_circles[kind] ?? data.layout.counter;
    for (let i = have; i < want; i++) {
      let spawnDx = data.balance.employees.shared.spawn_dx;
      let x = Array.isArray(pos) ? pos[0] : data.layout.counter.stand_x;
      let y = Array.isArray(pos) ? pos[1] : data.layout.counter.stand_y;
      if (kind === 'carretero') {
        const sitios = data.layout.landmarks.drop_wait;
        [x, y] = sitios[Math.min(i, sitios.length - 1)];
        spawnDx = 0;
      }
      state.employees.push({
        id: state.nextEmployeeId++, kind, idx: i, x: x + i * spawnDx, y, face: 1,
        phase: kind === 'carretero' ? 'wait' : 'seek', seg: 0, target: 0, hitT: 0, chaseT: 0, t: 0, carry: [],
      });
    }
  }
}

function move(e: Employee, tx: number, ty: number, speed: number, dt: number): number {
  const d = dist(e.x, e.y, tx, ty);
  if (d > 0.001) {
    const k = Math.min(1, (speed * dt) / d);
    e.x += (tx - e.x) * k;
    e.y += (ty - e.y) * k;
    if (Math.abs(tx - e.x) > 0.5) e.face = tx > e.x ? 1 : -1;
  }
  return dist(e.x, e.y, tx, ty);
}

interface Goal { kind: 'tree' | 'animal'; id: number; x: number; y: number; yieldN: number }

function findGoal(state: State, data: GameData, e: Employee, zone: number, target: string): Goal | null {
  const claimed = new Set(state.employees.filter(o => o.id !== e.id && o.kind === e.kind && o.phase !== 'rest').map(o => o.target));
  let best: Goal | null = null;
  let bestD = Infinity;
  const consider = (g: Goal): void => {
    const d = dist(e.x, e.y, g.x, g.y);
    if (d < bestD) { best = g; bestD = d; }
  };
  for (const t of state.trees) {
    if (t.alive && t.zone === zone && t.kind === target && !claimed.has(t.id)) {
      consider({ kind: 'tree', id: t.id, x: t.x, y: t.y, yieldN: data.balance.trees[t.kind].wood });
    }
  }
  for (const a of state.animals) {
    if (a.alive && a.zone === zone && a.kind === target && !claimed.has(a.id)) {
      consider({ kind: 'animal', id: a.id, x: a.x, y: a.y, yieldN: data.balance.animals[a.kind].meat });
    }
  }
  return best;
}

function lookup(state: State, e: Employee, kind: 'tree' | 'animal'): Tree | Animal | undefined {
  return kind === 'tree' ? state.trees.find(t => t.id === e.target) : state.animals.find(a => a.id === e.target);
}

function updateWorker(state: State, data: GameData, stats: Stats, e: Employee, dt: number): void {
  const kind = e.kind as 'lenador' | 'cazador';
  const cfg = workerCfg(data, kind);
  const lvl = cfg.levels[Math.min(stats.hires[kind] ?? 1, cfg.levels.length) - 1];
  const zone = Number((lvl.work_zone ?? cfg.work_zone).replace('zone_', ''));
  const target = lvl.target ?? cfg.target;
  const cat = kind === 'lenador' ? 'firewood' : 'meat';
  const cap = cat === 'firewood' ? data.balance.firewood.storage.employee_cap_firewood : data.balance.firewood.storage.employee_cap_meat;
  const dep = data.layout.counter;
  const goalKind: 'tree' | 'animal' = kind === 'lenador' ? 'tree' : 'animal';

  switch (e.phase) {
    case 'rest':
      e.t -= dt;
      if (e.t <= 0) e.phase = 'seek';
      break;
    case 'seek': {
      // Cuenta lo vendible: lo apartado para puertas y ofrenda no ocupa el tope (la tienda se quedaría sin qué vender).
      if (sellableCount(state, data, cat, currentReserve(state, data)) >= cap && e.carry.length === 0) { e.phase = 'rest'; e.t = data.balance.employees.shared.recheck_s; break; }
      const g = findGoal(state, data, e, zone, target);
      if (!g) {
        if (e.carry.length > 0) { e.phase = 'return'; break; }
        e.phase = 'rest'; e.t = data.balance.employees.shared.recheck_s;
        break;
      }
      if (e.carry.length + g.yieldN > lvl.carry) { e.phase = 'return'; break; }
      e.target = g.id;
      e.phase = 'walk';
      break;
    }
    case 'walk': {
      const ent = lookup(state, e, goalKind);
      if (!ent || !ent.alive) { e.phase = 'seek'; break; }
      const d = move(e, ent.x, ent.y, cfg.walk_speed, dt);
      if (d <= cfg.approach_px) {
        e.phase = 'work';
        e.hitT = cfg.hit_interval_s;
        e.chaseT = goalKind === 'animal' ? (cfg.chase_s ?? 0) : 0;
      }
      break;
    }
    case 'work': {
      const ent = lookup(state, e, goalKind);
      if (!ent || !ent.alive) { e.phase = 'seek'; break; }
      e.face = ent.x >= e.x ? 1 : -1;
      if (e.chaseT > 0) { e.chaseT -= dt; break; }
      e.hitT -= dt;
      if (e.hitT > 0) break;
      e.hitT += cfg.hit_interval_s;
      ent.hp -= lvl.damage;
      state.events.push({ t: 'hit', kind: goalKind, id: ent.id, x: ent.x, y: ent.y, face: e.face, by: 'emp' });
      if (ent.hp > 0) break;
      ent.alive = false;
      if (goalKind === 'tree') {
        const tc = data.balance.trees[(ent as Tree).kind];
        for (let i = 0; i < tc.wood; i++) e.carry.push(tc.item);
        (ent as Tree).respawnT = tc.respawn_s;
        state.events.push({ t: 'felled', id: ent.id, x: ent.x, y: ent.y, wood: tc.wood, by: 'emp' });
      } else {
        const ac = data.balance.animals[(ent as Animal).kind];
        for (let i = 0; i < ac.meat; i++) e.carry.push(ac.meat_type);
        (ent as Animal).respawnT = ac.respawn_s;
        state.events.push({ t: 'caught', id: ent.id, x: ent.x, y: ent.y, item: ac.meat_type, n: ac.meat, by: 'emp' });
      }
      e.phase = 'seek';
      break;
    }
    case 'return': {
      const d = move(e, dep.deposit_x, dep.deposit_y, cfg.walk_speed, dt);
      if (d <= data.balance.employees.shared.arrive_px) {
        for (const item of e.carry) addStock(state, item);
        e.carry = [];
        e.phase = 'seek';
      }
      break;
    }
    default:
      e.phase = 'seek';
  }
}

/** Ruta del carretero `idx` por tramos: sale de su sitio de espera, baja por el carril de bajada y llega al muelle (`up` = false); la de vuelta usa el carril de subida. El primer punto es el de partida. */
export function rutaCarretero(data: GameData, idx: number, up: boolean): [number, number][] {
  const lm = data.layout.landmarks;
  const sitio = lm.drop_wait[Math.min(Math.max(idx, 0), lm.drop_wait.length - 1)];
  const dock = lm.cart_dock;
  if (!up) return [[sitio[0], sitio[1]], [lm.cart_lane_down_x, sitio[1]], [lm.cart_lane_down_x, dock[1]], [dock[0], dock[1]]];
  return [[dock[0], dock[1]], [lm.cart_lane_up_x, dock[1]], [lm.cart_lane_up_x, sitio[1]], [sitio[0], sitio[1]]];
}

/** Avanza por la ruta a velocidad real; `e.seg` es el punto al que va. Devuelve true al llegar al final. */
function recorre(e: Employee, ruta: [number, number][], speed: number, dt: number): boolean {
  let rem = speed * dt;
  while (e.seg < ruta.length) {
    const [tx, ty] = ruta[e.seg];
    const d = dist(e.x, e.y, tx, ty);
    if (Math.abs(tx - e.x) > 0.5) e.face = tx > e.x ? 1 : -1;
    if (d <= rem) { e.x = tx; e.y = ty; rem -= d; e.seg++; continue; }
    e.x += ((tx - e.x) / d) * rem;
    e.y += ((ty - e.y) / d) * rem;
    return false;
  }
  return true;
}

/** El que lleva más tiempo esperando (empate: el de menor idx) es el único que carga. */
function turnoDeCarga(state: State): Employee | null {
  let head: Employee | null = null;
  for (const o of state.employees) {
    if (o.kind !== 'carretero' || o.phase !== 'wait') continue;
    if (!head || o.t > head.t + 1e-9 || (Math.abs(o.t - head.t) <= 1e-9 && o.idx < head.idx)) head = o;
  }
  return head;
}

/** Margen bajo el sitio de espera más bajo donde el que sube ya cruza el carril de bajada. */
const CRUCE_PX = 30;

/** Otro carretero baja por la zona de espera, donde la entrada de quien sube cruzaría su carril. */
function cruceOcupado(state: State, data: GameData): boolean {
  const yTope = Math.max(...data.layout.landmarks.drop_wait.map(q => q[1])) + CRUCE_PX;
  return state.employees.some(o => o.kind === 'carretero' && o.phase === 'down' && o.y <= yTope);
}

// Campos del carretero: t = tiempo esperando en el sitio; hitT = cuenta de carga (desde la primera pieza); chaseT = tiempo desde que salió.
function updateCarretero(state: State, data: GameData, e: Employee, dt: number): void {
  const cfg = data.balance.employees.carretero;
  switch (e.phase) {
    case 'wait': {
      const sitio = data.layout.landmarks.drop_wait;
      const p = sitio[Math.min(e.idx, sitio.length - 1)];
      e.x = p[0]; e.y = p[1];
      e.t += dt;
      if (turnoDeCarga(state) !== e) { e.hitT = 0; break; }
      // Separación mínima: nadie sale hasta que el anterior lleve min_gap_s en camino.
      // Y nadie sale mientras otro termina de subir por esa zona: las horizontales de entrada cruzan el carril de bajada.
      const yTope = Math.max(...sitio.map(q => q[1])) + CRUCE_PX;
      const bloqueado = state.employees.some(o => o !== e && o.kind === 'carretero'
        && ((o.phase === 'down' && o.chaseT < cfg.min_gap_s) || (o.phase === 'up' && o.y <= yTope)));
      if (state.dropBox.length === 0 || bloqueado) { e.hitT = 0; break; }
      e.hitT += dt;
      if (e.hitT >= cfg.load_wait_s || state.dropBox.length >= cfg.carry) {
        e.carry = state.dropBox.splice(0, cfg.carry);
        state.events.push({ t: 'cart_load', id: e.id, n: e.carry.length, x: e.x, y: e.y });
        e.phase = 'down'; e.seg = 1; e.t = 0; e.hitT = 0; e.chaseT = 0;
      }
      break;
    }
    case 'down':
      e.chaseT += dt;
      if (recorre(e, rutaCarretero(data, e.idx, false), cfg.walk_speed, dt)) { e.phase = 'unload'; e.t = 0; }
      break;
    case 'unload':
      e.t += dt;
      if (e.t >= cfg.unload_s) {
        for (const item of e.carry) addStock(state, item);
        state.events.push({ t: 'cart_unload', id: e.id, n: e.carry.length, x: e.x, y: e.y });
        e.carry = [];
        e.phase = 'up'; e.seg = 1; e.t = 0;
      }
      break;
    case 'up':
      if (e.seg === 3 && cruceOcupado(state, data)) break; // espera en el carril de subida: la entrada cruza el carril de bajada
      if (recorre(e, rutaCarretero(data, e.idx, true), cfg.walk_speed, dt)) { e.phase = 'wait'; e.seg = 0; e.t = 0; e.hitT = 0; }
      break;
    default:
      e.phase = 'wait';
  }
}

export function updateEmployees(state: State, data: GameData, stats: Stats, dt: number): void {
  syncEmployees(state, data, stats);
  for (const e of state.employees) {
    if (e.kind === 'carretero') updateCarretero(state, data, e, dt);
    else updateWorker(state, data, stats, e, dt);
  }
}

/** Cuántos empleados con figura están trabajando y cuántos hay (píldora "Empleados" del HUD). Cuenta también a la vendedora y al cajero. */
export function workingCount(state: State, data: GameData): { working: number; total: number } {
  const stats = deriveHires(state, data);
  const fixed = (stats.vendedor ? 1 : 0) + (stats.cajera ? stats.cajera : 0);
  const walkers = state.employees;
  const working = walkers.filter(e => e.phase !== 'rest' && !(e.kind === 'carretero' && e.phase === 'wait')).length;
  return { working: working + fixed, total: walkers.length + fixed };
}

function deriveHires(state: State, data: GameData): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of state.upgrades.bought) {
    const up = data.balance.upgrades.find(u => u.id === id);
    const e = up?.effect;
    if (!e) continue;
    if (typeof e.hire === 'string') out[e.hire] = 1;
    if (typeof e.employee_level === 'string') out[e.employee_level] = (out[e.employee_level] ?? 0) + 1;
  }
  return out;
}

export type { Item };
