// El suelo de la arena vacía (design/v3b/arte/arena.md): nieve en tiles de 16 espejados por paridad, la mancha de la
// lumbre (plana) y la niebla `f` por radio. La banda de ventisca va entre `radio - ancho` y `radio` (decisión C-5).
import type * as Phaser from 'phaser';
import type { ConfigCombate, Vec } from '../../game/combate/tipos';
import { ARTE } from './matrices_umbral_indice';
import { HITBOX_JEFE } from './hitbox_jefe';
import { PAL_ARENA } from './paleta_arena';
import { alfaNiebla } from './texturas_codigo';

/** Cuánto baja el dibujo del jefe de F1 respecto a su posición lógica (su círculo está en el torso): la mancha baja igual. */
export const BAJA_MANCHA_PX = -HITBOX_JEFE[1].cy;

export const rgbDe = (k: string): [number, number, number] => {
  const n = parseInt(PAL_ARENA[k].slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Clave del color de la nieve en el punto (wx, wy) del mundo: el tile se espeja en x y en y según la paridad de su celda. */
export function nieveEn(wx: number, wy: number): string {
  const t = ARTE['arena.nieve_tile'].filas;
  const tx = Math.floor(wx / 16), ty = Math.floor(wy / 16);
  let u = ((wx % 16) + 16) % 16, v = ((wy % 16) + 16) % 16;
  if (tx & 1) u = 15 - u;
  if (ty & 1) v = 15 - v;
  return t[v][u];
}

/** Clave de la mancha de la lumbre en el punto (relativo a su centro), o null si cae fuera de la matriz o es transparente. */
export function manchaEn(dx: number, dy: number): string | null {
  const m = ARTE['arena.mancha_lumbre'];
  const x = dx + m.px, y = dy + m.py;
  if (y < 0 || y >= m.filas.length || x < 0 || x >= m.filas[0].length) return null;
  const k = m.filas[y][x];
  return k === '.' ? null : k;
}

/** Pinta el suelo entero en una textura de canvas (una sola vez) y la pone al fondo. */
export function construirSuelo(scene: Phaser.Scene, cfg: ConfigCombate, origen: Vec, W: number, H: number): void {
  const tex = scene.textures.createCanvas('arena_suelo', W, H);
  if (!tex) return;
  const ctx = tex.getContext(), img = ctx.createImageData(W, H);
  const niebla = rgbDe('f');
  const R = cfg.arena.radio_px, A = cfg.arena.niebla_ancho_px, L = cfg.arena.lumbre;
  for (let v = 0; v < H; v++) {
    for (let u = 0; u < W; u++) {
      const wx = u - origen.x, wy = v - origen.y;
      let [r, g, b] = rgbDe(manchaEn(wx - L.x, wy - L.y - BAJA_MANCHA_PX) ?? nieveEn(wx, wy));
      const a = alfaNiebla(Math.hypot(wx + 0.5, wy + 0.5), R, A);
      if (a > 0) {
        r = Math.round(r + (niebla[0] - r) * a);
        g = Math.round(g + (niebla[1] - g) * a);
        b = Math.round(b + (niebla[2] - b) * a);
      }
      const i = (v * W + u) * 4;
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.refresh();
  scene.add.image(-origen.x, -origen.y, 'arena_suelo').setOrigin(0, 0).setDepth(-1000000);
}

/** Sombra elíptica de `w` × `h` px en `p` opaco (la del jefe en F1 y F3). Una textura por tamaño. */
export function sombraPlana(scene: Phaser.Scene, w: number, h: number): string {
  const key = `arena_sombra_p_${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return key;
  const ctx = tex.getContext(), im = ctx.createImageData(w, h), [r, g, b] = rgbDe('p');
  for (let y = 0; y < h; y++) {
    const ny = (y + 0.5 - h / 2) / (h / 2), m = Math.round((w / 2) * Math.sqrt(Math.max(0, 1 - ny * ny)));
    for (let x = Math.floor(w / 2) - m; x < Math.ceil(w / 2) + m; x++) {
      const i = (y * w + x) * 4;
      im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = b; im.data[i + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  tex.refresh();
  return key;
}
