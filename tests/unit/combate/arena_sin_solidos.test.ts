// La arena de la fase B: nada sólido dentro del círculo, jefe plantado en el centro y transiciones que lo devuelven a él.
import { describe, expect, it } from 'vitest';
import { avanzar, cfg, nuevo, paso } from './ayuda';
import { resolverSolidos } from '../../../src/game/combate/entorno_arena';
import { danarJefe } from '../../../src/game/combate/jefe';
import { crearCombate } from '../../../src/game/combate/combate';
import type { EstadoCombate } from '../../../src/game/combate/tipos';

/** Recorre todo el círculo de la arena: ningún punto debe cambiar al resolver los sólidos (sin el cuerpo del jefe). */
function hayAlgunSolido(c: EstadoCombate): boolean {
  const R = cfg.arena.radio_px - cfg.jugador.hitbox_radio_px;
  for (let x = -R; x <= R; x += 2) {
    for (let y = -R; y <= R; y += 2) {
      if (Math.hypot(x, y) > R) continue;
      const p = resolverSolidos(c, cfg, { x, y }, false);
      if (Math.hypot(p.x - x, p.y - y) > 1e-6) return true;
    }
  }
  return false;
}

/** Lleva al combate hasta que el jefe ejecuta `id` y deja sus zonas activas. */
function conAtaque(id: string, vida: number): EstadoCombate {
  const c = nuevo();
  c.jefe.fase = id === 'raices' ? 1 : 2;
  c.jefe.vida = vida;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = 0;
  c.jefe.forzado = id;
  c.jugador.vida = c.jugador.vidaMax = 1e6;
  c.jugador.x = 60;
  c.jugador.y = 40;
  for (let i = 0; i < 400 && !c.zonas.some((z) => z.tipo === 'muro'); i++) paso(c);
  return c;
}

describe('arena sin sólidos', () => {
  it('no hay ningún sólido dentro del radio de la arena, ni fijo ni temporal', () => {
    const base = nuevo();
    base.jefe.x = 1000; // fuera del círculo: solo cuentan los sólidos de la arena
    base.jefe.y = 1000;
    expect(cfg.arena.lumbre.solida).toBe(false);
    expect(cfg.arena.mesa.solida).toBe(false);
    expect(cfg.arena.tocones).toHaveLength(0);
    expect(hayAlgunSolido(base)).toBe(false);
    for (const [id, vida] of [['raices', cfg.jefe.vida], ['pinos', cfg.jefe.fases[0].hasta_vida - 10]] as const) {
      const c = conAtaque(id, vida);
      const muros = c.zonas.filter((z) => z.tipo === 'muro');
      expect(muros.length, `el ataque ${id} dejó zonas`).toBeGreaterThan(0);
      expect(muros.every((z) => !z.solida && !z.bloqueaPerdigones)).toBe(true);
      c.jefe.x = 1000;
      c.jefe.y = 1000;
      expect(hayAlgunSolido(c), `tras ${id}`).toBe(false);
    }
  });

  it('el jefe de la fase 1 no se mueve de (0, 0) durante 30 s de pelea simulada', () => {
    const c = crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 11);
    c.jefe.estado = 'NEUTRAL'; // despierto: ataca solo
    c.jugador.vida = c.jugador.vidaMax = 1e9;
    c.jugador.x = 70;
    c.jugador.y = 70;
    let vistoActivo = false;
    for (let t = 0; t < 30000; t += 10) {
      avanzar(c, 10, { dx: 0, dy: 0, disparar: false });
      c.jugador.x = 70;
      c.jugador.y = 70;
      if (c.jefe.estado === 'ACTIVO') vistoActivo = true;
      expect(c.jefe.fase).toBe(1);
      expect(Math.hypot(c.jefe.x - cfg.arena.jefe_inicio.x, c.jefe.y - cfg.arena.jefe_inicio.y)).toBeLessThan(1e-9);
    }
    expect(vistoActivo, 'el jefe atacó durante la prueba').toBe(true);
    expect(cfg.arena.jefe_inicio).toEqual({ x: 0, y: 0 });
  });

  it('al empezar cada transición el jefe está en jefe_inicio', () => {
    for (const fase of [1, 2] as const) {
      const c = nuevo();
      c.jefe.fase = fase;
      c.jefe.vida = cfg.jefe.fases[fase - 1].hasta_vida + 1;
      c.jefe.estado = 'NEUTRAL';
      c.jefe.tEstado = -1e9;
      c.jefe.x = 77;
      c.jefe.y = -50;
      danarJefe(c, cfg, 10, false);
      expect(c.jefe.estado).toBe('TRANSICION');
      expect(c.jefe.fase).toBe(fase + 1);
      expect(c.jefe.x).toBe(cfg.arena.jefe_inicio.x);
      expect(c.jefe.y).toBe(cfg.arena.jefe_inicio.y);
    }
  });
});
