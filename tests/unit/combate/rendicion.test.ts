import { describe, expect, it } from 'vitest';
import { avanzar, cfg, entrada, paso } from './ayuda';
import { pasoCombate } from '../../../src/game/combate/combate';
import { golpearJugador } from '../../../src/game/combate/jugador';
import { crearCombate } from '../../../src/game/combate/combate';
import type { EstadoCombate } from '../../../src/game/combate/tipos';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };

/** Fase 3 con 16 de vida (un disparo a quemarropa lo deja en el piso), jugador pegado al jefe. */
function casiRendido(): EstadoCombate {
  const c = crearCombate(cfg, sin, 5);
  c.jefe.fase = 3;
  c.jefe.vida = 16;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9; // sin ataques en este rato
  c.jefe.x = 0;
  c.jefe.y = 40;
  c.jugador.x = 0;
  c.jugador.y = 68;
  c.jugador.mira = { x: 0, y: -1 };
  return c;
}

describe('rendición por el camino real (pasoCombate)', () => {
  it('el disparo que deja al jefe en el piso lo rinde pero no da la victoria en ese paso', () => {
    const c = casiRendido();
    paso(c, { disparar: true });
    expect(c.jefe.vida).toBe(cfg.jefe.vida_fin_pelea);
    expect(c.jefe.estado).toBe('RENDIDO');
    expect(c.resultado).toBe('en_curso');
    expect(c.eventos.some((e) => e.t === 'victoria')).toBe(false);
  });

  it('el mismo disparo no gana en los pasos siguientes mientras el jefe camina a la lumbre', () => {
    const c = casiRendido();
    paso(c, { disparar: true });
    avanzar(c, 100, { disparar: true });
    expect(c.jefe.estado).toBe('RENDIDO');
    expect(c.resultado).toBe('en_curso');
    expect(Math.hypot(c.jefe.x, c.jefe.y)).toBeGreaterThan(cfg.arena.lumbre.radio_px + 7 + 4);
  });

  it('el jefe llega a la lumbre y un disparo posterior da la victoria', () => {
    const c = casiRendido();
    paso(c, { disparar: true });
    avanzar(c, 6000);
    expect(c.resultado).toBe('en_curso');
    expect(Math.hypot(c.jefe.x, c.jefe.y)).toBeLessThanOrEqual(cfg.arena.lumbre.radio_px + 7 + 4 + 1e-6);
    c.jugador.cartuchos = 2;
    c.jugador.cadMs = 1e9;
    c.jugador.bloqueoMs = 0;
    paso(c, { disparar: true });
    expect(c.resultado).toBe('victoria');
  });

  it('tocarlo en un paso posterior, ya en la lumbre, da la victoria; antes no', () => {
    const c = casiRendido();
    paso(c, { disparar: true });
    c.jugador.x = c.jefe.x;
    c.jugador.y = c.jefe.y + 12;
    paso(c);
    expect(c.resultado).toBe('en_curso');
    avanzar(c, 6000);
    expect(c.resultado).toBe('en_curso');
    c.jugador.x = c.jefe.x + 12;
    c.jugador.y = c.jefe.y;
    paso(c, entrada());
    expect(c.resultado).toBe('victoria');
  });
});

describe('espera del jefe rendido (sin confesión desde V17: lo que contaba lo cuenta la película)', () => {
  const R = cfg.jefe.rendicion;

  it('la victoria llega al cumplirse la espera de 6 000 ms, no antes, aunque se dispare y se toque todo el rato', () => {
    expect(R.espera_ms).toBe(6000);
    const c = casiRendido();
    paso(c, { disparar: true });
    expect(c.jefe.estado).toBe('RENDIDO');
    let victoriaMs = -1;
    for (let i = 0; i < 1200 && victoriaMs < 0; i++) {
      // Un jugador impaciente: dispara y toca todo el rato, así que solo la espera retrasa la victoria.
      c.jugador.cartuchos = 2;
      c.jugador.cadMs = 1e9;
      c.jugador.bloqueoMs = 0;
      c.jugador.x = c.jefe.x;
      c.jugador.y = c.jefe.y + 12;
      c.eventos = [];
      pasoCombate(c, entrada({ disparar: true }), cfg, 10);
      if (c.eventos.some(e => e.t === 'victoria')) victoriaMs = (i + 2) * 10;
    }
    expect(victoriaMs).toBeGreaterThanOrEqual(R.espera_ms);
    expect(victoriaMs).toBeLessThanOrEqual(R.espera_ms + 100);
    expect(c.resultado).toBe('victoria');
  });

  it('el jefe rendido ya no dice nada: en toda la espera solo hay eventos del jugador (la recarga)', () => {
    const c = casiRendido();
    paso(c, { disparar: true });
    const tipos = new Set<string>();
    for (let ms = 0; ms < R.espera_ms + 500; ms += 10) { c.eventos = []; pasoCombate(c, entrada(), cfg, 10); for (const e of c.eventos) tipos.add(e.t); }
    expect([...tipos].filter(t => !t.startsWith('recarga'))).toEqual([]);
  });

  it('en toda la espera el jugador no cae: el golpe se rechaza', () => {
    const c = casiRendido();
    paso(c, { disparar: true });
    c.jugador.vida = 1;
    for (let ms = 0; ms < R.espera_ms - 100; ms += 100) {
      expect(golpearJugador(c, cfg, 9999, 'hachazo')).toBe(false);
      avanzar(c, 100);
    }
    expect(c.jugador.vida).toBe(1);
    expect(c.resultado).toBe('en_curso');
  });
});
