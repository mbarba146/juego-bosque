// Migración del guardado v2 a v3 (design/osos-v3.md §13.5 y plan-v3.md §1c). Trabaja sobre el objeto leído, que NO es de
// confianza: solo cambia lo que reconoce y deja todo lo demás tal cual, para que la validación estricta lo rechace si algo está mal.
import { placeSpots } from './estado';
import { rand } from './rules';
import type { GameData, State } from './tipos';

type Obj = Record<string, unknown>;
const esObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const esNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Siguiente id libre de una lista de entidades. */
function siguienteId(lista: unknown[]): number {
  let max = 0;
  for (const e of lista) if (esObj(e) && esNum(e.id)) max = Math.max(max, e.id);
  return max + 1;
}

/** Suma `n` piezas de un recurso al almacén del guardado. */
function devolverAlmacen(s: Obj, item: string, n: number): void {
  const stock = s.stock as Obj;
  stock[item] = (esNum(stock[item]) ? stock[item] : 0) + n;
}

/** Suma monedas al bolsillo del guardado. */
function devolverMonedas(s: Obj, n: number): void {
  s.coins = (esNum(s.coins) ? s.coins : 0) + n;
}

/**
 * Lo que cuesta ahora una mejora: sus monedas. Los pagos a medias de las compras que bajaron de precio se recortan a ese
 * tope y el excedente se devuelve a las monedas (nada de lo pagado se pierde).
 */
function recortarPagos(s: Obj, data: GameData): void {
  const u = s.upgrades;
  if (!esObj(u) || !esObj(u.progress)) return;
  for (const [id, p] of Object.entries(u.progress)) {
    const up = data.balance.upgrades.find(k => k.id === id);
    if (up && esObj(p) && esNum(p.coins) && p.coins > up.coins) {
      devolverMonedas(s, p.coins - up.coins);
      p.coins = up.coins;
    }
  }
}

/** Convierte (en sitio) el estado de un guardado v2 en uno de v3. Devuelve false si no tiene la forma mínima para migrarlo. */
export function migrarV2aV3(s: Obj, data: GameData): boolean {
  if (!Array.isArray(s.trees) || !Array.isArray(s.animals) || !Array.isArray(s.employees) || !esObj(s.stock)) return false;
  if (!Array.isArray(s.dropBox) || !esObj(s.upgrades) || !Array.isArray(s.upgrades.bought) || !esObj(s.arena)) return false;
  if (!Number.isInteger(s.rng)) return false;
  const b = data.balance;
  const lay = data.layout;
  const zona = data.osos.zona;
  const zonaAnterior = zona - 1;
  const enZona = (e: unknown, z: number): boolean => esObj(e) && e.zone === z;

  // 1. Fuera los osos y todo lo de la zona 5.
  const animals = s.animals.filter(a => !(esObj(a) && (a.kind === 'bear' || a.zone === zona)));
  const trees = s.trees.filter(t => !enZona(t, zona));

  // 2. Los 4 árboles antiguos en sus sitios y los jabalíes que ahora vive la zona 4 de más.
  const tmp = { rng: s.rng } as unknown as State;
  const taken: [number, number][] = [[lay.counter.x, lay.counter.y], lay.landmarks.drop_box, lay.landmarks.encino, lay.landmarks.arena_circle];
  for (const p of Object.values(lay.upgrade_circles)) taken.push(p);
  for (const e of [...trees, ...animals]) if (esObj(e) && esNum(e.x) && esNum(e.y)) taken.push([e.x, e.y]);
  let treeId = siguienteId(trees);
  let animalId = siguienteId(animals);
  const nAncient = b.zones[`zone_${zona}`].trees.ancient ?? 0;
  for (const [x, y] of lay.landmarks.antiguos.slice(0, nAncient)) {
    trees.push({
      id: treeId++, kind: 'ancient', x, y, hp: b.trees.ancient.hp, alive: true, respawnT: 0, zone: zona,
      variant: Math.floor(rand(tmp) * lay.placement.tree_variants),
    });
  }
  const jabalies = animals.filter(a => esObj(a) && a.kind === 'boar' && a.zone === zonaAnterior).length;
  const faltan = Math.max(0, (b.zones[`zone_${zonaAnterior}`].animals.boar ?? 0) - jabalies);
  for (const [kind, x, y] of placeSpots(tmp, data, `zone_${zonaAnterior}`, [['boar', faltan]], taken)) {
    animals.push({
      id: animalId++, kind, x, y, homeX: x, homeY: y, hp: b.animals[kind].hp, alive: true,
      respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: rand(tmp) < 0.5 ? 1 : -1, zone: zonaAnterior, stunCd: 0,
    });
  }
  s.trees = trees;
  s.animals = animals;
  s.rng = tmp.rng;

  // 3. Quien ya abrió la zona 5 sin escopeta la recibe (ahora el paso la exige).
  const bought = s.upgrades.bought as unknown[];
  // El pago a medias de la escopeta (antes 2 500, ahora menos) devuelve lo que pasa del precio nuevo; si la recibe, el resto se da por pagado.
  recortarPagos(s, data);
  if (bought.includes('camino_z5') && !bought.includes('escopeta')) bought.push('escopeta');
  if (bought.includes('escopeta') && esObj(s.upgrades.progress)) delete s.upgrades.progress.escopeta;
  // La entrada de la arena pide menos carne de oso: lo pagado de más vuelve al almacén.
  const a = s.arena as Obj;
  if (esObj(a.progress)) {
    if (esObj(a.progress.items)) {
      for (const [k, tope] of Object.entries(b.arena.entry.items)) {
        const paga = (a.progress.items as Obj)[k];
        if (!esNum(paga) || paga <= tope) continue;
        if (k in b.resources) devolverAlmacen(s, k, paga - tope);
        (a.progress.items as Obj)[k] = tope;
      }
    }
  }

  // 4. Los carreteros vuelven a su sitio de espera y lo que llevaban pasa al almacén (plan-v3 §1c).
  const stock = s.stock as Obj;
  for (const e of s.employees) {
    if (!esObj(e)) continue;
    e.seg = 0;
    if (e.kind !== 'carretero') continue;
    const esperas = lay.landmarks.drop_wait;
    const idx = Number.isInteger(e.idx) ? Math.min(Math.max(e.idx as number, 0), esperas.length - 1) : 0;
    if (Array.isArray(e.carry)) {
      for (const item of e.carry) {
        if (typeof item === 'string' && item in b.resources) stock[item] = (esNum(stock[item]) ? stock[item] : 0) + 1;
      }
    }
    e.carry = [];
    e.phase = 'wait';
    e.t = 0;
    e.x = esperas[idx][0];
    e.y = esperas[idx][1];
  }

  // 5. El monte con sus valores iniciales (lo arma la validación al ver `null`).
  s.monte = null;
  return true;
}
