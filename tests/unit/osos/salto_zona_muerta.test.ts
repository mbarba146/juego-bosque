// El salto cierra la zona muerta del `pardo_a` (B8: entre el zarpazo y la embestida no tenía ataque) y se apaga con
// `peso_salto` 0 sin tocar código. También: la validación de sus números en data/osos.json.
import { describe, expect, it } from 'vitest';
import ososJson from '../../../data/osos.json';
import { cargarConfigOsos } from '../../../src/game/osos/config';
import type { Input, State } from '../../../src/game/tipos';
import { acechar, avanzar, colocar, data, inmortal, monteListo, soloOso, type Registro } from './ayuda_osos';

const S = data.osos.ataques.salto;
const Z = data.osos.ataques.zarpazo;
const E = data.osos.ataques.embestida;

/** Se mantiene en el centro de la zona muerta del pardo_a (entre zarpazo y embestida) sin rodar ni disparar. */
function mantenerse(s: State): Input {
  const j = s.monte.jugador;
  const o = s.monte.osos.find(x => x.id === 'pardo_a')!;
  const d = Math.hypot(o.x - j.x, o.y - j.y) || 1;
  const medio = (Z.usar_hasta_px + E.usar_desde_px) / 2;
  const u = { x: (j.x - o.x) / d, y: (j.y - o.y) / d };
  if (d < medio - 3) return { dx: u.x, dy: u.y };
  if (d > medio + 3) return { dx: -u.x, dy: -u.y };
  return { dx: 0, dy: 0 };
}

/** Ms hasta el primer golpe del pardo_a a quien se queda en su zona muerta (Infinity si no llega en `maxMs`). */
function primerGolpe(maxMs: number): { ms: number; ataque: string | null } {
  const s = monteListo(180, 800, 3);
  const o = soloOso(s, 'pardo_a');
  colocar(s, o, 180 - (Z.usar_hasta_px + E.usar_desde_px) / 2, 800, 180, 800);
  inmortal(s);
  acechar(o, 'embestida', 300);
  const log: Registro[] = [];
  const pasos = Math.ceil(maxMs / (1000 / 60));
  for (let i = 0; i < pasos; i++) {
    avanzar(s, 1, mantenerse(s), log);
    const g = log.find(r => r.e.t === 'golpe_jugador');
    if (g) return { ms: (g.paso * 1000) / 60, ataque: (g.e as { ataque: string }).ataque };
  }
  return { ms: Infinity, ataque: null };
}

describe('zona muerta del pardo_a', () => {
  it('la zona muerta existe: entre el alcance del zarpazo y el de la embestida hay hueco y el salto lo cubre', () => {
    expect(E.usar_desde_px).toBeGreaterThan(Z.usar_hasta_px);
    expect(S.usar_desde_px).toBeLessThanOrEqual(Z.usar_hasta_px);
    expect(S.usar_hasta_px).toBeGreaterThanOrEqual(E.usar_desde_px);
  });
  it('quien se queda entre 40 y 55 px sin rodar recibe un golpe antes de 15 s, y es el salto', () => {
    const r = primerGolpe(15000);
    expect(r.ms).toBeLessThan(15000);
    expect(r.ataque).toBe('salto');
  });
  it('con peso_salto 0 el salto no existe: el mismo jugador no recibe nada en 15 s (lo que vio B8)', () => {
    const ind = data.osos.individuos.find(i => i.id === 'pardo_a')!;
    const antes = ind.peso_salto;
    ind.peso_salto = 0;
    try {
      expect(primerGolpe(15000).ms).toBe(Infinity);
    } finally {
      ind.peso_salto = antes;
    }
  });
});

describe('interruptor del salto', () => {
  it('con peso_salto 0 en los tres, ningún oso salta en una pelea de tres de 6 000 pasos (semillas 1 a 5)', () => {
    const antes = data.osos.individuos.map(i => i.peso_salto);
    data.osos.individuos.forEach(i => { i.peso_salto = 0; });
    try {
      for (let sd = 1; sd <= 5; sd++) {
        const s = monteListo(160, 790, sd);
        inmortal(s);
        for (const o of s.monte.osos) acechar(o, 'zarpazo', 300);
        const log = avanzar(s, 6000, (i: number) => ({ dx: Math.sin(i / 53) * 0.4, dy: 0 }));
        expect(log.filter(r => r.e.t === 'oso_aviso').length, `semilla ${sd}`).toBeGreaterThan(10);
        expect(log.some(r => r.e.t === 'oso_aviso' && (r.e as { ataque: string }).ataque === 'salto'), `semilla ${sd}`).toBe(false);
      }
    } finally {
      data.osos.individuos.forEach((i, k) => { i.peso_salto = antes[k]; });
    }
  });
  it('con los datos de hoy los tres osos saltan en esa misma pelea', () => {
    const s = monteListo(160, 790, 1);
    inmortal(s);
    for (const o of s.monte.osos) acechar(o, 'zarpazo', 300);
    const log = avanzar(s, 6000, (i: number) => ({ dx: Math.sin(i / 53) * 0.4, dy: 0 }));
    const saltan = new Set(log.filter(r => r.e.t === 'oso_aviso' && (r.e as { ataque: string }).ataque === 'salto').map(r => (r.e as { oso: string }).oso));
    expect([...saltan].sort()).toEqual(['cano', 'pardo_a', 'pardo_b']);
  });
});

describe('validación de ataques.salto en data/osos.json', () => {
  const clon = (): Record<string, any> => JSON.parse(JSON.stringify(ososJson));
  it('acepta peso_salto 0 (apagado) y rechaza un peso negativo', () => {
    const j = clon();
    j.individuos[0].peso_salto = 0;
    expect(() => cargarConfigOsos(j)).not.toThrow();
    j.individuos[0].peso_salto = -1;
    expect(() => cargarConfigOsos(j)).toThrowError(/peso_salto/);
  });
  it('rechaza que falte un número del salto o que el rango de disparo esté al revés', () => {
    for (const k of ['aviso_ms', 'vuelo_ms', 'recuperacion_ms', 'empuje_px']) {
      const j = clon();
      delete j.ataques.salto[k];
      expect(() => cargarConfigOsos(j), k).toThrowError(new RegExp(k));
    }
    const j = clon();
    delete j.ataques.salto.radio_px.cano;
    expect(() => cargarConfigOsos(j)).toThrowError(/salto\.radio_px\.cano/);
    const r = clon();
    r.ataques.salto.usar_desde_px = r.ataques.salto.usar_hasta_px;
    expect(() => cargarConfigOsos(r)).toThrowError(/usar_desde_px/);
  });
  it('cada aviso se ve al menos 600 ms y la recuperación tras caer dura al menos 900 ms (encargo R8e)', () => {
    expect(S.aviso_ms).toBeGreaterThanOrEqual(600);
    expect(S.recuperacion_ms).toBeGreaterThanOrEqual(900);
  });
});
