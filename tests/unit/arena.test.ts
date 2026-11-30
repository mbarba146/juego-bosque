// Interfaz de la arena para el constructor 2 (src/game/arena.ts): puerta, costo, entrar, caer y ganar.
import { describe, expect, it } from 'vitest';
import {
  arenaRemaining, arenaStatus, enterArena, entryCost, fallInArena, winArena,
} from '../../src/game/arena';
import { derive } from '../../src/game/estado';
import { isAvailable } from '../../src/game/mejoras';
import { step } from '../../src/game/step';
import { NO_INPUT, bought, data, emptyState, run, runSeconds } from './ayuda';

const ENTRY = data.balance.arena.entry.items;

/** Una partida lista para pagar la ofrenda: escopeta comprada y carta 14 leída. */
function listaParaPagar(): ReturnType<typeof emptyState> {
  const s = emptyState();
  bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5', 'escopeta']);
  s.cards.found = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  return s;
}

function surtirEntrada(s: ReturnType<typeof emptyState>): void {
  s.stock.wood = ENTRY.firewood_any + 5;
  s.stock.wood_ancient = ENTRY.wood_ancient;
  s.stock.meat_bear = ENTRY.meat_bear;
}

function alCirculo(s: ReturnType<typeof emptyState>): void {
  [s.player.x, s.player.y] = data.layout.landmarks.arena_circle;
}

describe('la puerta de la arena', () => {
  it('sigue cerrada sin la escopeta o sin la carta 14 leída', () => {
    const s = emptyState();
    expect(arenaStatus(s, data)).toBe('locked');
    bought(s, ['escopeta']);
    expect(arenaStatus(s, data)).toBe('locked'); // falta la carta
    s.cards.found = [14];
    s.cards.open = 14; // abierta, no leída
    expect(arenaStatus(s, data)).toBe('locked');
    s.cards.open = null;
    expect(arenaStatus(s, data)).toBe('payable');
  });

  it('la ofrenda cuesta 60 de leña cualquiera, 16 de madera antigua y 16 de carne de oso', () => {
    const s = listaParaPagar();
    expect(entryCost(s, data)).toEqual({ coins: 0, items: { firewood_any: 60, wood_ancient: 16, meat_bear: 16 } });
  });

  it('con la cabaña la ofrenda cuesta 25 % menos (45 + 12 + 12)', () => {
    const s = listaParaPagar();
    bought(s, ['cabana']);
    expect(derive(s, data).arenaEntryMult).toBe(0.75);
    expect(entryCost(s, data).items).toEqual({ firewood_any: 45, wood_ancient: 12, meat_bear: 12 });
  });

  it('se paga parado en el círculo, con leña cualquiera del almacén (la más barata primero) y lo premium', () => {
    const s = listaParaPagar();
    s.stock = { wood: 50, wood_oak: 20, wood_ancient: ENTRY.wood_ancient, meat_bear: ENTRY.meat_bear };
    alCirculo(s);
    runSeconds(s, data.layout.buy.fill_s + 2);
    expect(arenaStatus(s, data)).toBe('open');
    expect(s.stock.wood ?? 0).toBe(0); // la más barata primero: los 50 de pino
    expect(s.stock.wood_oak).toBe(10); // y 10 de roble para completar 60
    expect(s.stock.wood_ancient ?? 0).toBe(0);
    expect(s.stock.meat_bear ?? 0).toBe(0);
  });

  it('la leña cualquiera sale del almacén y no se come la madera antigua de la carga', () => {
    const s = listaParaPagar();
    s.carry = Array(ENTRY.wood_ancient).fill('wood_ancient');
    s.stock = { wood: ENTRY.firewood_any, meat_bear: ENTRY.meat_bear };
    alCirculo(s);
    runSeconds(s, data.layout.buy.fill_s + 2);
    expect(arenaStatus(s, data)).toBe('open');
    expect(s.carry.length).toBe(0);
    expect(s.stock.wood ?? 0).toBe(0);
  });

  it('sin leña suelta en el almacén, la leña cualquiera tampoco toma la madera antigua que la ofrenda aún necesita', () => {
    const s = listaParaPagar();
    s.carry = Array(ENTRY.wood_ancient).fill('wood_ancient');
    s.stock = { wood: 10, meat_bear: ENTRY.meat_bear };
    alCirculo(s);
    runSeconds(s, data.layout.buy.fill_s + 2);
    expect(s.arena.progress.items.wood_ancient).toBe(ENTRY.wood_ancient);
    expect(s.arena.progress.items.firewood_any).toBe(10);
  });

  it('lo que falta de la ofrenda baja a medida que se paga (lo que muestra la píldora)', () => {
    const s = listaParaPagar();
    const total = ENTRY.firewood_any + ENTRY.wood_ancient + ENTRY.meat_bear;
    expect(arenaRemaining(s, data)).toBe(total);
    s.stock = { wood: 100, wood_ancient: 4, meat_bear: 0 };
    alCirculo(s);
    runSeconds(s, 3);
    expect(arenaRemaining(s, data)).toBeLessThan(total);
    expect(arenaRemaining(s, data)).toBe(total - Object.values(s.arena.progress.items).reduce((a, b) => a + b, 0));
  });

  it('comprar la cabaña con la ofrenda ya pagada devuelve el excedente al almacén', () => {
    const s = listaParaPagar();
    s.arena.progress = { coins: 0, items: { firewood_any: 60, wood_ancient: 16, meat_bear: 16 }, accC: 0, acc: {} };
    bought(s, ['cabana']); // la ofrenda baja a 45 + 12 + 12
    alCirculo(s);
    run(s, 2);
    expect(arenaStatus(s, data)).toBe('open');
    expect(s.stock.wood).toBe(15);
    expect(s.stock.wood_ancient).toBe(4);
    expect(s.stock.meat_bear).toBe(4);
  });

  it('el pago parcial se guarda hasta la siguiente caída', () => {
    const s = listaParaPagar();
    s.stock = { wood: 100, wood_ancient: 4, meat_bear: 0 };
    alCirculo(s);
    runSeconds(s, 3);
    expect(arenaStatus(s, data)).toBe('payable');
    const pagado = s.arena.progress.items.wood_ancient;
    expect(pagado).toBe(4);
    s.player.x = 100; s.player.y = 700;
    runSeconds(s, 2);
    expect(s.arena.progress.items.wood_ancient).toBe(pagado);
  });

  it('la leña y el oso de la entrada no se venden aunque haya clientes', () => {
    const s = listaParaPagar();
    s.stock = { wood: ENTRY.firewood_any, meat_bear: ENTRY.meat_bear, wood_ancient: ENTRY.wood_ancient };
    s.player.x = data.layout.counter.stand_x; s.player.y = data.layout.counter.stand_y;
    run(s, 5);
    const antes = JSON.stringify(s.stock);
    s.customers.push({
      id: 99, x: data.layout.queue.x0, y: data.layout.queue.y, cat: 'firewood', wants: 3, served: 0, phase: 'waiting', variant: 0,
      scarf: false, face: -1, patience: 40, patienceMax: 40, opened: false, serving: false, angry: false, spent: 0,
    });
    runSeconds(s, 5);
    expect(JSON.stringify(s.stock)).toBe(antes);
  });
});

describe('entrar, caer y ganar', () => {
  function abierta(): ReturnType<typeof emptyState> {
    const s = listaParaPagar();
    surtirEntrada(s);
    alCirculo(s);
    runSeconds(s, data.layout.buy.fill_s + 2);
    return s;
  }

  it('enterArena solo funciona con la entrada pagada y congela la economía', () => {
    const cerrada = listaParaPagar();
    expect(enterArena(cerrada, data)).toBe(false);
    const s = abierta();
    expect(arenaStatus(s, data)).toBe('open');
    expect(enterArena(s, data)).toBe(true);
    expect(s.mode).toBe('arena');
    expect(s.arena.inside).toBe(true);
    const t = s.t;
    step(s, NO_INPUT, data);
    expect(s.t).toBe(t);
  });

  it('caer cierra la arena, pierde la entrada, cuenta la caída y devuelve la carga al almacén', () => {
    const s = abierta();
    enterArena(s, data);
    s.carry = ['wood', 'meat_deer'];
    fallInArena(s, data);
    expect(s.arena.deaths).toBe(1);
    expect(s.arena.paid).toBe(false);
    expect(s.arena.inside).toBe(false);
    expect(arenaStatus(s, data)).toBe('payable');
    expect(s.mode).toBe('play');
    expect(s.carry).toEqual([]);
    expect(s.stock.wood).toBeGreaterThanOrEqual(1);
    expect([s.player.x, s.player.y]).toEqual(data.layout.player.start);
  });

  it('caer conserva mejoras, monedas y cartas', () => {
    const s = abierta();
    s.coins = 777;
    enterArena(s, data);
    const compradas = [...s.upgrades.bought];
    const cartas = [...s.cards.found];
    fallInArena(s, data);
    expect(s.coins).toBe(777);
    expect(s.upgrades.bought).toEqual(compradas);
    expect(s.cards.found).toEqual(cartas);
  });

  it('con la cabaña se reaparece junto a la arena', () => {
    const s = abierta();
    bought(s, ['cabana']);
    enterArena(s, data);
    fallInArena(s, data);
    expect([s.player.x, s.player.y]).toEqual(data.layout.landmarks.cabin_respawn);
  });

  it('hay que volver a juntar y pagar la entrada tras caer', () => {
    const s = abierta();
    enterArena(s, data);
    fallInArena(s, data);
    expect(enterArena(s, data)).toBe(false);
    surtirEntrada(s);
    alCirculo(s);
    runSeconds(s, data.layout.buy.fill_s + 2);
    expect(arenaStatus(s, data)).toBe('open');
    expect(enterArena(s, data)).toBe(true);
  });

  it('fallInArena fuera de la arena no hace nada', () => {
    const s = listaParaPagar();
    fallInArena(s, data);
    expect(s.arena.deaths).toBe(0);
  });

  it('ganar deja la puerta cerrada para siempre y el juego sigue en la base', () => {
    const s = abierta();
    enterArena(s, data);
    winArena(s, data);
    expect(arenaStatus(s, data)).toBe('won');
    expect(s.mode).toBe('play');
    const t = s.t;
    run(s, 30);
    expect(s.t).toBeGreaterThan(t);
  });

  it('la cabaña aparece tras la 3.ª caída (requires_arena_deaths) y no antes, y cobra recursos, no monedas', () => {
    const s = listaParaPagar();
    const cabana = data.balance.upgrades.find(u => u.id === 'cabana')!;
    expect(cabana.coins).toBe(0);
    expect(cabana.items).toEqual({ firewood_any: 80, wood_ancient: 12, meat_bear: 8 });
    s.arena.deaths = 2;
    expect(isAvailable(s, cabana)).toBe(false);
    s.arena.deaths = 3;
    expect(isAvailable(s, cabana)).toBe(true);
  });
});
