import { describe, expect, it } from 'vitest';
import { avanzar, cfg, cfgSolidos, nuevo, paso } from './ayuda';
import { esInvulnerable, golpearJugador } from '../../../src/game/combate/jugador';

function enRodada(tRodada: number) {
  const c = nuevo();
  c.jugador.x = -40;
  c.jugador.y = 60;
  paso(c, { rodar: true, dx: 1, dy: 0 });
  c.jugador.tRodada = tRodada;
  return c;
}

describe('rodada', () => {
  it('recorre 40 px en 400 ms hacia el joystick y cuesta 25', () => {
    const c = nuevo();
    c.jugador.x = -40;
    c.jugador.y = 60;
    avanzar(c, 400, { rodar: true, dx: 1, dy: 0 });
    expect(c.jugador.x).toBeCloseTo(0, 3);
    expect(c.jugador.rodando).toBe(false);
    expect(c.jugador.stamina).toBeLessThanOrEqual(75 + 45 * 0.0001 + 1e-6);
  });

  it('sin joystick rueda hacia donde mira', () => {
    const c = nuevo();
    c.jugador.mira = { x: 0, y: -1 };
    const y0 = c.jugador.y;
    avanzar(c, 400, { rodar: true });
    expect(y0 - c.jugador.y).toBeCloseTo(40, 3);
  });

  it('el cuerpo del jefe no estorba al rodar; los sólidos de la config, si los hay, sí', () => {
    const c = nuevo();
    c.jefe.x = 0;
    c.jefe.y = 70;
    c.jugador.x = 0;
    c.jugador.y = 100;
    avanzar(c, 400, { rodar: true, dx: 0, dy: -1 });
    expect(c.jugador.y).toBeCloseTo(60, 3);
    // Con una config que marca la lumbre como sólida, la rodada no la cruza; con la real (sin sólidos) sí.
    const m = nuevo(undefined, 7, cfgSolidos);
    m.jugador.x = 0;
    m.jugador.y = 22;
    avanzar(m, 400, { rodar: true, dx: 0, dy: -1 }, 10, cfgSolidos);
    expect(m.jugador.y).toBeGreaterThanOrEqual(cfg.arena.lumbre.radio_px + 5 - 1e-6);
    const l = nuevo();
    l.jefe.x = 100;
    l.jefe.y = 100;
    l.jugador.x = 0;
    l.jugador.y = 22;
    avanzar(l, 400, { rodar: true, dx: 0, dy: -1 });
    expect(l.jugador.y).toBeLessThan(0);
  });

  it('tras rodar hay 150 ms de recuperación sin rodar', () => {
    const c = nuevo();
    c.jugador.x = -40;
    c.jugador.y = 60;
    avanzar(c, 400, { rodar: true, dx: 1, dy: 0 });
    expect(c.jugador.rodadaRecMs).toBeGreaterThan(0);
    paso(c, { rodar: true });
    expect(c.jugador.rodando).toBe(false);
  });

  it('esInvulnerable sigue la ventana de i-frames', () => {
    expect(esInvulnerable(enRodada(40))).toBe(true);
    expect(esInvulnerable(enRodada(360))).toBe(true);
    expect(esInvulnerable(enRodada(39))).toBe(false);
    expect(esInvulnerable(enRodada(361))).toBe(false);
  });

  it('prueba 1: golpe en los ms 40-360 no daña; en 0-39 y 361-400 sí', () => {
    for (const t of [40, 100, 200, 359, 360]) {
      const c = enRodada(t);
      expect(golpearJugador(c, cfg, 25, 'x')).toBe(false);
      expect(c.jugador.vida).toBe(100);
    }
    for (const t of [0, 10, 39, 361, 390, 400]) {
      const c = enRodada(t);
      expect(golpearJugador(c, cfg, 25, 'x')).toBe(true);
      expect(c.jugador.vida).toBe(75);
    }
  });

  it('prueba 2: esquiva perfecta en 40-160 da +12,5 con tope; en 170 no', () => {
    const c = enRodada(100);
    c.jugador.stamina = 50;
    golpearJugador(c, cfg, 25, 'x');
    expect(c.jugador.stamina).toBe(62.5);
    expect(c.eventos.some((e) => e.t === 'esquiva_perfecta')).toBe(true);
    const lleno = enRodada(160);
    lleno.jugador.stamina = 95;
    golpearJugador(lleno, cfg, 25, 'x');
    expect(lleno.jugador.stamina).toBe(100);
    const tarde = enRodada(170);
    tarde.jugador.stamina = 50;
    golpearJugador(tarde, cfg, 25, 'x');
    expect(tarde.jugador.stamina).toBe(50);
    expect(tarde.eventos.some((e) => e.t === 'esquiva_perfecta')).toBe(false);
  });

  it('dos golpes seguidos en la misma rodada dan una sola esquiva perfecta', () => {
    const c = enRodada(100);
    c.jugador.stamina = 10;
    golpearJugador(c, cfg, 25, 'x');
    golpearJugador(c, cfg, 25, 'y');
    expect(c.jugador.stamina).toBe(22.5);
  });
});
