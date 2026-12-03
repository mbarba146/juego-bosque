// Reglas de las 15 cartas de la historia nueva: puertas, máximos de palabras, voces y restos de la historia vieja.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { claseVoz } from '../../../src/ui/carta';
import { data } from '../ayuda';

const cartas = data.cartas;
const palabras = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Máximos de palabras de design/v3b/voz-cartas.md §1 (el texto sin título ni firma). Es una regla de diseño: vive aquí a propósito. */
const MAXIMO: Record<number, number> = {
  1: 16, 2: 18, 3: 20, 4: 24, 5: 40, 6: 40, 7: 45, 8: 50, 9: 60, 10: 50, 11: 70, 12: 75, 13: 80, 14: 80, 15: 90,
};

describe('puertas que abren las cartas', () => {
  const puertas: [number, string, string][] = [[6, 'camino_z3', 'zone_3'], [9, 'camino_z4', 'zone_4'], [12, 'camino_z5', 'zone_5']];
  it('las cartas 6, 9 y 12 siguen siendo las que piden las puertas a las zonas 3, 4 y 5', () => {
    for (const [carta, puerta, zona] of puertas) {
      const d = data.balance.card_drops.cards.find(c => c.id === carta);
      expect(d?.door_for, `carta ${carta}`).toBe(puerta);
      const up = data.balance.upgrades.find(u => u.id === puerta)!;
      expect(up.effect.unlock_zone).toBe(zona);
      expect(up.requires_card).toBe(carta);
    }
  });
  it('la carta 14 sigue siendo la que abre la arena', () => {
    expect(data.balance.card_drops.cards.find(c => c.id === 14)?.door_for).toBe('ARENA');
    expect(data.balance.arena.requires_card).toBe(14);
  });
});

describe('máximo de palabras', () => {
  it('ninguna carta supera su máximo', () => {
    expect(cartas.length).toBe(15);
    for (const c of cartas) expect(palabras(c.texto), `carta ${c.id}`).toBeLessThanOrEqual(MAXIMO[c.id]);
  });
});

describe('voces', () => {
  it('la carta 10 es la única falsa', () => {
    expect(cartas.filter(c => c.falsa).map(c => c.id)).toEqual([10]);
  });
  it('ninguna otra carta de Lucía dice "padre" ni "usted" (la 11 solo cita "padre" para desmentir a la falsa)', () => {
    const lucia = cartas.filter(c => c.voz === 'lucia' && !c.falsa);
    expect(lucia.map(c => c.id)).toEqual([1, 2, 4, 5, 6, 8, 9, 11, 12, 14, 15]);
    for (const c of lucia) {
      expect(c.texto, `carta ${c.id}`).not.toMatch(/\busted\b/i);
      if (c.id !== 11) expect(c.texto, `carta ${c.id}`).not.toMatch(/\bpadre\b/i);
    }
    expect(cartas.find(c => c.id === 11)!.texto).toMatch(/Yo nunca te digo padre/);
  });
  it('la falsa sí dice "padre" y "usted", y las del demonio no firman ni llevan rayas', () => {
    expect(cartas.find(c => c.id === 10)!.texto).toMatch(/Padre, quédese/);
    for (const c of cartas.filter(k => k.voz === 'bosque')) expect([c.firma, c.rayas]).toEqual(['', 0]);
  });
});

describe('efectos de voz en la interfaz', () => {
  // La clase del velo sale de claseVoz (src/ui/carta.ts): hojas que siguen moviéndose y letra según `voz` y `falsa`.
  const clase = claseVoz;
  it('las cartas 3, 7 y 13 (el demonio) conservan las hojas y la letra de sistema', () => {
    for (const id of [3, 7, 13]) expect(clase(cartas.find(c => c.id === id)!), `carta ${id}`).toBe('voz-bosque hojas');
  });
  it('la carta 10 (la falsa) conserva las hojas, la letra del jugador y las orejas abajo', () => {
    expect(clase(cartas.find(c => c.id === 10)!)).toBe('voz-tu falsa hojas');
  });
  it('las cartas de Lucía no activan ningún efecto', () => {
    for (const id of [1, 2, 4, 5, 6, 8, 9, 11, 12, 14, 15]) expect(clase(cartas.find(c => c.id === id)!), `carta ${id}`).toBe('voz-lucia');
  });
});

describe('restos de la historia vieja', () => {
  const archivos = (dir: string): string[] =>
    readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? archivos(join(dir, f)) : [join(dir, f)]));
  const PROHIBIDO = /Bajo Encino|sigue contando|TU CASA/i;
  it('ningún texto del juego contiene "Bajo Encino", "sigue contando" ni "TU CASA" (data/ y src/)', () => {
    const mal = [...archivos('data'), ...archivos('src')].filter(f => PROHIBIDO.test(readFileSync(f, 'utf8')));
    expect(mal).toEqual([]);
  });
});

describe('el purgatorio (ronda 8): nada de la historia en que Lucía mandó a la gente', () => {
  const archivos = (dir: string): string[] =>
    readdirSync(dir).flatMap(f => (statSync(join(dir, f)).isDirectory() ? archivos(join(dir, f)) : [join(dir, f)]));
  it('ningún texto de data/ contiene "Los mandé yo", "son del pueblo" ni "Es Inés"', () => {
    const mal = archivos('data').filter(f => /Los mandé yo|son del pueblo|Es Inés/i.test(readFileSync(f, 'utf8')));
    expect(mal).toEqual([]);
  });
});
