// Sprites del combate como SpriteDef (arte-v2 §2 y §3). Sin Phaser: se prueban en Vitest.
// Las matrices viven en matrices_*.ts; aquí solo se ponen clave, paleta y pivote.
import { allSprites, type SpriteDef } from '../sprites';
import { remap } from '../pixel';
import { PAL_ARENA, MAPA_NIEVE } from './paleta_arena';
import { NIEVE, LUMBRE, MESA, TOCON_ASIENTO, ARBOL_PELADO, MONTICULO, PINO_NIEVE, JABALI, OSO_ALZADO } from './matrices_arena';
import {
  FOGONAZO, CASQUILLO, IMPACTO_F1, IMPACTO_F2, IMPACTO_F3, MAREO, ZZZ, RAICES, VAPOR,
  ESQUIVA_PERFECTA, MONTON_MADERA, COPO,
} from './matrices_efectos';
import { JEFE_F1, GRIETA_POSTURA } from './matrices_jefe_f1';
import { JEFE_F2 } from './matrices_jefe_f2';
import { JEFE_F3, JEFE_F3_HACHA, JEFE_F3_RENDIDO } from './matrices_jefe_f3';
import { CABANA, CERCA_TRAMOS, CERCA_PORTON } from './matrices_mundo_extra';
import {
  VISTAS, ESCOPETA_ESPALDA, ESCOPETA_OBJETO, DISPARO, RODADA, FRASCO, BEBER, CAIDO,
} from './matrices_prota';

type Frames = string[][];

/** Pivote en píxeles (x, y) a origen 0–1 de la textura. */
function origen(f: Frames, px: number, py: number): [number, number] {
  return [px / f[0][0].length, py / f[0].length];
}

/** Recoloreo de la fase 3 sobre el protagonista (arte-v2 §2.13): sin bufanda ni cara, todo en corteza. */
export const RECOLOR_F3: Record<string, string> = {
  c: 'D', r: 'C', s: 'C', b: 'C', e: 'D', d: 'D', m: 'D', y: 'D', p: 'D',
};

/** Giros de 90° y espejos de una matriz (para hornear el fogonazo sin rotar en vivo). */
export function transponer(rows: string[]): string[] {
  const w = rows[0].length;
  return Array.from({ length: w }, (_, x) => rows.map(r => r[x]).join(''));
}
export const espejoH = (rows: string[]): string[] => rows.map(r => [...r].reverse().join(''));
export const espejoV = (rows: string[]): string[] => [...rows].reverse();

/** Nieve de animal: aplica MAPA_NIEVE (contorno lavanda `z`) a una o varias matrices. */
export function aNieve(filas: string[]): string[];
export function aNieve(filas: string[][]): string[][];
export function aNieve(filas: string[] | string[][]): string[] | string[][] {
  if (typeof filas[0] === 'string') return remap(filas as string[], MAPA_NIEVE);
  return (filas as string[][]).map(f => remap(f, MAPA_NIEVE));
}

/** Los sprites del mundo que el combate reusa en versión de nieve (conejo y venado). */
function delMundo(key: string): SpriteDef {
  const s = allSprites().find(x => x.key === key);
  if (!s) throw new Error(`falta el sprite ${key}`);
  return s;
}

/** Fogonazo horneado hacia 4 lados (derecha es la matriz; el integrador usa el más cercano en las diagonales). */
function fogonazos(): SpriteDef[] {
  const d = FOGONAZO;
  const lados: Array<[string, Frames, [number, number]]> = [
    ['e', d, [0, 0.5]],
    ['o', d.map(espejoH), [1, 0.5]],
    ['s', d.map(f => transponer(f)), [0.5, 0]],
    ['n', d.map(f => espejoV(transponer(f))), [0.5, 1]],
  ];
  return lados.map(([l, frames, o]) => ({ key: `vfx_fogonazo_${l}`, frames, pal: PAL_ARENA, origin: o }));
}

/** Todos los sprites del combate. Las claves siguen la tabla de arte-v2 §2. */
export function spritesArena(): SpriteDef[] {
  const out: SpriteDef[] = [];
  const add = (key: string, frames: Frames, origin: [number, number]) =>
    out.push({ key, frames, pal: PAL_ARENA, origin });
  const unico = (key: string, f: string[], origin: [number, number]) => add(key, [f], origin);

  // Protagonista
  add('char_prota_vistas', VISTAS, origen(VISTAS, 8, 19));
  add('char_prota_escopeta_espalda', ESCOPETA_ESPALDA, origen(ESCOPETA_ESPALDA, 8, 19));
  add('char_prota_disparo', DISPARO, origen(DISPARO, 12, 23));
  add('char_prota_rodada', RODADA, origen(RODADA, 8, 19));
  unico('item_frasco', FRASCO, [0.5, 0.5]);
  unico('char_prota_beber', BEBER, [0.5, 19 / 20]);
  unico('char_prota_caido', CAIDO, [0.5, 10 / 12]);
  unico('item_escopeta', ESCOPETA_OBJETO, [0.5, 0.5]);

  // Mundo: cabaña y cercas
  unico('env_cabana', CABANA, [0.5, 43 / 44]);
  add('env_cerca_tramos', CERCA_TRAMOS, [0, 15 / 16]);
  add('env_cerca_porton', CERCA_PORTON, [0.5, 23 / 24]);

  // Arena
  add('arena_nieve', NIEVE, [0, 0]);
  add('arena_lumbre', LUMBRE, [0.5, 0.5]);
  unico('arena_mesa', MESA, [0.5, 1]);
  unico('arena_tocon', TOCON_ASIENTO, [0.5, 1]);
  unico('arena_arbol_pelado', ARBOL_PELADO, [0.5, 1]);
  unico('arena_pino_nieve', PINO_NIEVE, [0.5, 1]);
  add('arena_monticulo', MONTICULO, [0.5, 1]);

  // Jefe
  add('jefe_f1', JEFE_F1, origen(JEFE_F1, 40, 63));
  add('jefe_f1_grieta', GRIETA_POSTURA, [0, 0]);
  add('jefe_f2', JEFE_F2, origen(JEFE_F2, 24, 55));
  add('jefe_f3', JEFE_F3, origen(JEFE_F3, 8, 19));
  add('jefe_f3_hacha', JEFE_F3_HACHA, [11 / 24, 21 / 22]);
  unico('jefe_f3_rendido', JEFE_F3_RENDIDO, [0.5, 1]);
  add('jefe_f3_rodada', RODADA.map(f => remap(f, RECOLOR_F3)), origen(RODADA, 8, 19));

  // Efectos
  out.push(...fogonazos());
  unico('vfx_casquillo', CASQUILLO, [0.5, 0.5]);
  add('vfx_impacto_f1', IMPACTO_F1, [0.5, 0.5]);
  add('vfx_impacto_f2', IMPACTO_F2, [0.5, 0.5]);
  add('vfx_impacto_f3', IMPACTO_F3, [0.5, 0.5]);
  add('vfx_mareo', MAREO, [0.5, 1]);
  unico('vfx_zzz', ZZZ, [0.5, 1]);
  add('vfx_raices', RAICES, [0.5, 0.5]);
  add('vfx_vapor_cobija', VAPOR, [0.5, 1]);
  unico('vfx_esquiva_perfecta', ESQUIVA_PERFECTA, [0.5, 0.5]);
  unico('vfx_monton_madera', MONTON_MADERA, [0.5, 1]);
  unico('vfx_copo', COPO, [0.5, 0.5]);

  // Animales de nieve (jabalí y oso alzado nacen aquí; conejo y venado vienen del mundo)
  add('animal_jabali', JABALI, [11 / 22, 13 / 14]);
  unico('animal_oso_alzado', OSO_ALZADO, [0.5, 35 / 36]);
  add('animal_jabali_nieve', aNieve(JABALI), [11 / 22, 13 / 14]);
  unico('animal_oso_alzado_nieve', aNieve(OSO_ALZADO), [0.5, 35 / 36]);
  for (const k of ['conejo', 'venado']) {
    const s = delMundo(`${k}_z2`); // las claves del mundo van por zona
    out.push({ key: `animal_${k}_nieve`, frames: aNieve(s.frames), pal: PAL_ARENA, origin: s.origin });
  }
  return out;
}

// ---- Qué frame del jefe corresponde a cada estado y ataque -----------------------------------
// Los ids de ataque son los de data/combate.json (jefe.fases[].ataques[].id).

export interface FrameRef { textura: string; frame: number }
export type EstadoJefe = 'neutral' | 'sentado' | 'caminar' | 'recuperacion' | 'aturdido' | 'transicion' | 'rendido';
export type IdAtaqueJefe =
  | 'abrazo' | 'cobija' | 'raices' | 'silla'
  | 'pinos' | 'conejos' | 'venados' | 'jabali' | 'zarpazo_oso'
  | 'hachazo' | 'conteo' | 'espejo_rodada' | 'contra_espejo';

export interface FramesFase {
  /** Cada estado puede tener varios frames (animación en bucle). */
  estados: Partial<Record<EstadoJefe, FrameRef[]>>;
  ataques: Partial<Record<IdAtaqueJefe, { aviso: FrameRef; activo: FrameRef }>>;
}

const f = (textura: string, frame: number): FrameRef => ({ textura, frame });
const f1 = (n: number) => f('jefe_f1', n);
const f2 = (n: number) => f('jefe_f2', n);
const f3 = (n: number) => f('jefe_f3', n);
const hacha = (n: number) => f('jefe_f3_hacha', n);
const rodada = (n: number) => f('jefe_f3_rodada', n);

/**
 * Fase 1 (14 frames): 0 reposo A, 1 reposo B, 2 sentado, 3-4 paso, 5 abrazo aviso, 6 abrazo golpe,
 * 7 cobija aviso, 8 raíces aviso, 9 silla aviso, 10 silla golpe, 11 apenado, 12 aturdido, 13 transición.
 * Fase 2 (11 frames): 0-1 reposo, 2-3 paso, 4 pinos, 5 conejos, 6 venados, 7 jabalí, 8 oso, 9 lanzar, 10 aturdido.
 * Los ataques sin frame propio de golpe (cobija, raíces, jabalí, oso) sostienen el frame del aviso.
 */
export const FRAMES_JEFE: Record<1 | 2 | 3, FramesFase> = {
  1: {
    estados: {
      neutral: [f1(0), f1(1)], sentado: [f1(2)], caminar: [f1(3), f1(4)],
      recuperacion: [f1(11)], aturdido: [f1(12)], transicion: [f1(13)],
    },
    ataques: {
      abrazo: { aviso: f1(5), activo: f1(6) },
      cobija: { aviso: f1(7), activo: f1(7) },
      raices: { aviso: f1(8), activo: f1(8) },
      silla: { aviso: f1(9), activo: f1(10) },
    },
  },
  2: {
    estados: {
      neutral: [f2(0), f2(1)], caminar: [f2(2), f2(3)],
      recuperacion: [f2(0)], aturdido: [f2(10)],
    },
    ataques: {
      pinos: { aviso: f2(4), activo: f2(9) },
      conejos: { aviso: f2(5), activo: f2(9) },
      venados: { aviso: f2(6), activo: f2(9) },
      jabali: { aviso: f2(7), activo: f2(7) },
      zarpazo_oso: { aviso: f2(8), activo: f2(8) },
    },
  },
  3: {
    estados: {
      neutral: [f3(0)], caminar: [f3(1), f3(2)], recuperacion: [f3(0)],
      aturdido: [f3(0)], rendido: [f('jefe_f3_rendido', 0)],
    },
    ataques: {
      hachazo: { aviso: hacha(0), activo: hacha(1) },
      conteo: { aviso: hacha(0), activo: hacha(1) },
      espejo_rodada: { aviso: rodada(0), activo: rodada(1) },
      contra_espejo: { aviso: hacha(0), activo: hacha(1) },
    },
  },
};

/** Hitbox del jefe: círculo (radio y centro relativo al pivote), arte-v2 §2.13. */
export interface HitboxJefe { radio: number; cx: number; cy: number }
export const HITBOX_JEFE: Record<1 | 2 | 3, HitboxJefe> = {
  1: { radio: 20, cx: 0, cy: -25 },
  2: { radio: 12, cx: 0, cy: -23 },
  3: { radio: 7, cx: 0, cy: -8 },
};

/** Boca de la escopeta relativa al pivote (12, 23) de las poses de disparo (arte-v2 §2.8). */
export const BOCA_ESCOPETA = {
  abajo: { x: -2, y: -6 },
  derecha: { x: 11, y: -7 },
  arriba: { x: 3, y: -20 },
} as const;

/** Nombre de cada frame de jefe_f1 y jefe_f2, en el orden de la textura (para depurar y para las pruebas). */
export const NOMBRES_FRAMES_JEFE = {
  1: ['reposo_a', 'reposo_b', 'sentado', 'paso_a', 'paso_b', 'abrazo_aviso', 'abrazo_golpe', 'cobija_aviso', 'raices_aviso', 'silla_aviso', 'silla_golpe', 'apenado', 'aturdido', 'transicion'],
  2: ['reposo_a', 'reposo_b', 'paso_a', 'paso_b', 'pinos_aviso', 'conejos_aviso', 'venados_aviso', 'jabali_aviso', 'oso_aviso', 'lanzar', 'aturdido'],
} as const;
