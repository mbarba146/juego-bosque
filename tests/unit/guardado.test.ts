// Guardado y azar con semilla (src/game/guardado.ts, src/game/rules.ts).
import { describe, expect, it } from 'vitest';
import { newState } from '../../src/game/estado';
import { deserialize, serialize } from '../../src/game/guardado';
import { makeRng, rand } from '../../src/game/rules';
import { step } from '../../src/game/step';
import { data } from './ayuda';

describe('guardado', () => {
  it('guardar y cargar devuelve el mismo estado', () => {
    const s = newState(data, 7);
    for (let i = 0; i < 60 * 40; i++) step(s, { dx: Math.sin(i / 50), dy: -0.4 }, data);
    s.coins = 12; s.carry = ['wood', 'meat_rabbit'];
    s.events.length = 0;

    const back = deserialize(serialize(s));

    expect(back).toEqual(s);
  });

  it('una partida cargada sigue igual que la original', () => {
    const a = newState(data, 5);
    for (let i = 0; i < 600; i++) step(a, { dx: 0.3, dy: -1 }, data);
    a.events.length = 0;
    const b = deserialize(serialize(a))!;
    for (let i = 0; i < 600; i++) { step(a, { dx: -0.5, dy: 1 }, data); step(b, { dx: -0.5, dy: 1 }, data); }
    expect(b).toEqual(a);
  });

  it('un texto dañado o de otra versión se rechaza', () => {
    expect(deserialize('{no es json')).toBeNull();
    expect(deserialize('{"version":99,"state":{}}')).toBeNull();
    expect(deserialize('{"version":1,"state":{"t":"x"}}')).toBeNull();
    expect(deserialize('null')).toBeNull();
  });

  it('el diario abierto se carga como juego en curso', () => {
    const s = newState(data, 1);
    s.mode = 'diary';
    expect(deserialize(serialize(s))?.mode).toBe('play');
  });
});

describe('azar con semilla', () => {
  it('la misma semilla repite los mismos números y rand coincide con makeRng', () => {
    const a = makeRng(7);
    const holder = { rng: 7 };
    for (let i = 0; i < 20; i++) expect(rand(holder)).toBe(a());
  });

  it('la misma semilla arma el mismo mundo y otra semilla, otro', () => {
    const a = newState(data, 3), b = newState(data, 3), c = newState(data, 4);
    expect(b).toEqual(a);
    expect(c.trees.map(t => t.x)).not.toEqual(a.trees.map(t => t.x));
  });

  it('el mundo trae los árboles y animales que pide balance.json', () => {
    const s = newState(data, 1);
    const z = data.balance.zones;
    expect(s.trees.filter(t => t.zone === 1).length).toBe(z.zone_1.trees.pine);
    expect(s.trees.filter(t => t.zone === 2).length).toBe(z.zone_2.trees.oak);
    expect(s.animals.filter(a => a.zone === 1 && a.kind === 'rabbit').length).toBe(z.zone_1.animals.rabbit);
    expect(s.animals.filter(a => a.zone === 2 && a.kind === 'deer').length).toBe(z.zone_2.animals.deer);
    expect(s.customers.length).toBe(data.balance.shop.queue_start);
  });
});
