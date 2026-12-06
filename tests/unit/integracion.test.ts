// Integración de la arena con la partida: guardado, mejoras por caídas, carta final y reaparición.
import { describe, expect, it } from 'vitest';
import {
  arenaStatus, cruzaPortal, enterArena, fallInArena, mejorasCombate, semillaArena, winArena,
} from '../../src/game/arena';
import { idCartaFinal, registerAction } from '../../src/game/cartas';
import { iniciarFinal, terminarFinal } from '../../src/game/final';
import { newState } from '../../src/game/estado';
import { deserialize, serialize } from '../../src/game/guardado';
import { isAvailable } from '../../src/game/mejoras';
import { step } from '../../src/game/step';
import type { State } from '../../src/game/tipos';
import { bought, data, emptyState, run } from './ayuda';

const TODAS = Array.from({ length: 14 }, (_, i) => i + 1);
const esCombate = (u: { effect: Record<string, unknown> }): boolean => typeof u.effect.combat_upgrade === 'string';

/** Partida con la arena desbloqueada y la entrada pagada. */
function conEntradaPagada(): State {
  const s = emptyState();
  bought(s, ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'camino_z5', 'escopeta']);
  s.cards.found = [...TODAS];
  s.arena.paid = true;
  return s;
}

describe('guardado de la arena', () => {
  it('ida y vuelta con caídas y con el número de caídas al comprar la cabaña', () => {
    const s = conEntradaPagada();
    s.arena.deaths = 5;
    s.arena.cabinAt = 3;
    expect(deserialize(serialize(s), data)).toEqual(s);
  });

  it('ida y vuelta con la partida ganada y la carta del final entregada', () => {
    const s = conEntradaPagada();
    s.arena.paid = false;
    s.arena.won = true;
    s.arena.deaths = 2;
    s.cards.found = [...TODAS, 15];
    expect(deserialize(serialize(s), data)).toEqual(s);
  });

  it('la pelea a medias no se guarda: carga con la entrada pagada, fuera de la arena y sin caída nueva', () => {
    const s = conEntradaPagada();
    s.arena.deaths = 2;
    expect(enterArena(s, data)).toBe(true);
    const cargado = deserialize(serialize(s), data)!;
    expect(cargado).not.toBeNull();
    expect(cargado.arena).toMatchObject({ inside: false, paid: true, deaths: 2, won: false });
    expect(cargado.mode).toBe('play');
    expect(arenaStatus(cargado, data)).toBe('open');
    expect(cruzaPortal(cargado, data)).toBe(false); // no queda en el umbral: no vuelve a entrar solo
  });

  it('valida los campos nuevos: caídas al comprar la cabaña mayor que las caídas, tipo equivocado o ausente', () => {
    const mal = (f: (a: Record<string, unknown>) => void): State | null => {
      const o = JSON.parse(serialize(conEntradaPagada()));
      f(o.state.arena);
      return deserialize(JSON.stringify(o), data);
    };
    expect(mal(a => { a.cabinAt = 4; })).toBeNull();
    expect(mal(a => { a.cabinAt = 'x'; })).toBeNull();
    expect(mal(a => { delete a.cabinAt; })).toBeNull();
    expect(mal(a => { a.inside = true; a.won = true; })).toBeNull();
  });

  it('un guardado de la versión 1 se descarta sin error', () => {
    expect(deserialize(JSON.stringify({ version: 1, state: {} }), data)).toBeNull();
  });
});

describe('mejoras de combate por caídas', () => {
  it('antes del primer intento hay como máximo 2 niveles a la venta, y cada caída abre más', () => {
    const s = conEntradaPagada();
    s.arena.paid = false;
    const todas = data.balance.upgrades.filter(esCombate);
    const disponibles = (): number => todas.filter(u => isAvailable(s, u)).length;
    const antes = disponibles();
    expect(antes).toBeLessThanOrEqual(2);
    s.arena.deaths = 1;
    const tras1 = disponibles();
    expect(tras1).toBeGreaterThan(antes);
    s.arena.deaths = 8;
    expect(disponibles()).toBeGreaterThanOrEqual(tras1); // el resto espera al nivel anterior de su línea
  });

  it('las mejoras compradas llegan al combate por línea', () => {
    const s = conEntradaPagada();
    expect(mejorasCombate(s, data)).toEqual({ vida: 0, dano: 0, recarga: 0, frascos: 0 });
    const vida = data.balance.upgrades.find(u => u.effect.combat_upgrade === 'vida')!;
    s.upgrades.bought.push(vida.id);
    expect(mejorasCombate(s, data).vida).toBe(1);
  });

  it('la semilla de la pelea cambia con las caídas y es repetible', () => {
    const s = conEntradaPagada();
    const a = semillaArena(s);
    expect(semillaArena(s)).toBe(a);
    s.arena.deaths = 1;
    expect(semillaArena(s)).not.toBe(a);
  });
});

describe('entrar, caer, vencer y la carta del final', () => {
  it('cruzar el portón: solo con la entrada pagada y pisando el umbral', () => {
    const s = conEntradaPagada();
    const [x, y] = data.layout.landmarks.arena_door;
    s.player.x = x; s.player.y = y + 40;
    expect(cruzaPortal(s, data)).toBe(false);
    s.player.y = y;
    expect(cruzaPortal(s, data)).toBe(true);
    s.player.x = x + 100;
    expect(cruzaPortal(s, data)).toBe(false);
    s.player.x = x;
    s.arena.paid = false;
    expect(cruzaPortal(s, data)).toBe(false);
  });

  it('dentro de la arena el mundo está congelado: no caen ni se recogen cartas', () => {
    const s = conEntradaPagada();
    enterArena(s, data);
    const antes = JSON.stringify({ c: s.cards, t: s.t });
    run(s, 600);
    expect(JSON.stringify({ c: s.cards, t: s.t })).toBe(antes);
    expect(s.mode).toBe('arena');
  });

  it('caer: caída contada, entrada perdida, despierta en la base y la clienta recurrente va primera', () => {
    const s = conEntradaPagada();
    s.customers = [];
    enterArena(s, data);
    fallInArena(s, data);
    expect(s.arena).toMatchObject({ deaths: 1, paid: false, inside: false });
    expect(s.mode).toBe('play');
    expect(s.customers[0].scarf).toBe(true);
    expect([s.player.x, s.player.y]).toEqual(data.layout.player.start);
    s.arena.paid = true;
    enterArena(s, data);
    fallInArena(s, data);
    expect(s.customers.filter(c => c.scarf)).toHaveLength(1); // otra caída no la duplica
  });

  it('la clienta que ya estaba en la fila pasa al primer lugar', () => {
    const s = conEntradaPagada();
    const base = newState(data, 1).customers[0];
    s.customers = [0, 1, 2].map(i => ({ ...base, id: 100 + i, scarf: i === 2 }));
    enterArena(s, data);
    fallInArena(s, data);
    expect(s.customers.map(c => c.id)).toEqual([102, 100, 101]);
  });

  it('con la cabaña se despierta en la cabaña y se recuerda en qué caída se compró', () => {
    const s = conEntradaPagada();
    s.arena.deaths = 3;
    s.upgrades.bought.push('cabana');
    run(s, 2);
    expect(s.arena.cabinAt).toBe(3);
    enterArena(s, data);
    fallInArena(s, data);
    expect([s.player.x, s.player.y]).toEqual(data.layout.landmarks.cabin_respawn);
    expect(s.arena.cabinAt).toBe(3);
  });

  it('la carta del final nunca sale del sorteo: queda en el diario, sin abrirse, al terminar la película', () => {
    expect(idCartaFinal(data)).toBe(15);
    const s = conEntradaPagada();
    s.arena.paid = false;
    s.earned = 1e9;
    for (let i = 0; i < 200; i++) { s.cards.sinceDropT = 1e6; registerAction(s, data, 5, 100, 100); }
    expect(s.cards.loot).toBeNull();
    expect(s.cards.found).not.toContain(15);

    s.arena.paid = true;
    enterArena(s, data);
    winArena(s, data);
    expect(s.arena.won).toBe(true);
    iniciarFinal(s);
    expect(s.mode).toBe('final');
    expect(s.cards.open).toBeNull(); // al vencer no se abre ninguna carta
    expect(s.cards.found).not.toContain(15);
    expect(s.arena).toMatchObject({ won: true, inside: false });
    expect(s.events.some(e => e.t === 'final_inicio')).toBe(true);
    expect(arenaStatus(s, data)).toBe('won');
    step(s, { dx: 0, dy: 0 }, data);
    expect(s.mode).toBe('final'); // un paso de reloj con la película en marcha no la saca del modo final
    expect(deserialize(serialize(s), data)).not.toBeNull(); // se puede guardar a media película
    expect(terminarFinal(s, data)).toBe(true);
    expect(s.cards.found).toContain(15);
    expect(s.cards.open).toBeNull();
    expect(s.events.some(e => e.t === 'card_open')).toBe(false);
  });
});
