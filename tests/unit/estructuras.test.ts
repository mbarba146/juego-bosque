// Estructuras que crecen al contratar (B6): qué piezas se ven, en qué nivel está el conjunto y que nada estorba.
// Los números salen de data/: cambiar un umbral o una pieza cambia el resultado sin tocar el código.
import { describe, expect, it } from 'vitest';
import { contrataciones, nivelConjunto, piezasVisibles, toldoVisible } from '../../src/game/estructuras';
import { deserialize, serialize } from '../../src/game/guardado';
import type { GameData, State } from '../../src/game/tipos';
import { data, emptyState } from './ayuda';

const EMPLEADOS = data.balance.upgrades.filter(u => u.kind === 'employee').map(u => u.id);
/** Orden con el que B4 midió las vistas: 0, 3, 7 y 12 contrataciones. */
const ORDEN = ['vendedor', 'lenador', 'cazador', 'vendedor_2', 'cajera', 'lenador_2', 'cazador_2', 'carretero', 'lenador_3', 'cajera_2', 'cazador_3', 'carretero_2'];
const conN = (n: number): State => { const s = emptyState(); s.upgrades.bought = ORDEN.slice(0, n); return s; };
const con = (ids: string[]): State => { const s = emptyState(); s.upgrades.bought = ids; return s; };
const B = data.balance.structures;
const L = data.layout.structures;
const piezasDe = (id: string): string[] => B.piezas[id] ?? [];

describe('niveles del conjunto', () => {
  it('el orden de la prueba cubre las contrataciones reales de data/', () => {
    expect([...ORDEN].sort()).toEqual([...EMPLEADOS].sort());
  });

  it('el nivel sube en cada umbral de balance.json y en sus bordes', () => {
    const [u1, u2, u3] = B.niveles;
    const casos: [number, number][] = [[0, 0], [u1 - 1, 0], [u1, 1], [u2 - 1, 1], [u2, 2], [u3 - 1, 2], [u3, 3], [12, 3]];
    for (const [n, nivel] of casos) expect(nivelConjunto(conN(n), data), `${n} contrataciones`).toBe(nivel);
    expect(B.niveles).toEqual([1, 4, 8]); // umbrales de direccion-mundo.md §4: si Marcelo los cambia, se cambia aquí a propósito
  });

  it('comprar mejoras que no son contrataciones no sube el nivel', () => {
    const s = con(['mochila', 'hacha_hierro', 'camino_z2', 'ahumadero']);
    expect(contrataciones(s, data)).toBe(0);
    expect(nivelConjunto(s, data)).toBe(0);
  });

  it('cambiar un umbral en memoria cambia el resultado sin tocar código', () => {
    const d2: GameData = { ...data, balance: { ...data.balance, structures: { ...B, niveles: [2, 5, 9] } } };
    expect(nivelConjunto(conN(1), d2)).toBe(0);
    expect(nivelConjunto(conN(2), d2)).toBe(1);
    expect(nivelConjunto(conN(8), d2)).toBe(2);
    expect(nivelConjunto(conN(9), d2)).toBe(3);
  });
});

describe('piezas visibles', () => {
  it('con 0 contrataciones solo se ve el nivel 0 y la carbonera está apagada', () => {
    const v = piezasVisibles(conN(0), data);
    expect([...v].sort()).toEqual([...piezasDe('nivel_0')].sort());
    expect(v).toContain('nivel_0/carbonera_apagada');
    expect(v.some(id => /carbonera_(encendida|grande)/.test(id))).toBe(false);
    expect(L.piezas['nivel_0/carbonera_apagada'].humo).toBeUndefined(); // apagada: sin humo
  });

  it('cada contratación activa exactamente sus piezas (más las del nivel que alcanza, menos las que sustituye)', () => {
    for (const id of EMPLEADOS) {
      const esperadas = new Set([...piezasDe('nivel_0'), ...piezasDe('nivel_1'), ...piezasDe(id)]);
      for (const p of [...esperadas]) { const t = L.piezas[p].sustituye; if (t) esperadas.delete(t); }
      expect(new Set(piezasVisibles(con([id]), data)), id).toEqual(esperadas);
    }
  });

  it('una pieza que sustituye a otra la reemplaza, no se dibujan las dos', () => {
    const v = piezasVisibles(conN(12), data);
    for (const id of v) { const t = L.piezas[id].sustituye; if (t) expect(v, `${id} sustituye a ${t}`).not.toContain(t); }
    expect(v).toContain('lenador_3/carbonera_grande');
    expect(v).not.toContain('lenador/carbonera_encendida');
    expect(v).not.toContain('nivel_0/carbonera_apagada');
  });

  it('con lenador sale la carbonera encendida (con humo) y con lenador_3 la grande (con dos)', () => {
    expect(piezasVisibles(con(['lenador']), data)).toContain('lenador/carbonera_encendida');
    expect(L.piezas['lenador/carbonera_encendida'].humo?.length).toBeGreaterThan(0);
    expect(piezasVisibles(con(['lenador', 'lenador_3']), data)).toContain('lenador_3/carbonera_grande');
    expect(L.piezas['lenador_3/carbonera_grande'].humo!.length).toBe(2);
  });

  it('el ahumadero se ve con cazador_3 o con la mejora del mismo nombre de la tienda', () => {
    expect(piezasVisibles(con(['cazador_3']), data)).toContain('cazador_3/ahumadero');
    expect(piezasVisibles(con([B.ahumadero_mejora]), data)).toContain('cazador_3/ahumadero');
    expect(piezasVisibles(con([]), data)).not.toContain('cazador_3/ahumadero');
  });

  it('el toldo vuelve con la contratación que dice toldo_desde y con null está siempre', () => {
    expect(toldoVisible(conN(0), data)).toBe(false);
    expect(toldoVisible(con([B.toldo_desde!]), data)).toBe(true);
    const d2: GameData = { ...data, balance: { ...data.balance, structures: { ...B, toldo_desde: null } } };
    expect(toldoVisible(conN(0), d2)).toBe(true);
  });

  it('apagar todo el sistema con una clave deja el mundo como antes', () => {
    const d2: GameData = { ...data, balance: { ...data.balance, structures: { ...B, apagar: true } } };
    expect(piezasVisibles(conN(12), d2)).toEqual([]);
  });

  it('todas las piezas que nombra balance.json existen en el layout, y todas las del layout se activan alguna vez', () => {
    const ids = new Set(Object.keys(L.piezas));
    const usadas = new Set(Object.values(B.piezas).flat());
    for (const id of usadas) expect(ids.has(id), id).toBe(true);
    for (const id of ids) expect(usadas.has(id), `${id} nunca se activa`).toBe(true);
    for (const u of Object.keys(B.piezas)) expect(u.startsWith('nivel_') || data.balance.upgrades.some(x => x.id === u), u).toBe(true);
  });

  it('un guardado con empleados ya contratados muestra sus piezas al cargar', () => {
    const s = conN(7);
    const otra = deserialize(serialize(s), data)!;
    expect(otra).not.toBeNull();
    expect(piezasVisibles(otra, data)).toEqual(piezasVisibles(s, data));
    expect(piezasVisibles(otra, data)).toContain('lenador_2/tienda');
    expect(nivelConjunto(otra, data)).toBe(2);
  });

  it('con 12 contrataciones se ven más piezas que con 7, con 3 y con 0', () => {
    const n = [0, 3, 7, 12].map(k => piezasVisibles(conN(k), data).length);
    expect(n[1]).toBeGreaterThan(n[0]);
    expect(n[2]).toBeGreaterThan(n[1]);
    expect(n[3]).toBeGreaterThan(n[2]);
  });
});

