// Guardado (bosque.save.v2) y azar con semilla (src/game/guardado.ts, src/game/rules.ts).
import { describe, expect, it } from 'vitest';
import { closeCard } from '../../src/game/cartas';
import { newState } from '../../src/game/estado';
import { MAX_SAVE_CHARS, OLD_SAVE_KEY, SAVE_KEY, deserialize, serialize } from '../../src/game/guardado';
import { makeRng, rand } from '../../src/game/rules';
import { step } from '../../src/game/step';
import { bought, data, emptyState, run } from './ayuda';

/** Una partida con de todo: empleados, hora pico, almacén, puesto de acopio, pagos parciales y la arena con caídas. */
function rica(): ReturnType<typeof newState> {
  const s = newState(data, 11);
  bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'vendedor', 'lenador', 'cazador', 'cajera', 'carretero', 'escopeta']);
  s.cards.found = [1, 2, 3, 4, 5, 6];
  s.stock = { wood: 12, wood_oak: 3, meat_deer: 2 };
  s.dropBox = ['wood_oak'];
  s.upgrades.progress.camino_z5 = { coins: 20, items: { wood_oak: 3 }, accC: 0.5, acc: { wood_oak: 0.25 } };
  s.arena.deaths = 2;
  s.arena.progress = { coins: 0, items: { wood_ancient: 4 }, accC: 0, acc: { wood_ancient: 0.5 } };
  s.rush.phase = 'active'; s.rush.t = 3; s.rush.count = 1; s.rush.last = { served: 4, tips: 2, best: 3, lost: 1 };
  s.combo = { n: 3, t: 2, best: 5 };
  s.coins = 321; s.earned = 999;
  for (let i = 0; i < 60 * 30; i++) step(s, { dx: Math.sin(i / 50), dy: -0.4 }, data);
  s.events.length = 0;
  return s;
}

describe('guardado', () => {
  it('guardar y cargar devuelve el mismo estado', () => {
    const s = rica();
    expect(deserialize(serialize(s), data)).toEqual(s);
  });

  it('una partida cargada sigue igual que la original', () => {
    const a = rica();
    const b = deserialize(serialize(a), data)!;
    for (let i = 0; i < 600; i++) { step(a, { dx: -0.5, dy: 1 }, data); step(b, { dx: -0.5, dy: 1 }, data); }
    expect(b).toEqual(a);
  });

  it('usa la clave v2 y no lee la v1', () => {
    expect(SAVE_KEY).toBe('bosque.save.v2');
    expect(OLD_SAVE_KEY).toBe('bosque.save.v1');
    expect(deserialize('{"version":1,"state":{}}', data)).toBeNull();
  });

  it('la pausa, el diario, la cuenta y la celebración se cargan como juego en curso', () => {
    for (const mode of ['diary', 'pause', 'resume', 'zone'] as const) {
      const s = newState(data, 1);
      s.mode = mode;
      expect(deserialize(serialize(s), data)?.mode, mode).toBe('play');
    }
  });

  it('un texto dañado o de otra versión se rechaza', () => {
    expect(deserialize('{no es json', data)).toBeNull();
    expect(deserialize('{"version":99,"state":{}}', data)).toBeNull();
    expect(deserialize('{"version":2,"state":{"t":"x"}}', data)).toBeNull();
    expect(deserialize('null', data)).toBeNull();
  });
});

// El guardado no es de confianza (el localStorage se comparte con otras páginas del mismo origen):
// todo lo que no sea exactamente una partida válida se descarta entero.
describe('guardado manipulado', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  type Json = Record<string, any>;

  function base(): { version: number; state: Json } {
    return JSON.parse(serialize(rica()));
  }

  function alterada(change: (state: Json, top: Json) => void): unknown {
    const save = base();
    change(save.state, save);
    return deserialize(JSON.stringify(save), data);
  }

  it('la partida base, sin alterar, sí carga (si no, las demás pruebas no probarían nada)', () => {
    expect(alterada(() => {})).not.toBeNull();
  });

  it('el estado cargado es un objeto nuevo, con prototipos normales', () => {
    const back = deserialize(JSON.stringify(base()), data)!;
    expect(Object.getPrototypeOf(back)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(back.upgrades.progress)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(back.stock)).toBe(Object.prototype);
  });

  it('partidas reales de corridas largas cargan siempre (la validación no es más estricta que el juego)', () => {
    for (const seed of [1, 7, 42]) {
      const s = newState(data, seed);
      let n = 0;
      for (let i = 0; i < 60 * 240; i++) {
        step(s, { dx: Math.sin(i / 97 + seed), dy: Math.cos(i / 211) }, data);
        if (i % 331 === 0) {
          s.events.length = 0;
          expect(deserialize(serialize(s), data), `semilla ${seed}, paso ${i}`).toEqual(s);
          n++;
        }
        if (s.mode === 'card' && i % 331 === 1) closeCard(s, data);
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
    expect(alterada(s => { s.stock = []; })).toBeNull();
    expect(alterada(s => { s.stock.wood = '5'; })).toBeNull();
    expect(alterada(s => { s.trees[0] = null; })).toBeNull();
    expect(alterada(s => { s.trees[0].alive = 'true'; })).toBeNull();
    expect(alterada(s => { s.animals[0].kind = 7; })).toBeNull();
    expect(alterada(s => { s.customers[0].phase = true; })).toBeNull();
    expect(alterada(s => { s.customers[0].cat = 'agua'; })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = {}; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress = []; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.camino_z5 = 5; })).toBeNull();
    expect(alterada(s => { s.cards.found = [1, '2']; })).toBeNull();
    expect(alterada(s => { s.cards.loot = 3; })).toBeNull();
    expect(alterada(s => { s.settings.muted = 'no'; })).toBeNull();
    expect(alterada(s => { s.scarfPending = null; })).toBeNull();
    expect(alterada(s => { s.rush = []; })).toBeNull();
    expect(alterada(s => { s.arena.paid = 1; })).toBeNull();
    expect(alterada(s => { s.employees[0] = null; })).toBeNull();
    expect(alterada(s => { s.events = [{ t: 'buy', id: 'mochila' }]; })).toBeNull();
    expect(alterada((_s, top) => { top.version = '2'; })).toBeNull();
    expect(alterada((_s, top) => { top.state = [top.state]; })).toBeNull();
  });

  it('NaN, Infinity y números fuera de rango', () => {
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
    expect(alterada(s => { s.earned = -3; })).toBeNull();
    expect(alterada(s => { s.t = -5; })).toBeNull();
    expect(alterada(s => { s.tick = 0.5; })).toBeNull();
    expect(alterada(s => { s.rng = 2 ** 40; })).toBeNull();
    expect(alterada(s => { s.player.x = -50; })).toBeNull();
    expect(alterada(s => { s.player.y = 1e7; })).toBeNull();
    expect(alterada(s => { s.player.face = 0; })).toBeNull();
    expect(alterada(s => { s.player.stunT = -1; })).toBeNull();
    expect(alterada(s => { s.trees[0].x = 1e9; })).toBeNull();
    expect(alterada(s => { s.trees[0].hp = 1e6; })).toBeNull();
    expect(alterada(s => { s.trees[0].variant = 9; })).toBeNull();
    expect(alterada(s => { s.animals[0].zone = 99; })).toBeNull();
    expect(alterada(s => { s.customers[0].wants = 1e6; })).toBeNull();
    expect(alterada(s => { s.customers[0].served = s.customers[0].wants + 1; })).toBeNull();
    expect(alterada(s => { s.customers[0].variant = -1; })).toBeNull();
    expect(alterada(s => { s.customers[0].patienceMax = 1e12; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.camino_z5.coins = 1e6; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.camino_z5.accC = 50; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.camino_z5.items.wood_oak = 1e6; })).toBeNull();
    expect(alterada(s => { s.cards.actions = -1; })).toBeNull();
    expect(alterada(s => { s.cards.jitter[0] = 9; })).toBeNull();
    expect(alterada(s => { s.cards.jitter = [1]; })).toBeNull();
    expect(alterada(s => { s.combo.n = 99; })).toBeNull();
    expect(alterada(s => { s.world.deepest = 9; })).toBeNull();
    expect(alterada(s => { s.world.earnedAt = [0]; })).toBeNull();
    expect(alterada(s => { s.stock.wood = -1; })).toBeNull();
    expect(alterada(s => { s.arena.deaths = -2; })).toBeNull();
  });

  it('valores fuera de las listas conocidas', () => {
    expect(alterada(s => { s.mode = 'admin'; })).toBeNull();
    expect(alterada(s => { s.carry = ['oro']; })).toBeNull();
    expect(alterada(s => { s.stock.oro = 3; })).toBeNull();
    expect(alterada(s => { s.stock.toString = 3; })).toBeNull();
    expect(alterada(s => { s.dropBox = ['oro']; })).toBeNull();
    expect(alterada(s => { s.trees[0].kind = 'palmera'; })).toBeNull();
    expect(alterada(s => { s.trees[0].kind = 'toString'; })).toBeNull();
    expect(alterada(s => { s.animals[0].kind = 'constructor'; })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = ['no_existe']; })).toBeNull();
    expect(alterada(s => { s.upgrades.bought = ['mochila', 'mochila']; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.toString = { coins: 0, items: {}, accC: 0, acc: {} }; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.camino_z5.items.oro = 1; })).toBeNull();
    expect(alterada(s => { s.cards.found = [999]; })).toBeNull();
    expect(alterada(s => { s.cards.found = [1, 1]; })).toBeNull();
    expect(alterada(s => { s.cards.found = [0]; })).toBeNull();
    expect(alterada(s => { s.cards.loot = { id: 999, x: 10, y: 10 }; })).toBeNull();
    expect(alterada(s => { s.trees[1].id = s.trees[0].id; })).toBeNull();
    expect(alterada(s => { s.rush.phase = 'fiesta'; })).toBeNull();
    expect(alterada(s => { s.employees[0].kind = 'rey'; })).toBeNull();
    expect(alterada(s => { s.employees[0].phase = 'baila'; })).toBeNull();
    expect(alterada(s => { s.arena.progress.items.oro = 1; })).toBeNull();
  });

  it('estados que dejarían el juego atascado o incoherente', () => {
    expect(alterada(s => { s.mode = 'card'; s.cards.open = null; })).toBeNull();
    expect(alterada(s => { s.mode = 'play'; s.cards.found = [1]; s.cards.open = 1; })).toBeNull();
    expect(alterada(s => { s.mode = 'card'; s.cards.found = []; s.cards.open = 1; })).toBeNull();
    expect(alterada(s => { s.mode = 'card'; s.cards.found = [1]; s.cards.open = 1; })).not.toBeNull();
    expect(alterada(s => { s.mode = 'arena'; })).toBeNull(); // la arena sin pelea guardada
    expect(alterada(s => { s.arena.inside = true; })).toBeNull(); // dentro de la arena pero jugando afuera
    expect(alterada(s => { s.arena.inside = true; s.arena.won = true; s.mode = 'arena'; })).toBeNull();
    expect(alterada(s => { s.world.deepest = 5; })).toBeNull(); // zona 5 sin haber comprado el camino
  });

  it('cartas fuera de orden, sobre que no es la siguiente o carta abierta que no es la última', () => {
    expect(alterada(s => { s.cards.found = [2, 1]; })).toBeNull();
    expect(alterada(s => { s.cards.found = [1, 3]; })).toBeNull();
    expect(alterada(s => { s.cards.found = [2]; })).toBeNull();
    expect(alterada(s => { s.cards.loot = { id: 6, x: 100, y: 100 }; })).toBeNull(); // ya encontrada: duplicaría la carta
    expect(alterada(s => { s.cards.loot = { id: 9, x: 100, y: 100 }; })).toBeNull(); // se salta cartas
    expect(alterada(s => { s.cards.loot = { id: 7, x: 100, y: 100 }; })).not.toBeNull(); // la siguiente
    expect(alterada(s => { s.mode = 'card'; s.cards.open = 3; })).toBeNull(); // abierta pero no la última
    expect(alterada(s => { s.mode = 'card'; s.cards.open = 6; })).not.toBeNull();
  });

  it('la arena pagada, dentro o ganada exige la escopeta y la carta de la puerta leída', () => {
    expect(alterada(s => { s.arena.paid = true; })).toBeNull(); // sin la carta 14
    expect(alterada(s => { s.arena.won = true; })).toBeNull();
    const lista = (s: Json): void => { s.cards.found = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; s.arena.progress = { coins: 0, items: {}, accC: 0, acc: {} }; };
    expect(alterada(s => { lista(s); s.arena.paid = true; })).not.toBeNull();
    expect(alterada(s => { lista(s); s.upgrades.bought = s.upgrades.bought.filter((i: string) => i !== 'escopeta'); s.arena.paid = true; })).toBeNull();
    expect(alterada(s => { lista(s); s.arena.paid = true; s.arena.progress.items = { wood_ancient: 4 }; })).toBeNull(); // pagada con pago a medias
  });

  it('claves desconocidas o faltantes en cualquier nivel', () => {
    expect(alterada(s => { s.extra = 1; })).toBeNull();
    expect(alterada(s => { s.player.vx = 1; })).toBeNull();
    expect(alterada(s => { s.trees[0].onload = 'x'; })).toBeNull();
    expect(alterada(s => { s.settings.debug = true; })).toBeNull();
    expect(alterada(s => { s.upgrades.progress.camino_z5.extra = 1; })).toBeNull();
    expect(alterada(s => { s.arena.cheat = 1; })).toBeNull();
    expect(alterada(s => { s.rush.extra = 1; })).toBeNull();
    expect(alterada((_s, top) => { top.extra = 1; })).toBeNull();
    expect(alterada(s => { delete s.player.face; })).toBeNull();
    expect(alterada(s => { delete s.cards; })).toBeNull();
    expect(alterada(s => { delete s.arena; })).toBeNull();
    expect(alterada(s => { delete s.animals[0].homeX; })).toBeNull();
    expect(alterada(s => { delete s.events; })).toBeNull();
  });

  it('arrays enormes', () => {
    expect(alterada(s => { s.carry = Array(500).fill('wood'); })).toBeNull();
    expect(alterada(s => { s.carry = Array(30).fill('wood'); })).toBeNull();
    expect(alterada(s => { s.dropBox = Array(5000).fill('wood'); })).toBeNull();
    expect(alterada(s => { s.employees = Array(500).fill(s.employees[0]); })).toBeNull();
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
      for (const anchor of ['{', '"state":{', '"player":{', '"settings":{', '"upgrades":{', '"progress":{', '"cards":{', '"stock":{', '"arena":{', '"trees":[{']) {
        expect(deserialize(inject(anchor, key), data), `${key} en ${anchor}`).toBeNull();
      }
    }
    expect(deserialize(`{"__proto__":${text}}`, data)).toBeNull();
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
    const raros = ['', ' ', 'null', 'true', '42', '"texto"', '[]', '{}', '[1,2,3]', '{"version":2}', '{"version":2,"state":null}',
      '{"version":2,"state":[]}', '{"version":2,"state":{}}', 'undefined', text + text];
    for (const t of raros) expect(deserialize(t, data), JSON.stringify(t.slice(0, 30))).toBeNull();
    expect(deserialize(undefined as unknown as string, data)).toBeNull();
    expect(deserialize({} as unknown as string, data)).toBeNull();
  });

  it('otra versión del guardado se descarta', () => {
    expect(alterada((_s, top) => { top.version = 1; })).toBeNull();
    expect(alterada((_s, top) => { top.version = 3; })).toBeNull();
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

  it('el mundo trae los árboles y animales que pide balance.json, con la Linde sin animales', () => {
    const s = newState(data, 1);
    const z = data.balance.zones;
    for (const [key, zone] of Object.entries(z)) {
      const n = Number(key.replace('zone_', ''));
      for (const [kind, count] of Object.entries(zone.trees)) expect(s.trees.filter(t => t.zone === n && t.kind === kind).length, `${key} ${kind}`).toBe(count);
      for (const [kind, count] of Object.entries(zone.animals)) expect(s.animals.filter(a => a.zone === n && a.kind === kind).length, `${key} ${kind}`).toBe(count);
    }
    expect(s.animals.some(a => a.zone === 1)).toBe(false);
    expect(s.customers.length).toBe(data.balance.shop.queue_start);
  });

  it('el encino marcado tiene sitio fijo en el Corazón', () => {
    const s = newState(data, 5);
    const e = data.layout.landmarks.encino;
    expect(s.trees.some(t => t.kind === 'ancient' && t.x === e[0] && t.y === e[1])).toBe(true);
  });

  it('un estado vacío de pruebas no rompe el guardado', () => {
    const s = emptyState();
    run(s, 10);
    expect(deserialize(serialize(s), data)).toEqual(s);
  });
});
