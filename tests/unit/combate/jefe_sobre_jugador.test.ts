import { describe, expect, it } from 'vitest';
import { avanzar, cfg, cfgSolidos } from './ayuda';
import { crearCombate } from '../../../src/game/combate/combate';
import { danarJefe } from '../../../src/game/combate/jefe';
import type { EstadoCombate } from '../../../src/game/combate/tipos';
import { extJefe } from '../../../src/game/combate/tipos_jefe';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };

function fase2(conf = cfg): EstadoCombate {
  const c = crearCombate(conf, sin, 4);
  c.jefe.fase = 2;
  c.jefe.vida = 150;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9;
  c.jefe.x = 60;
  c.jefe.y = 60;
  c.jugador.vida = c.jugador.vidaMax = 100000;
  return c;
}

describe('el jefe actúa sobre el jugador solo por las funciones del jugador', () => {
  it('al terminar la transición la recarga queda apagada: no hay recarga_fin falso', () => {
    const c = crearCombate(cfg, sin, 4);
    c.jefe.vida = 151;
    c.jefe.estado = 'NEUTRAL';
    c.jefe.tEstado = -1e9;
    c.jugador.x = 0;
    c.jugador.y = 90;
    danarJefe(c, cfg, 5, false);
    expect(c.jefe.estado).toBe('TRANSICION');
    avanzar(c, cfg.jefe.fases[0].transicion_ms - 30);
    c.jugador.cartuchos = 0; // un disparo justo antes del final: la recarga empieza
    avanzar(c, 10);
    expect(c.jugador.recargando).toBe(true);
    const eventos: string[] = [];
    for (let i = 0; i < 300; i++) {
      avanzar(c, 10);
      for (const e of c.eventos) eventos.push(e.t);
    }
    expect(eventos).toContain('transicion_fin');
    expect(eventos).not.toContain('recarga_fin');
    expect(c.jugador.recargando).toBe(false);
    expect(c.jugador.cartuchos).toBe(cfg.escopeta.capacidad);
  });

  it('el viento no deja al jugador dentro de un sólido (config con mesa sólida)', () => {
    const c = fase2(cfgSolidos);
    const e = extJefe(c.jefe);
    e.vientoFase = 'racha';
    e.vientoDir = { x: 0, y: -1 }; // contra la mesa, que está al norte
    c.jefe.vientoMs = cfg.jefe.viento.duracion_ms;
    c.jugador.x = -50;
    c.jugador.y = -24.9;
    avanzar(c, 1000, {}, 10, cfgSolidos);
    const m = cfg.arena.mesa;
    const borde = m.y + m.alto_px / 2 + cfg.jugador.hitbox_radio_px;
    expect(c.jugador.y).toBeGreaterThanOrEqual(borde - 1e-6);
    expect(Math.abs(c.jugador.y - borde)).toBeLessThan(1);
  });
});
