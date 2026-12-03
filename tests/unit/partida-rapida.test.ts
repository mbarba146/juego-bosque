// Prueba rápida: un bot juega la partida completa con la lógica pura (sin render) hasta pagar la ofrenda de la arena (open) e
// imprime los tiempos de cada hito para compararlos con design/economia-v2.md §10.2 y §5.1 (medio, p50).
import { describe, expect, it } from 'vitest';
import { arenaStatus } from '../../src/game/arena';
import { newState } from '../../src/game/estado';
import { Bot } from './bot';
import { data } from './ayuda';

/** Hitos de economia-v2 §10.2 / §5.1 (jugador medio, p50), en segundos. */
const DISEÑO: [string, string, number][] = [
  ['mochila', 'Primera mejora (mochila)', 20],
  ['hacha_hierro', 'Hacha de hierro', 68],
  ['camino_z2', 'Z2 Claro', 179],
  ['camino_z3', 'Z3 Campamento', 453],
  ['vendedor', 'Vendedora', 539],
  ['camino_z4', 'Z4 Bosque viejo', 1009],
  ['escopeta', 'Escopeta (zona 4, antes del paso)', 1630],
  ['camino_z5', 'Z5 Corazón', 1524],
  ['arena_pagable', 'Puerta desbloqueada (escopeta + carta 14)', 1637],
  ['arena_pagada', 'Ofrenda pagada (primera entrada)', 1758],
];

const fmt = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

describe('partida completa con un bot', () => {
  it('juega hasta pagar la ofrenda (arena abierta) e imprime los tiempos de cada hito', () => {
    const t0 = performance.now();
    const s = newState(data, 7);
    const bot = new Bot(s, data);

    bot.playUntil(() => arenaStatus(s, data) === 'open', 3 * 3600);

    const at = (id: string): number | undefined => bot.hitos.find(h => h.id === id)?.t;
    const lineas = DISEÑO.map(([id, nombre, ref]) => {
      const t = at(id);
      return `${nombre.padEnd(52)} bot ${t === undefined ? '---' : fmt(t).padStart(6)}   diseño ${fmt(ref).padStart(6)}`;
    });
    const cartas = Array.from({ length: 14 }, (_, i) => at(`carta_${i + 1}`)).map(t => (t === undefined ? '---' : fmt(t)));
    console.log(`\nHitos del bot (semilla 7), simulados en ${((performance.now() - t0) / 1000).toFixed(1)} s reales:\n${lineas.join('\n')}\nCartas 1 a 14: ${cartas.join(' ')}\nClientes enojados: ${s.stats.angry}, ventas: ${s.stats.sales}, horas pico: ${s.rush.count}`);

    expect(arenaStatus(s, data)).toBe('open');
    // Los hitos llegan en el orden de la escalera fija.
    const orden = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'vendedor', 'camino_z4', 'escopeta', 'camino_z5', 'arena_pagable', 'arena_pagada'];
    const tiempos = orden.map(id => at(id));
    expect(tiempos.every(t => t !== undefined)).toBe(true);
    for (let i = 1; i < tiempos.length; i++) expect(tiempos[i]!, orden[i]).toBeGreaterThanOrEqual(tiempos[i - 1]!);
    // Las 14 cartas que caen, en orden.
    expect(s.cards.found.slice(0, 14)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1));
  }, 120_000);

  it('la primera mejora sale en menos de 40 s y la partida no se atasca en la Linde', () => {
    const s = newState(data, 7);
    const bot = new Bot(s, data);
    bot.playUntil(() => s.upgrades.bought.includes('mochila'), 120);
    expect(s.upgrades.bought).toContain('mochila');
    expect(s.t).toBeLessThan(40);
  });

  it('con otra semilla también llega (el resultado no depende de una corrida con suerte)', () => {
    const s = newState(data, 42);
    const bot = new Bot(s, data);
    bot.playUntil(() => arenaStatus(s, data) === 'open', 3 * 3600);
    expect(arenaStatus(s, data)).toBe('open');
  }, 120_000);
});
