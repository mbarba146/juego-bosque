// Mejoras: pago parcial, requisitos y efectos (src/game/mejoras.ts).
import { describe, expect, it } from 'vitest';
import { derive } from '../../src/game/estado';
import { visibleUpgrades } from '../../src/game/mejoras';
import { circle, data, emptyState, run } from './ayuda';

const mochila = data.balance.upgrades.find(u => u.id === 'mochila')!;

describe('mejoras', () => {
  it('una mejora a medias guarda el pago parcial al salir del círculo', () => {
    const s = emptyState();
    [s.player.x, s.player.y] = circle('mochila');
    s.coins = 10;
    s.carry = ['wood', 'wood'];

    run(s, 120); // paga todo lo que tiene, pero no alcanza
    expect(s.upgrades.bought).toEqual([]);
    expect(s.upgrades.progress.mochila.coins).toBe(10);
    expect(s.upgrades.progress.mochila.wood).toBe(2);
    expect(s.coins).toBe(0);
    expect(s.carry).toEqual([]);

    s.player.x = 300; s.player.y = 900; // se va
    run(s, 120);
    expect(s.upgrades.progress.mochila.coins).toBe(10);

    [s.player.x, s.player.y] = circle('mochila'); // vuelve con el resto
    s.coins = mochila.coins - 10;
    s.carry = Array(mochila.wood - 2).fill('wood');
    run(s, 120);
    expect(s.upgrades.bought).toEqual(['mochila']);
    expect(s.coins).toBe(0);
  });

  it('tarda aproximadamente fill_s en pagarse si hay recursos de sobra', () => {
    const s = emptyState();
    [s.player.x, s.player.y] = circle('mochila');
    s.coins = 100;
    s.carry = Array(mochila.wood).fill('wood');
    run(s, Math.round(data.layout.buy.fill_s * 60) - 6);
    expect(s.upgrades.bought).toEqual([]);
    run(s, 12);
    expect(s.upgrades.bought).toEqual(['mochila']);
    expect(s.coins).toBe(100 - mochila.coins);
  });

  it('requires bloquea: no se paga una mejora cuyo requisito falta', () => {
    const s = emptyState();
    [s.player.x, s.player.y] = circle('hacha_hierro');
    s.coins = 999;
    s.carry = Array(8).fill('wood');
    run(s, 300);
    expect(s.upgrades.bought).toEqual([]);
    expect(s.upgrades.progress.hacha_hierro).toBeUndefined();
    expect(s.coins).toBe(999);
  });

  it('muestra la disponible y solo la siguiente bloqueada en gris', () => {
    const s = emptyState();
    expect(visibleUpgrades(s, data).map(v => [v.up.id, v.status])).toEqual([
      ['mochila', 'available'],
      ['hacha_hierro', 'locked'],
    ]);
    s.upgrades.bought = ['mochila'];
    expect(visibleUpgrades(s, data).map(v => [v.up.id, v.status])).toEqual([
      ['hacha_hierro', 'available'],
      ['vendedor', 'locked'],
    ]);
  });

  it('aplica los efectos: mochila sube la carga y camino_z2 abre la zona 2', () => {
    const s = emptyState();
    expect(derive(s, data).capacity).toBe(data.balance.player.carry_capacity);
    expect(derive(s, data).zones).not.toContain('zone_2');
    s.upgrades.bought = ['mochila', 'hacha_hierro', 'vendedor', 'camino_z2'];
    const st = derive(s, data);
    expect(st.capacity).toBe(14);
    expect(st.damage).toBe(2);
    expect(st.seller).toBe(true);
    expect(st.zones).toContain('zone_2');
  });

  it('la cerca de la zona 2 frena al jugador hasta comprar el camino', () => {
    const s = emptyState();
    s.player.x = 180; s.player.y = 850;
    run(s, 600, { dx: 0, dy: -1 });
    expect(s.player.y).toBeGreaterThan(data.layout.fence.y);
    s.upgrades.bought = ['mochila', 'hacha_hierro', 'vendedor', 'camino_z2'];
    run(s, 600, { dx: 0, dy: -1 });
    expect(s.player.y).toBeLessThan(data.layout.fence.y);
    expect(s.player.y).toBeGreaterThan(data.balance.zones.zone_2.y_min);
  });
});
