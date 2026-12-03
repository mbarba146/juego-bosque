// Las estructuras no estorban (B6): nada se encima con círculos, fila, mostrador ni entre sí, y los árboles no nacen encima.
// Recorre el layout real de data/ con el margen que pide structures.margen.
import { describe, expect, it } from 'vitest';
import { piesDe, piesOcupados, profundidadDe } from '../../src/game/estructuras';
import { newState } from '../../src/game/estado';
import { mostrador } from '../../src/render/sprites';
import { LENERA } from '../../src/render/matrices_v2';
import { MATRICES } from '../../src/render/estructuras/matrices';
import type { PiezaEstructura } from '../../src/game/tipos';
import { data } from './ayuda';

const L = data.layout.structures;

// ---- Nada se encima ni estorba ------------------------------------------------------------------
interface Caja { x0: number; y0: number; x1: number; y1: number }
const tam = (p: PiezaEstructura): [number, number] => {
  if (p.matriz) return [MATRICES[p.matriz][0].length, MATRICES[p.matriz].length];
  const f = p.sprite === 'lenera_z1' ? LENERA[p.frame ?? 0] : ['..........', '..........', '..........', '..........', '..........'];
  return [f[0].length, f.length];
};
/** Caja de una copia: los pies son el borde de abajo (origen 0,5 / 1) y la pieza sube h px. */
const caja = (p: PiezaEstructura, x: number, y: number): Caja => {
  const [w, h] = tam(p);
  const x0 = x - Math.floor(w / 2);
  return { x0, y0: y - h, x1: x0 + w, y1: y };
};
const choca = (a: Caja, b: Caja, m = 0): boolean => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.y0 < b.y1 + m && a.y1 > b.y0 - m;
const cajas = (p: PiezaEstructura): Caja[] => piesDe(p).map(([x, y]) => caja(p, x, y));

/** Mejoras que hay que tener antes de poder comprar `id` (cadena de `requires`). */
function previas(id: string, vistas = new Set<string>()): Set<string> {
  const u = data.balance.upgrades.find(x => x.id === id);
  for (const r of u?.requires ?? []) if (!vistas.has(r)) { vistas.add(r); previas(r, vistas); }
  return vistas;
}
/** De qué contratación o nivel viene la pieza. */
const deDe = (id: string): string => id.split('/')[0];

describe('las piezas no estorban', () => {
  const lay = data.layout;
  const c = lay.counter;
  const mostradorCaja: Caja = { x0: c.x - 24, y0: c.y - 39, x1: c.x + 24, y1: c.y + 1 };
  const pixelesMostrador = new Set<string>();
  mostrador().forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') pixelesMostrador.add(`${c.x - 24 + x},${c.y - 39 + y}`); }));
  const pixeles = (p: PiezaEstructura, x: number, y: number): string[] => {
    const b = caja(p, x, y);
    const out: string[] = [];
    (p.matriz ? MATRICES[p.matriz] : []).forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') out.push(`${b.x0 + i},${b.y0 + j}`); }));
    return out;
  };

  it('ninguna pieza de pie toca un círculo de compra con el margen del layout (salvo los que ya no existen cuando aparece)', () => {
    const r = lay.buy.radius;
    for (const [id, p] of Object.entries(L.piezas)) {
      if (p.capa === 'pegada') continue;
      const exentos = previas(deDe(id));
      for (const [cid, [cx, cy]] of Object.entries(lay.upgrade_circles)) {
        if (exentos.has(cid)) continue; // el empedrado pasa donde el camino ya se compró
        for (const b of cajas(p)) {
          expect(choca(b, { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r }, L.margen), `${id} con el círculo ${cid}`).toBe(false);
        }
      }
    }
  });

  it('ninguna pieza de pie se encima con la fila de clientes, el poste, la leñera, el depósito ni el muelle', () => {
    const q = lay.queue;
    const fila: Caja = { x0: q.x0 - 8, y0: q.y - 24, x1: data.balance.world.width, y1: q.y + 2 };
    const poste: Caja = { x0: lay.pole.x - 6, y0: lay.pole.y - 30, x1: lay.pole.x + 6, y1: lay.pole.y + 1 };
    const lenera = caja({ sprite: 'lenera_z1', lugar: 'base', x: c.lenera_x, y: c.lenera_y, capa: 'orden-y' }, c.lenera_x, c.lenera_y);
    const puntos = [[c.deposit_x, c.deposit_y], [c.stand_x, c.stand_y], lay.player.start, lay.landmarks.cart_dock];
    for (const [id, p] of Object.entries(L.piezas)) {
      if (p.capa !== 'orden-y') continue;
      for (const b of cajas(p)) {
        expect(choca(b, fila), `${id} con la fila`).toBe(false);
        expect(choca(b, poste), `${id} con el poste`).toBe(false);
        expect(choca(b, lenera), `${id} con la leñera`).toBe(false);
        for (const [px, py] of puntos) expect(choca(b, { x0: px - 4, y0: py - 4, x1: px + 4, y1: py + 4 }), `${id} con ${px},${py}`).toBe(false);
      }
    }
  });

  it('ninguna pieza se encima, píxel con píxel, con el mostrador', () => {
    for (const [id, p] of Object.entries(L.piezas)) {
      if (p.capa !== 'orden-y') continue;
      for (const [x, y] of piesDe(p)) {
        if (!choca(caja(p, x, y), mostradorCaja)) continue;
        expect(pixeles(p, x, y).filter(k => pixelesMostrador.has(k)), `${id} sobre el mostrador`).toEqual([]);
      }
    }
  });

  it('ninguna pieza de pie se encima, píxel con píxel, con otra que se ve al mismo tiempo', () => {
    const sustituye = (a: string, b: string): boolean => {
      for (let t: string | undefined = a; t; t = L.piezas[t]?.sustituye) if (t === b) return true;
      return false;
    };
    const ids = Object.keys(L.piezas).filter(id => L.piezas[id].capa === 'orden-y');
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = L.piezas[ids[i]], b = L.piezas[ids[j]];
      if (a.lugar !== b.lugar || sustituye(ids[i], ids[j]) || sustituye(ids[j], ids[i])) continue;
      // La cerca va detrás de lo que está delante de ella (más al sur): se encima a propósito (verificacion.md §3).
      if ((a.matriz === 'cerca_troncos' && b.y > a.y) || (b.matriz === 'cerca_troncos' && a.y > b.y)) continue;
      const pa = piesDe(a).flatMap(([x, y]) => pixeles(a, x, y));
      const pb = new Set(piesDe(b).flatMap(([x, y]) => pixeles(b, x, y)));
      expect(pa.filter(k => pb.has(k)), `${ids[i]} sobre ${ids[j]}`).toEqual([]);
    }
  });

  it('las piezas pegadas apuntan a un anfitrión que existe y quedan delante de él', () => {
    for (const [id, p] of Object.entries(L.piezas)) {
      if (p.capa !== 'pegada') continue;
      expect(p.pegada_a, id).toBeTruthy();
      if (p.pegada_a !== 'mostrador' && p.pegada_a !== 'lenera') expect(L.piezas[p.pegada_a!], `${id}: anfitrión`).toBeDefined();
      const host = p.pegada_a === 'mostrador' ? c.y : p.pegada_a === 'lenera' ? c.lenera_y : profundidadDe(data, p.pegada_a!);
      expect(profundidadDe(data, id)).toBeGreaterThan(host);
    }
  });

  it('el texto de la carbonera se lee junto a la carbonera', () => {
    const p = L.piezas['nivel_0/carbonera_apagada'];
    const [tx, ty] = L.carbonera_tacto;
    expect(Math.hypot(tx - p.x, ty - p.y)).toBeLessThan(lay.landmarks.reaccion_range);
  });
});

describe('piezas ocupadas', () => {
  it('los pies de las piezas de pie se pasan como ocupados (las calcomanías no)', () => {
    const pies = piesOcupados(data);
    for (const [id, p] of Object.entries(L.piezas)) {
      for (const f of piesDe(p)) expect(pies.some(([x, y]) => x === f[0] && y === f[1]), id).toBe(p.capa !== 'suelo');
    }
  });
});

describe('los árboles no nacen sobre una pieza', () => {
  it('con varias semillas, ningún árbol ni animal queda dentro de la caja de una pieza ni a menos de min_spacing de sus pies', () => {
    const d = data.layout.placement.min_spacing;
    for (const semilla of [1, 7, 42, 99, 2026, 31337]) {
      const s = newState(data, semilla);
      const pos = [...s.trees, ...s.animals];
      expect(pos.length).toBeGreaterThan(50);
      for (const [id, p] of Object.entries(L.piezas)) {
        if (p.capa === 'suelo') continue;
        for (const [fx, fy] of piesDe(p)) {
          const b = caja(p, fx, fy);
          for (const t of pos) {
            expect(t.x >= b.x0 && t.x < b.x1 && t.y >= b.y0 && t.y <= b.y1, `semilla ${semilla}: (${t.x},${t.y}) sobre ${id}`).toBe(false);
            expect(Math.hypot(t.x - fx, t.y - fy), `semilla ${semilla}: (${t.x},${t.y}) pegado a ${id}`).toBeGreaterThanOrEqual(d);
          }
        }
      }
    }
  });

  it('en la base los pinos terminan antes de la primera fila de piezas (base_clear_y)', () => {
    const s = newState(data, 7);
    const zona1 = s.trees.filter(t => t.zone === 1);
    for (const t of zona1) expect(t.y).toBeLessThanOrEqual(data.layout.placement.base_clear_y);
    const masAlta = Math.min(...Object.values(L.piezas).filter(p => p.lugar === 'base' && p.capa === 'orden-y').map(p => p.y - tam(p)[1]));
    expect(data.layout.placement.base_clear_y).toBeLessThanOrEqual(masAlta);
  });
});

describe('las cajeras', () => {
  it('cada cajera está junto a la caja que se le abre (a menos de la mitad del ancho de la caja)', () => {
    const cajas = Object.entries(L.piezas).filter(([, p]) => p.matriz === 'caja_farol').sort((a, b) => a[1].x - b[1].x);
    expect(cajas.length).toBe(data.layout.counter.cashiers.length);
    data.layout.counter.cashiers.forEach(([x], i) => expect(Math.abs(x - cajas[i][1].x)).toBeLessThanOrEqual(tam(cajas[i][1])[0] / 2));
  });
});
