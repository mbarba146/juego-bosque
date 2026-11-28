// Guardado y azar con semilla (src/game/guardado.ts, src/game/rules.ts).
import { describe, expect, it } from 'vitest';
import { newState } from '../../src/game/estado';
import { closeCard } from '../../src/game/cartas';
import { MAX_SAVE_CHARS, deserialize, serialize } from '../../src/game/guardado';
import { makeRng, rand } from '../../src/game/rules';
import { step } from '../../src/game/step';
import { data } from './ayuda';

describe('guardado', () => {
  it('guardar y cargar devuelve el mismo estado', () => {
    const s = newState(data, 7);
    for (let i = 0; i < 60 * 40; i++) step(s, { dx: Math.sin(i / 50), dy: -0.4 }, data);
    s.coins = 12; s.carry = ['wood', 'meat_rabbit'];
    s.events.length = 0;

    const back = deserialize(serialize(s), data);

    expect(back).toEqual(s);
  });

  it('una partida cargada sigue igual que la original', () => {
    const a = newState(data, 5);
    for (let i = 0; i < 600; i++) step(a, { dx: 0.3, dy: -1 }, data);
    a.events.length = 0;
    const b = deserialize(serialize(a), data)!;
    for (let i = 0; i < 600; i++) { step(a, { dx: -0.5, dy: 1 }, data); step(b, { dx: -0.5, dy: 1 }, data); }
    expect(b).toEqual(a);
  });

  it('un texto dañado o de otra versión se rechaza', () => {
    expect(deserialize('{no es json', data)).toBeNull();
    expect(deserialize('{"version":99,"state":{}}', data)).toBeNull();
    expect(deserialize('{"version":1,"state":{"t":"x"}}', data)).toBeNull();
    expect(deserialize('null', data)).toBeNull();
  });

  it('el diario abierto se carga como juego en curso', () => {
    const s = newState(data, 1);
    s.mode = 'diary';
    expect(deserialize(serialize(s), data)?.mode).toBe('play');
  });
});

// El guardado no es de confianza (el localStorage se comparte con otras páginas del mismo origen):
// todo lo que no sea exactamente una partida válida se descarta entero.
describe('guardado manipulado', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Json = Record<string, any>;

  /** Una partida real, ya jugada un rato, como objeto JSON listo para alterar. */
  function base(): { version: number; state: Json } {
    const s = newState(data, 7);
    for (let i = 0; i < 60 * 20; i++) step(s, { dx: Math.sin(i / 50), dy: -0.4 }, data);
    s.upgrades.progress.mochila = { coins: 3, wood: 1, accC: 0.5, accW: 0.25 };
    return JSON.parse(serialize(s));
  }

  /** Altera la partida base y devuelve lo que carga el juego. */
  function alterada(change: (state: Json, top: Json) => void): unknown {
    const save = base();
    change(save.state, save);
    return deserialize(JSON.stringify(save), data);
  }

  it('la partida base, sin alterar, sí carga (si no, las demás pruebas no probarían nada)', () => {
    expect(alterada(() => {})).not.toBeNull();
  });

  it('el estado cargado es un objeto nuevo, con prototipos normales', () => {
    const save = base();
    const back = deserialize(JSON.stringify(save), data)!;
    expect(back).toEqual({ ...save.state, events: [] });
    expect(Object.getPrototypeOf(back)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(back.upgrades.progress)).toBe(Object.prototype);
  });

  it('partidas reales de corridas largas cargan siempre (la validación no es más estricta que el juego)', () => {
    for (const seed of [1, 7, 42]) {
      const s = newState(data, seed);
      let n = 0;
      for (let i = 0; i < 60 * 240; i++) {
        // Un jugador que vaga por todo el mapa, con la tienda y los círculos de compra incluidos.
        step(s, { dx: Math.sin(i / 97 + seed), dy: Math.cos(i / 211) }, data);
        if (i % 331 === 0) {
          s.events.length = 0;
          const back = deserialize(serialize(s), data);
          expect(back, `semilla ${seed}, paso ${i}`).toEqual(s);
          n++;
        }
        if (s.mode === 'card' && i % 331 === 1) closeCard(s);
      }
      expect(n).toBeGreaterThan(40);
    }
  });

  it('tipos erróneos en cualquier nivel', () => {
    expect(alterada(s => { s.coins = '999'; })).toBeNull();
    expect(alterada(s => { s.player = []; })).toBeNull();
    expect(alterada(s => { s.player.x = '10'; })).toBeNull();
    expect(alterada(s => { s.player.moving = 1; })).toBeNull();
    expect(alterada(s => { s.carry = 'wood'; })).toBeNull();
    expect(alterada(s => { s.carry = [1]; })).toBeNull();
    expect(alterada(s => { s.counter.meat = { length: 1 }; })).toBeNull();
    expect(alterada(s => { s.trees[0] = null; })).toBeNull();
    expect(alterada(s => { s.trees[0].alive = 'true'; })).toBeNull();
    expect(alterada(s => { s.animals[0].kind = 7; })).toBeNull();
    expect(alterada(s => { s.customers[0].phase = true; })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = {}; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress = []; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.mochila = 5; })).toBeNull();
    expect(alterada(s => { s.cards.found = [1, '2']; })).toBeNull();
    expect(alterada(s => { s.cards.loot = 3; })).toBeNull();
    expect(alterada(s => { s.settings.muted = 'no'; })).toBeNull();
    expect(alterada(s => { s.scarfPending = null; })).toBeNull();
    expect(alterada(s => { s.events = [{ t: 'buy', id: 'mochila' }]; })).toBeNull();
    expect(alterada((_s, top) => { top.version = '1'; })).toBeNull();
    expect(alterada((_s, top) => { top.state = [top.state]; })).toBeNull();
  });

  it('NaN, Infinity y números fuera de rango', () => {
    // JSON no tiene NaN ni Infinity, pero sí números que al leerse desbordan a Infinity.
    const text = JSON.stringify(base());
    const coins = /"coins":\d+,"groundCoins"/;
    expect(text).toMatch(coins);
    expect(deserialize(text.replace(coins, '"coins":1e999,"groundCoins"'), data)).toBeNull();
    expect(deserialize(text.replace(coins, '"coins":-1e999,"groundCoins"'), data)).toBeNull();
    expect(deserialize(text.replace(coins, '"coins":NaN,"groundCoins"'), data)).toBeNull();
    expect(deserialize(text.replace(coins, '"coins":Infinity,"groundCoins"'), data)).toBeNull();
    expect(deserialize(text.replace(coins, '"coins":null,"groundCoins"'), data)).toBeNull();

    expect(alterada(s => { s.coins = -1; })).toBeNull();
    expect(alterada(s => { s.coins = 1.5; })).toBeNull();
    expect(alterada(s => { s.coins = 1e15; })).toBeNull();
    expect(alterada(s => { s.t = -5; })).toBeNull();
    expect(alterada(s => { s.tick = 0.5; })).toBeNull();
    expect(alterada(s => { s.rng = 2 ** 40; })).toBeNull();
    expect(alterada(s => { s.player.x = -50; })).toBeNull();
    expect(alterada(s => { s.player.y = 1e7; })).toBeNull();
    expect(alterada(s => { s.player.face = 0; })).toBeNull();
    expect(alterada(s => { s.trees[0].x = 1e9; })).toBeNull();
    expect(alterada(s => { s.trees[0].hp = 1e6; })).toBeNull();
    expect(alterada(s => { s.trees[0].variant = 9; })).toBeNull();
    expect(alterada(s => { s.animals[0].zone = 99; })).toBeNull(); // el paso leería una zona que no existe
    expect(alterada(s => { s.customers[0].wants = 1e6; })).toBeNull();
    expect(alterada(s => { s.customers[0].served = s.customers[0].wants + 1; })).toBeNull();
    expect(alterada(s => { s.customers[0].variant = -1; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.mochila.coins = 1e6; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.mochila.accC = 50; })).toBeNull();
    expect(alterada(s => { s.cards.actions = -1; })).toBeNull();
  });

  it('valores fuera de las listas conocidas', () => {
    expect(alterada(s => { s.mode = 'admin'; })).toBeNull();
    expect(alterada(s => { s.carry = ['oro']; })).toBeNull();
    expect(alterada(s => { s.counter.meat = ['wood']; })).toBeNull(); // en el mostrador solo hay carne
    expect(alterada(s => { s.trees[0].kind = 'palmera'; })).toBeNull();
    expect(alterada(s => { s.trees[0].kind = 'toString'; })).toBeNull(); // heredada, no es un árbol
    expect(alterada(s => { s.animals[0].kind = 'constructor'; })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = ['no_existe']; })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = ['mochila', 'mochila']; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.toString = { coins: 0, wood: 0, accC: 0, accW: 0 }; })).toBeNull();
    expect(alterada(s => { s.cards.found = [999]; })).toBeNull();
    expect(alterada(s => { s.cards.found = [1, 1]; })).toBeNull();
    expect(alterada(s => { s.cards.found = [0]; })).toBeNull();
    expect(alterada(s => { s.cards.loot = { id: 999, x: 10, y: 10 }; })).toBeNull();
    expect(alterada(s => { s.trees[1].id = s.trees[0].id; })).toBeNull();
  });

  it('estados que dejarían el juego atascado', () => {
    expect(alterada(s => { s.mode = 'card'; s.cards.open = null; })).toBeNull(); // pausa sin carta que cerrar
    expect(alterada(s => { s.mode = 'play'; s.cards.found = [1]; s.cards.open = 1; })).toBeNull();
    expect(alterada(s => { s.mode = 'card'; s.cards.found = []; s.cards.open = 1; })).toBeNull();
    // Y el caso legítimo: una carta abierta al cerrar la página.
    expect(alterada(s => { s.mode = 'card'; s.cards.found = [1]; s.cards.open = 1; })).not.toBeNull();
  });

  it('claves desconocidas o faltantes en cualquier nivel', () => {
    expect(alterada(s => { s.extra = 1; })).toBeNull();
    expect(alterada(s => { s.player.vx = 1; })).toBeNull();
    expect(alterada(s => { s.trees[0].onload = 'x'; })).toBeNull();
    expect(alterada(s => { s.settings.debug = true; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.mochila.extra = 1; })).toBeNull();
    expect(alterada((_s, top) => { top.extra = 1; })).toBeNull();
    expect(alterada(s => { delete s.player.face; })).toBeNull();
    expect(alterada(s => { delete s.cards; })).toBeNull();
    expect(alterada(s => { delete s.animals[0].homeX; })).toBeNull();
    expect(alterada(s => { delete s.events; })).toBeNull();
  });

  it('arrays enormes', () => {
    expect(alterada(s => { s.carry = Array(500).fill('wood'); })).toBeNull();
    expect(alterada(s => { s.carry = Array(data.balance.player.carry_capacity * 4).fill('wood'); })).toBeNull();
    expect(alterada(s => { s.counter.meat = Array(data.balance.shop.counter_capacity + 1).fill('meat_rabbit'); })).toBeNull();
    expect(alterada(s => { s.trees = Array(5000).fill(s.trees[0]); })).toBeNull();
    expect(alterada(s => { s.animals = Array(5000).fill(s.animals[0]); })).toBeNull();
    expect(alterada(s => { s.customers = Array(1000).fill(s.customers[0]); })).toBeNull();
    expect(alterada(s => { s.cards.found = Array(100).fill(1); })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = Array(100).fill('mochila'); })).toBeNull();
  });

  it('un texto gigante o muy anidado se rechaza sin lanzar', () => {
    const save = base();
    save.state.carry = Array(MAX_SAVE_CHARS).fill('wood');
    const text = JSON.stringify(save);
    expect(text.length).toBeGreaterThan(MAX_SAVE_CHARS);
    expect(deserialize(text, data)).toBeNull();
    expect(deserialize(' '.repeat(MAX_SAVE_CHARS + 1), data)).toBeNull();
    expect(deserialize('['.repeat(50_000), data)).toBeNull();
    expect(deserialize('['.repeat(50_000) + ']'.repeat(50_000), data)).toBeNull();
  });

  it('prototype pollution: __proto__, constructor y prototype se rechazan y no contaminan nada', () => {
    const text = JSON.stringify(base());
    const payload = '{"polluted":true,"muted":true,"coins":999999}';
    const inject = (anchor: string, key: string): string => {
      expect(text).toContain(anchor);
      return text.replace(anchor, `${anchor}"${key}":${payload},`);
    };
    for (const key of ['__proto__', 'constructor', 'prototype']) {
      for (const anchor of ['{', '"state":{', '"player":{', '"settings":{', '"upgrades":{', '"progress":{', '"cards":{', '"trees":[{']) {
        expect(deserialize(inject(anchor, key), data), `${key} en ${anchor}`).toBeNull();
      }
    }
    // Aunque el objeto entero venga como __proto__ (JSON.parse lo deja como propiedad propia).
    expect(deserialize(`{"__proto__":${text}}`, data)).toBeNull();
    // "muted" solo heredado de un __proto__ plantado: no cuenta como propio.
    const heredado = text.replace('"settings":{"muted":false}', '"settings":{"__proto__":{"muted":true}}');
    expect(heredado).not.toBe(text);
    expect(deserialize(heredado, data)).toBeNull();
    expect(alterada(s => { s.upgrades.progress.constructor = { prototype: { polluted: true } }; })).toBeNull();

    expect(({} as Json).polluted).toBeUndefined();
    expect((Object.prototype as Json).polluted).toBeUndefined();
    expect(([] as unknown as Json).polluted).toBeUndefined();
  });

  it('JSON truncado, vacío o que no es un objeto', () => {
    const text = JSON.stringify(base());
    for (const cut of [1, 10, Math.floor(text.length / 3), Math.floor(text.length / 2), text.length - 2, text.length - 1]) {
      expect(deserialize(text.slice(0, cut), data), `cortado en ${cut}`).toBeNull();
    }
    const raros = ['', ' ', 'null', 'true', '42', '"texto"', '[]', '{}', '[1,2,3]', '{"version":1}', '{"version":1,"state":null}',
      '{"version":1,"state":[]}', '{"version":1,"state":{}}', 'undefined', text + text];
    for (const t of raros) expect(deserialize(t, data), JSON.stringify(t.slice(0, 30))).toBeNull();
    expect(deserialize(undefined as unknown as string, data)).toBeNull();
    expect(deserialize({} as unknown as string, data)).toBeNull();
  });

  it('otra versión del guardado se descarta', () => {
    expect(alterada((_s, top) => { top.version = 2; })).toBeNull();
    expect(alterada((_s, top) => { top.version = 0; })).toBeNull();
    expect(alterada((_s, top) => { delete top.version; })).toBeNull();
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
