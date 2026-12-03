// La fase 1 rodea la lumbre y la mesa en vez de clavarse contra ellas. Con la arena real (sin sólidos) ya no camina:
// estas pruebas usan `cfgSolidos`, la config vieja, para que el rodeo siga probado si un juego de datos lo vuelve a activar.
import { describe, expect, it } from 'vitest';
import { distancia, normalizar } from '../../../src/game/combate/geometria';
import { pasoCombate } from '../../../src/game/combate/combate';
import type { EstadoCombate, Vec } from '../../../src/game/combate/tipos';
import { cfgSolidos as cfg, congelar, nuevo, quieto } from './ayuda';

const F = cfg.jefe.fases[0];
const L = cfg.arena.lumbre;
const M = cfg.arena.mesa;
const R = F.hitbox_radio_px;

/** Meta de la fase 1: a `distancia_preferida_px` del jugador, en dirección a la entrada. */
function metaDe(p: Vec): Vec {
  const h = normalizar({ x: cfg.arena.entrada.x - p.x, y: cfg.arena.entrada.y - p.y });
  return { x: p.x + h.x * F.distancia_preferida_px, y: p.y + h.y * F.distancia_preferida_px };
}

function escena(jefe: Vec, jugador: Vec): EstadoCombate {
  const c = nuevo(undefined, 7, cfg);
  congelar(c);
  c.jefe.fase = 1;
  c.jefe.x = jefe.x;
  c.jefe.y = jefe.y;
  c.jugador.x = jugador.x;
  c.jugador.y = jugador.y;
  return c;
}

/** Avanza `s` segundos con el jugador clavado en su sitio; llama a `cada` tras cada paso. */
function correr(c: EstadoCombate, jugador: Vec, s: number, cada: (c: EstadoCombate) => void): void {
  const dt = 1000 / 60;
  for (let t = 0; t < s * 1000; t += dt) {
    c.jugador.x = jugador.x;
    c.jugador.y = jugador.y;
    pasoCombate(c, quieto, cfg, dt);
    c.jugador.x = jugador.x;
    c.jugador.y = jugador.y;
    cada(c);
  }
}

describe('fase 1: el jefe rodea los obstáculos', () => {
  it('lumbre de frente: llega a su meta sin entrar en la lumbre inflada', () => {
    const jugador = { x: 0, y: 20 };
    const c = escena({ x: 0, y: -60 }, jugador);
    let minimo = Infinity;
    correr(c, jugador, 10, (e) => (minimo = Math.min(minimo, distancia(e.jefe, L))));
    expect(distancia(c.jefe, metaDe(jugador))).toBeLessThan(2);
    expect(minimo).toBeGreaterThanOrEqual(L.radio_px + R - 0.01);
  });

  it('el caso del atasco: jefe pegado a la lumbre con el jugador al sur', () => {
    const jugador = { x: 0, y: 40 };
    const c = escena({ x: -24, y: -17 }, jugador);
    correr(c, jugador, 10, () => undefined);
    expect(distancia(c.jefe, metaDe(jugador))).toBeLessThan(2);
  });

  it('mesa: llega a su meta sin entrar en el rectángulo crecido', () => {
    const jugador = { x: -64, y: 20 };
    const c = escena({ x: -64, y: -75 }, jugador);
    let dentro = false;
    correr(c, jugador, 12, (e) => {
      const dx = Math.abs(e.jefe.x - M.x);
      const dy = Math.abs(e.jefe.y - M.y);
      if (dx < M.ancho_px / 2 + R - 0.01 && dy < M.alto_px / 2 + R - 0.01) dentro = true;
    });
    expect(dentro).toBe(false);
    expect(distancia(c.jefe, metaDe(jugador))).toBeLessThan(2);
  });

  it('camino libre: va en línea recta y a la velocidad de la fase', () => {
    const jugador = { x: 95, y: 10 };
    const ini = { x: 60, y: -60 };
    const c = escena(ini, jugador);
    const meta = metaDe(jugador);
    const largo = distancia(ini, meta);
    let desvio = 0;
    correr(c, jugador, 5, (e) => {
      const t = ((e.jefe.x - ini.x) * (meta.x - ini.x) + (e.jefe.y - ini.y) * (meta.y - ini.y)) / (largo * largo);
      const px = ini.x + (meta.x - ini.x) * t;
      const py = ini.y + (meta.y - ini.y) * t;
      desvio = Math.max(desvio, Math.hypot(e.jefe.x - px, e.jefe.y - py));
    });
    expect(desvio).toBeLessThan(0.01);
    expect(distancia(ini, c.jefe)).toBeCloseTo(Math.min(largo, F.velocidad * 5), 0);
  });
});

describe('sin sólidos el rodeo no hace nada', () => {
  it('destinoRodeando devuelve la meta recta si ni la lumbre ni la mesa son sólidas', async () => {
    const { destinoRodeando } = await import('../../../src/game/combate/rodeo');
    const libre = structuredClone(cfg);
    libre.arena.lumbre.solida = false;
    libre.arena.mesa.solida = false;
    const meta = { x: 0, y: 30 };
    expect(destinoRodeando(libre, 20, { x: 0, y: -60 }, meta)).toEqual(meta);
  });
});
