// Núcleo de la escopeta con un entorno mínimo: daño por recorrido, ayuda de puntería y reparto del disparo por blanco.
import { describe, expect, it } from 'vitest';
import { cfg, nuevo } from './ayuda';
import { danoPorRecorrido, direccionConAyuda, dispararNucleo } from '../../../src/game/combate/nucleo_escopeta';
import { rayoContraCirculo } from '../../../src/game/combate/geometria';
import type { Anfitrion, Entorno, EventoJugador, GolpeDisparo } from '../../../src/game/combate/tipos_jugador';

function rad(g: number): number {
  return (g * Math.PI) / 180;
}

describe('núcleo de la escopeta: daño por recorrido', () => {
  it('un disparo completo hace 10 a 16 px, unos 4,5 a 50 px y 0 pasados 112 px', () => {
    const disparo = (d: number): number => 8 * danoPorRecorrido(cfg, d);
    expect(disparo(10)).toBeCloseTo(10, 6);
    expect(disparo(16)).toBeCloseTo(10, 6);
    expect(disparo(50)).toBeCloseTo(4.5, 1);
    expect(disparo(72)).toBeCloseTo(1, 6);
    expect(disparo(112)).toBeCloseTo(1, 6);
    expect(disparo(112.5)).toBe(0);
  });

  it('nunca sube al alejarse', () => {
    let previo = Infinity;
    for (let d = 0; d <= 130; d += 0.5) {
      const dano = danoPorRecorrido(cfg, d);
      expect(dano).toBeLessThanOrEqual(previo);
      previo = dano;
    }
  });
});

describe('núcleo de la escopeta: ayuda de puntería', () => {
  const blanco = { x: 80, y: 0, radio: 10 };
  const origen = { x: 0, y: 0 };

  it('corrige hacia el blanco a 14 grados', () => {
    const d = direccionConAyuda(cfg, origen, { x: Math.cos(rad(14)), y: Math.sin(rad(14)) }, blanco);
    expect(d.x).toBeCloseTo(1, 9);
    expect(d.y).toBeCloseTo(0, 9);
  });

  it('no corrige a 16 grados y deja la mira tal cual', () => {
    const mira = { x: Math.cos(rad(16)), y: Math.sin(rad(16)) };
    const d = direccionConAyuda(cfg, origen, mira, blanco);
    expect(d.x).toBeCloseTo(mira.x, 9);
    expect(d.y).toBeCloseTo(mira.y, 9);
  });

  it('no corrige si el blanco queda fuera de alcance, ni si no hay blanco', () => {
    const mira = { x: Math.cos(rad(5)), y: Math.sin(rad(5)) };
    expect(direccionConAyuda(cfg, origen, mira, { x: 300, y: 0, radio: 10 }).y).toBeCloseTo(mira.y, 9);
    expect(direccionConAyuda(cfg, origen, mira, null).y).toBeCloseTo(mira.y, 9);
  });
});

describe('núcleo de la escopeta: el disparo se reparte por blanco', () => {
  function montar(blancos: { x: number; y: number; radio: number; id: string }[]): { h: Anfitrion & { eventos: EventoJugador[] }; ent: Entorno; llegados: GolpeDisparo[][] } {
    const j = nuevo().jugador;
    j.x = 0;
    j.y = 0;
    j.mira = { x: 1, y: 0 };
    const h = { jugador: j, eventos: [] as EventoJugador[], rng: 3, multDano: 2, multRecarga: 1 };
    const llegados: GolpeDisparo[][] = [];
    const ent: Entorno = {
      resolver: (p) => p,
      terreno: () => ({ velMult: 1, empujePxS: { x: 0, y: 0 } }),
      blancoAyuda: () => null,
      rayo: (o, u, tMax) => {
        let mejor: { t: number; blanco: string; bloquea: boolean } | null = null;
        for (const b of blancos) {
          const t = rayoContraCirculo(o, u, b, b.radio);
          if (t !== null && t <= tMax && (!mejor || t < mejor.t)) mejor = { t, blanco: b.id, bloquea: false };
        }
        return mejor;
      },
      alcance: () => 1000,
      aplicarDisparo: (g) => void llegados.push(g),
    };
    return { h, ent, llegados };
  }

  it('un blanco pegado recibe los 8 perdigones sumados y con el multiplicador de daño', () => {
    const { h, ent, llegados } = montar([{ x: 20, y: 0, radio: 12, id: 'a' }]);
    dispararNucleo(h, ent, cfg);
    expect(llegados).toHaveLength(1);
    expect(llegados[0]).toHaveLength(1);
    expect(llegados[0][0].perdigones).toBe(8);
    expect(llegados[0][0].dano).toBeCloseTo(8 * 1.25 * 2, 6);
    expect(h.jugador.cartuchos).toBe(cfg.escopeta.capacidad - 1);
  });

  it('sin blanco entrega una lista vacía y gasta el cartucho igual', () => {
    const { h, ent, llegados } = montar([]);
    dispararNucleo(h, ent, cfg);
    expect(llegados).toEqual([[]]);
    expect(h.jugador.cartuchos).toBe(cfg.escopeta.capacidad - 1);
  });

  it('dos blancos reciben cada uno lo suyo y el disparo se entrega una sola vez', () => {
    const { h, ent, llegados } = montar([
      { x: 30, y: 12, radio: 6, id: 'arriba' },
      { x: 30, y: -12, radio: 6, id: 'abajo' },
    ]);
    dispararNucleo(h, ent, cfg);
    expect(llegados).toHaveLength(1);
    const ids = llegados[0].map((g) => g.blanco).sort();
    expect(ids).toEqual(['abajo', 'arriba']);
    const total = llegados[0].reduce((s, g) => s + g.perdigones, 0);
    expect(total).toBeLessThanOrEqual(8);
  });

  it('no dispara sin cartuchos', () => {
    const { h, ent, llegados } = montar([{ x: 20, y: 0, radio: 12, id: 'a' }]);
    h.jugador.cartuchos = 0;
    dispararNucleo(h, ent, cfg);
    expect(llegados).toHaveLength(0);
    expect(h.eventos).toHaveLength(0);
  });
});
