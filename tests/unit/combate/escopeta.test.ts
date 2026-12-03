import { describe, expect, it } from 'vitest';
import { avanzar, cfg, cfgSolidos, congelar, entrada, nuevo, paso } from './ayuda';
import { pasoCombate } from '../../../src/game/combate/combate';
import { danoPorRecorrido, direccionDeDisparo } from '../../../src/game/combate/escopeta';
import { rotar } from '../../../src/game/combate/geometria';
import type { ConfigCombate, EstadoCombate } from '../../../src/game/combate/tipos';

function pasoCon(c: EstadoCombate, config: ConfigCombate): void {
  pasoCombate(c, entrada({ disparar: true }), config, 10);
}

/** Jugador mirando al norte en (0, y) y jefe de la fase 1 en (0, 40): distancia centro a centro = y - 40. */
function frenteAlJefe(distCentros: number): EstadoCombate {
  const c = nuevo();
  congelar(c);
  c.jefe.x = 0;
  c.jefe.y = 40;
  c.jugador.x = 0;
  c.jugador.y = 40 + distCentros;
  c.jugador.mira = { x: 0, y: -1 };
  return c;
}

describe('caída de daño (prueba 10)', () => {
  it('curva por recorrido: lleno hasta dano_pleno_hasta_px, dano_min_mult desde dano_min_desde_px, nada pasado alcance_max_px', () => {
    const E = cfg.escopeta;
    const d = E.dano_por_perdigon;
    const medio = (E.dano_pleno_hasta_px + E.dano_min_desde_px) / 2;
    expect(danoPorRecorrido(cfg, 0)).toBe(d);
    expect(danoPorRecorrido(cfg, E.dano_pleno_hasta_px)).toBe(d);
    expect(danoPorRecorrido(cfg, medio)).toBeCloseTo(d * (1 + E.dano_min_mult) / 2, 6);
    expect(danoPorRecorrido(cfg, E.dano_min_desde_px)).toBeCloseTo(d * E.dano_min_mult, 6);
    expect(danoPorRecorrido(cfg, E.alcance_max_px)).toBeCloseTo(d * E.dano_min_mult, 6);
    expect(danoPorRecorrido(cfg, E.alcance_max_px + 0.1)).toBe(0);
  });

  it('a quemarropa un disparo hace 10 y es quemarropa', () => {
    // A 8 px del borde del hitbox (dentro del daño pleno y de `quemarropa_px`), cualquiera sea su radio.
    const c = frenteAlJefe(cfg.jefe.fases[0].hitbox_radio_px + 8);
    paso(c, { disparar: true });
    expect(c.jefe.vida).toBeCloseTo(cfg.jefe.vida - 10, 6);
    expect(c.eventos.find((e) => e.t === 'impacto_jefe')).toMatchObject({ dano: 10, quemarropa: true });
    expect(c.jugador.cartuchos).toBe(1);
  });

  it('a 48 px de centro a centro hace lo que dice la curva a ese recorrido (8 perdigones)', () => {
    const c = frenteAlJefe(48);
    paso(c, { disparar: true });
    const esperado = cfg.escopeta.perdigones * danoPorRecorrido(cfg, 48 - cfg.jefe.fases[0].hitbox_radio_px);
    expect(cfg.jefe.vida - c.jefe.vida).toBeGreaterThan(esperado - 0.3);
    expect(cfg.jefe.vida - c.jefe.vida).toBeLessThan(esperado + 0.3);
  });

  it('más allá de 112 px no hace nada', () => {
    const c = frenteAlJefe(135);
    c.jefe.y = -35;
    c.jugador.y = 100;
    paso(c, { disparar: true });
    expect(c.jefe.vida).toBe(cfg.jefe.vida);
    expect(c.jugador.cartuchos).toBe(1);
  });

  it('la mesa bloquea los perdigones y el disparo sin mesa sí daña', () => {
    const montar = () => {
      const c = nuevo(undefined, 7, cfgSolidos);
      c.jugador.x = -64;
      c.jugador.y = 0;
      c.jugador.mira = { x: 0, y: -1 };
      c.jefe.x = -64;
      c.jefe.y = -80;
      return c;
    };
    // La mesa real ya no bloquea (arena sin sólidos): la regla se prueba con la config que la hace sólida.
    const c = montar();
    pasoCon(c, cfgSolidos);
    expect(c.jefe.vida).toBe(cfg.jefe.vida);
    expect(c.eventos.filter((e) => e.t === 'impacto_obstaculo').length).toBe(8);
    const libre = montar();
    const cfg2 = JSON.parse(JSON.stringify(cfgSolidos));
    cfg2.arena.mesa.bloquea_perdigones = false;
    libre.jugador.cadMs = 1e9;
    pasoCon(libre, cfg2);
    expect(libre.jefe.vida).toBeLessThan(cfg.jefe.vida);
  });

  it('un obstáculo de zona que bloquea perdigones corta el rayo', () => {
    const c = frenteAlJefe(48);
    c.zonas.push({
      id: 1, dueno: 'x', x: 0, y: 70, forma: { tipo: 'rect', ancho: 60, alto: 6 }, avisoMs: 0, activaMs: 9999, tMs: 0, dano: 0,
      bloqueaPerdigones: true,
    } as never);
    paso(c, { disparar: true });
    expect(c.jefe.vida).toBe(cfg.jefe.vida);
  });

  it('cada perdigón rompe una invocación con vida_perdigones', () => {
    const c = nuevo();
    c.jugador.x = 60;
    c.jugador.y = 80;
    c.jugador.mira = { x: 0, y: -1 };
    c.invocaciones.push({ id: 5, dueno: 'x', tipo: 'c', x: 60, y: 60, vx: 0, vy: 0, radio: 4, vidaMs: 4000, dano: 8, solida: false, vidaPerdigones: 1 } as never);
    paso(c, { disparar: true });
    expect(c.invocaciones).toHaveLength(0);
  });
});

describe('patrón, cadencia, retroceso y ayuda de puntería', () => {
  it('el mismo estado y semilla dan los mismos rayos; distinta semilla cambia la variación', () => {
    const a = frenteAlJefe(48);
    const b = frenteAlJefe(48);
    paso(a, { disparar: true });
    paso(b, { disparar: true });
    expect(a.rng).toBe(b.rng);
    expect(a.rng).not.toBe(7);
  });

  it('la cadencia con el botón mantenido es de 350 ms', () => {
    const c = nuevo();
    c.jefe.x = 0;
    c.jefe.y = -90;
    let tiros = 0;
    const tPrimero: number[] = [];
    for (let i = 0; i < 60; i++) {
      paso(c, { disparar: true });
      if (c.eventos.some((e) => e.t === 'disparo')) {
        tiros++;
        tPrimero.push(c.tMs);
      }
      if (tiros === 2) break;
    }
    expect(tPrimero[1]! - tPrimero[0]!).toBe(350);
  });

  it('retroceso de 6 px en 100 ms y bloqueo de 180 ms', () => {
    const c = nuevo();
    c.jugador.x = 40;
    c.jugador.y = 60;
    c.jugador.mira = { x: 0, y: -1 };
    paso(c, { disparar: true });
    avanzar(c, 90);
    expect(c.jugador.y - 60).toBeCloseTo(6, 3);
    expect(c.jugador.bloqueoMs).toBeCloseTo(80, 6);
    c.jugador.cadMs = 1e9;
    paso(c, { disparar: true });
    expect(c.jugador.cartuchos).toBe(1);
    avanzar(c, 80);
    paso(c, { disparar: true });
    expect(c.jugador.cartuchos).toBe(0);
  });

  it('ayuda de puntería: a 14° corrige hacia el jefe, a 16° no', () => {
    const c = frenteAlJefe(50);
    c.jugador.mira = rotar({ x: 0, y: -1 }, 14);
    const d = direccionDeDisparo(c, cfg);
    expect(d.x).toBeCloseTo(0, 6);
    expect(d.y).toBeCloseTo(-1, 6);
    c.jugador.mira = rotar({ x: 0, y: -1 }, 16);
    expect(direccionDeDisparo(c, cfg)).toEqual(c.jugador.mira);
  });

  it('sin alcance al jefe no hay ayuda', () => {
    const c = frenteAlJefe(50);
    c.jefe.y = -90;
    c.jugador.y = 60;
    c.jugador.mira = rotar({ x: 0, y: -1 }, 5);
    expect(direccionDeDisparo(c, cfg)).toEqual(c.jugador.mira);
  });

  it('el disparo cuesta 12,5 de stamina y sin ella no sale', () => {
    const c = frenteAlJefe(48);
    paso(c, { disparar: true });
    expect(c.jugador.stamina).toBe(87.5);
    const d = frenteAlJefe(48);
    d.jugador.stamina = 12;
    paso(d, { disparar: true });
    expect(d.jugador.cartuchos).toBe(2);
    expect(d.eventos.some((e) => e.t === 'sin_stamina')).toBe(true);
  });

  it('el daño de las mejoras multiplica y llama una sola vez al daño del jefe', () => {
    const c = nuevo({ vida: 0, dano: 2, recarga: 0, frascos: 0 });
    c.jefe.x = 0;
    c.jefe.y = 40;
    c.jugador.x = 0;
    c.jugador.y = 40 + cfg.jefe.fases[0].hitbox_radio_px + 8;
    paso(c, { disparar: true });
    expect(cfg.jefe.vida - c.jefe.vida).toBeCloseTo(10 * 1.24, 5);
  });
});
