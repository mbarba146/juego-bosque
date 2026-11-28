// Cartas: cuándo caen, orden y garantía (src/game/cartas.ts).
import { describe, expect, it } from 'vitest';
import { closeCard, pickupCard, registerAction } from '../../src/game/cartas';
import { makeRng } from '../../src/game/rules';
import { data, emptyState } from './ayuda';

const cfg = data.balance.cards;

describe('cartas', () => {
  it('la carta 1 sale en la 4.ª acción y no antes', () => {
    const s = emptyState();
    const drops: (number | null)[] = [];
    for (let i = 0; i < cfg.first_card_at_action; i++) drops.push(registerAction(s, data, 1, 100, 900));
    expect(drops).toEqual([null, null, null, 1]);
    expect(s.cards.loot?.id).toBe(1);
  });

  it('la carta 5 no sale fuera de la zona 2 y sí dentro', () => {
    const s = emptyState();
    s.cards.found = [1, 2, 3, 4];
    s.cards.sinceDropT = cfg.pity_s + 1000; // ya toca por garantía
    for (let i = 0; i < 20; i++) expect(registerAction(s, data, 1, 100, 900)).toBeNull();
    expect(registerAction(s, data, 2, 100, 600)).toBe(5);
  });

  it('el orden nunca se salta aunque se hagan cientos de acciones en ambas zonas', () => {
    const s = emptyState(11);
    const dropped: number[] = [];
    const pick = makeRng(3);
    for (let i = 0; i < 600; i++) {
      s.cards.sinceDropT += 10;
      const zone = pick() < 0.5 ? 1 : 2;
      const id = registerAction(s, data, zone, 100, zone === 1 ? 900 : 600);
      if (id !== null) {
        dropped.push(id);
        s.player.x = s.cards.loot!.x; s.player.y = s.cards.loot!.y;
        pickupCard(s, data);
        closeCard(s);
      }
    }
    expect(dropped).toEqual([1, 2, 3, 4, 5]);
    expect(s.cards.found).toEqual([1, 2, 3, 4, 5]);
  });

  it('respeta min_gap_s: no cae una carta antes de la separación mínima', () => {
    const s = emptyState();
    s.cards.found = [1];
    s.cards.sinceDropT = cfg.min_gap_s - 1;
    for (let i = 0; i < 200; i++) expect(registerAction(s, data, 1, 100, 900)).toBeNull();
  });

  it('la garantía de pity_s la suelta aunque el azar diga que no', () => {
    // Arrange: una semilla cuyo primer número no pasa la probabilidad de caída.
    let seed = 1;
    while (makeRng(seed)() < cfg.drop_chance) seed++;
    const justBefore = emptyState();
    justBefore.rng = seed;
    justBefore.cards.found = [1];
    justBefore.cards.sinceDropT = cfg.pity_s - 1;
    const atPity = emptyState();
    atPity.rng = seed;
    atPity.cards.found = [1];
    atPity.cards.sinceDropT = cfg.pity_s;

    expect(registerAction(justBefore, data, 1, 100, 900)).toBeNull(); // sin garantía, el azar la niega
    expect(registerAction(atPity, data, 1, 100, 900)).toBe(2);
  });

  it('con el azar a favor cae después de min_gap_s', () => {
    let seed = 1;
    while (makeRng(seed)() >= cfg.drop_chance) seed++;
    const s = emptyState();
    s.rng = seed; // el generador del estado arranca justo en esa semilla
    s.cards.found = [1];
    s.cards.sinceDropT = cfg.min_gap_s;
    expect(registerAction(s, data, 1, 100, 900)).toBe(2);
  });

  it('recoger la carta pausa el juego y cerrar lo reanuda', () => {
    const s = emptyState();
    s.cards.loot = { id: 3, x: 50, y: 900 };
    s.cards.found = [1, 2];
    s.player.x = 50; s.player.y = 900;
    pickupCard(s, data);
    expect(s.mode).toBe('card');
    expect(s.cards.open).toBe(3);
    expect(s.cards.found).toEqual([1, 2, 3]);
    closeCard(s);
    expect(s.mode).toBe('play');
  });

  it('el juego no avanza mientras hay una carta abierta', async () => {
    const { step } = await import('../../src/game/step');
    const s = emptyState();
    s.mode = 'card';
    const t0 = s.t;
    for (let i = 0; i < 60; i++) step(s, { dx: 1, dy: 0 }, data);
    expect(s.t).toBe(t0);
  });

  it('los textos de las cartas existen para todas las cartas de la maqueta', () => {
    for (let id = 1; id <= cfg.total_in_prototype; id++) {
      expect(data.cartas.find(c => c.id === id)?.texto.length).toBeGreaterThan(0);
    }
  });
});
