// Al cargar una partida que se cerró a media película final, la película empieza otra vez desde el principio. Los
// guardados de antes de la película (con la carta del jefe abierta, a media escena vieja o ya terminados) cargan bien.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { winArena } from '../../src/game/arena';
import { iniciarFinal, reanudarAlCargar, terminarFinal } from '../../src/game/final';
import { deserialize, serialize } from '../../src/game/guardado';
import { step } from '../../src/game/step';
import type { State } from '../../src/game/tipos';
import { bought, data, emptyState } from './ayuda';

const CATORCE = Array.from({ length: 14 }, (_, i) => i + 1);

function ganada(): State {
  const s = emptyState();
  bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5', 'escopeta']);
  s.cards.found = [...CATORCE];
  s.arena.inside = true;
  winArena(s, data);
  return s;
}

/** Lo que pasa al cerrar la app: se guarda y se vuelve a cargar. */
function recargada(s: State): State {
  const c = deserialize(serialize(s), data);
  expect(c).not.toBeNull();
  return c!;
}

/** Un guardado escrito por la versión de antes de la película: el texto tal cual, con los cambios dados en su estado. */
function guardadoViejo(cambiar: (st: Record<string, any>) => void): string {
  const g = JSON.parse(serialize(ganada()));
  cambiar(g.state);
  return JSON.stringify(g);
}

describe('reanudarAlCargar', () => {
  it('a media película la empieza otra vez: modo final, paso cinematica y el evento de inicio', () => {
    const s = ganada();
    iniciarFinal(s);
    for (let i = 0; i < 40; i++) step(s, { dx: 0, dy: 0 }, data, 0.1);
    const c = recargada(s);
    expect(c.mode).toBe('play');
    expect(reanudarAlCargar(c, data)).toBe(true);
    expect(c.mode).toBe('final');
    expect(c.final).toEqual({ paso: 'cinematica' });
    expect(c.events.some(e => e.t === 'final_inicio')).toBe(true);
  });

  it('no hace nada si la partida ya terminó, no se ganó o hay otra carta abierta', () => {
    const terminada = ganada();
    terminada.arena.terminado = true;
    expect(reanudarAlCargar(terminada, data)).toBe(false);
    expect(terminada.mode).toBe('play');
    expect(terminada.final).toBeNull();

    const sinGanar = emptyState();
    expect(reanudarAlCargar(sinGanar, data)).toBe(false);
    expect(sinGanar.mode).toBe('play');

    const conCarta = ganada();
    conCarta.mode = 'card';
    conCarta.cards.open = 14;
    expect(reanudarAlCargar(conCarta, data)).toBe(false);
    expect(conCarta.mode).toBe('card');
    expect(conCarta.cards.open).toBe(14);
  });

  it('es idempotente: la segunda vez no repite el evento', () => {
    const c = recargada(ganada());
    expect(reanudarAlCargar(c, data)).toBe(true);
    expect(reanudarAlCargar(c, data)).toBe(false);
    expect(c.events.filter(e => e.t === 'final_inicio')).toHaveLength(1);
  });
});

describe('guardados de antes de la película', () => {
  it('con la carta del jefe abierta en pantalla: carga, la carta se cierra sin leerse y entra la película', () => {
    const texto = guardadoViejo(st => { st.cards.found.push(15); st.cards.open = 15; st.mode = 'card'; });
    const c = deserialize(texto, data);
    expect(c).not.toBeNull();
    expect(reanudarAlCargar(c!, data)).toBe(true);
    expect(c!.cards.open).toBeNull();
    expect(c!.mode).toBe('final');
    expect(terminarFinal(c!, data)).toBe(true);
    expect(c!.cards.found.filter(id => id === 15)).toHaveLength(1);
    expect(c!.cards.open).toBeNull();
  });

  it('a media escena vieja (la carta ya leída): carga como ganada y la película empieza desde el principio', () => {
    const texto = guardadoViejo(st => { st.cards.found.push(15); st.mode = 'play'; });
    const c = deserialize(texto, data);
    expect(c).not.toBeNull();
    expect(reanudarAlCargar(c!, data)).toBe(true);
    expect(c!.final).toEqual({ paso: 'cinematica' });
  });

  it('ya terminado: carga en el mundo terminado y no vuelve a poner la película', () => {
    const texto = guardadoViejo(st => { st.cards.found.push(15); st.arena.terminado = true; });
    const c = deserialize(texto, data);
    expect(c).not.toBeNull();
    expect(reanudarAlCargar(c!, data)).toBe(false);
    expect(c!.mode).toBe('play');
    expect(c!.arena.terminado).toBe(true);
  });

  it('un guardado v2 ganado y con la carta del jefe abierta pasa por la migración y entra la película', () => {
    const g = JSON.parse(readFileSync('tests/fixtures/v2/arena_pagada.json', 'utf8'));
    expect(g.version).toBe(2);
    g.state.arena.won = true;
    g.state.cards.found = Array.from({ length: 15 }, (_, i) => i + 1);
    g.state.cards.open = 15;
    g.state.mode = 'card';
    const c = deserialize(JSON.stringify(g), data);
    expect(c).not.toBeNull();
    expect(reanudarAlCargar(c!, data)).toBe(true);
    expect(c!.cards.open).toBeNull();
    expect(c!.mode).toBe('final');
  });
});
