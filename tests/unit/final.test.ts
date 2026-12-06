// Escena final (V17): un solo paso, la película. Su duración la da el módulo de la película, no el reloj del juego; aquí,
// cómo empieza, qué deja al terminar o saltarla (mundo terminado, carta 15 en el diario sin abrir) y el guardado.
import { describe, expect, it } from 'vitest';
import { winArena } from '../../src/game/arena';
import { idCartaFinal } from '../../src/game/cartas';
import { banderasFinal, iniciarFinal, pasoActual, terminarFinal } from '../../src/game/final';
import { deserialize, serialize } from '../../src/game/guardado';
import { newState } from '../../src/game/estado';
import { step } from '../../src/game/step';
import type { State } from '../../src/game/tipos';
import { bought, data, emptyState } from './ayuda';

const CATORCE = Array.from({ length: 14 }, (_, i) => i + 1);
const TODAS = { sinSaludo: true, nieve: true, sinRebrote: true, sinNiebla: true };

/** Recién vencido el jefe: las 14 cartas del bosque leídas, la 15 todavía no. */
function ganada(s: State = emptyState()): State {
  bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5', 'escopeta']);
  s.cards.found = [...CATORCE];
  s.arena.inside = true;
  winArena(s, data);
  return s;
}

describe('escena final: un solo paso, la película', () => {
  it('la carta del jefe es la 15', () => {
    expect(idCartaFinal(data)).toBe(15);
  });

  it('iniciarFinal entra en modo final con el paso cinematica, sin abrir ninguna carta, y es idempotente', () => {
    const s = ganada();
    iniciarFinal(s);
    iniciarFinal(s);
    expect(s.mode).toBe('final');
    expect(s.final).toEqual({ paso: 'cinematica' });
    expect(pasoActual(s)).toBe('cinematica');
    expect(s.cards.open).toBeNull();
    expect(s.cards.found).not.toContain(15);
    expect(s.events.filter(e => e.t === 'final_inicio')).toHaveLength(1);
  });

  it('el reloj del juego no la mueve ni la termina: la duración es de la película', () => {
    const s = ganada();
    iniciarFinal(s);
    const antes = JSON.stringify({ ...s, events: [] });
    for (let i = 0; i < 6000; i++) step(s, { dx: 1, dy: -1, disparar: true }, data, 0.1); // diez minutos de juego
    expect(s.mode).toBe('final');
    expect(JSON.stringify({ ...s, events: [] })).toBe(antes); // nada se movió, ni el jugador con el joystick
  });

  it('terminarFinal deja el mundo terminado, al jugador junto a la lumbre y la carta 15 en el diario sin abrirse', () => {
    const s = ganada(newState(data, 7));
    iniciarFinal(s);
    s.player.x = 3; s.player.y = 4; s.player.face = -1;
    s.events = [];
    expect(terminarFinal(s, data)).toBe(true);
    expect(s.mode).toBe('play');
    expect(s.final).toBeNull();
    expect(s.arena).toMatchObject({ won: true, terminado: true, inside: false });
    expect([s.player.x, s.player.y]).toEqual(data.layout.player.start);
    expect(s.player.face).toBe(1);
    expect(s.customers).toEqual([]);
    // Recogida y leída (en el diario), pero nunca abierta: ni carta en pantalla ni evento que la abra.
    expect(s.cards.found.filter(id => id === 15)).toHaveLength(1);
    expect(s.cards.open).toBeNull();
    expect(s.events.some(e => e.t === 'card_open')).toBe(false);
    expect(banderasFinal(s)).toEqual(TODAS);
  });

  it('terminarFinal sin película en curso no hace nada, y una segunda vez no duplica la carta', () => {
    const sinEscena = ganada();
    expect(terminarFinal(sinEscena, data)).toBe(false);
    expect(sinEscena.arena.terminado).toBe(false);
    expect(sinEscena.cards.found).not.toContain(15);
    const s = ganada();
    iniciarFinal(s);
    expect(terminarFinal(s, data)).toBe(true);
    expect(terminarFinal(s, data)).toBe(false);
    expect(s.cards.found.filter(id => id === 15)).toHaveLength(1);
  });

  it('con la carta 15 ya en el diario (guardado viejo) no se repite', () => {
    const s = ganada();
    s.cards.found.push(15);
    iniciarFinal(s);
    terminarFinal(s, data);
    expect(s.cards.found.filter(id => id === 15)).toHaveLength(1);
  });

  it('banderas: ninguna mientras corre la película, todas en la partida terminada', () => {
    const s = ganada();
    expect(banderasFinal(s)).toBeNull();
    iniciarFinal(s);
    expect(banderasFinal(s)).toBeNull();
    terminarFinal(s, data);
    expect(banderasFinal(s)).toEqual(TODAS);
  });

  it('tras el final el mundo no corre: ni rebrotan árboles y animales ni llegan clientes', () => {
    const s = ganada(newState(data, 7));
    iniciarFinal(s);
    terminarFinal(s, data);
    const t = s.trees[0];
    t.alive = false; t.respawnT = 0.01;
    const a = s.animals[0];
    a.alive = false; a.respawnT = 0.01;
    for (let i = 0; i < 600; i++) step(s, { dx: 0, dy: 0 }, data, 0.1);
    expect(t.alive).toBe(false);
    expect(a.alive).toBe(false);
    expect(s.customers).toEqual([]);
  });

  it('antes de ganar, un árbol caído sí rebrota (el control de la prueba anterior)', () => {
    const s = newState(data, 7);
    const t = s.trees[0];
    t.alive = false; t.respawnT = 0.01;
    for (let i = 0; i < 10; i++) step(s, { dx: 0, dy: 0 }, data, 0.1);
    expect(t.alive).toBe(true);
  });

  it('el guardado terminado carga terminado, con la carta 15 cerrada en el diario, y se puede caminar', () => {
    const s = ganada();
    iniciarFinal(s);
    terminarFinal(s, data);
    const c = deserialize(serialize(s), data);
    expect(c).not.toBeNull();
    expect(c!.arena.terminado).toBe(true);
    expect(c!.mode).toBe('play');
    expect(c!.cards.found).toContain(15);
    expect(c!.cards.open).toBeNull();
    expect(banderasFinal(c!)).toEqual(TODAS);
    const x0 = c!.player.x;
    for (let i = 0; i < 30; i++) step(c!, { dx: 1, dy: 0 }, data, 0.1);
    expect(c!.player.x).toBeGreaterThan(x0);
  });

  it('guardar a media película guarda el modo de juego, ganada y sin terminar (al cargar vuelve a empezar)', () => {
    const s = ganada();
    iniciarFinal(s);
    const c = deserialize(serialize(s), data);
    expect(c).not.toBeNull();
    expect(c!.mode).toBe('play');
    expect(c!.final).toBeNull();
    expect(c!.arena).toMatchObject({ won: true, terminado: false });
  });

  it('terminado sin victoria no es un guardado válido', () => {
    const s = emptyState();
    s.arena.terminado = true;
    expect(deserialize(serialize(s), data)).toBeNull();
  });
});
