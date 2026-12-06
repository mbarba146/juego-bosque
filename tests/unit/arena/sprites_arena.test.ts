// Sprites del combate: matrices bien formadas, tamaños de las láminas de design/v3b/arte, reglas de color y tabla de poses del jefe.
import { describe, expect, it } from 'vitest';
import { PAL } from '../../../src/render/paleta';
import { PAL_ARENA, palZona } from '../../../src/render/arena/paleta_arena';
import { aSombra, FRAMES_JEFE, HITBOX_JEFE, POSES_DE_FASE, claveJefe, spritesArena } from '../../../src/render/arena/sprites_arena';
import { JABALI } from '../../../src/render/arena/matrices_arena';
import { ARTE } from '../../../src/render/arena/matrices_umbral_indice';
import cfgJson from '../../../data/combate.json';

const sprites = spritesArena();
const por = (k: string) => {
  const s = sprites.find(x => x.key === k);
  if (!s) throw new Error(`falta ${k}`);
  return s;
};
const tam = (k: string) => [por(k).frames[0][0].length, por(k).frames[0].length, por(k).frames.length];
const usa = (k: string, ch: string) => por(k).frames.some(f => f.some(r => r.includes(ch)));
const opacos = (k: string) => por(k).frames[0].join('').replace(/\./g, '');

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

describe('spritesArena: tamaños de las láminas', () => {
  it('jefe: F1 de reposo 20×48 y de aviso 28×48; F2 de 32×64 con la sombra de 56×20; F3 de 16×24', () => {
    for (const p of ['idle_a', 'idle_b']) expect(tam(`jefe_f1_${p}`)).toEqual([20, 48, 1]);
    for (const p of ['mano_tendida', 'manta', 'vaso', 'pase_usted']) expect(tam(`jefe_f1_${p}`)).toEqual([28, 48, 1]);
    for (const p of ['idle_a', 'idle_b', 'idle_c', 'invocar', 'senalar', 'alzar']) expect(tam(`jefe_f2_${p}`)).toEqual([32, 64, 1]);
    expect(tam('jefe_f2_sombra_cuernos')).toEqual([56, 20, 1]);
    for (const p of ['idle_a', 'idle_b', 'hacha_alzada', 'rendido', 'rendido_b']) expect(tam(`jefe_f3_${p}`)).toEqual([16, 24, 1]);
  });

  it('el pivote de cada pose es el de su lámina; las poses de aviso de F1 (14,47) y el idle (10,47) comparten los pies', () => {
    for (const fase of [1, 2, 3] as const) for (const p of POSES_DE_FASE[fase]) {
      if (p === 'rodada') continue;
      const a = ARTE[`f${fase}.${p}`], s = por(claveJefe(`f${fase}.${p}`));
      expect(s.origin, p).toEqual([a.px / a.filas[0].length, a.py / a.filas.length]);
    }
    for (const p of ['mano_tendida', 'manta', 'vaso', 'pase_usted']) expect([ARTE[`f1.${p}`].px, ARTE[`f1.${p}`].py], p).toEqual([14, 47]);
    expect([ARTE['f1.idle_a'].px, ARTE['f1.idle_a'].py]).toEqual([10, 47]);
  });

  it('la rodada del jefe se hornea en 4 cuartos de vuelta y conserva todos sus píxeles', () => {
    for (let i = 0; i < 4; i++) {
      expect(opacos(`jefe_f3_rodada_${i}`).length).toBe(ARTE['f3.rodada'].filas.join('').replace(/\./g, '').length);
      expect(tam(`jefe_f3_rodada_${i}`).slice(0, 2)).toEqual(i % 2 ? [24, 16] : [16, 24]);
    }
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

  it('arena y mundo extra: la arena vacía no trae mesa, tocones ni lumbre con volumen', () => {
    expect(tam('arena_pino_nieve')).toEqual([20, 28, 1]);
    expect(tam('env_cabana')).toEqual([48, 44, 1]);
    expect(tam('env_cerca_tramos')).toEqual([16, 16, 4]);
    expect(tam('env_cerca_porton')).toEqual([32, 24, 4]);
    // La carta sobre la nieve se quitó en V17: el jefe ya no la suelta (la carta 15 va directa al diario).
    for (const k of ['arena_carta_suelo', 'arena_mesa', 'arena_tocon', 'arena_lumbre', 'arena_arbol_pelado', 'arena_nieve']) {
      expect(sprites.some(x => x.key === k), k).toBe(false);
    }
  });

  it('animales: jabalí 22×14, oso alzado 28×36, y la versión de sombra de cada uno mide lo mismo', () => {
    expect(tam('animal_jabali')).toEqual([22, 14, 3]);
    expect(tam('animal_oso_alzado')).toEqual([28, 36, 1]);
    expect(tam('animal_conejo_sombra').slice(0, 2)).toEqual([12, 10]);
    expect(tam('animal_venado_sombra').slice(0, 2)).toEqual([24, 24]);
    expect(tam('animal_jabali_sombra')).toEqual(tam('animal_jabali'));
    expect(tam('animal_oso_alzado_sombra')).toEqual(tam('animal_oso_alzado'));
  });
});

describe('spritesArena: color', () => {
  it('el jefe no usa `y` salvo el pecho de F3 (el centro del hueco, en (7, 12)); la arena y los efectos tampoco', () => {
    for (const s of sprites.filter(x => /^(arena_|vfx_)/.test(x.key))) expect(usa(s.key, 'y'), s.key).toBe(false);
    for (const s of sprites.filter(x => /^jefe_f[12]/.test(x.key))) expect(usa(s.key, 'y'), s.key).toBe(false);
    for (const s of sprites.filter(x => /^jefe_f3/.test(x.key))) {
      s.frames[0].forEach((fila, y) => [...fila].forEach((ch, x) => { if (ch === 'y') expect([x, y], s.key).toEqual([7, 12]); }));
    }
  });

  it('el azul saturado ya no está en el jefe: solo en la cabaña y el montón de madera', () => {
    const con = sprites.filter(s => usa(s.key, 'A') || usa(s.key, 'Q')).map(s => s.key).sort();
    expect(con).toEqual(['env_cabana', 'vfx_monton_madera']);
  });

  it('el jefe es negro por dentro: `k` casi todo (80 % en F1 y F2, 70 % en F3), `p` solo en pliegues (tope 10 %), sin `o`', () => {
    const minimo: Record<number, number> = { 1: 0.8, 2: 0.8, 3: 0.7 };
    for (const fase of [1, 2, 3] as const) for (const p of POSES_DE_FASE[fase]) {
      if (p === 'rodada') continue;
      const t = opacos(claveJefe(`f${fase}.${p}`)), c = (ch: string) => [...t].filter(x => x === ch).length;
      expect(c('k') / t.length, `f${fase}.${p} k`).toBeGreaterThanOrEqual(minimo[fase]);
      expect(c('p') / t.length, `f${fase}.${p} p`).toBeLessThanOrEqual(0.1);
      expect(c('o'), `f${fase}.${p} o`).toBe(0);
    }
  });

  it('la fase 3 no lleva bufanda ni cara: solo negro, pliegues, el pecho, el hacha y el sobre', () => {
    const ok = new Set(['k', 'p', 't', 'y', 'w', 'x', 'd']);
    for (const k of ['jefe_f3_idle_a', 'jefe_f3_idle_b', 'jefe_f3_hacha_alzada', 'jefe_f3_rendido', 'jefe_f3_rodada_0']) {
      for (const ch of opacos(k)) expect(ok.has(ch), `${k}: '${ch}'`).toBe(true);
    }
  });

  it('F2 no trae nada claro salvo dos ojos `e`', () => {
    for (const p of ['idle_a', 'idle_b', 'idle_c', 'invocar', 'senalar', 'alzar']) {
      const t = opacos(`jefe_f2_${p}`);
      expect([...new Set(t)].sort(), p).toEqual(['e', 'k', 'p']);
      expect([...t].filter(x => x === 'e').length, p).toBe(2);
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

  it('aSombra deja el cuerpo en `k` y lo claro en `p`, sin cambiar la forma, y pone los ojos `e` por coordenadas', () => {
    const n = aSombra(JABALI, [[[16, 6]], [[16, 7]], [[16, 6]]]);
    expect(n.length).toBe(JABALI.length);
    JABALI.forEach((f, i) => f.forEach((r, y) => {
      expect(n[i][y].length).toBe(r.length);
      [...r].forEach((ch, x) => { if (ch === '.') expect(n[i][y][x]).toBe('.'); });
    }));
    expect(n[0][6][16]).toBe('e');
    expect(n[1][7][16]).toBe('e');
    const todo = n.flat().join('');
    for (const prohibida of ['c', 'm', 'z', 'r', 't']) expect(todo.includes(prohibida), prohibida).toBe(false);
  });
});

describe('FRAMES_JEFE', () => {
  // Los ids y los radios salen de data/combate.json, no de una copia.
  const fases = cfgJson.jefe.fases;
  const existe = (r: { textura: string; frame: number }) => {
    const s = sprites.find(x => x.key === r.textura);
    return !!s && r.frame >= 0 && r.frame < s.frames.length;
  };
  const ataquesDe = (id: number) => FRAMES_JEFE[id as 1 | 2 | 3].ataques as Record<string, { aviso: { textura: string; frame: number }; activo: { textura: string; frame: number } }>;

  it('cubre todos los ataques de data/combate.json, con aviso y activo en frames que existen', () => {
    for (const fase of fases) for (const a of fase.ataques) {
      const par = ataquesDe(fase.id)[a.id];
      expect(par, `fase ${fase.id} ${a.id}`).toBeDefined();
      expect(existe(par.aviso), `${a.id} aviso`).toBe(true);
      expect(existe(par.activo), `${a.id} activo`).toBe(true);
    }
  });

  it('no sobran ataques que el contrato no tenga', () => {
    for (const fase of fases) expect(Object.keys(ataquesDe(fase.id)).sort()).toEqual(fase.ataques.map(a => a.id).sort());
  });

  it('cada ataque usa la pose de combate-avisos.md y los de F1 se leen por silueta (4 poses distintas)', () => {
    const t = ataquesDe(1);
    expect(['abrazo', 'cobija', 'raices', 'silla'].map(i => t[i].aviso.textura)).toEqual(
      ['jefe_f1_mano_tendida', 'jefe_f1_manta', 'jefe_f1_vaso', 'jefe_f1_pase_usted']);
    expect(ataquesDe(2).pinos.aviso.textura).toBe(ataquesDe(2).venados.aviso.textura); // senalar
    expect(ataquesDe(2).conejos.aviso.textura).toBe(ataquesDe(2).jabali.aviso.textura); // invocar
    expect(ataquesDe(2).zarpazo_oso.aviso.textura).toBe('jefe_f2_alzar');
    for (const id of ['hachazo', 'conteo', 'contra_espejo']) expect(ataquesDe(3)[id].aviso.textura).toBe('jefe_f3_hacha_alzada');
  });

  it('los estados apuntan a poses que existen; todas las fases tienen neutral; sentado se dibuja como el idle de pie', () => {
    for (const fase of [1, 2, 3] as const) {
      for (const a of Object.values(FRAMES_JEFE[fase].estados)) for (const r of a.frames) expect(existe(r), r.textura).toBe(true);
      expect(FRAMES_JEFE[fase].estados.neutral?.frames.length).toBeGreaterThan(0);
    }
    expect(FRAMES_JEFE[1].estados.sentado?.frames).toEqual([{ textura: 'jefe_f1_idle_a', frame: 0 }]);
  });

  it('los ritmos son los de la guía: F1 900 ms; F2 180 ms con 3 cuadros; F3 120 ms con idle_a x3 e idle_b x1', () => {
    expect(FRAMES_JEFE[1].estados.neutral?.ms).toBe(900);
    expect(FRAMES_JEFE[2].estados.neutral?.ms).toBe(180);
    expect(FRAMES_JEFE[2].estados.neutral?.frames.length).toBe(3);
    expect(FRAMES_JEFE[3].estados.neutral?.frames.map(f => f.textura.replace('jefe_f3_', ''))).toEqual(['idle_a', 'idle_a', 'idle_a', 'idle_b']);
    expect(FRAMES_JEFE[3].estados.neutral?.ms).toBe(120);
  });

  it('las hitbox leen los radios de data/combate.json', () => {
    for (const fase of fases) expect(HITBOX_JEFE[fase.id as 1 | 2 | 3].radio, `fase ${fase.id}`).toBe(fase.hitbox_radio_px);
  });
});
