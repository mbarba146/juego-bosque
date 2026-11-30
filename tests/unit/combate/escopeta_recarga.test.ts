import { describe, expect, it } from 'vitest';
import { avanzar, cfg, nuevo, paso } from './ayuda';

function sinCartuchos() {
  const c = nuevo();
  c.jefe.x = 0;
  c.jefe.y = -90;
  c.jugador.x = 40;
  c.jugador.y = 40;
  c.jugador.cartuchos = 0;
  return c;
}

describe('recarga (prueba 12)', () => {
  it('al quedar en 0 recarga sola en 1 100 ms', () => {
    const c = sinCartuchos();
    avanzar(c, 1090);
    expect(c.jugador.cartuchos).toBe(0);
    expect(c.jugador.recargando).toBe(true);
    avanzar(c, 10);
    expect(c.jugador.cartuchos).toBe(2);
    expect(c.jugador.recargando).toBe(false);
  });

  it('con 1 cartucho empieza tras 1 500 ms sin disparar', () => {
    const c = nuevo();
    c.jugador.cartuchos = 1;
    c.jugador.sinDisparoMs = 0;
    avanzar(c, 1490);
    expect(c.jugador.recargando).toBe(false);
    avanzar(c, 10);
    expect(c.jugador.recargando).toBe(true);
  });

  it('rodar la cancela y vuelve a empezar desde cero', () => {
    const c = sinCartuchos();
    c.jugador.x = -40;
    c.jugador.y = 60;
    avanzar(c, 600);
    expect(c.jugador.recargaMs).toBeCloseTo(600, 6);
    paso(c, { rodar: true, dx: 1, dy: 0 });
    expect(c.jugador.recargando).toBe(false);
    for (let i = 0; i < 60 && !c.jugador.recargando; i++) paso(c);
    expect(c.jugador.recargando).toBe(true);
    expect(c.jugador.rodando).toBe(false);
    expect(c.jugador.recargaMs).toBeLessThanOrEqual(10);
    avanzar(c, 1080);
    expect(c.jugador.cartuchos).toBe(0);
    avanzar(c, 10);
    expect(c.jugador.cartuchos).toBe(2);
  });

  it('disparar con 1 cartucho durante la recarga la cancela y dispara', () => {
    const c = nuevo();
    c.jugador.cartuchos = 1;
    c.jugador.sinDisparoMs = 2000;
    c.jugador.cadMs = 1e9;
    avanzar(c, 300);
    expect(c.jugador.recargando).toBe(true);
    paso(c, { disparar: true });
    expect(c.eventos.some((e) => e.t === 'disparo')).toBe(true);
    expect(c.jugador.cartuchos).toBe(0);
    expect(c.jugador.recargaMs).toBeLessThanOrEqual(10);
  });

  it('con la mejora el tiempo es recarga_ms × (1 − 0,25·nivel)', () => {
    for (const nivel of [1, 2]) {
      const c = nuevo({ vida: 0, dano: 0, recarga: nivel, frascos: 0 });
      c.jugador.cartuchos = 0;
      const total = Math.round(cfg.escopeta.recarga_ms * (1 - 0.25 * nivel));
      avanzar(c, total - 10);
      expect(c.jugador.cartuchos).toBe(0);
      avanzar(c, 10);
      expect(c.jugador.cartuchos).toBe(2);
    }
  });

  it('no dispara con 0 cartuchos', () => {
    const c = sinCartuchos();
    paso(c, { disparar: true });
    expect(c.eventos.some((e) => e.t === 'disparo')).toBe(false);
  });
});
