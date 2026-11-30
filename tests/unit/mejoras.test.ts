// Mejoras, puertas y zonas (src/game/mejoras.ts, zonas.ts): pago parcial, requisitos, carta leída, celebración y ayuda al torpe.
import { describe, expect, it } from 'vitest';
import { derive, minWalkY } from '../../src/game/estado';
import {
  catchUpDiscount, catchUpTarget, costOf, isAvailable, visibleUpgrades,
} from '../../src/game/mejoras';
import { step } from '../../src/game/step';
import { celebrationPhase, skipCelebration } from '../../src/game/zonas';
import { NO_INPUT, bought, circle, data, emptyState, run, runSeconds } from './ayuda';

const up = (id: string) => data.balance.upgrades.find(u => u.id === id)!;
const onCircle = (s: ReturnType<typeof emptyState>, id: string): void => {
  const [x, y] = circle(id);
  s.player.x = x; s.player.y = y;
};

describe('mejoras', () => {
  it('paga monedas poco a poco mientras el jugador está encima y compra al completar', () => {
    const s = emptyState();
    s.coins = up('mochila').coins;
    onCircle(s, 'mochila');
    run(s, 20);
    expect(s.coins).toBeLessThan(up('mochila').coins);
    expect(s.upgrades.bought).toEqual([]);
    runSeconds(s, data.layout.buy.fill_s + 0.5);
    expect(s.upgrades.bought).toEqual(['mochila']);
    expect(s.coins).toBe(0);
    expect(derive(s, data).capacity).toBe(up('mochila').effect.carry_capacity);
  });

  it('el pago parcial se guarda si el jugador se va y sigue donde quedó', () => {
    const s = emptyState();
    s.coins = 100;
    onCircle(s, 'mochila');
    run(s, 25);
    const paid = s.upgrades.progress.mochila.coins;
    expect(paid).toBeGreaterThan(0);
    s.player.x = 300; s.player.y = 2200;
    run(s, 60);
    expect(s.upgrades.progress.mochila.coins).toBe(paid);
  });

  it('sin monedas no paga ni acumula crédito', () => {
    const s = emptyState();
    onCircle(s, 'mochila');
    runSeconds(s, 3);
    expect(s.upgrades.bought).toEqual([]);
    s.coins = 100;
    run(s, 5);
    expect(s.upgrades.progress.mochila.coins).toBeLessThanOrEqual(2); // a ritmo normal, no de golpe
  });

  it('no está disponible hasta comprar lo que pide (requires)', () => {
    const s = emptyState();
    expect(isAvailable(s, up('hacha_hierro'))).toBe(false);
    bought(s, ['mochila']);
    expect(isAvailable(s, up('hacha_hierro'))).toBe(true);
  });

  it('muestra las disponibles y solo la siguiente bloqueada', () => {
    const s = emptyState();
    const v = visibleUpgrades(s, data);
    expect(v.filter(x => x.status === 'available').map(x => x.up.id)).toEqual(['mochila']);
    expect(v.filter(x => x.status === 'locked').length).toBe(1);
  });

  it('las mejoras de combate no aparecen hasta las caídas que piden (decisión 6)', () => {
    const s = emptyState();
    bought(s, ['escopeta']);
    const ids = (): string[] => visibleUpgrades(s, data).map(v => v.up.id);
    expect(ids()).not.toContain('vida_1');
    s.arena.deaths = 1;
    s.upgrades.bought.push('mochila', 'hacha_hierro', 'botas', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5');
    expect(isAvailable(s, up('vida_1'))).toBe(true);
    expect(isAvailable(s, up('frasco_3'))).toBe(false);
  });

  it('antes del primer intento solo hay a la venta 2 de las 8 mejoras de combate', () => {
    const s = emptyState();
    const todas = [...data.balance.upgrades.map(u => u.id)];
    bought(s, todas.filter(id => !data.balance.combat_economy.levels.some(l => l.id === id) && id !== 'cabana'));
    const disponibles = data.balance.upgrades.filter(u => u.kind === 'combat' && u.id !== 'escopeta' && isAvailable(s, u));
    expect(disponibles.length).toBeLessThanOrEqual(data.balance.combat_economy.max_levels_before_first_attempt);
  });
});

describe('puertas de zona', () => {
  it('el Camino al Claro cobra monedas Y leña de pino, de la carga primero y luego del almacén', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro']);
    const camino = up('camino_z2');
    s.coins = camino.coins;
    s.carry = ['wood', 'wood'];
    s.stock.wood = camino.wood - 2;
    onCircle(s, 'camino_z2');
    runSeconds(s, data.layout.buy.fill_s + 1);
    expect(s.upgrades.bought).toContain('camino_z2');
    expect(s.coins).toBe(0);
    expect(s.carry).toEqual([]);
    expect(s.stock.wood ?? 0).toBe(0);
  });

  it('con las monedas pero sin la leña no abre', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro']);
    s.coins = 500;
    s.stock.wood = up('camino_z2').wood - 1;
    onCircle(s, 'camino_z2');
    runSeconds(s, 5);
    expect(s.upgrades.bought).not.toContain('camino_z2');
  });

  it('la Senda al Campamento exige haber LEÍDO la carta 6: encontrarla no basta', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
    s.coins = 1000;
    s.stock.wood = 100;
    expect(isAvailable(s, up('camino_z3'))).toBe(false);
    s.cards.found = [1, 2, 3, 4, 5, 6];
    s.cards.open = 6; // abierta, aún sin leer
    expect(isAvailable(s, up('camino_z3'))).toBe(false);
    s.cards.open = null;
    expect(isAvailable(s, up('camino_z3'))).toBe(true);
  });

  it('abrir una zona congela el juego con una celebración y sube la zona más honda', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro']);
    s.coins = 80; s.stock.wood = 15; s.earned = 123;
    onCircle(s, 'camino_z2');
    runSeconds(s, 3);
    expect(s.mode).toBe('zone');
    expect(s.celebration?.zone).toBe(2);
    expect(s.world.deepest).toBe(2);
    expect(s.world.earnedAt[2]).toBe(123);
    const t = s.t;
    run(s, 30);
    expect(s.t).toBe(t); // el mundo está congelado
  });

  it('la celebración dura zone_total_s y luego hay una cuenta corta antes de reanudar', () => {
    const s = emptyState();
    s.mode = 'zone'; s.celebration = { zone: 2, t: 0 };
    runSeconds(s, data.layout.ui.zone_total_s - 0.2);
    expect(s.mode).toBe('zone');
    runSeconds(s, 0.3);
    expect(s.mode).toBe('resume');
    expect(s.celebration).toBeNull();
    runSeconds(s, data.layout.ui.zone_resume_s + 0.1);
    expect(s.mode).toBe('play');
  });

  it('un toque salta la celebración, pero no en los primeros 300 ms', () => {
    const s = emptyState();
    s.mode = 'zone'; s.celebration = { zone: 3, t: 0 };
    run(s, 6); // 100 ms
    expect(skipCelebration(s, data)).toBe(false);
    runSeconds(s, 0.5);
    expect(skipCelebration(s, data)).toBe(true);
    expect(celebrationPhase(data, s.celebration!.t)).toBe('end'); // la cámara ya vuelve al jugador (regreso exprés)
    runSeconds(s, data.layout.ui.zone_express_s + 0.1);
    expect(['resume', 'play']).toContain(s.mode);
  });

  it('la cerca de cada zona cierra el paso hasta comprar su camino', () => {
    const s = emptyState();
    const w = (): number => minWalkY(data, derive(s, data));
    expect(w()).toBe(data.balance.zones.zone_1.y_min + 8);
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
    expect(w()).toBe(data.balance.zones.zone_2.y_min + 8);
    s.player.y = 2300;
    run(s, 60 * 8, { dx: 0, dy: -1 });
    expect(s.player.y).toBeGreaterThanOrEqual(w() - 0.001);
  });

  it('la zona 6 queda cerrada: la zona más honda nunca pasa de 5 por caminos', () => {
    const s = emptyState();
    bought(s, data.balance.upgrades.filter(u => u.kind === 'path').map(u => u.id));
    expect(derive(s, data).zones).not.toContain('zone_6');
    expect(minWalkY(data, derive(s, data))).toBe(data.balance.zones.zone_5.y_min + 8);
  });
});

describe('ayuda para el jugador torpe (catch_up)', () => {
  const c = data.balance.catch_up;

  it('no hay descuento antes de after_s sin comprar', () => {
    const s = emptyState();
    s.sinceBuyT = c.after_s - 1;
    expect(catchUpDiscount(s, data)).toBe(0);
  });

  it('baja discount_per_min por minuto y se detiene en max_discount', () => {
    const s = emptyState();
    s.sinceBuyT = c.after_s + 60;
    expect(catchUpDiscount(s, data)).toBeCloseTo(c.discount_per_min, 5);
    s.sinceBuyT = c.after_s + 60 * 20;
    expect(catchUpDiscount(s, data)).toBe(c.max_discount);
  });

  it('se aplica al precio del círculo objetivo y no a los demás ni al combate', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'botas']);
    s.sinceBuyT = c.after_s + 60 * 10;
    const target = catchUpTarget(s, data)!;
    expect(target.kind).not.toBe('combat');
    expect(costOf(s, data, target).coins).toBe(Math.ceil(target.coins * (1 - c.max_discount)));
    const otro = visibleUpgrades(s, data).find(v => v.status === 'available' && v.up.id !== target.id);
    if (otro) expect(costOf(s, data, otro.up).coins).toBe(otro.up.coins);
  });

  it('comprar reinicia el contador de la ayuda', () => {
    const s = emptyState();
    s.sinceBuyT = c.after_s + 30;
    s.coins = 100;
    onCircle(s, 'mochila');
    runSeconds(s, 3);
    expect(s.upgrades.bought).toContain('mochila');
    expect(s.sinceBuyT).toBeLessThan(2);
  });

  it('el reloj de la ayuda corre solo mientras se juega (no en pausa)', () => {
    const s = emptyState();
    s.mode = 'card';
    step(s, NO_INPUT, data);
    expect(s.sinceBuyT).toBe(0);
  });
});

describe('estadísticas con compras fuera de orden', () => {
  const RUTA = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4'];
  it('una mejora inferior comprada después no baja la carga, la velocidad ni el daño', () => {
    const s = emptyState();
    bought(s, [...RUTA, 'carreta', 'botas_monte', 'hacha_acero', 'mochila_grande', 'botas']);
    const alta = derive(s, data);
    expect(alta.capacity).toBe(up('carreta').effect.carry_capacity);
    expect(alta.speed).toBe(up('botas_monte').effect.speed);
    expect(alta.damage).toBe(up('hacha_acero').effect.damage);
  });
});

describe('ayuda al torpe con monedas ya pagadas', () => {
  it('al completar con descuento se devuelve el excedente de monedas', () => {
    const s = emptyState();
    const base = up('mochila').coins;
    s.upgrades.progress.mochila = { coins: base, items: {}, accC: 0, acc: {} };
    s.sinceBuyT = 1e6; // descuento al tope
    const rebajado = costOf(s, data, up('mochila')).coins;
    expect(rebajado).toBeLessThan(base);
    onCircle(s, 'mochila');
    run(s, 2);
    expect(s.upgrades.bought).toEqual(['mochila']);
    expect(s.coins).toBe(base - rebajado);
  });
});
