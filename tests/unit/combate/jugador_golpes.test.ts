import { describe, expect, it } from 'vitest';
import { avanzar, cfg, nuevo } from './ayuda';
import { golpearJugador } from '../../../src/game/combate/jugador';

describe('golpearJugador', () => {
  it('prueba 3: dos golpes en el mismo paso dañan una vez; a los 700 ms vuelve a entrar', () => {
    const c = nuevo();
    expect(golpearJugador(c, cfg, 20, 'a')).toBe(true);
    expect(golpearJugador(c, cfg, 20, 'b')).toBe(false);
    expect(c.jugador.vida).toBe(80);
    expect(c.ultimoAtaqueRecibido).toBe('a');
    avanzar(c, 690);
    expect(golpearJugador(c, cfg, 20, 'c')).toBe(false);
    avanzar(c, 10);
    expect(golpearJugador(c, cfg, 20, 'c')).toBe(true);
    expect(c.jugador.vida).toBe(60);
  });

  it('empuja 16 px lejos del jefe y emite el evento', () => {
    const c = nuevo();
    c.jefe.x = 0;
    c.jefe.y = 30;
    c.jugador.x = 0;
    c.jugador.y = 60;
    golpearJugador(c, cfg, 10, 'a');
    expect(c.jugador.y).toBeCloseTo(76, 3);
    expect(c.eventos.find((e) => e.t === 'golpe_jugador')).toMatchObject({ dano: 10, ataque: 'a' });
  });

  it('usa el empuje que le dan y no sale de la arena', () => {
    const c = nuevo();
    c.jugador.x = 0;
    c.jugador.y = 100;
    golpearJugador(c, cfg, 10, 'a', { x: 0, y: 50 });
    expect(Math.hypot(c.jugador.x, c.jugador.y)).toBeLessThanOrEqual(cfg.arena.radio_px + 1e-6);
  });

  it('con la vida en 0 el resultado es caída, con evento, y no pasa de 0', () => {
    const c = nuevo();
    golpearJugador(c, cfg, 500, 'grande');
    expect(c.jugador.vida).toBe(0);
    expect(c.resultado).toBe('caida');
    expect(c.eventos.find((e) => e.t === 'caida')).toMatchObject({ ataque: 'grande' });
  });

  it('el golpe que entra vacía la postura del jefe y el aturdimiento pendiente', () => {
    const c = nuevo();
    c.jefe.postura = 40;
    c.jefe.aturdidoPendiente = true;
    expect(golpearJugador(c, cfg, 10, 'a')).toBe(true);
    expect(c.jefe.postura).toBe(0);
    expect(c.jefe.aturdidoPendiente).toBe(false);
  });

  it('el golpe esquivado (i-frames) o con invulnerabilidad no toca la postura', () => {
    const c = nuevo();
    c.jefe.postura = 40;
    c.jugador.rodando = true;
    c.jugador.tRodada = c.jugador.iframesDesdeMs + 1;
    expect(golpearJugador(c, cfg, 10, 'a')).toBe(false);
    expect(c.jefe.postura).toBe(40);
    const d = nuevo();
    d.jefe.postura = 40;
    d.jugador.tInvuln = 300;
    expect(golpearJugador(d, cfg, 10, 'a')).toBe(false);
    expect(d.jefe.postura).toBe(40);
  });

  it('con el jefe rendido nunca hay daño', () => {
    const c = nuevo();
    c.jefe.estado = 'RENDIDO';
    expect(golpearJugador(c, cfg, 50, 'a')).toBe(false);
    expect(c.jugador.vida).toBe(100);
  });
});
