import { describe, expect, it } from 'vitest';
import type { AtaqueOso, EstadoOso, Oso } from '../../../src/game/osos/tipos';
import { PAL_ARENA } from '../../../src/render/arena/paleta_arena';
import { TAMANO_POSE } from '../../../src/render/osos/matrices_oso';
import { ASPECTOS, ASPECTO_DE_ID, claveOso, frameDeOso, POSES, poseDeOso, spritesOso } from '../../../src/render/osos/sprites_oso';

const sprites = spritesOso();
const porClave = new Map(sprites.map(s => [s.key, s]));
const ESTADOS: EstadoOso[] = ['DEAMBULAR', 'ALERTA', 'ACECHO', 'AVISO', 'ACTIVO', 'RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA', 'VOLVER', 'MUERTO'];
const ATAQUES: Array<AtaqueOso | null> = [null, 'zarpazo', 'embestida', 'aplastar', 'salto'];
const oso = (estado: EstadoOso, ataque: AtaqueOso | null, pausaMs = 0): Pick<Oso, 'id' | 'estado' | 'ataque' | 'pausaMs' | 'tEstado' | 'golpeIdx'> =>
  ({ id: 'pardo_a', estado, ataque, pausaMs, tEstado: 0, golpeIdx: 0 });

describe('matrices de las poses', () => {
  it('cada pose mide lo de osos-v3 §11, con filas del mismo ancho y claves de la paleta', () => {
    for (const s of sprites) {
      const w = s.frames[0][0].length, h = s.frames[0].length;
      for (const f of s.frames) {
        expect(f.length, s.key).toBe(h);
        for (const fila of f) { expect(fila.length, s.key).toBe(w); for (const ch of fila) if (ch !== '.') expect(PAL_ARENA[ch], `${s.key} ${ch}`).toBeDefined(); }
      }
    }
    for (const a of ASPECTOS) for (const p of POSES) {
      const s = porClave.get(claveOso(a, p))!;
      expect([s.frames[0][0].length, s.frames[0].length, s.frames.length], s.key).toEqual([TAMANO_POSE[p].w, TAMANO_POSE[p].h, TAMANO_POSE[p].frames]);
    }
  });

  it('las poses se distinguen entre sí (ninguna matriz repetida)', () => {
    const vistas = new Map<string, string>();
    for (const p of POSES) porClave.get(claveOso('claro', p))!.frames.forEach((f, i) => {
      const k = f.join('/');
      expect(vistas.get(k), `${p}#${i} igual a ${vistas.get(k)}`).toBeUndefined();
      vistas.set(k, `${p}#${i}`);
    });
  });

  it('los tres aspectos difieren entre sí en la misma pose', () => {
    for (const p of POSES) {
      const [a, b, c] = ASPECTOS.map(x => porClave.get(claveOso(x, p))!.frames[0].join('/'));
      expect(new Set([a, b, c]).size, p).toBe(3);
    }
  });

  it('el cano lleva cicatriz `e` en el hocico y el pardo oscuro no', () => {
    const cuenta = (asp: 'cano' | 'oscuro'): number => porClave.get(claveOso(asp, 'acecho'))!.frames[0].join('').split('e').length - 1;
    expect(cuenta('cano')).toBeGreaterThanOrEqual(3);
    expect(cuenta('oscuro')).toBe(0);
  });
});

describe('frameDeOso: una pose para cada estado', () => {
  it('cada estado y ataque da una textura registrada y un frame dentro de su tira', () => {
    for (const e of ESTADOS) for (const a of ATAQUES) for (const reloj of [0, 130, 260, 999]) {
      const r = frameDeOso(oso(e, a), reloj);
      const s = porClave.get(r.textura);
      expect(s, `${e}/${a} -> ${r.textura}`).toBeDefined();
      expect(r.frame).toBeGreaterThanOrEqual(0);
      expect(r.frame).toBeLessThan(s!.frames.length);
    }
  });

  it('la tabla de §11: estado y ataque eligen la pose esperada', () => {
    const casos: Array<[EstadoOso, AtaqueOso | null, string, number?]> = [
      ['DEAMBULAR', null, 'caminar'], ['DEAMBULAR', null, 'olfatear', 500], ['VOLVER', null, 'caminar'], ['ALERTA', null, 'rugir'],
      ['FURIA', null, 'rugir'], ['ACECHO', null, 'acecho'], ['AVISO', 'zarpazo', 'aviso_zarpazo'], ['AVISO', 'embestida', 'aviso_embestida'],
      ['AVISO', 'aplastar', 'aviso_aplastar'], ['ACTIVO', 'zarpazo', 'zarpazo'], ['ACTIVO', 'embestida', 'carrera'], ['ACTIVO', 'aplastar', 'aplastar'],
      ['RECUPERACION', 'embestida', 'derrape'], ['RECUPERACION', 'zarpazo', 'resoplar'], ['RECUPERACION', 'aplastar', 'resoplar'],
      ['ATURDIDO', null, 'aturdido'], ['RETIRADA', null, 'cojear'], ['MUERTO', null, 'muerto'],
      ['AVISO', 'salto', 'aviso_salto'], ['ACTIVO', 'salto', 'salto'], ['RECUPERACION', 'salto', 'resoplar'],
    ];
    for (const [e, a, pose, pausa] of casos) expect(poseDeOso(oso(e, a, pausa ?? 0), 0).pose, `${e}/${a}`).toBe(pose);
  });

  it('las animaciones de dos frames alternan con el reloj y son deterministas', () => {
    const o = oso('ACECHO', null);
    expect(frameDeOso(o, 0).frame).not.toBe(frameDeOso(o, 250).frame);
    expect(frameDeOso(o, 1234)).toEqual(frameDeOso(o, 1234));
  });

  it('cada individuo usa su aspecto', () => {
    expect(ASPECTO_DE_ID).toEqual({ pardo_a: 'claro', pardo_b: 'oscuro', cano: 'cano' });
    expect(frameDeOso({ ...oso('ACECHO', null), id: 'cano' }, 0).textura).toBe('oso_cano_acecho');
  });
});
