// Tala, caza y carga (src/game/step.ts). La leña que suelta un árbol sale de balance.trees[kind].item.
import { describe, expect, it } from 'vitest';
import { derive } from '../../src/game/estado';
import { step } from '../../src/game/step';
import type { Animal, Tree } from '../../src/game/tipos';
import { NO_INPUT, bought, data, emptyState, run } from './ayuda';

const pine = data.balance.trees.pine;
const Y = 2100; // zona 1 (la Linde)

function treeAt(x: number, y: number, kind = 'pine', zone = 1): Tree {
  return { id: 1, kind, x, y, hp: data.balance.trees[kind].hp, alive: true, respawnT: 0, zone, variant: 0 };
}

describe('tala', () => {
  it('da la leña del árbol solo al completar sus golpes de hp', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = Y;
    s.trees = [treeAt(210, Y)];

    const hits: number[] = [];
    for (let i = 0; i < 600 && s.trees[0].alive; i++) {
      step(s, NO_INPUT, data);
      for (const e of s.events) if (e.t === 'hit') hits.push(s.carry.length);
      s.events.length = 0;
    }

    expect(hits.length).toBe(Math.ceil(pine.hp / data.balance.player.damage));
    expect(hits.slice(0, -1).every(n => n === 0)).toBe(true); // nada de leña antes del último golpe
    expect(s.trees[0].alive).toBe(false);
    expect(s.carry).toEqual(Array(pine.wood).fill(pine.item));
  });

  it('un roble suelta leña de roble y no la de pino', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4']);
    s.player.x = 200; s.player.y = 1100;
    s.trees = [treeAt(210, 1100, 'oak', 4)];
    run(s, 60 * 12);
    expect(s.trees[0].alive).toBe(false);
    expect(new Set(s.carry)).toEqual(new Set([data.balance.trees.oak.item]));
  });

  it('respeta el intervalo entre golpes', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = Y;
    s.trees = [treeAt(210, Y)];
    run(s, Math.round(data.balance.player.hit_interval_s * 60) - 2);
    expect(s.trees[0].hp).toBe(pine.hp - 1);
    run(s, 4);
    expect(s.trees[0].hp).toBe(pine.hp - 2);
  });

  it('no tala un árbol fuera de action_range', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = Y;
    s.trees = [treeAt(200 + data.balance.player.action_range + 5, Y)];
    run(s, 120);
    expect(s.trees[0].hp).toBe(pine.hp);
  });

  it('el árbol vuelve a crecer tras respawn_s', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = Y;
    s.trees = [treeAt(210, Y)];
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
    s.player.x = 200; s.player.y = Y;
    s.trees = [treeAt(210, Y)];
    s.carry = Array(cap - pine.wood + 1).fill('wood');
    run(s, 120);
    expect(s.trees[0].hp).toBe(pine.hp);
    expect(s.carry.length).toBe(cap - pine.wood + 1);
  });

  it('nunca pasa de la capacidad aunque haya muchos árboles', () => {
    const s = emptyState();
    const cap = derive(s, data).capacity;
    s.player.x = 200; s.player.y = Y;
    s.trees = [0, 1, 2, 3, 4].map(i => ({ ...treeAt(200 + i * 4, Y + i * 3), id: i + 1 }));
    let max = 0;
    for (let i = 0; i < 60 * 30; i++) {
      step(s, NO_INPUT, data);
      max = Math.max(max, s.carry.length);
    }
    expect(max).toBeLessThanOrEqual(cap);
    expect(s.carry.length).toBeGreaterThan(0);
  });

  it('un venado da su carne y cuenta como muerte en su zona', () => {
    const s = emptyState();
    bought(s, ['mochila', 'hacha_hierro', 'camino_z2']);
    s.player.x = 200; s.player.y = 1800;
    const a = data.balance.animals;
    const deer: Animal = {
      id: 1, kind: 'deer', x: 205, y: 1800, homeX: 205, homeY: 1800, hp: a.deer.hp, alive: true,
      respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: 1, zone: 2, stunCd: 0,
    };
    s.animals = [deer];
    const flee = a.deer.flee_radius;
    a.deer.flee_radius = 0; // para que no huya durante la prueba
    try { run(s, 60 * 10); } finally { a.deer.flee_radius = flee; }
    expect(s.carry.filter(i => i === 'meat_deer').length).toBe(a.deer.meat);
    expect(s.stats.kills.deer).toBe(1);
    expect(s.stats.zoneKills[2]).toBe(1);
  });
});

describe('jabalí y oso', () => {
  it('aturden al jugador al acercarse, sin quitarle nada, y esperan antes de volver a hacerlo', () => {
    const s = emptyState();
    bought(s, ['mochila', 'camino_z2', 'camino_z3', 'camino_z4']);
    s.player.x = 200; s.player.y = 1100;
    const cfg = data.balance.animals.boar;
    s.animals = [{
      id: 1, kind: 'boar', x: 200 + (cfg.charge_radius ?? 0) - 5, y: 1100, homeX: 0, homeY: 0, hp: cfg.hp, alive: true,
      respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: 1, zone: 4, stunCd: 0,
    }];
    s.carry = ['wood', 'wood'];
    run(s, 2);
    expect(s.player.stunT).toBeGreaterThan(0);
    expect(s.carry.length).toBe(2); // sin pérdida
    expect(s.animals[0].stunCd).toBeGreaterThan(0);
    const before = s.player.stunT;
    run(s, 30);
    expect(s.player.stunT).toBeLessThan(before); // el aturdimiento corre y no se renueva mientras espera el jabalí
  });

  it('un jugador aturdido no se mueve', () => {
    const s = emptyState();
    s.player.x = 200; s.player.y = Y;
    s.player.stunT = 0.5;
    run(s, 10, { dx: 1, dy: 0 });
    expect(s.player.x).toBe(200);
  });
});
