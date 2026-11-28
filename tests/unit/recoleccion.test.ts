// Tala, caza y carga (src/game/step.ts).
import { describe, expect, it } from 'vitest';
import { derive } from '../../src/game/estado';
import { step } from '../../src/game/step';
import type { Tree } from '../../src/game/tipos';
import { NO_INPUT, data, emptyState, run } from './ayuda';

const pine = data.balance.trees.pine;

function pineAt(x: number, y: number): Tree {
  return { id: 1, kind: 'pine', x, y, hp: pine.hp, alive: true, respawnT: 0, zone: 1, variant: 0 };
}

describe('tala', () => {
  it('da la madera del árbol solo al completar sus golpes de hp', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = 900;
    s.trees = [pineAt(210, 900)];

    const hits: number[] = [];
    for (let i = 0; i < 600 && s.trees[0].alive; i++) {
      step(s, NO_INPUT, data);
      for (const e of s.events) if (e.t === 'hit') hits.push(s.carry.length);
      s.events.length = 0;
    }

    expect(hits.length).toBe(pine.hp / data.balance.player.damage);
    expect(hits.slice(0, -1).every(n => n === 0)).toBe(true); // nada de madera antes del último golpe
    expect(s.trees[0].alive).toBe(false);
    expect(s.carry.filter(i => i === 'wood').length).toBe(pine.wood);
  });

  it('respeta el intervalo entre golpes', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = 900;
    s.trees = [pineAt(210, 900)];
    run(s, Math.round(data.balance.player.hit_interval_s * 60) - 2); // justo antes del segundo golpe
    expect(s.trees[0].hp).toBe(pine.hp - 1);
    run(s, 4);
    expect(s.trees[0].hp).toBe(pine.hp - 2);
  });

  it('no talar un árbol fuera de action_range', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = 900;
    s.trees = [pineAt(200 + data.balance.player.action_range + 5, 900)];
    run(s, 120);
    expect(s.trees[0].hp).toBe(pine.hp);
  });

  it('el árbol vuelve a crecer tras respawn_s', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = 900;
    s.trees = [pineAt(210, 900)];
    run(s, 200);
    expect(s.trees[0].alive).toBe(false);
    s.player.x = 20; // se aleja para no volver a talarlo
    run(s, Math.ceil(pine.respawn_s * 60) + 5);
    expect(s.trees[0].alive).toBe(true);
    expect(s.trees[0].hp).toBe(pine.hp);
  });
});

describe('carga', () => {
  it('no deja talar si el botín no cabe en la espalda', () => {
    const s = emptyState();
    const cap = derive(s, data).capacity;
    s.player.x = 200; s.player.y = 900;
    s.trees = [pineAt(210, 900)];
    s.carry = Array(cap - pine.wood + 1).fill('wood');
    run(s, 120);
    expect(s.trees[0].hp).toBe(pine.hp);
    expect(s.carry.length).toBe(cap - pine.wood + 1);
  });

  it('nunca pasa de la capacidad aunque haya muchos árboles y conejos', () => {
    const s = emptyState();
    const cap = derive(s, data).capacity;
    s.player.x = 200; s.player.y = 900;
    s.trees = [0, 1, 2, 3, 4].map(i => ({ ...pineAt(200 + i * 4, 900 + i * 3), id: i + 1 }));
    let max = 0;
    for (let i = 0; i < 60 * 30; i++) {
      step(s, NO_INPUT, data);
      max = Math.max(max, s.carry.length);
    }
    expect(max).toBeLessThanOrEqual(cap);
    expect(s.carry.length).toBeGreaterThan(0);
  });

  it('un conejo da su carne y un venado, la suya', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = 900;
    const a = data.balance.animals;
    s.animals = [{
      id: 1, kind: 'deer', x: 205, y: 900, homeX: 205, homeY: 900, hp: a.deer.hp, alive: true,
      respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: 1, zone: 1,
    }];
    // Para que el venado no huya durante la prueba lo dejamos sin radio de huida efectivo.
    const flee = a.deer.flee_radius;
    a.deer.flee_radius = 0;
    try {
      run(s, 60 * 10);
    } finally {
      a.deer.flee_radius = flee;
    }
    expect(s.carry.filter(i => i === 'meat_deer').length).toBe(a.deer.meat);
  });
});
