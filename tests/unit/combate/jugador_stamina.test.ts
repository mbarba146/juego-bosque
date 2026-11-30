import { describe, expect, it } from 'vitest';
import { avanzar, nuevo, paso } from './ayuda';

describe('stamina (prueba 11)', () => {
  it('sin 25 no se rueda y se emite sin_stamina', () => {
    const c = nuevo();
    c.jugador.stamina = 24.9;
    paso(c, { rodar: true, dx: 1, dy: 0 });
    expect(c.jugador.rodando).toBe(false);
    expect(c.eventos.some((e) => e.t === 'sin_stamina')).toBe(true);
    expect(c.jugador.stamina).toBeCloseTo(24.9, 6);
  });

  it('con 25 exactos sí, y queda en 0', () => {
    const c = nuevo();
    c.jugador.stamina = 25;
    paso(c, { rodar: true, dx: 1, dy: 0 });
    expect(c.jugador.rodando).toBe(true);
    expect(c.jugador.stamina).toBe(0);
  });

  it('la regeneración empieza a los 500 ms de no gastar, a 45 por segundo', () => {
    const c = nuevo();
    c.jugador.stamina = 0;
    c.jugador.tSinGastar = 0;
    avanzar(c, 490);
    expect(c.jugador.stamina).toBe(0);
    avanzar(c, 10);
    avanzar(c, 1000);
    expect(c.jugador.stamina).toBeCloseTo(45, 0);
  });

  it('gastar reinicia la espera', () => {
    const c = nuevo();
    paso(c, { rodar: true, dx: 1, dy: 0 });
    c.jugador.rodando = false;
    c.jugador.rodadaRecMs = 0;
    const s = c.jugador.stamina;
    avanzar(c, 400);
    expect(c.jugador.stamina).toBe(s);
    avanzar(c, 200);
    expect(c.jugador.stamina).toBeGreaterThan(s);
  });

  it('nunca pasa del máximo ni baja de 0', () => {
    const c = nuevo();
    c.jefe.estado = 'SENTADO'; // aislar del jefe real: sus zonas drenan stamina
    avanzar(c, 3000);
    expect(c.jugador.stamina).toBe(100);
    c.jugador.drenajeMs = 5000;
    c.jugador.drenajePorS = 200;
    avanzar(c, 1000);
    expect(c.jugador.stamina).toBe(0);
  });

  it('zona sin regeneración y drenaje (modificadores del jefe)', () => {
    const c = nuevo();
    c.jugador.stamina = 10;
    c.jugador.tSinGastar = 1000;
    c.jugador.sinRegenMs = 1000;
    avanzar(c, 500);
    expect(c.jugador.stamina).toBe(10);
    avanzar(c, 600);
    expect(c.jugador.stamina).toBeGreaterThan(10);
  });
});

describe('búfer de 150 ms', () => {
  function recuperando() {
    const c = nuevo();
    c.jugador.x = -40;
    c.jugador.y = 60;
    avanzar(c, 400, { rodar: true, dx: 1, dy: 0 });
    c.jugador.stamina = 100;
    return c;
  }

  it('un toque 100 ms antes de acabar la recuperación sale', () => {
    const c = recuperando();
    avanzar(c, 50, { dx: 1, dy: 0 });
    expect(c.jugador.rodadaRecMs).toBeCloseTo(100, 6);
    paso(c, { rodar: true, dx: 1 });
    avanzar(c, 150, { dx: 1 });
    expect(c.jugador.rodando || c.jugador.tRodada > 0).toBe(true);
  });

  it('un toque 200 ms antes no sale', () => {
    const c = recuperando();
    paso(c, { rodar: true, dx: 1 });
    expect(c.jugador.rodadaRecMs).toBeLessThan(150);
    // se agota el búfer antes de acabar la recuperación: se rehace la situación con 200 ms de espera
    const d = nuevo();
    d.jugador.rodadaRecMs = 200;
    paso(d, { rodar: true, dx: 1 });
    avanzar(d, 300);
    expect(d.jugador.tRodada).toBe(0);
    expect(d.jugador.rodando).toBe(false);
  });

  it('disparar mantenido no pisa un rodar guardado', () => {
    const c = nuevo();
    c.jugador.rodadaRecMs = 100;
    paso(c, { rodar: true, dx: 1 });
    paso(c, { disparar: true });
    expect(c.jugador.bufer.accion).toBe('rodar');
  });
});
