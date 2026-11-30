import { describe, expect, it } from 'vitest';
import { avanzar, cfg, paso } from './ayuda';
import { crearCombate } from '../../../src/game/combate/combate';
import type { EstadoCombate } from '../../../src/game/combate/tipos';
import { extJefe } from '../../../src/game/combate/tipos_jefe';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };

/** Jefe quieto lejos (sin ataques); jugador al sur de la lumbre listo para rodar al norte. */
function base(fase: 1 | 2 = 1): EstadoCombate {
  const c = crearCombate(cfg, sin, 3);
  c.jefe.fase = fase;
  c.jefe.vida = fase === 1 ? 300 : 150;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9;
  c.jefe.x = -64;
  c.jefe.y = -62;
  c.jugador.x = 0;
  c.jugador.y = 90;
  c.jugador.vida = c.jugador.vidaMax = 100000;
  return c;
}

function cobijaSobreElJugador(c: EstadoCombate): void {
  c.zonas.push({
    id: 900, dueno: 'cobija', x: 0, y: 70, forma: { tipo: 'circulo', r: 60 }, avisoMs: 0, activaMs: 6000, tMs: 0, dano: 0, tipo: 'frena', cast: 1,
  });
}

function rodarNorte(c: EstadoCombate): { dx: number; dy: number } {
  const x0 = c.jugador.x;
  const y0 = c.jugador.y;
  avanzar(c, 400, { rodar: true, dx: 0, dy: -1 });
  return { dx: c.jugador.x - x0, dy: c.jugador.y - y0 };
}

describe('modificadores de rodada en el camino real', () => {
  it('sin cobija ni viento la rodada mide 40 px rectos', () => {
    const c = base();
    const { dx, dy } = rodarNorte(c);
    expect(dy).toBeCloseTo(-40, 3);
    expect(dx).toBeCloseTo(0, 3);
  });

  it('dentro de la cobija la rodada mide 24 px (x0,6)', () => {
    const c = base();
    cobijaSobreElJugador(c);
    paso(c);
    const { dx, dy } = rodarNorte(c);
    expect(Math.hypot(dx, dy)).toBeCloseTo(40 * cfg.jefe.fases[0].ataques.find((a) => a.id === 'cobija')!.efecto!.rodada_mult, 2);
  });

  it('el efecto de la cobija se apaga al salir de ella', () => {
    const c = base();
    cobijaSobreElJugador(c);
    paso(c);
    c.zonas = [];
    avanzar(c, 200);
    const { dy } = rodarNorte(c);
    expect(dy).toBeCloseTo(-40, 3);
  });

  it('en una racha de viento la rodada se tuerce 15 grados', () => {
    const c = base(2);
    const e = extJefe(c.jefe);
    e.vientoFase = 'racha';
    e.vientoDir = { x: 0, y: 0 }; // aísla el desvío del empuje
    c.jefe.vientoMs = 1500;
    paso(c);
    const { dx, dy } = rodarNorte(c);
    const grados = (Math.atan2(Math.abs(dx), -dy) * 180) / Math.PI;
    expect(grados).toBeCloseTo(cfg.jefe.viento.desvio_rodada_grados, 1);
    expect(Math.hypot(dx, dy)).toBeCloseTo(40, 2);
  });

  it('sin racha no hay desvío', () => {
    const c = base(2);
    c.jefe.vientoMs = cfg.jefe.viento.cada_ms;
    const { dx } = rodarNorte(c);
    expect(dx).toBeCloseTo(0, 3);
  });
});
