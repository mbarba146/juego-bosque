import { describe, expect, it } from 'vitest';
import { avanzar, cfg, nuevo, paso } from './ayuda';
import { golpearJugador } from '../../../src/game/combate/jugador';

function herido() {
  const c = nuevo();
  c.jugador.vida = 40;
  c.jugador.x = -40;
  c.jugador.y = 60;
  return c;
}

describe('frasco (prueba 13)', () => {
  it('se gasta al empezar y la cura entra a los 600 ms', () => {
    const c = herido();
    paso(c, { frasco: true });
    expect(c.jugador.frascos).toBe(1);
    expect(c.eventos.some((e) => e.t === 'frasco_inicio')).toBe(true);
    avanzar(c, 580);
    expect(c.jugador.vida).toBe(40);
    avanzar(c, 10);
    expect(c.jugador.vida).toBe(80);
    expect(c.jugador.curaMs).toBeGreaterThan(0);
    avanzar(c, 400);
    expect(c.jugador.curaMs).toBe(0);
  });

  it('la cura no pasa de la vida máxima', () => {
    const c = herido();
    c.jugador.vida = 80;
    avanzar(c, 1100, { frasco: true });
    expect(c.jugador.vida).toBe(100);
  });

  it('un golpe a los 500 ms interrumpe y no cura; el frasco ya se perdió', () => {
    const c = herido();
    paso(c, { frasco: true });
    avanzar(c, 490);
    golpearJugador(c, cfg, 10, 'a');
    expect(c.jugador.curaMs).toBe(0);
    expect(c.eventos.some((e) => e.t === 'frasco_interrumpido')).toBe(true);
    avanzar(c, 1000);
    expect(c.jugador.vida).toBe(30);
    expect(c.jugador.frascos).toBe(1);
  });

  it('camina a ×0,4 y no puede rodar ni disparar', () => {
    const c = herido();
    paso(c, { frasco: true });
    const x0 = c.jugador.x;
    avanzar(c, 100, { dx: 1, dy: 0, rodar: true, disparar: true });
    expect(c.jugador.rodando).toBe(false);
    expect(c.jugador.cartuchos).toBe(2);
    expect(c.jugador.x - x0).toBeCloseTo(cfg.jugador.velocidad * 0.4 * 0.1, 3);
  });

  it('sin frascos no hay cura, y con la vida llena no se gasta', () => {
    const c = herido();
    c.jugador.frascos = 0;
    paso(c, { frasco: true });
    expect(c.jugador.curaMs).toBe(0);
    const d = nuevo();
    paso(d, { frasco: true });
    expect(d.jugador.frascos).toBe(2);
  });
});
