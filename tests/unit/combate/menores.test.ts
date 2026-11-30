import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cfg, paso } from './ayuda';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate } from '../../../src/game/combate/combate';
import { danarJefe } from '../../../src/game/combate/jefe';
import { golpearJugador } from '../../../src/game/combate/jugador';
import { actualizarInvocaciones } from '../../../src/game/combate/ataques';
import type { EstadoCombate } from '../../../src/game/combate/tipos';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };

/** Jefe de la fase 1 al norte del jugador, a quemarropa, con vida para una transición. */
function frente(): EstadoCombate {
  const c = crearCombate(cfg, sin, 9);
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9;
  c.jefe.x = 0;
  c.jefe.y = 40;
  c.jugador.x = 0;
  c.jugador.y = 64;
  c.jugador.mira = { x: 0, y: -1 };
  return c;
}

describe('menores del combate', () => {
  it('un disparo en TRANSICION no emite impacto_jefe', () => {
    const c = frente();
    c.jefe.vida = 151;
    danarJefe(c, cfg, 5, false);
    expect(c.jefe.estado).toBe('TRANSICION');
    paso(c, { disparar: true });
    expect(c.eventos.some((e) => e.t === 'disparo')).toBe(true);
    expect(c.eventos.some((e) => e.t === 'impacto_jefe')).toBe(false);
  });

  it('un disparo en RENDIDO no emite impacto_jefe', () => {
    const c = frente();
    c.jefe.fase = 3;
    c.jefe.vida = 16;
    danarJefe(c, cfg, 5, false);
    expect(c.jefe.estado).toBe('RENDIDO');
    c.jefe.x = 0;
    c.jefe.y = 40;
    paso(c, { disparar: true });
    expect(c.eventos.some((e) => e.t === 'disparo')).toBe(true);
    expect(c.eventos.some((e) => e.t === 'impacto_jefe')).toBe(false);
  });

  it('el jefe sí emite impacto_jefe en un estado normal', () => {
    const c = frente();
    paso(c, { disparar: true });
    expect(c.eventos.some((e) => e.t === 'impacto_jefe')).toBe(true);
  });

  it('golpearJugador rechaza el daño en TRANSICION', () => {
    const c = frente();
    c.jefe.vida = 151;
    danarJefe(c, cfg, 5, false);
    const v = c.jugador.vida;
    expect(golpearJugador(c, cfg, 30, 'abrazo')).toBe(false);
    expect(c.jugador.vida).toBe(v);
    expect(c.jugador.tInvuln).toBe(0);
  });

  it('moverConejo encuentra a "conejos" aunque no esté en la fase 2', () => {
    const d = JSON.parse(JSON.stringify(datos));
    const [conejos] = d.jefe.fases[1].ataques.splice(d.jefe.fases[1].ataques.findIndex((a: { id: string }) => a.id === 'conejos'), 1);
    d.jefe.fases[0].ataques.push(conejos);
    const cfg2 = cargarConfig(d);
    const c = crearCombate(cfg2, sin, 1);
    c.jugador.x = 60;
    c.jugador.y = 0;
    c.invocaciones.push({ id: 5, dueno: 'conejos', tipo: 'conejo', x: 0, y: 0, vx: 0, vy: 0, radio: 4, vidaMs: 4000, dano: 8, solida: false, vidaPerdigones: 1, t: 0, fase: 0 });
    actualizarInvocaciones(c, cfg2, 100);
    expect(c.invocaciones).toHaveLength(1);
    expect(c.invocaciones[0].x).toBeGreaterThan(0);
  });
});
