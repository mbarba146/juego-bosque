// Al cargar una partida que se cerró a media escena final, la escena se repite desde el principio.
import { describe, expect, it } from 'vitest';
import { iniciarFinal, reanudarAlCargar, winArena } from '../../src/game/arena';
import { deserialize, serialize } from '../../src/game/guardado';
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

/** Lo que pasa al cerrar la app a media escena: se guarda y se vuelve a cargar. */
function recargada(s: State): State {
  const c = deserialize(serialize(s), data);
  expect(c).not.toBeNull();
  return c!;
}

describe('reanudarAlCargar', () => {
  it('a media escena final la reinicia: modo final, paso 0 y el evento de inicio', () => {
    const s = ganada();
    iniciarFinal(s);
    for (let i = 0; i < 40; i++) step(s, { dx: 0, dy: 0 }, data, 0.1);
    const c = recargada(s);
    expect(c.mode).toBe('play');
    expect(reanudarAlCargar(c)).toBe(true);
    expect(c.mode).toBe('final');
    expect(c.final).toEqual({ paso: 0, ms: 0 });
    expect(c.events.some(e => e.t === 'final_inicio')).toBe(true);
  });

  it('no hace nada si la partida ya terminó, no se ganó o hay una carta abierta', () => {
    const terminada = ganada();
    terminada.arena.terminado = true;
    expect(reanudarAlCargar(terminada)).toBe(false);
    expect(terminada.mode).toBe('play');
    expect(terminada.final).toBeNull();

    const sinGanar = emptyState();
    expect(reanudarAlCargar(sinGanar)).toBe(false);
    expect(sinGanar.mode).toBe('play');

    const conCarta = ganada();
    conCarta.mode = 'card';
    expect(reanudarAlCargar(conCarta)).toBe(false);
    expect(conCarta.mode).toBe('card');
  });

  it('es idempotente: la segunda vez no repite el evento', () => {
    const c = recargada(ganada());
    expect(reanudarAlCargar(c)).toBe(true);
    expect(reanudarAlCargar(c)).toBe(false);
    expect(c.events.filter(e => e.t === 'final_inicio')).toHaveLength(1);
  });
});
