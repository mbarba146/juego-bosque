// Sprites del combate: matrices bien formadas, tamaños de arte-v2 §2, reglas de color y tabla de frames del jefe.
import { describe, expect, it } from 'vitest';
import { PAL } from '../../../src/render/paleta';
import { PAL_ARENA, palZona } from '../../../src/render/arena/paleta_arena';
import { aNieve, FRAMES_JEFE, HITBOX_JEFE, spritesArena } from '../../../src/render/arena/sprites_arena';
import { JABALI } from '../../../src/render/arena/matrices_arena';

const sprites = spritesArena();
const por = (k: string) => {
  const s = sprites.find(x => x.key === k);
  if (!s) throw new Error(`falta ${k}`);
  return s;
};
const tam = (k: string) => [por(k).frames[0][0].length, por(k).frames[0].length, por(k).frames.length];
const usa = (k: string, ch: string) => por(k).frames.some(f => f.some(r => r.includes(ch)));

describe('spritesArena: forma', () => {
  it('todas las filas de un frame miden lo mismo', () => {
    for (const s of sprites) for (const [i, f] of s.frames.entries()) {
      expect(f.every(r => r.length === f[0].length), `${s.key} frame ${i}`).toBe(true);
    }
  });

  it('todos los frames de un sprite miden lo mismo', () => {
    for (const s of sprites) {
      const w = s.frames[0][0].length, h = s.frames[0].length;
      expect(s.frames.every(f => f.length === h && f[0].length === w), s.key).toBe(true);
    }
  });

  it('cada carácter existe en la paleta del sprite', () => {
    for (const s of sprites) for (const f of s.frames) for (const r of f) for (const ch of r) {
      expect(ch === '.' || ch in s.pal, `${s.key}: '${ch}'`).toBe(true);
    }
  });

  it('las claves de textura no se repiten', () => {
    const keys = sprites.map(s => s.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('los pivotes quedan dentro de la textura', () => {
    for (const s of sprites) {
      expect(s.origin.every(o => o >= 0 && o <= 1), s.key).toBe(true);
    }
  });
});

describe('spritesArena: tamaños de arte-v2 §2', () => {
  it('jefe: fase 1 de 80×64 con 14 frames, fase 2 de 48×56 con 11', () => {
    expect(tam('jefe_f1')).toEqual([80, 64, 14]);
    expect(tam('jefe_f2')).toEqual([48, 56, 11]);
  });

  it('jefe fase 3: 16×20 con 3 frames, hacha de 24×22 con 2, rendido de 16×16', () => {
    expect(tam('jefe_f3')).toEqual([16, 20, 3]);
    expect(tam('jefe_f3_hacha')).toEqual([24, 22, 2]);
    expect(tam('jefe_f3_rendido')).toEqual([16, 16, 1]);
  });

  it('protagonista: vistas, escopeta a la espalda, disparo, rodada, beber, caído y frasco', () => {
    expect(tam('char_prota_vistas')).toEqual([16, 20, 5]);
    expect(tam('char_prota_escopeta_espalda')).toEqual([16, 20, 3]);
    expect(tam('char_prota_disparo')).toEqual([24, 24, 6]);
    expect(tam('char_prota_rodada')).toEqual([16, 20, 3]);
    expect(tam('char_prota_beber')).toEqual([16, 20, 1]);
    expect(tam('char_prota_caido')).toEqual([20, 12, 1]);
    expect(tam('item_frasco')).toEqual([8, 10, 1]);
    expect(tam('item_escopeta')).toEqual([16, 5, 1]);
  });

  it('arena y mundo extra', () => {
    expect(tam('arena_nieve')).toEqual([16, 16, 4]);
    expect(tam('arena_lumbre')).toEqual([20, 20, 3]);
    expect(tam('arena_mesa')).toEqual([44, 28, 1]);
    expect(tam('arena_tocon')).toEqual([12, 10, 1]);
    expect(tam('arena_arbol_pelado')).toEqual([24, 40, 1]);
    expect(tam('arena_pino_nieve')).toEqual([20, 28, 1]);
    expect(tam('env_cabana')).toEqual([48, 44, 1]);
    expect(tam('env_cerca_tramos')).toEqual([16, 16, 4]);
    expect(tam('env_cerca_porton')).toEqual([32, 24, 4]);
  });

  it('animales: jabalí 22×14, oso alzado 28×36, y la versión de nieve de cada uno mide lo mismo', () => {
    expect(tam('animal_jabali')).toEqual([22, 14, 3]);
    expect(tam('animal_oso_alzado')).toEqual([28, 36, 1]);
    expect(tam('animal_conejo_nieve').slice(0, 2)).toEqual([12, 10]);
    expect(tam('animal_venado_nieve').slice(0, 2)).toEqual([24, 24]);
    expect(tam('animal_jabali_nieve')).toEqual(tam('animal_jabali'));
    expect(tam('animal_oso_alzado_nieve')).toEqual(tam('animal_oso_alzado'));
  });
});

describe('spritesArena: color', () => {
  it('el jefe y la arena no usan la clave del amarillo', () => {
    for (const s of sprites.filter(x => /^(jefe_|arena_|vfx_)/.test(x.key))) {
      expect(usa(s.key, 'y'), s.key).toBe(false);
    }
  });

  it('el azul saturado solo aparece en las puertas (jefe fase 1 y 2, su montón de madera y la cabaña)', () => {
    const permitidos = new Set(['jefe_f1', 'jefe_f1_grieta', 'jefe_f2', 'vfx_monton_madera', 'env_cabana']);
    const con = sprites.filter(s => usa(s.key, 'A') || usa(s.key, 'Q')).map(s => s.key);
    for (const k of con) expect(permitidos.has(k), k).toBe(true);
    expect(con).toContain('jefe_f1');
    expect(con).toContain('env_cabana');
  });

  it('la fase 3 no lleva bufanda ni cara: solo corteza, papel, tinta y el hacha', () => {
    const ok = new Set(['.', 'C', 'D', 'k', 'w', 'x', 'a', 't', 'i', 'm']); // hacha: filo a/i, mango t/m
    for (const k of ['jefe_f3', 'jefe_f3_hacha', 'jefe_f3_rodada']) {
      for (const f of por(k).frames) for (const r of f) for (const ch of r) expect(ok.has(ch), `${k}: '${ch}'`).toBe(true);
    }
  });

  it('PAL_ARENA conserva las 24 de siempre y añade 10; las zonas no tocan al protagonista ni la carne', () => {
    expect(Object.keys(PAL_ARENA).length).toBe(34);
    for (const k of Object.keys(PAL)) expect(PAL_ARENA[k]).toBe(PAL[k]);
    for (const z of [2, 3, 4, 5, 6] as const) {
      for (const k of ['k', 's', 'e', 'd', 'y', 'w', 'x', 'p', 'b']) expect(palZona(z)[k], `z${z}:${k}`).toBe(PAL[k]);
    }
    expect(palZona(6).v).toBe(PAL_ARENA.j);
  });

  it('aNieve pasa el contorno a lavanda y quita el marrón, sin cambiar la forma', () => {
    const n = aNieve(JABALI);
    expect(n.length).toBe(JABALI.length);
    JABALI.forEach((f, i) => f.forEach((r, y) => {
      expect(n[i][y].length).toBe(r.length);
      [...r].forEach((ch, x) => { if (ch === '.') expect(n[i][y][x]).toBe('.'); });
    }));
    const todo = n.flat().join('');
    expect(todo.includes('k')).toBe(false);
    expect(todo.includes('c')).toBe(false);
    expect(todo.includes('z')).toBe(true);
  });
});

describe('FRAMES_JEFE', () => {
  // Ids y radios copiados de data/combate.json de la rama del contrato (no existe aún en esta rama).
  const fases = [
    { id: 1, hitbox_radio_px: 20, ataques: [{ id: 'abrazo' }, { id: 'cobija' }, { id: 'raices' }, { id: 'silla' }] },
    { id: 2, hitbox_radio_px: 12, ataques: [{ id: 'pinos' }, { id: 'conejos' }, { id: 'venados' }, { id: 'jabali' }, { id: 'zarpazo_oso' }] },
    { id: 3, hitbox_radio_px: 7, ataques: [{ id: 'hachazo' }, { id: 'conteo' }, { id: 'espejo_rodada' }, { id: 'contra_espejo' }] },
  ];
  const existe = (r: { textura: string; frame: number }) => {
    const s = sprites.find(x => x.key === r.textura);
    return !!s && r.frame >= 0 && r.frame < s.frames.length;
  };
  const ataquesDe = (id: number) => FRAMES_JEFE[id as 1 | 2 | 3].ataques as Record<string, { aviso: { textura: string; frame: number }; activo: { textura: string; frame: number } }>;

  it('cubre todos los ataques de data/combate.json, con aviso y activo en frames que existen', () => {
    for (const fase of fases) {
      for (const a of fase.ataques) {
        const par = ataquesDe(fase.id)[a.id];
        expect(par, `fase ${fase.id} ${a.id}`).toBeDefined();
        expect(existe(par.aviso), `${a.id} aviso`).toBe(true);
        expect(existe(par.activo), `${a.id} activo`).toBe(true);
      }
    }
  });

  it('no sobran ataques que el contrato no tenga', () => {
    for (const fase of fases) {
      expect(Object.keys(ataquesDe(fase.id)).sort()).toEqual(fase.ataques.map(a => a.id).sort());
    }
  });

  it('los estados apuntan a frames que existen y todas las fases tienen neutral', () => {
    for (const fase of [1, 2, 3] as const) {
      for (const refs of Object.values(FRAMES_JEFE[fase].estados)) for (const r of refs) expect(existe(r)).toBe(true);
      expect(FRAMES_JEFE[fase].estados.neutral?.length).toBeGreaterThan(0);
    }
    expect(FRAMES_JEFE[1].estados.aturdido).toEqual([{ textura: 'jefe_f1', frame: 12 }]);
    expect(FRAMES_JEFE[1].estados.sentado).toEqual([{ textura: 'jefe_f1', frame: 2 }]);
  });

  it('el aviso de cada ataque de la fase 1 es un frame distinto (se leen por silueta)', () => {
    const t = FRAMES_JEFE[1].ataques;
    const frames = [t.abrazo, t.cobija, t.raices, t.silla].map(a => a!.aviso.frame);
    expect(new Set(frames).size).toBe(4);
  });

  it('las hitbox coinciden con data/combate.json', () => {
    for (const fase of fases) expect(HITBOX_JEFE[fase.id as 1 | 2 | 3].radio).toBe(fase.hitbox_radio_px);
    expect(HITBOX_JEFE[1]).toEqual({ radio: 20, cx: 0, cy: -25 });
    expect(HITBOX_JEFE[2]).toEqual({ radio: 12, cx: 0, cy: -23 });
    expect(HITBOX_JEFE[3]).toEqual({ radio: 7, cx: 0, cy: -8 });
  });
});
