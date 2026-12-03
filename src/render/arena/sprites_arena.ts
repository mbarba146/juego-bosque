// Sprites del combate como SpriteDef (arte-v2 §2 y §3). Sin Phaser: se prueban en Vitest.
// Las matrices viven en matrices_*.ts; aquí solo se ponen clave, paleta y pivote.
import { allSprites, type SpriteDef } from '../sprites';
import { remap } from '../pixel';
import { PAL_ARENA } from './paleta_arena';
import { MONTICULO, PINO_NIEVE, JABALI, OSO_ALZADO } from './matrices_arena';
import {
  FOGONAZO, CASQUILLO, IMPACTO_F1, IMPACTO_F2, IMPACTO_F3, MAREO, ZZZ, RAICES, VAPOR,
  ESQUIVA_PERFECTA, MONTON_MADERA, COPO,
} from './matrices_efectos';
import { GRIETA_POSTURA } from './matrices_grieta';
import { ARTE, MAPA_SOMBRA } from './matrices_umbral_indice';
import { claveJefe, POSES_DE_FASE } from './poses_jefe';
import { CABANA, CERCA_TRAMOS, CERCA_PORTON } from './matrices_mundo_extra';
import {
  VISTAS, ESCOPETA_ESPALDA, ESCOPETA_OBJETO, DISPARO, RODADA, FRASCO, BEBER, CAIDO,
} from './matrices_prota';

type Frames = string[][];

/** Pivote en píxeles (x, y) a origen 0–1 de la textura. */
function origen(f: Frames, px: number, py: number): [number, number] {
  return [px / f[0][0].length, py / f[0].length];
}

/** Giros de 90° y espejos de una matriz (para hornear el fogonazo sin rotar en vivo). */
export function transponer(rows: string[]): string[] {
  const w = rows[0].length;
  return Array.from({ length: w }, (_, x) => rows.map(r => r[x]).join(''));
}
export const espejoH = (rows: string[]): string[] => rows.map(r => [...r].reverse().join(''));
export const espejoV = (rows: string[]): string[] => [...rows].reverse();

/**
 * Animal que sale de la sombra del jefe (F2): todo el cuerpo en `k`, lo claro en `p` (MAPA_SOMBRA de jefe-f2-1.md) y los ojos
 * `e` pintados por coordenadas, porque un mapa por clave no separa el ojo del contorno. `ojos[f]` = puntos (x, y) del cuadro f.
 */
export function aSombra(frames: string[][], ojos: Array<Array<[number, number]>>): string[][] {
  return frames.map((f, i) => {
    const filas = remap(f, MAPA_SOMBRA).map(r => [...r]);
    for (const [x, y] of ojos[Math.min(i, ojos.length - 1)] ?? []) filas[y][x] = 'e';
    return filas.map(r => r.join(''));
  });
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

/** Giro de 90° a la derecha de una pose (el pivote gira con ella). */
export function girar90(p: { px: number; py: number; filas: string[] }): { px: number; py: number; filas: string[] } {
  const h = p.filas.length;
  const filas = transponer(p.filas).map(r => [...r].reverse().join(''));
  return { px: h - 1 - p.py, py: p.px, filas };
}

/** `rodada` del jefe (F3) en sus 4 cuartos de vuelta, con el pivote en el centro del cuerpo (8, 12). */
export function rodadaJefe(): Array<{ px: number; py: number; filas: string[] }> {
  const base = ARTE['f3.rodada'];
  const out = [{ px: 8, py: 12, filas: base.filas }];
  for (let n = 1; n < 4; n++) out.push(girar90(out[n - 1]));
  return out;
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

  // Arena (el suelo y los árboles se hornean aparte, de las matrices de design/v3b/arte)
  const carta = ARTE['arena.carta_suelo'];
  unico('arena_carta_suelo', carta.filas, origen([carta.filas], carta.px, carta.py));
  unico('arena_pino_nieve', PINO_NIEVE, [0.5, 1]);
  add('arena_monticulo', MONTICULO, [0.5, 1]);

  // Jefe: una textura por pose (matrices de design/v3b/arte), con el pivote en los pies que dice la lámina
  for (const fase of [1, 2, 3] as const) {
    for (const pose of POSES_DE_FASE[fase]) {
      if (pose === 'rodada') continue; // la rodada se hornea girada, abajo
      const p = ARTE[`f${fase}.${pose}`];
      unico(claveJefe(`f${fase}.${pose}`), p.filas, origen([p.filas], p.px, p.py));
    }
  }
  const rend = ARTE['f3.rendido']; // segundo cuadro: el sobre (`w`) en `x`
  unico('jefe_f3_rendido_b', remap(rend.filas, { w: 'x' }), origen([rend.filas], rend.px, rend.py));
  const cuernos = ARTE['f2.sombra_cuernos'];
  unico('jefe_f2_sombra_cuernos', cuernos.filas, origen([cuernos.filas], cuernos.px, cuernos.py));
  add('jefe_f1_grieta', GRIETA_POSTURA, [0, 0]);
  rodadaJefe().forEach((r, n) => unico(`jefe_f3_rodada_${n}`, r.filas, [(r.px + 0.5) / r.filas[0].length, (r.py + 0.5) / r.filas.length]));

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

  // Animales de sombra de la fase 2 (jabalí y oso alzado nacen aquí; conejo y venado vienen del mundo)
  add('animal_jabali', JABALI, [11 / 22, 13 / 14]);
  unico('animal_oso_alzado', OSO_ALZADO, [0.5, 35 / 36]);
  add('animal_jabali_sombra', aSombra(JABALI, [[[16, 6]], [[16, 7]], [[16, 6]]]), [11 / 22, 13 / 14]);
  unico('animal_oso_alzado_sombra', aSombra([OSO_ALZADO], [[[10, 7], [15, 7]]])[0], [0.5, 35 / 36]);
  const ojosVenado: Array<Array<[number, number]>> = [[[21, 4]], [[21, 8]]];
  for (const k of ['conejo', 'venado']) {
    const s = delMundo(`${k}_z2`); // las claves del mundo van por zona
    add(`animal_${k}_sombra`, aSombra(s.frames, k === 'venado' ? ojosVenado : [[]]), s.origin);
  }
  return out;
}

export * from './poses_jefe';
export * from './hitbox_jefe';

/** Boca de la escopeta relativa al pivote (12, 23) de las poses de disparo (arte-v2 §2.8). */
export const BOCA_ESCOPETA = {
  abajo: { x: -2, y: -6 },
  derecha: { x: 11, y: -7 },
  arriba: { x: 3, y: -20 },
} as const;
