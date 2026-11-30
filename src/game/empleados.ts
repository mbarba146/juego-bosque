// Empleados de la zona 3 en adelante, trabajando a la vista (design/economia-v2.md §6). Lógica pura.
// La vendedora y el cajero no son figuras que caminen: son niveles del mostrador (mostrador.ts) que el dibujo pinta en su caja.
// Aquí viven los que se mueven por el mundo:
//   leñador y cazadora: seek -> walk -> work -> (return si la carga está llena) -> seek; rest si el almacén ya está lleno
//   carretero:          wait -> down -> up -> wait (recoge lo que dejas en el puesto de acopio y lo baja a la base)
// Los empleados NO sueltan cartas: ninguna de sus acciones llama a registerAction.
import { addStock, sellableCount } from './almacen';
import { clamp, dist } from './estado';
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
      const x = Array.isArray(pos) ? pos[0] : data.layout.counter.stand_x;
      const y = Array.isArray(pos) ? pos[1] : data.layout.counter.stand_y;
      state.employees.push({
        id: state.nextEmployeeId++, kind, idx: i, x: x + i * data.balance.employees.shared.spawn_dx, y, face: 1,
        phase: kind === 'carretero' ? 'wait' : 'seek', target: 0, hitT: 0, chaseT: 0, t: 0, carry: [],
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

function updateCarretero(state: State, data: GameData, e: Employee, dt: number): void {
  const cfg = data.balance.employees.carretero;
  const box = data.layout.landmarks.drop_box;
  const dep = data.layout.counter;
  const trip = cfg.trip_px / cfg.walk_speed;
  switch (e.phase) {
    case 'wait':
      e.x = box[0]; e.y = box[1];
      // Espera load_wait_s tras la primera pieza (o a tener la carreta llena) para llevar una tanda y no una pieza.
      if (state.dropBox.length === 0) { e.t = 0; break; }
      e.t += dt;
      if (e.t >= cfg.load_wait_s || state.dropBox.length >= cfg.carry) {
        e.carry = state.dropBox.splice(0, cfg.carry);
        e.phase = 'down';
        e.t = 0;
      }
      break;
    case 'down': {
      e.t += dt;
      const k = clamp(e.t / trip, 0, 1);
      e.x = box[0] + (dep.deposit_x - box[0]) * k;
      e.y = box[1] + (dep.deposit_y - box[1]) * k;
      if (e.t >= trip) {
        for (const item of e.carry) addStock(state, item);
        e.carry = [];
        e.phase = 'up';
        e.t = 0;
      }
      break;
    }
    case 'up': {
      e.t += dt;
      const k = clamp(e.t / trip, 0, 1);
      e.x = dep.deposit_x + (box[0] - dep.deposit_x) * k;
      e.y = dep.deposit_y + (box[1] - dep.deposit_y) * k;
      if (e.t >= trip) e.phase = 'wait';
      break;
    }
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
