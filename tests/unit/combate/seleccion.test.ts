import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate } from '../../../src/game/combate/combate';
import { elegirAtaque, empujarHist } from '../../../src/game/combate/seleccion';
import type { EstadoCombate } from '../../../src/game/combate/tipos';

const cfg = cargarConfig(datos);
const sin = { vida: 0, dano: 0, recarga: 0, frascos: 0 };

function nuevo(fase: 1 | 2 | 3, semilla: number): EstadoCombate {
  const c = crearCombate(cfg, sin, semilla);
  c.jefe.fase = fase;
  c.jefe.estado = 'NEUTRAL';
  c.jefe.x = 40;
  c.jefe.y = 40;
  c.jugador.x = 40 + (fase === 3 ? 20 : 30); // al alcance de todos los ataques
  c.jugador.y = 40;
  return c;
}

/** Probabilidades exactas de la siguiente elección dado el historial (reglas del §7.2). */
function esperadas(fase: number, hist: string[]): Record<string, number> {
  const F = cfg.jefe.fases[fase - 1];
  const cand = F.ataques.filter((a) => !a.reactivo && !(hist.length === 2 && hist[0] === a.id && hist[1] === a.id));
  const ult = hist[hist.length - 1];
  const w = cand.map((a) => a.peso * (a.id === ult ? cfg.jefe.antispam.mult_peso_si_fue_el_ultimo : 1));
  const s = w.reduce((x, y) => x + y, 0);
  return Object.fromEntries(cand.map((a, i) => [a.id, w[i] / s]));
}

describe('elegirAtaque', () => {
  for (const fase of [1, 2, 3] as const) {
    it(`fase ${fase}: en 10 000 sorteos nunca hay 3 iguales seguidos y las frecuencias siguen los pesos`, () => {
      // Se compara por último ataque usado, para que un error en un grupo no se diluya en el total.
      const esp: Record<string, number> = {};
      const obs: Record<string, number> = {};
      const n: Record<string, number> = {};
      let total = 0;
      for (let semilla = 1; semilla <= 100; semilla++) {
        const c = nuevo(fase, semilla * 7919);
        const vistos: string[] = [];
        for (let i = 0; i < 100; i++) {
          const ult = c.jefe.hist[c.jefe.hist.length - 1] ?? '-';
          for (const [id, v] of Object.entries(esperadas(fase, c.jefe.hist))) esp[`${ult}|${id}`] = (esp[`${ult}|${id}`] ?? 0) + v;
          const id = elegirAtaque(c, cfg);
          empujarHist(c.jefe.hist, id);
          vistos.push(id);
          obs[`${ult}|${id}`] = (obs[`${ult}|${id}`] ?? 0) + 1;
          n[ult] = (n[ult] ?? 0) + 1;
          total++;
          if (i >= 2) expect(vistos[i] === vistos[i - 1] && vistos[i] === vistos[i - 2]).toBe(false);
        }
      }
      expect(total).toBe(10000);
      for (const k of Object.keys(esp)) {
        const ult = k.split('|')[0];
        if (n[ult] < 200) continue;
        expect(Math.abs((obs[k] ?? 0) / n[ult] - esp[k] / n[ult])).toBeLessThan(0.03);
      }
    });
  }

  it('el mismo ataque puede repetirse una vez (solo la 3.ª repetición está prohibida)', () => {
    const c = nuevo(1, 17);
    let repite = 0;
    for (let i = 0; i < 400; i++) {
      const ant = c.jefe.hist[c.jefe.hist.length - 1];
      const id = elegirAtaque(c, cfg);
      if (id === ant) repite++;
      empujarHist(c.jefe.hist, id);
    }
    expect(repite).toBeGreaterThan(20);
  });

  it('un ataque forzado que sería la 3.ª repetición se descarta', () => {
    const c = nuevo(1, 5);
    c.jefe.hist = ['abrazo', 'abrazo'];
    for (let i = 0; i < 200; i++) {
      c.jefe.forzado = 'abrazo';
      expect(elegirAtaque(c, cfg)).not.toBe('abrazo');
      expect(c.jefe.forzado).toBeNull();
    }
  });

  it('un ataque forzado válido se respeta y se consume', () => {
    const c = nuevo(1, 5);
    c.jefe.forzado = 'cobija';
    expect(elegirAtaque(c, cfg)).toBe('cobija');
    expect(c.jefe.forzado).toBeNull();
  });

  it('un ataque forzado con distancia máxima se descarta si el jugador está más lejos', () => {
    const c = nuevo(1, 5);
    c.jugador.x = 40 + 160;
    for (let i = 0; i < 200; i++) {
      c.jefe.hist = [];
      c.jefe.forzado = 'abrazo';
      expect(elegirAtaque(c, cfg)).not.toBe('abrazo');
      expect(c.jefe.forzado).toBeNull();
    }
  });

  it('un ataque forzado con distancia máxima se respeta si el jugador está dentro', () => {
    const c = nuevo(1, 5);
    c.jugador.x = 40 + 60;
    c.jefe.forzado = 'abrazo';
    expect(elegirAtaque(c, cfg)).toBe('abrazo');
    expect(c.jefe.forzado).toBeNull();
  });

  it('un ataque forzado sin distancia máxima se respeta aunque el jugador esté lejos', () => {
    const c = nuevo(1, 5);
    c.jugador.x = 40 + 160;
    c.jefe.forzado = 'cobija';
    expect(elegirAtaque(c, cfg)).toBe('cobija');
    expect(c.jefe.forzado).toBeNull();
  });

  it('fuera de la distancia máxima, el ataque sale del sorteo', () => {
    const c = nuevo(1, 9);
    c.jugador.x = 40 + 100; // más lejos que abrazo (72) y silla (64)
    for (let i = 0; i < 300; i++) {
      const id = elegirAtaque(c, cfg);
      expect(['cobija', 'raices']).toContain(id);
    }
  });

  it('con 2 cobijas activas la cobija sale del sorteo', () => {
    const c = nuevo(1, 11);
    c.zonas.push({ id: 1, dueno: 'cobija', x: 0, y: 0, forma: { tipo: 'circulo', r: 24 }, avisoMs: 0, activaMs: 6000, tMs: 0, dano: 0, tipo: 'frena', cast: 1 });
    c.zonas.push({ id: 2, dueno: 'cobija', x: 0, y: 0, forma: { tipo: 'circulo', r: 24 }, avisoMs: 0, activaMs: 6000, tMs: 0, dano: 0, tipo: 'frena', cast: 2 });
    for (let i = 0; i < 300; i++) expect(elegirAtaque(c, cfg)).not.toBe('cobija');
  });

  it('la fase 3 nunca sortea el ataque reactivo', () => {
    const c = nuevo(3, 3);
    for (let i = 0; i < 500; i++) expect(elegirAtaque(c, cfg)).not.toBe('contra_espejo');
  });

  it('el sorteo es determinista con la misma semilla', () => {
    const a = nuevo(1, 42);
    const b = nuevo(1, 42);
    const sa = Array.from({ length: 50 }, () => elegirAtaque(a, cfg));
    const sb = Array.from({ length: 50 }, () => elegirAtaque(b, cfg));
    expect(sa).toEqual(sb);
  });
});
