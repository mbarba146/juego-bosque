// Carretillas (plan-v3 §1c): dos carreteros con sitio, carril y turno propios; nada se pierde ni se duplica.
import { describe, expect, it } from 'vitest';
import { updateEmployees, rutaCarretero } from '../../src/game/empleados';
import { derive } from '../../src/game/estado';
import { rand } from '../../src/game/rules';
import type { State } from '../../src/game/tipos';
import { bought, data, emptyState } from './ayuda';

const BASE = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'carretero', 'carretero_2'];
const DT = 1 / 60;

interface Resultado {
  s: State;
  dejadas: number;
  llegadas: number;
  distMin: number;
  centroMin: number;
  salidas: { t: number; id: number }[];
  viajes: number[];
}

/** Simula `minutos` con dos carreteros y un jugador que deja cargas de tamaño al azar (semilla fija). */
function simula(minutos: number, semilla = 12): Resultado {
  const s = emptyState(semilla);
  bought(s, BASE);
  const stats = derive(s, data);
  const box = data.layout.landmarks.drop_box;
  const items = ['wood_oak', 'wood_birch', 'meat_deer', 'wood_oak'] as const;
  const r: Resultado = { s, dejadas: 0, llegadas: 0, distMin: Infinity, centroMin: Infinity, salidas: [], viajes: [] };
  const cap = data.balance.employees.carretero.box_cap;
  const salio = new Map<number, number>();
  let proximo = 0;
  const pasos = Math.round(minutos * 60 * 60);
  for (let i = 0; i < pasos; i++) {
    const t = i * DT;
    if (t >= proximo) {
      const n = 1 + Math.floor(rand(s) * 30);
      for (let k = 0; k < n && s.dropBox.length < cap; k++) { s.dropBox.push(items[Math.floor(rand(s) * items.length)]); r.dejadas++; }
      proximo = t + 1 + rand(s) * 14;
    }
    updateEmployees(s, data, stats, DT);
    for (const e of s.events) {
      if (e.t === 'cart_load') { r.salidas.push({ t, id: e.id }); salio.set(e.id, t); }
      if (e.t === 'cart_unload') r.llegadas += e.n;
    }
    s.events = [];
    const cs = s.employees.filter(e => e.kind === 'carretero');
    for (const c of cs) {
      r.centroMin = Math.min(r.centroMin, Math.hypot(c.x - box[0], c.y - box[1]));
      if (c.phase === 'wait' && salio.has(c.id)) { r.viajes.push(t - salio.get(c.id)!); salio.delete(c.id); }
    }
    if (cs.length === 2) r.distMin = Math.min(r.distMin, Math.hypot(cs[0].x - cs[1].x, cs[0].y - cs[1].y));
  }
  return r;
}

describe('carretillas', () => {
  const r = simula(20);

  for (let semilla = 1; semilla <= 12; semilla++) {
    it(`semilla ${semilla}: criterio 1 (nunca a menos de 16 px entre ellos ni a 14 px del centro)`, () => {
      const x = simula(20, semilla);
      expect(x.distMin).toBeGreaterThanOrEqual(16);
      expect(x.centroMin).toBeGreaterThanOrEqual(14);
    });
  }

  it('hay dos carreteros y los dos trabajan en los 20 minutos', () => {
    expect(r.s.employees.filter(e => e.kind === 'carretero').length).toBe(2);
    expect(new Set(r.salidas.map(x => x.id)).size).toBe(2);
    expect(r.salidas.length).toBeGreaterThan(20);
  });

  it('criterio 1: nunca a menos de 16 px entre ellos ni a menos de 14 px del centro del puesto', () => {
    expect(r.distMin).toBeGreaterThanOrEqual(16);
    expect(r.centroMin).toBeGreaterThanOrEqual(14);
  });

  it('criterio 2: lo dejado es lo que hay en el puesto, en las carretas y lo llegado al almacén', () => {
    const enCarretas = r.s.employees.reduce((n, e) => n + e.carry.length, 0);
    const almacen = Object.values(r.s.stock).reduce((n, v) => n + (v ?? 0), 0);
    expect(r.llegadas).toBe(almacen);
    expect(r.dejadas).toBe(r.s.dropBox.length + enCarretas + almacen);
  });

  it('criterio 3: nunca salen en el mismo paso y entre dos salidas pasan al menos 2,0 s', () => {
    for (let i = 1; i < r.salidas.length; i++) {
      expect(r.salidas[i].t - r.salidas[i - 1].t).toBeGreaterThanOrEqual(data.balance.employees.carretero.min_gap_s - 1e-6);
    }
  });

  it('criterio 4: un viaje de ida y vuelta dura entre 22 y 28 s', () => {
    expect(r.viajes.length).toBeGreaterThan(20);
    for (const v of r.viajes) { expect(v).toBeGreaterThanOrEqual(22); expect(v).toBeLessThanOrEqual(28); }
  });

  it('esperan en sitios distintos y la ruta usa los carriles del layout', () => {
    const lm = data.layout.landmarks;
    const s = emptyState();
    bought(s, BASE);
    updateEmployees(s, data, derive(s, data), DT);
    const cs = s.employees.filter(e => e.kind === 'carretero');
    expect([cs[0].x, cs[0].y]).toEqual(lm.drop_wait[0]);
    expect([cs[1].x, cs[1].y]).toEqual(lm.drop_wait[1]);
    const baja = rutaCarretero(data, 1, false);
    expect(baja[1]).toEqual([lm.cart_lane_down_x, lm.drop_wait[1][1]]);
    expect(baja[3]).toEqual(lm.cart_dock);
    expect(rutaCarretero(data, 0, true)[1][0]).toBe(lm.cart_lane_up_x);
  });
});

describe('carretillas: mutantes a mano', () => {
  it('turno: carga el que lleva mas tiempo esperando y solo uno por paso', () => {
    const s = emptyState();
    bought(s, BASE);
    const stats = derive(s, data);
    updateEmployees(s, data, stats, DT);
    const cs = s.employees.filter(e => e.kind === 'carretero');
    cs[0].t = 1; cs[1].t = 5;
    for (let i = 0; i < 40; i++) s.dropBox.push('wood_oak');
    updateEmployees(s, data, stats, DT);
    expect(cs[1].phase).toBe('down');
    expect(cs[0].phase).toBe('wait');
  });

  it('descarga: la carreta queda vacia al subir y al esperar', () => {
    const s = emptyState(5);
    bought(s, BASE);
    const stats = derive(s, data);
    for (let i = 0; i < 30; i++) s.dropBox.push('wood_oak');
    let vistas = 0;
    for (let i = 0; i < 60 * 90; i++) {
      updateEmployees(s, data, stats, DT);
      s.events = [];
      for (const e of s.employees) if (e.kind === 'carretero' && (e.phase === 'up' || e.phase === 'unload' && e.t > data.balance.employees.carretero.unload_s)) { expect(e.carry.length).toBe(0); vistas++; }
    }
    expect(vistas).toBeGreaterThan(0);
  });
});
