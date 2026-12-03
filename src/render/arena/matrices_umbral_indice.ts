// GENERADO por scripts/convertir-arte-jefe.mjs desde design/v3b/arte/*.md. No se edita a mano: cambia la lámina y vuelve a correr el script.
import type { Pose } from './pose';
import { ARENA_NIEVE_TILE, ARENA_MANCHA_LUMBRE, ARENA_CARTA_SUELO, ARENA_ARBOL_BLANCO_ESPALDAS } from './matrices_umbral_arena_a';
import { F1_IDLE_A, F1_IDLE_B, F1_MANO_TENDIDA } from './matrices_umbral_f1_a';
import { F1_MANTA, F1_VASO, F1_PASE_USTED } from './matrices_umbral_f1_b';
import { F2_IDLE_A, F2_IDLE_B } from './matrices_umbral_f2_a';
import { F2_IDLE_C, F2_SOMBRA_CUERNOS, F2_INVOCAR } from './matrices_umbral_f2_b';
import { F2_SENALAR, F2_ALZAR } from './matrices_umbral_f2_c';
import { F3_IDLE_A, F3_IDLE_B, F3_HACHA_ALZADA, F3_RODADA, F3_RENDIDO } from './matrices_umbral_f3_a';

/** Todas las matrices de las láminas, por id (`f1.idle_a`, `arena.nieve_tile`...). */
export const ARTE: Record<string, Pose> = {
  'arena.nieve_tile': ARENA_NIEVE_TILE,
  'arena.mancha_lumbre': ARENA_MANCHA_LUMBRE,
  'arena.carta_suelo': ARENA_CARTA_SUELO,
  'arena.arbol_blanco_espaldas': ARENA_ARBOL_BLANCO_ESPALDAS,
  'f1.idle_a': F1_IDLE_A,
  'f1.idle_b': F1_IDLE_B,
  'f1.mano_tendida': F1_MANO_TENDIDA,
  'f1.manta': F1_MANTA,
  'f1.vaso': F1_VASO,
  'f1.pase_usted': F1_PASE_USTED,
  'f2.idle_a': F2_IDLE_A,
  'f2.idle_b': F2_IDLE_B,
  'f2.idle_c': F2_IDLE_C,
  'f2.sombra_cuernos': F2_SOMBRA_CUERNOS,
  'f2.invocar': F2_INVOCAR,
  'f2.senalar': F2_SENALAR,
  'f2.alzar': F2_ALZAR,
  'f3.idle_a': F3_IDLE_A,
  'f3.idle_b': F3_IDLE_B,
  'f3.hacha_alzada': F3_HACHA_ALZADA,
  'f3.rodada': F3_RODADA,
  'f3.rendido': F3_RENDIDO,
};

/** MAPA_SOMBRA de jefe-f2-1.md: recolorea a los animales de la fase 2. */
export const MAPA_SOMBRA: Record<string, string> = {c:'k',m:'k',r:'k',t:'k',s:'k',d:'k',u:'k',p:'k',k:'k',w:'p',e:'e'};
