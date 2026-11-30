import { describe, expect, it } from 'vitest';
import { avanzar, cfg } from './ayuda';
import { crearCombate } from '../../../src/game/combate/combate';
import type { EstadoCombate } from '../../../src/game/combate/tipos';
import { extJefe } from '../../../src/game/combate/tipos_jefe';

const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
const cob = cfg.jefe.fases[0].ataques.find((a) => a.id === 'cobija')!.efecto!;

function conCobija(): EstadoCombate {
  const c = crearCombate(cfg, sin, 2);
  c.jefe.estado = 'NEUTRAL';
  c.jefe.tEstado = -1e9;
  c.jefe.x = -64;
  c.jefe.y = -62;
  c.jugador.x = 0;
  c.jugador.y = 70;
  c.jugador.vida = c.jugador.vidaMax = 100000;
  c.zonas.push({ id: 900, dueno: 'cobija', x: 0, y: 70, forma: { tipo: 'circulo', r: 60 }, avisoMs: 0, activaMs: 6000, tMs: 0, dano: 0, tipo: 'frena', cast: 1 });
  return c;
}

describe('aviso del sueño de la cobija', () => {
  it('bosteza 500 ms antes de dormirse y luego emite adormecido', () => {
    const c = conCobija();
    const t: Record<string, number> = {};
    for (let i = 0; i < 200 && !t.adormecido; i++) {
      avanzar(c, 10);
      for (const e of c.eventos) if ((e.t as string) === 'bostezo' || (e.t as string) === 'adormecido') t[e.t] ??= c.tMs;
    }
    const antes = Number(cob.adormece_tras_ms) - 500;
    expect(t.bostezo).toBeGreaterThanOrEqual(antes - 10);
    expect(t.bostezo).toBeLessThanOrEqual(antes + 20);
    expect(t.adormecido).toBeGreaterThanOrEqual(Number(cob.adormece_tras_ms) - 10);
    expect(t.adormecido - t.bostezo).toBeGreaterThanOrEqual(480);
    expect(c.jugador.dormidoMs).toBeGreaterThan(0);
  });

  it('bosteza una sola vez por racha dentro de la cobija', () => {
    const c = conCobija();
    let n = 0;
    for (let i = 0; i < 180; i++) {
      avanzar(c, 10);
      n += c.eventos.filter((e) => (e.t as string) === 'bostezo').length;
    }
    expect(n).toBe(1);
  });

  it('si sale de la cobija antes del bostezo no hay aviso', () => {
    const c = conCobija();
    avanzar(c, 800);
    c.zonas = [];
    let n = 0;
    for (let i = 0; i < 100; i++) {
      avanzar(c, 10);
      n += c.eventos.filter((e) => (e.t as string) === 'bostezo' || (e.t as string) === 'adormecido').length;
    }
    expect(n).toBe(0);
  });
});

describe('racha del viento y ataques bloqueantes', () => {
  for (const id of ['venados', 'zarpazo_oso']) {
    it(`un aviso de ${id} cancela el viento en espera y reinicia su cuenta`, () => {
      const c = crearCombate(cfg, sin, 2);
      c.jefe.fase = 2;
      c.jefe.vida = 150;
      c.jefe.estado = 'NEUTRAL';
      c.jefe.x = -40;
      c.jefe.y = -40;
      c.jugador.x = 30;
      c.jugador.y = 30;
      c.jugador.vida = c.jugador.vidaMax = 100000;
      const e = extJefe(c.jefe);
      e.vientoFase = 'aviso';
      c.jefe.vientoMs = 300;
      c.jefe.forzado = id;
      c.jefe.tEstado = 1e6;
      const racha: number[] = [];
      for (let i = 0; i < 400 && !(c.jefe.estado === 'ACTIVO'); i++) {
        avanzar(c, 10);
        if (extJefe(c.jefe).vientoFase === 'racha') racha.push(c.tMs);
      }
      expect(c.jefe.ataque).toBe(id);
      expect(c.jefe.estado).toBe('ACTIVO');
      expect(racha).toEqual([]);
      expect(extJefe(c.jefe).vientoFase).toBe('espera');
      expect(c.jefe.vientoMs).toBeGreaterThan(cfg.jefe.viento.cada_ms - 100);
    });
  }
});
