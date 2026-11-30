// Hora pico, paciencia, combo y propinas (src/game/rush.ts y mostrador.ts; economia-v2 §3).
import { describe, expect, it } from 'vitest';
import { newState } from '../../src/game/estado';
import { rushRemaining } from '../../src/game/rush';
import { step } from '../../src/game/step';
import { NO_INPUT, bought, data, emptyState, run, runSeconds, stand, waiting } from './ayuda';

const R = data.balance.rush;

function eventsOf(s: ReturnType<typeof emptyState>, seconds: number, t: string): number {
  let n = 0;
  for (let i = 0; i < seconds * 60; i++) {
    step(s, NO_INPUT, data);
    n += s.events.filter(e => e.t === t).length;
    s.events.length = 0;
  }
  return n;
}

describe('hora pico', () => {
  it('no llega antes de first_at_s ni sin las primeras ventas', () => {
    const s = emptyState();
    s.rush.nextAt = R.first_at_s;
    s.player.x = 300; s.player.y = 2100;
    runSeconds(s, R.first_at_s + 5);
    expect(s.rush.phase).toBe('idle'); // 0 ventas
    s.stats.sales = R.first_needs_sales;
    run(s, 2);
    expect(s.rush.phase).toBe('warning');
  });

  it('avisa warning_s, dura duration_s y cierra con un resumen de summary_s', () => {
    const s = emptyState();
    s.stats.sales = R.first_needs_sales;
    s.rush.nextAt = 0;
    run(s, 2);
    expect(s.rush.phase).toBe('warning');
    expect(rushRemaining(s, data)).toBeCloseTo(R.warning_s, 0);
    runSeconds(s, R.warning_s + 0.1);
    expect(s.rush.phase).toBe('active');
    runSeconds(s, R.duration_s + 0.1);
    expect(s.rush.phase).toBe('summary');
    expect(s.rush.count).toBe(1);
    runSeconds(s, R.summary_s + 0.1);
    expect(s.rush.phase).toBe('idle');
  });

  it('el siguiente aviso llega period_s después del anterior', () => {
    const s = emptyState();
    s.stats.sales = R.first_needs_sales;
    s.rush.nextAt = 0;
    run(s, 2);
    const first = s.t;
    expect(s.rush.nextAt).toBeCloseTo(first + R.period_s, 1);
    runSeconds(s, R.period_s + 1);
    expect(s.rush.count).toBeGreaterThanOrEqual(1);
    expect(['warning', 'active']).toContain(s.rush.phase);
  });

  it('durante la hora pico los clientes llegan 1/spawn_mult más rápido', () => {
    const llegadas = (activo: boolean): number => {
      const s = emptyState();
      s.upgrades.bought = [];
      s.rush.phase = activo ? 'active' : 'idle';
      s.rush.t = 0;
      s.spawnT = 0;
      s.player.x = 300; s.player.y = 2100;
      let n = 0;
      for (let i = 0; i < 60 * 12; i++) {
        step(s, NO_INPUT, data);
        n += s.events.filter(e => e.t === 'customer').length;
        s.events.length = 0;
        s.customers = []; // la fila nunca se llena
        if (s.rush.phase === 'active') s.rush.t = 0;
      }
      return n;
    };
    expect(llegadas(true)).toBeGreaterThan(llegadas(false) * 2.5);
  });

  it('la fila crece hasta queue_overflow_max en la hora pico y no más allá', () => {
    const s = emptyState();
    s.rush.phase = 'active';
    s.spawnT = 0;
    s.player.x = 300; s.player.y = 2100;
    let max = 0;
    for (let i = 0; i < 60 * 12; i++) {
      step(s, NO_INPUT, data);
      s.rush.t = 0;
      for (const c of s.customers) c.patience = 1e6; // que nadie se vaya
      max = Math.max(max, s.customers.filter(c => c.phase !== 'leaving').length);
    }
    expect(max).toBe(R.queue_overflow_max);
    expect(R.queue_overflow_max).toBeGreaterThan(data.balance.shop.queue_max);
  });

  it('los clientes que llegan en la hora pico traen rush.patience_s en vez de la paciencia normal', () => {
    const s = emptyState();
    s.rush.phase = 'active';
    s.spawnT = 0;
    s.player.x = 300; s.player.y = 2100;
    run(s, 2);
    expect(s.customers[0].patienceMax).toBe(R.patience_s);
    const n = newState(data, 1);
    expect(n.customers[0].patienceMax).toBe(data.balance.customers.patience_s);
  });
});

describe('paciencia', () => {
  it('se agota y el cliente se va enojado sin comprar, sin perder monedas', () => {
    const s = emptyState();
    s.player.x = 300; s.player.y = 2100;
    s.coins = 25;
    s.stock.wood = 3;
    const c = waiting(s, 0, 'firewood', 1);
    const angry = eventsOf(s, data.balance.customers.patience_s + 2, 'angry');
    expect(angry).toBe(1);
    expect(c.angry).toBe(true);
    expect(c.served).toBe(0);
    expect(s.stats.angry).toBe(1);
    expect(s.coins).toBe(25 - R.angry_leave.coin_penalty);
    expect(s.stock.wood).toBe(3);
  });

  it('se congela mientras lo atienden', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 40;
    const c = waiting(s, 0, 'firewood', 6);
    runSeconds(s, 0.8);
    const antes = c.patience;
    runSeconds(s, 0.4);
    expect(c.serving).toBe(true);
    expect(c.patience).toBe(antes);
  });

  it('sin existencias que venderle la paciencia sí corre', () => {
    const s = emptyState();
    stand(s);
    const c = waiting(s, 0, 'firewood', 1);
    runSeconds(s, 3);
    expect(c.serving).toBe(false);
    expect(c.patience).toBeLessThan(c.patienceMax - 2.5);
  });

  it('un cliente que se va enojado en la hora pico cuenta como perdido y rompe el combo', () => {
    const s = emptyState();
    s.player.x = 300; s.player.y = 2100;
    s.rush.phase = 'active';
    s.combo = { n: 4, t: 0, best: 4 };
    const c = waiting(s, 0, 'firewood', 1);
    c.patience = 0.01;
    run(s, 3);
    expect(s.rush.lost).toBe(1);
    expect(s.combo.n).toBe(0);
  });
});

describe('combo y propinas', () => {
  it('atender con más del 50 % de paciencia sube el combo en 1 y deja propina de 5 % por nivel', () => {
    const s = emptyState();
    stand(s);
    s.stock = { wood_birch: 10 };
    bought(s, ['mochila']);
    s.combo = { n: 3, t: 0, best: 3 };
    waiting(s, 0, 'firewood', 2);
    runSeconds(s, 3);
    const venta = 2 * data.balance.resources.wood_birch.price;
    expect(s.combo.n).toBe(4);
    expect(s.earned).toBe(venta + Math.round(venta * R.combo.tip_per_level * 4));
  });

  it('atender con poca paciencia no sube el combo ni lo rompe', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 10;
    s.combo = { n: 3, t: 0, best: 3 };
    const c = waiting(s, 0, 'firewood', 1);
    c.patience = c.patienceMax * (R.combo.fast_threshold - 0.1);
    runSeconds(s, 3);
    expect(s.stats.sales).toBe(1);
    expect(s.combo.n).toBe(3);
  });

  it('el combo nunca pasa de combo.max', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 200;
    s.combo = { n: R.combo.max, t: 0, best: R.combo.max };
    for (let i = 0; i < 4; i++) waiting(s, i % 3, 'firewood', 1);
    runSeconds(s, 6);
    expect(s.combo.n).toBe(R.combo.max);
  });

  it('cae a 0 si pasan decay_s sin vender', () => {
    const s = emptyState();
    s.player.x = 300; s.player.y = 2100;
    s.combo = { n: 5, t: 0, best: 5 };
    runSeconds(s, R.combo.decay_s - 1);
    expect(s.combo.n).toBe(5);
    runSeconds(s, 2);
    expect(s.combo.n).toBe(0);
  });

  it('en la hora pico cada cliente deja además tip_coins', () => {
    const s = emptyState();
    stand(s);
    s.stock.wood = 10;
    s.rush.phase = 'active';
    waiting(s, 0, 'firewood', 1);
    runSeconds(s, 3);
    expect(s.rush.served).toBe(1);
    expect(s.rush.tips).toBeGreaterThanOrEqual(R.tip_coins);
  });
});
