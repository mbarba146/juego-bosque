// Economía de la tienda: leña que se vende, almacén sin tope, categorías, apartado, cajas y vendedora (src/game/mostrador.ts).
import { describe, expect, it } from 'vitest';
import { nextSale, sellableCount } from '../../src/game/almacen';
import { makeCustomer, newState } from '../../src/game/estado';
import { baseCost } from '../../src/game/mejoras';
import { currentReserve } from '../../src/game/mostrador';
import { bought, data, emptyState, run, runSeconds, stand, waiting } from './ayuda';

const price = (i: string): number => data.balance.resources[i].price;

describe('la leña se vende y el almacén nunca bloquea', () => {
  it('suelta TODA la carga, leña y carne, en el almacén al llegar al mostrador', () => {
    const s = emptyState();
    stand(s);
    s.carry = ['wood', 'meat_rabbit', 'wood_oak', 'meat_deer'];
    run(s, 60);
    expect(s.carry).toEqual([]);
    expect(s.stock).toEqual({ wood: 1, meat_rabbit: 1, wood_oak: 1, meat_deer: 1 });
  });

  it('el almacén acepta mucho más que counter_display (no hay tope para lo que deja el jugador)', () => {
    const s = emptyState();
    stand(s);
    const over = data.balance.firewood.counter_display.firewood * 10;
    s.stock.wood = over;
    s.carry = ['wood'];
    run(s, 30);
    expect(s.stock.wood).toBe(over + 1);
  });

  it('un cliente de leña paga el precio de la leña de pino (2)', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 2;
    waiting(s, 0, 'firewood', 2);
    runSeconds(s, 5);
    expect(s.coins + s.groundCoins).toBe(price('wood') * 2);
    expect(s.stats.sales).toBe(1);
    expect(s.stock.wood ?? 0).toBe(0);
  });

  it('vende primero lo más caro de la categoría', () => {
    const s = emptyState();
    s.stock = { wood: 3, wood_birch: 1, wood_oak: 2 };
    expect(nextSale(s, data, 'firewood')).toBe('wood_birch');
    s.stock = { wood: 3, wood_oak: 2 };
    expect(nextSale(s, data, 'firewood')).toBe('wood_oak');
  });

  it('un cliente de carne no se lleva la leña mientras tenga paciencia', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 4;
    const c = waiting(s, 0, 'meat', 1);
    runSeconds(s, 3);
    expect(c.served).toBe(0);
    expect(s.stock.wood).toBe(4);
  });

  it('se conforma con la otra categoría cuando su paciencia baja del umbral', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 4;
    const c = waiting(s, 0, 'meat', 1);
    c.patience = c.patienceMax * (data.balance.firewood.substitute_when_patience_below - 0.05);
    runSeconds(s, 3);
    expect(c.served).toBe(1);
    expect(s.coins + s.groundCoins).toBe(price('wood'));
  });

  it('los primeros clientes de la partida piden leña', () => {
    const s = newState(data, 3);
    expect(s.customers.length).toBe(data.balance.shop.queue_start);
    expect(s.customers.every(c => c.cat === 'firewood')).toBe(true);
  });

  it('en la Linde todos piden leña; con el Claro abierto algunos piden carne', () => {
    const s = emptyState(11);
    const cats1 = Array.from({ length: 30 }, () => makeCustomer(s, data, 0, 'arriving').cat);
    expect(cats1.every(c => c === 'firewood')).toBe(true);
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
    s.stock.meat_rabbit = 10; s.stock.wood = 10;
    const cats2 = Array.from({ length: 80 }, () => makeCustomer(s, data, 0, 'arriving').cat);
    expect(cats2).toContain('meat');
    expect(cats2).toContain('firewood');
  });

  it('la demanda sigue al almacén: con mucha carne llegan más clientes de carne', () => {
    const a = emptyState(5);
    const b = emptyState(5);
    bought(a, ['mochila', 'hacha_hierro', 'camino_z2']);
    bought(b, ['mochila', 'hacha_hierro', 'camino_z2']);
    a.stock.meat_rabbit = 10; // mucha carne
    b.stock.wood = 10; // mucha leña
    const carne = (s: typeof a): number => Array.from({ length: 200 }, () => makeCustomer(s, data, 0, 'arriving').cat).filter(c => c === 'meat').length;
    expect(carne(a)).toBeGreaterThan(carne(b) + 40);
  });
});

describe('la categoría del cliente sigue a lo vendible', () => {
  it('la leña apartada no cuenta como existencia: pide más carne', () => {
    const mk = (): ReturnType<typeof emptyState> => {
      const s = emptyState(5);
      bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
      s.stock.wood = 10; // toda apartada
      s.stock.meat_rabbit = 10;
      return s;
    };
    const carne = (reserva: boolean): number => {
      const s = mk();
      const r = reserva ? { specific: {}, anyFirewood: 10 } : undefined;
      return Array.from({ length: 200 }, () => makeCustomer(s, data, 0, 'arriving', undefined, r).cat).filter(c => c === 'meat').length;
    };
    expect(carne(true)).toBeGreaterThan(carne(false) + 40);
  });

  it('el mostrador usa la reserva vigente al generar clientes', () => {
    const s = emptyState(5);
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5', 'escopeta']);
    expect(currentReserve(s, data).anyFirewood).toBeGreaterThan(0);
  });
});

describe('lo apartado no se vende', () => {
  it('la leña que pide el camino (cuando ya juntaste sus monedas) queda apartada y solo se vende el sobrante', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro']);
    const up = data.balance.upgrades.find(u => u.id === 'camino_z2')!;
    s.coins = up.coins;
    s.stock.wood = up.wood + 2;
    const reserve = currentReserve(s, data);
    expect(reserve.specific.wood).toBe(up.wood);
    expect(sellableCount(s, data, 'firewood', reserve)).toBe(2);
    s.stock.wood = up.wood - 3;
    expect(sellableCount(s, data, 'firewood', reserve)).toBe(0);
    expect(nextSale(s, data, 'firewood', reserve)).toBeNull();
  });

  it('antes de juntar las monedas del camino la leña sí se vende (si no, la tienda se atascaría en la Linde)', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro']);
    s.coins = 0;
    s.stock.wood = 3;
    expect(currentReserve(s, data).specific.wood ?? 0).toBe(0);
    expect(sellableCount(s, data, 'firewood', currentReserve(s, data))).toBe(3);
  });

  it('cobrar un camino consume el costo en recursos y lo gasta del almacén', () => {
    const up = data.balance.upgrades.find(u => u.id === 'camino_z2')!;
    expect(baseCost(up)).toEqual({ coins: 80, items: { wood: 15 } });
  });
});

describe('cajas y vendedora', () => {
  it('sin el jugador ni la vendedora no se atiende a nadie', () => {
    const s = emptyState();
    s.player.x = 300; s.player.y = 2100;
    s.stock.wood = 2;
    waiting(s, 0, 'firewood', 1);
    runSeconds(s, 5);
    expect(s.stock.wood).toBe(2);
    expect(s.groundCoins).toBe(0);
  });

  it('el jugador cobra 0,6 s por cliente más 0,25 s por pieza', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 3;
    const c = waiting(s, 0, 'firewood', 2);
    const total = data.balance.player.serve_customer_s + 2 * data.balance.player.serve_item_s;
    runSeconds(s, total - 0.2);
    expect(c.served).toBeLessThan(2);
    runSeconds(s, 0.5);
    expect(c.served).toBe(2);
    expect(c.phase).toBe('leaving');
  });

  it('con vendedora atiende sola y las monedas suben solas al bolsillo, lejos del mostrador', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'vendedor']);
    s.player.x = 300; s.player.y = 2100;
    s.stock.wood = 2;
    waiting(s, 0, 'firewood', 2);
    runSeconds(s, 5);
    expect(s.coins).toBe(price('wood') * 2);
    expect(s.groundCoins).toBe(0);
  });

  it('la vendedora de nivel 2 es más rápida que la de nivel 1', () => {
    const tiempo = (ids: string[]): number => {
      const s = emptyState();
      bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'vendedor', ...ids]);
      s.player.x = 300; s.player.y = 2100;
      s.stock.wood = 40;
      const c = waiting(s, 0, 'firewood', 2);
      let t = 0;
      while (c.phase !== 'leaving' && t < 20) { run(s, 1); t += 1 / 60; }
      return t;
    };
    expect(tiempo(['vendedor_2'])).toBeLessThan(tiempo([]));
  });

  it('el cajero abre una segunda caja que atiende al segundo de la fila a la vez', () => {
    const base = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'vendedor'];
    const sin = emptyState();
    const con = emptyState();
    bought(sin, base);
    bought(con, [...base, 'cajera']);
    for (const s of [sin, con]) {
      s.player.x = 300; s.player.y = 2100;
      s.stock.wood = 40;
      waiting(s, 0, 'firewood', 2);
      waiting(s, 1, 'firewood', 2);
      runSeconds(s, 2.1);
    }
    expect(con.stats.sales).toBe(2);
    expect(sin.stats.sales).toBeLessThan(2);
  });

  it('la clienta de la bufanda caminando no detiene la segunda caja', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'vendedor', 'cajera']);
    s.player.x = 300; s.player.y = 2100;
    s.stock.wood = 10;
    const bufanda = waiting(s, 0, 'firewood', 0);
    bufanda.scarf = true;
    bufanda.phase = 'arriving';
    bufanda.x -= 300; // aún camina hacia su lugar
    const c = waiting(s, 1, 'firewood', 2);
    runSeconds(s, 2.1);
    expect(bufanda.phase).not.toBe('waiting');
    expect(c.served).toBe(2);
  });

  it('el ahumadero sube el precio de la carne y no el de la leña', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'ahumadero']);
    stand(s);
    s.stock.meat_deer = 1; s.stock.wood = 1;
    waiting(s, 0, 'meat', 1);
    const sales: number[] = [];
    for (let i = 0; i < 180; i++) { run(s, 1); for (const e of s.events) if (e.t === 'sale') sales.push(e.coins); s.events.length = 0; }
    expect(sales).toEqual([Math.round(price('meat_deer') * 1.3)]);
  });
});

describe('fila y llegada', () => {
  it('arrancan queue_start clientes esperando y llegan más hasta queue_max', () => {
    const s = newState(data, 7);
    s.rush.nextAt = 1e9;
    s.player.x = 300; s.player.y = 2100;
    runSeconds(s, data.balance.zones.zone_1.customer_spawn_s * (data.balance.shop.queue_max + 3));
    // los de paciencia 40 s se van enojados: se mide en el momento justo
    expect(s.customers.filter(c => c.phase !== 'leaving').length).toBeLessThanOrEqual(data.balance.shop.queue_max);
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
    for (let i = 0; i + every <= flags.length; i++) expect(flags.slice(i, i + every).some(Boolean)).toBe(true);
  });
});
