import { describe, expect, it } from 'vitest';
import { avanzar, cfg, cfgSolidos, congelar, nuevo } from './ayuda';

describe('movimiento', () => {
  it('camina a la velocidad del JSON y conserva la última mirada', () => {
    const c = nuevo();
    c.jugador.x = -40;
    c.jugador.y = 60;
    avanzar(c, 1000, { dx: 1, dy: 0 });
    expect(c.jugador.x + 40).toBeCloseTo(cfg.jugador.velocidad, 3);
    avanzar(c, 100, {});
    expect(c.jugador.mira).toEqual({ x: 1, y: 0 });
  });

  it('la diagonal no es más rápida', () => {
    const c = nuevo();
    c.jugador.x = -40;
    c.jugador.y = 0;
    avanzar(c, 1000, { dx: 1, dy: 1 });
    expect(Math.hypot(c.jugador.x + 40, c.jugador.y)).toBeCloseTo(cfg.jugador.velocidad, 3);
  });

  it('la lumbre, la mesa y los tocones empujan solo si la config los marca sólidos', () => {
    const c = nuevo(undefined, 7, cfgSolidos);
    c.jugador.x = 0;
    c.jugador.y = 40;
    avanzar(c, 2000, { dx: 0, dy: -1 }, 10, cfgSolidos);
    expect(Math.hypot(c.jugador.x, c.jugador.y)).toBeGreaterThanOrEqual(cfgSolidos.arena.lumbre.radio_px + cfg.jugador.hitbox_radio_px - 1e-6);
    const m = nuevo(undefined, 7, cfgSolidos);
    m.jugador.x = -64;
    m.jugador.y = 0;
    avanzar(m, 2000, { dx: 0, dy: -1 }, 10, cfgSolidos);
    expect(m.jugador.y).toBeGreaterThanOrEqual(-40 + 10 + cfg.jugador.hitbox_radio_px - 1e-6);
  });

  it('con la config real el jugador atraviesa la lumbre y la mesa: no hay sólidos fijos', () => {
    const c = nuevo();
    c.jefe.x = 100;
    c.jefe.y = 100;
    c.jugador.x = 0;
    c.jugador.y = 40;
    avanzar(c, 1000, { dx: 0, dy: -1 });
    expect(c.jugador.y).toBeLessThan(0);
    const m = nuevo();
    m.jefe.x = 100;
    m.jefe.y = 100;
    m.jugador.x = cfg.arena.mesa.x;
    m.jugador.y = cfg.arena.mesa.y + 30;
    avanzar(m, 1000, { dx: 0, dy: -1 });
    expect(m.jugador.y).toBeLessThan(cfg.arena.mesa.y - cfg.arena.mesa.alto_px / 2);
  });

  it('nuevo() deja al jefe sentado: ni se mueve ni ataca sin un disparo', () => {
    const c = nuevo();
    const { x, y } = c.jefe;
    avanzar(c, 5000);
    expect(c.jefe.estado).toBe('SENTADO');
    expect([c.jefe.x, c.jefe.y]).toEqual([x, y]);
  });

  it('el cuerpo del jefe estorba al caminar', () => {
    const c = nuevo();
    congelar(c);
    c.jefe.x = 0;
    c.jefe.y = 40;
    c.jugador.x = 0;
    c.jugador.y = 90;
    const minimo = cfg.jefe.fases[0].hitbox_radio_px - 4 + cfg.jugador.hitbox_radio_px;
    let acercamiento = Infinity;
    for (let i = 0; i < 300; i++) {
      avanzar(c, 10, { dx: 0, dy: -1 });
      // El jefe también camina: se compara contra su posición real de este paso.
      acercamiento = Math.min(acercamiento, Math.hypot(c.jugador.x - c.jefe.x, c.jugador.y - c.jefe.y));
    }
    // El jefe camina después del jugador en cada paso: se le concede su avance de un paso (24 px/s * 10 ms).
    expect(acercamiento).toBeGreaterThanOrEqual(minimo - (cfg.jefe.fases[0].velocidad * 10) / 1000 - 1e-6);
  });

  it('las zonas e invocaciones sólidas bloquean', () => {
    const c = nuevo();
    c.jugador.x = 60;
    c.jugador.y = 60;
    c.invocaciones.push({ id: 1, dueno: 'x', tipo: 't', x: 60, y: 40, vx: 0, vy: 0, radio: 8, vidaMs: 5000, dano: 0, solida: true });
    avanzar(c, 2000, { dx: 0, dy: -1 });
    expect(c.jugador.y).toBeGreaterThanOrEqual(40 + 8 + 5 - 1e-6);
  });

  it('camina más lento tras disparar', () => {
    const c = nuevo();
    c.jugador.x = -40;
    c.jugador.y = 60;
    c.jugador.bloqueoMs = 100;
    const x0 = c.jugador.x;
    avanzar(c, 100, { dx: 1, dy: 0 });
    expect(c.jugador.x - x0).toBeCloseTo(cfg.jugador.velocidad * cfg.jugador.velocidad_disparando_mult * 0.1, 3);
  });

  it('niebla: nunca se sale de la arena empujando hacia fuera (2 000 pasos)', () => {
    const c = nuevo();
    for (let i = 0; i < 2000; i++) {
      const ang = (i / 2000) * Math.PI * 6;
      avanzar(c, 10, { dx: Math.cos(ang) + c.jugador.x, dy: Math.sin(ang) + c.jugador.y });
      expect(Math.hypot(c.jugador.x, c.jugador.y)).toBeLessThanOrEqual(cfg.arena.radio_px + 1e-6);
    }
  });

  it('niebla: ×0,5 y empuje hacia el centro', () => {
    const c = nuevo();
    c.jugador.x = 110;
    c.jugador.y = 0;
    avanzar(c, 1000, { dx: 1, dy: 0 });
    expect(c.jugador.x).toBeLessThan(110);
    expect(c.jugador.x).toBeGreaterThan(cfg.arena.radio_px - cfg.arena.niebla_ancho_px - 1);
  });

  it('dormido no se mueve', () => {
    const c = nuevo();
    c.jugador.dormidoMs = 500;
    avanzar(c, 300, { dx: 1, dy: 0 });
    expect(c.jugador.x).toBe(0);
  });
});
