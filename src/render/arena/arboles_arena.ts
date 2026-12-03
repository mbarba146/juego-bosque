// El cerco de árboles blancos (arena.md y decisiones A-3, C-5): 14 posiciones cada ~26° con los pies en los radios 152 y 166,
// sin árbol en el eje sur (entrada de ~40 px). Los del sur muestran la cara; los demás, la espalda. Todo se hornea en una
// textura y se RECORTA en el borde duro: ninguna copa entra al claro.
import type * as Phaser from 'phaser';
import { ARBOL_BLANCO } from '../matrices_v3';
import type { ConfigCombate, Vec } from '../../game/combate/tipos';
import { ARTE } from './matrices_umbral_indice';
import { rgbDe } from './suelo_arena';

export const ARBOLES_N = 14;
export const RADIO_ARBOL_PAR = 152;
export const RADIO_ARBOL_IMPAR = 166;
/** Sen(ángulo) por encima del cual el árbol se ve de frente (cara tallada). */
const SEN_CARA = 0.6;
/** Pivote del árbol con cara (matrices_v3.ts): igual que el de espaldas, 64 × 80. */
const PIV_CARA = { px: 32, py: 78 };

export interface ArbolPos { x: number; y: number; cara: boolean; espejo: boolean }

/** Posiciones de los árboles, ordenadas por la y de sus pies. El de la entrada (i = 0, al sur) no existe. */
export function posicionesArboles(): ArbolPos[] {
  const out: ArbolPos[] = [];
  for (let i = 1; i < ARBOLES_N; i++) {
    const a = ((90 + i * (360 / ARBOLES_N)) * Math.PI) / 180, r = i % 2 ? RADIO_ARBOL_IMPAR : RADIO_ARBOL_PAR;
    out.push({ x: r * Math.cos(a), y: r * Math.sin(a), cara: Math.sin(a) > SEN_CARA, espejo: Math.cos(a) > 0 });
  }
  return out.sort((p, q) => p.y - q.y);
}

/** El árbol con cara de matrices_v3.ts; su clave `N` (nieve teñida de savia) no está en la paleta y se lee como nieve. */
export const ARBOL_CARA_FILAS: string[] = ARBOL_BLANCO[0].map(f => f.replace(/N/g, 'j'));

/** Hornea el cerco en una textura del tamaño de la pantalla y la pone sobre los personajes. `recorte` = radio sin árboles. */
export function construirArboles(scene: Phaser.Scene, cfg: ConfigCombate, origen: Vec, W: number, H: number): void {
  const tex = scene.textures.createCanvas('arena_arboles', W, H);
  if (!tex) return;
  const ctx = tex.getContext(), img = ctx.createImageData(W, H);
  const espaldas = ARTE['arena.arbol_blanco_espaldas'];
  const R = cfg.arena.radio_px;
  for (const t of posicionesArboles()) {
    const filas = t.cara ? ARBOL_CARA_FILAS : espaldas.filas, p = t.cara ? PIV_CARA : espaldas;
    const w = filas[0].length;
    filas.forEach((fila, y) => {
      for (let x = 0; x < w; x++) {
        const k = fila[t.espejo ? w - 1 - x : x];
        if (k === '.') continue;
        const sx = Math.round(origen.x + t.x) - (t.espejo ? w - p.px : p.px) + x, sy = Math.round(origen.y + t.y) - p.py + y;
        if (sx < 0 || sy < 0 || sx >= W || sy >= H) continue;
        if (Math.hypot(sx - origen.x + 0.5, sy - origen.y + 0.5) < R) continue; // recorte: ninguna copa entra al claro
        const [r, g, b] = rgbDe(k), i = (sy * W + sx) * 4;
        img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    });
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  scene.add.image(-origen.x, -origen.y, 'arena_arboles').setOrigin(0, 0).setDepth(700000);
}
