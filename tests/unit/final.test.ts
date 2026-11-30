// Escena final: reloj de pasos, banderas del mundo y guardado de la partida terminada.
import { describe, expect, it } from 'vitest';
import { iniciarFinal, winArena } from '../../src/game/arena';
import { avanzarFinal, banderasFinal, pasoActual } from '../../src/game/final';
import { deserialize, serialize } from '../../src/game/guardado';
import { pasosFinal } from '../../src/game/narrativa/final';
import { newState } from '../../src/game/estado';
import { step } from '../../src/game/step';
import type { State } from '../../src/game/tipos';
import { bought, data, emptyState } from './ayuda';

const TODAS = Array.from({ length: 15 }, (_, i) => i + 1);

function ganada(): State {
  const s = emptyState();
  bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5', 'escopeta']);
  s.cards.found = [...TODAS];
  s.arena.inside = true;
  winArena(s, data);
  return s;
}

/** Corre la escena entera con pasos de 1/10 s. */
function correrTodo(s: State): string[] {
  const vistos: string[] = [];
  for (let i = 0; i < 20000 && s.mode === 'final'; i++) {
    step(s, { dx: 0, dy: 0 }, data, 0.1);
    for (const e of s.events) if (e.t === 'final_paso') vistos.push(e.id);
    s.events = [];
  }
  return vistos;
}

describe('escena final', () => {
  it('iniciarFinal entra en modo final sin tocar la carta y es idempotente', () => {
    const s = ganada();
    iniciarFinal(s);
    iniciarFinal(s);
    expect(s.mode).toBe('final');
    expect(s.events.filter(e => e.t === 'final_inicio')).toHaveLength(1);
    step(s, { dx: 0, dy: 0 }, data, 0.1);
    expect(pasoActual(s)).toBe('blanco');
  });

  it('recorre todos los pasos en orden y termina la partida', () => {
    const s = ganada();
    iniciarFinal(s);
    const vistos = correrTodo(s);
    const ids = pasosFinal().map(p => p.id);
    expect(vistos).toEqual([...ids.slice(ids.indexOf('blanco')), 'creditos']);
    expect(s.mode).toBe('play');
    expect(s.arena.terminado).toBe(true);
    expect(s.final).toBeNull();
  });

  it('las banderas se encienden en su paso y se quedan', () => {
    const s = ganada();
    iniciarFinal(s);
    expect(banderasFinal(s)?.sinRebrote).toBe(false);
    let nieve = false;
    for (let i = 0; i < 20000 && s.mode === 'final'; i++) {
      step(s, { dx: 0, dy: 0 }, data, 0.1);
      const b = banderasFinal(s);
      if (b?.nieve) nieve = true;
      if (nieve && b) expect(b.nieve).toBe(true);
    }
    expect(nieve).toBe(true);
  });

  it('tras el final el mundo no corre: ni rebrotan árboles y animales ni llegan clientes', () => {
    const s = newState(data, 7);
    s.cards.found = [...TODAS];
    s.arena.inside = true;
    winArena(s, data);
    iniciarFinal(s);
    correrTodo(s);
    expect(banderasFinal(s)).toEqual({ sinSaludo: true, nieve: true, sinRebrote: true, sinNiebla: true });
    const t = s.trees[0];
    t.alive = false; t.respawnT = 0.01;
    const a = s.animals[0];
    a.alive = false; a.respawnT = 0.01;
    const clientes = s.customers.length;
    for (let i = 0; i < 600; i++) step(s, { dx: 0, dy: 0 }, data, 0.1);
    expect(t.alive).toBe(false);
    expect(a.alive).toBe(false);
    expect(s.customers.length).toBe(clientes);
  });

  it('antes de ganar, un árbol caído sí rebrota (el control de la prueba anterior)', () => {
    const s = newState(data, 7);
    const t = s.trees[0];
    t.alive = false; t.respawnT = 0.01;
    for (let i = 0; i < 10; i++) step(s, { dx: 0, dy: 0 }, data, 0.1);
    expect(t.alive).toBe(true);
  });

  it('el guardado terminado carga en estado final y se puede caminar', () => {
    const s = ganada();
    iniciarFinal(s);
    correrTodo(s);
    const c = deserialize(serialize(s), data);
    expect(c).not.toBeNull();
    expect(c!.arena.terminado).toBe(true);
    expect(c!.mode).toBe('play');
    expect(banderasFinal(c!)).toEqual({ sinSaludo: true, nieve: true, sinRebrote: true, sinNiebla: true });
    const x0 = c!.player.x;
    for (let i = 0; i < 30; i++) step(c!, { dx: 1, dy: 0 }, data, 0.1);
    expect(c!.player.x).toBeGreaterThan(x0);
  });

  it('guardar a media escena guarda modo de juego y no la escena', () => {
    const s = ganada();
    iniciarFinal(s);
    const c = deserialize(serialize(s), data);
    expect(c).not.toBeNull();
    expect(c!.mode).toBe('play');
    expect(c!.final).toBeNull();
    expect(c!.arena.won).toBe(true);
    expect(c!.arena.terminado).toBe(false);
  });

  it('terminado sin victoria no es un guardado válido', () => {
    const s = emptyState();
    s.arena.terminado = true;
    expect(deserialize(serialize(s), data)).toBeNull();
  });
});
