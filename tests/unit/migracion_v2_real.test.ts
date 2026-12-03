// Migración v2 -> v3 con guardados que escribió el propio código de master (tests/fixtures/v2/*.json, generados con
// serialize de master tras jugar 2 s simulados; master los lee sin error). Cada caso comprueba que no se pierde nada
// de lo que el jugador tenía o había pagado: monedas, carne de oso y lo que llevaban las carretas.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SAVE_V2_ORIGINAL_KEY, deserialize, respaldarV2Original } from '../../src/game/guardado';
import type { State } from '../../src/game/tipos';
import { data } from './ayuda';

const texto = (n: string): string => readFileSync(`tests/fixtures/v2/${n}.json`, 'utf8');
const crudo = (n: string): any => JSON.parse(texto(n)).state;
function cargar(n: string): State {
  const s = deserialize(texto(n), data);
  if (!s) throw new Error(`el guardado v2 ${n} no cargó`);
  return s;
}

/** Piezas de un recurso en todos los sitios de un estado v2 o v3: almacén, carretas, ofrenda de la arena y pagos de mejoras. */
function piezas(s: any, item: string): number {
  let n = s.stock[item] ?? 0;
  for (const e of s.employees) n += (e.carry ?? []).filter((c: string) => c === item).length;
  n += s.arena.progress.items[item] ?? 0;
  for (const p of Object.values<any>(s.upgrades.progress)) n += p.items[item] ?? 0;
  return n;
}
/** Monedas en el bolsillo y pagadas a medias en mejoras y arena. */
function monedas(s: any): number {
  let n = s.coins + s.groundCoins + s.arena.progress.coins;
  for (const p of Object.values<any>(s.upgrades.progress)) n += p.coins;
  return n;
}

describe('migración v2 -> v3 con guardados escritos por master', () => {
  it('los guardados de partida son realmente v2', () => {
    for (const n of ['arena_pagada', 'cabana', 'carta_abierta', 'escopeta_a_medias', 'pago_a_medias_otra', 'osos_cazados_carretas', 'en_arena']) {
      expect(JSON.parse(texto(n)).version).toBe(2);
      expect(crudo(n).monte).toBeUndefined();
    }
  });

  it('arena pagada de más: las carnes de oso que pasan del tope nuevo vuelven al almacén', () => {
    const v2 = crudo('arena_pagada');
    expect(v2.arena.progress.items.meat_bear).toBe(16);
    const s = cargar('arena_pagada');
    const tope = data.balance.arena.entry.items.meat_bear;
    expect(s.arena.progress.items.meat_bear).toBe(tope);
    expect(s.stock.meat_bear).toBe(2 + (16 - tope));
    expect(piezas(s, 'meat_bear')).toBe(piezas(v2, 'meat_bear'));
    // la leña y la madera de la ofrenda no se tocan
    expect(s.arena.progress.items.firewood_any).toBe(60);
    expect(s.arena.progress.items.wood_ancient).toBe(16);
  });

  it('escopeta a medias (2 100 de 2 500): la recibe y las monedas por encima de su precio nuevo vuelven al bolsillo', () => {
    const v2 = crudo('escopeta_a_medias');
    expect(v2.upgrades.progress.escopeta.coins).toBe(2100);
    expect(v2.upgrades.bought).not.toContain('escopeta');
    const s = cargar('escopeta_a_medias');
    const precio = data.balance.upgrades.find(u => u.id === 'escopeta')!.coins;
    expect(s.upgrades.bought).toContain('escopeta');
    expect(s.upgrades.progress.escopeta).toBeUndefined();
    expect(s.coins).toBe(v2.coins + (2100 - precio));
    expect(s.coins).toBe(40 + 600);
  });

  it('un pago a medias de otra mejora que no cambió se conserva tal cual', () => {
    const v2 = crudo('pago_a_medias_otra');
    const s = cargar('pago_a_medias_otra');
    const precio = data.balance.upgrades.find(u => u.id === 'camino_z5')!.coins;
    expect(s.upgrades.progress.camino_z5.coins).toBe(Math.min(300, precio));
    expect(s.upgrades.progress.camino_z5.items.wood_oak).toBe(3);
    expect(monedas(s)).toBe(monedas(v2));
    expect(piezas(s, 'wood_oak')).toBe(piezas(v2, 'wood_oak'));
  });

  it('carta abierta: sigue la carta abierta', () => {
    const s = cargar('carta_abierta');
    expect(s.mode).toBe('card');
    expect(s.cards.open).toBe(5);
    expect(s.cards.found).toEqual([1, 2, 3, 4, 5]);
  });

  it('cabaña comprada: conserva la compra y las caídas con que se compró', () => {
    const s = cargar('cabana');
    expect(s.upgrades.bought).toContain('cabana');
    expect(s.arena.cabinAt).toBe(3);
    expect(s.arena.deaths).toBe(5);
  });

  it('osos cazados y carretas cargadas: sin osos, carretas en su sitio y su carga en el almacén', () => {
    const v2 = crudo('osos_cazados_carretas');
    expect(v2.animals.some((a: any) => a.kind === 'bear')).toBe(true);
    expect(v2.employees.filter((e: any) => e.kind === 'carretero').length).toBeGreaterThanOrEqual(2);
    const s = cargar('osos_cazados_carretas');
    expect(s.animals.some(a => (a.kind as string) === 'bear')).toBe(false);
    expect(s.animals.some(a => a.zone === data.osos.zona)).toBe(false);
    for (const e of s.employees.filter(e => e.kind === 'carretero')) {
      expect(e.phase).toBe('wait');
      expect(e.carry).toEqual([]);
    }
    // 9 en el almacén + 1 + 2 que llevaban las carretas
    expect(s.stock.meat_bear).toBe(12);
    expect(piezas(s, 'meat_bear')).toBe(piezas(v2, 'meat_bear'));
    expect(piezas(s, 'wood_oak')).toBe(piezas(v2, 'wood_oak'));
    expect(piezas(s, 'meat_boar')).toBe(piezas(v2, 'meat_boar'));
    expect(s.trees.filter(t => t.zone === data.osos.zona && t.kind === 'ancient').length).toBe(data.layout.landmarks.antiguos.length);
  });

  it('guardado dentro de la arena: se carga jugando, con la entrada pagada y sin pelea', () => {
    const s = cargar('en_arena');
    expect(s.mode).toBe('play');
    expect(s.arena.inside).toBe(false);
    expect(s.arena.paid).toBe(true);
  });

  it('ningún guardado v2 pierde monedas ni carne de oso al migrar', () => {
    for (const n of ['arena_pagada', 'cabana', 'carta_abierta', 'escopeta_a_medias', 'pago_a_medias_otra', 'osos_cazados_carretas', 'en_arena']) {
      const v2 = crudo(n);
      const s = cargar(n);
      // Solo la escopeta recibida "cuesta": su precio nuevo (1 500) se da por pagado; todo lo demás se conserva exacto.
      const precioEscopeta = data.balance.upgrades.find(u => u.id === 'escopeta')!.coins;
      expect(monedas(s), n).toBe(monedas(v2) - (n === 'escopeta_a_medias' ? precioEscopeta : 0));
      expect(piezas(s, 'meat_bear'), n).toBe(piezas(v2, 'meat_bear'));
    }
  });
});

describe('respaldo del v2 original', () => {
  const almacen = (): Pick<Storage, 'getItem' | 'setItem'> & { datos: Map<string, string> } => {
    const datos = new Map<string, string>();
    return { datos, getItem: k => datos.get(k) ?? null, setItem: (k, v) => { datos.set(k, v); } };
  };

  it('copia el texto v2 una sola vez, tal cual', () => {
    const a = almacen();
    const t = texto('arena_pagada');
    expect(respaldarV2Original(t, a)).toBe(true);
    expect(a.datos.get(SAVE_V2_ORIGINAL_KEY)).toBe(t);
    expect(respaldarV2Original(texto('cabana'), a)).toBe(false); // no pisa la copia existente
    expect(a.datos.get(SAVE_V2_ORIGINAL_KEY)).toBe(t);
  });

  it('no copia un guardado v3 ni un texto roto', () => {
    const a = almacen();
    expect(respaldarV2Original(JSON.stringify({ version: 3, state: {} }), a)).toBe(false);
    expect(respaldarV2Original('{no es json', a)).toBe(false);
    expect(a.datos.size).toBe(0);
  });

  it('la copia sigue siendo un v2 que se puede volver a migrar', () => {
    const a = almacen();
    respaldarV2Original(texto('escopeta_a_medias'), a);
    expect(deserialize(a.datos.get(SAVE_V2_ORIGINAL_KEY)!, data)).not.toBeNull();
  });
});
