// Mostrador, clientes y monedas (src/game/mostrador.ts).
import { describe, expect, it } from 'vitest';
import { makeCustomer, queueSlotX } from '../../src/game/estado';
import type { Customer, State } from '../../src/game/tipos';
import { data, emptyState, run } from './ayuda';

function stand(s: State): void {
  s.player.x = data.layout.counter.stand_x;
  s.player.y = data.layout.counter.stand_y;
}

function waiting(s: State, wants: number): Customer {
  const c = makeCustomer(s, data, queueSlotX(data, 0), 'waiting');
  c.wants = wants;
  s.customers.push(c);
  return c;
}

describe('venta', () => {
  it('suma las monedas del precio de cada pieza de carne', () => {
    const s = emptyState();
    stand(s);
    s.counter.meat = ['meat_rabbit', 'meat_deer'];
    waiting(s, 2);

    run(s, 120);

    const r = data.balance.resources;
    expect(s.coins + s.groundCoins).toBe((r.meat_rabbit.price ?? 0) + (r.meat_deer.price ?? 0));
    expect(s.coins).toBe(11); // el jugador está junto al mostrador y recoge al instante
    expect(s.stats.sales).toBe(1);
    expect(s.customers[0].phase).toBe('leaving');
  });

  it('deja la carne de la espalda en el mostrador al entrar en counter_range', () => {
    const s = emptyState();
    stand(s);
    s.carry = ['wood', 'meat_rabbit', 'meat_rabbit'];
    run(s, 60);
    expect(s.counter.meat).toEqual(['meat_rabbit', 'meat_rabbit']);
    expect(s.carry).toEqual(['wood']); // la madera no se vende
  });

  it('atiende una pieza cada serve_item_s', () => {
    const s = emptyState();
    stand(s);
    s.counter.meat = ['meat_rabbit', 'meat_rabbit'];
    waiting(s, 2);
    run(s, Math.round(data.balance.player.serve_item_s * 60) - 3);
    expect(s.counter.meat.length).toBe(2);
    run(s, 6);
    expect(s.counter.meat.length).toBe(1);
  });

  it('sin el jugador ni vendedor no se atiende a nadie', () => {
    const s = emptyState();
    s.player.x = 300; s.player.y = 900;
    s.counter.meat = ['meat_rabbit'];
    waiting(s, 1);
    run(s, 300);
    expect(s.counter.meat.length).toBe(1);
    expect(s.groundCoins).toBe(0);
  });

  it('con vendedor atiende solo y las monedas esperan en el suelo hasta que el jugador pasa', () => {
    const s = emptyState();
    s.player.x = 300; s.player.y = 900;
    s.upgrades.bought = ['mochila', 'hacha_hierro', 'vendedor'];
    s.counter.meat = ['meat_deer'];
    waiting(s, 1);
    run(s, 120);
    expect(s.groundCoins).toBe(data.balance.resources.meat_deer.price);
    expect(s.coins).toBe(0);
    stand(s);
    run(s, 2);
    expect(s.coins).toBe(data.balance.resources.meat_deer.price);
    expect(s.groundCoins).toBe(0);
  });
});

describe('clientes', () => {
  it('arrancan queue_start clientes esperando y llegan más cada spawn_interval_s hasta queue_max', () => {
    const s = emptyState();
    s.spawnT = data.balance.customers.spawn_interval_s;
    run(s, Math.round(60 * data.balance.customers.spawn_interval_s * (data.balance.shop.queue_max + 3)));
    expect(s.customers.filter(c => c.phase !== 'leaving').length).toBe(data.balance.shop.queue_max);
  });

  it('el siguiente cliente después de leer la carta 5 lleva bufanda', () => {
    const s = emptyState();
    s.scarfPending = true;
    const c = makeCustomer(s, data, 0, 'arriving');
    expect(c.scarf).toBe(true);
    expect(s.scarfPending).toBe(false);
  });

  it('al menos 1 de cada 6 clientes lleva bufanda', () => {
    const s = emptyState();
    const every = data.layout.customers.scarf_every;
    const flags = Array.from({ length: every * 4 }, () => makeCustomer(s, data, 0, 'arriving').scarf);
    for (let i = 0; i + every <= flags.length; i++) {
      expect(flags.slice(i, i + every).some(Boolean)).toBe(true);
    }
  });
});
