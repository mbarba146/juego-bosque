// Empleados (src/game/empleados.ts, economia-v2 §6): se crean al contratar, trabajan solos y llenan el almacén.
import { describe, expect, it } from 'vitest';
import { stockOf } from '../../src/game/almacen';
import { workersOf, workingCount } from '../../src/game/empleados';
import { derive } from '../../src/game/estado';
import type { Animal, Tree } from '../../src/game/tipos';
import { step } from '../../src/game/step';
import { NO_INPUT, bought, data, emptyState, run, runSeconds } from './ayuda';

const BASE = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3'];
const pine = (id: number, x: number, y: number): Tree => ({ id, kind: 'pine', x, y, hp: data.balance.trees.pine.hp, alive: true, respawnT: 0, zone: 1, variant: 0 });

describe('contratar', () => {
  it('un empleado aparece al contratarlo y los niveles agregan trabajadores', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador']);
    run(s, 2);
    expect(s.employees.filter(e => e.kind === 'lenador').length).toBe(1);
    bought(s, ['lenador_2']);
    run(s, 2);
    expect(s.employees.filter(e => e.kind === 'lenador').length).toBe(workersOf(data, derive(s, data), 'lenador'));
    expect(s.employees.filter(e => e.kind === 'lenador').length).toBe(2);
    bought(s, ['lenador_3']);
    run(s, 2);
    expect(s.employees.filter(e => e.kind === 'lenador').length).toBe(3);
  });

  it('comprar el círculo en el mundo emite el evento de contratación', () => {
    const s = emptyState();
    bought(s, BASE);
    s.coins = 1000;
    s.mode = 'play';
    [s.player.x, s.player.y] = data.layout.upgrade_circles.lenador;
    const kinds: string[] = [];
    for (let i = 0; i < 180; i++) { run(s, 1); for (const e of s.events) if (e.t === 'hire') kinds.push(e.kind); s.events.length = 0; }
    expect(kinds).toEqual(['lenador']);
  });
});

describe('leñador', () => {
  it('tala pinos de la Linde y deja la leña en el almacén sin que el jugador haga nada', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador']);
    s.trees = [pine(1, 120, 2150), pine(2, 160, 2150), pine(3, 200, 2150)];
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 90);
    expect(stockOf(s, data, 'firewood')).toBeGreaterThanOrEqual(data.balance.trees.pine.wood);
    expect(s.carry).toEqual([]);
    expect(s.stats.trees).toBe(0); // los árboles los taló el empleado, no el jugador
  });

  it('dos leñadores no atacan el mismo árbol', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador', 'lenador_2']);
    s.trees = [pine(1, 120, 2150), pine(2, 200, 2150)];
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 25);
    const targets = s.employees.filter(e => e.phase === 'walk' || e.phase === 'work').map(e => e.target);
    expect(new Set(targets).size).toBe(targets.length);
  });

  it('se sienta a descansar cuando el almacén de leña llega al tope', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador']);
    s.trees = [pine(1, 120, 2150)];
    s.stock.wood = data.balance.firewood.storage.employee_cap_firewood;
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 20);
    const l = s.employees.find(e => e.kind === 'lenador')!;
    expect(l.phase).toBe('rest');
    expect(s.trees[0].hp).toBe(data.balance.trees.pine.hp); // no taló nada
    expect(workingCount(s, data).working).toBe(0);
  });

  it('sus golpes no son del jugador: no cuentan para las cartas ni para stats del jugador', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador']);
    s.trees = [pine(1, 120, 2150)];
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 60);
    expect(s.cards.actions).toBe(0);
    expect(s.stats.zoneActions.every(n => n === 0)).toBe(true);
  });
});

describe('cazadora', () => {
  it('caza venados del Claro y cuelga la carne en el almacén', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador', 'cazador']);
    const deer: Animal = {
      id: 1, kind: 'deer', x: 160, y: 1800, homeX: 160, homeY: 1800, hp: data.balance.animals.deer.hp, alive: true,
      respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: 1, zone: 2, stunCd: 0,
    };
    s.animals = [deer];
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 120);
    expect(stockOf(s, data, 'meat')).toBeGreaterThanOrEqual(data.balance.animals.deer.meat);
    expect(s.stats.animals).toBe(0);
  });
});

describe('carretero', () => {
  it('baja lo que dejas en el puesto de acopio al almacén de la base', () => {
    const s = emptyState();
    bought(s, [...BASE, 'camino_z4', 'carretero']);
    const box = data.layout.landmarks.drop_box;
    s.player.x = box[0]; s.player.y = box[1];
    s.carry = ['wood_oak', 'wood_oak', 'wood_birch'];
    run(s, 60);
    expect(s.carry).toEqual([]);
    expect(s.dropBox.length + s.employees.reduce((n, e) => n + e.carry.length, 0)).toBe(3);
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 1 * data.balance.employees.carretero.trip_px / data.balance.employees.carretero.walk_speed + data.balance.employees.carretero.load_wait_s + 3);
    expect(s.stock.wood_oak).toBe(2);
    expect(s.stock.wood_birch).toBe(1);
  });

  it('el puesto de acopio tiene tope: lo que no cabe se queda en la carga', () => {
    const d2 = structuredClone(data);
    d2.balance.employees.carretero.box_cap = 3;
    const s = emptyState();
    bought(s, [...BASE, 'camino_z4', 'carretero']);
    const box = data.layout.landmarks.drop_box;
    s.player.x = box[0]; s.player.y = box[1];
    s.carry = ['wood_oak', 'wood_oak', 'wood_oak', 'wood_oak', 'wood_oak'];
    for (let i = 0; i < 60; i++) step(s, NO_INPUT, d2);
    expect(s.dropBox.length).toBe(3);
    expect(s.carry.length).toBe(2);
  });

  it('el tope del puesto cabe en lo que acepta el guardado', () => {
    expect(data.balance.employees.carretero.box_cap).toBeLessThanOrEqual(400);
  });

  it('sin carretero el puesto de acopio no recibe nada', () => {
    const s = emptyState();
    bought(s, [...BASE, 'camino_z4']);
    const box = data.layout.landmarks.drop_box;
    s.player.x = box[0]; s.player.y = box[1];
    s.carry = ['wood_oak'];
    run(s, 60);
    expect(s.carry).toEqual(['wood_oak']);
    expect(s.dropBox).toEqual([]);
  });

  it('lleva como máximo `carry` piezas por viaje', () => {
    const s = emptyState();
    bought(s, [...BASE, 'camino_z4', 'carretero']);
    s.dropBox = Array(data.balance.employees.carretero.carry + 5).fill('wood_oak');
    s.player.x = 300; s.player.y = 2300;
    run(s, 5);
    const c = s.employees.find(e => e.kind === 'carretero')!;
    expect(c.carry.length).toBe(data.balance.employees.carretero.carry);
    expect(s.dropBox.length).toBe(5);
  });
});

describe('contador de empleados del HUD', () => {
  it('cuenta a la vendedora y al cajero junto con los que caminan', () => {
    const s = emptyState();
    bought(s, [...BASE, 'vendedor', 'cajera']);
    expect(workingCount(s, data)).toEqual({ working: 2, total: 2 });
  });
});

describe('leñador con leña apartada', () => {
  it('sigue talando si el almacén solo tiene lo apartado para la puerta (no cuenta contra el tope)', () => {
    const s = emptyState();
    bought(s, [...BASE, 'lenador', 'escopeta']);
    s.trees = [pine(1, 120, 2150)];
    s.stock.wood = data.balance.firewood.storage.employee_cap_firewood; // todo apartado para la ofrenda
    s.player.x = 300; s.player.y = 2300;
    runSeconds(s, 20);
    expect(s.trees[0].hp).toBeLessThan(data.balance.trees.pine.hp);
  });
});
