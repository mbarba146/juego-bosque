// Registro de texturas de la vista de osos: poses, efectos, protagonista con escopeta, sombras y un píxel blanco.
// Se llama una sola vez al montar `VistaOsos`: después de eso no se crea ninguna textura (criterio V2 de osos-v3).
import * as Phaser from 'phaser';
import { PAL_ARENA } from '../arena/paleta_arena';
import { spritesArena } from '../arena/sprites_arena';
import type { SpriteDef } from '../sprites';
import { spritesOso } from './sprites_oso';

/** Pivote (0–1) de cada textura registrada por este módulo. */
export const ORIGENES_OSO = new Map<string, [number, number]>();

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Del protagonista del combate solo se registra lo que el monte usa (no el jefe ni la arena). */
const DE_LA_ARENA = (k: string): boolean =>
  k.startsWith('char_prota_') || k.startsWith('vfx_fogonazo_') || k === 'vfx_esquiva_perfecta' || k === 'vfx_casquillo' || k === 'item_frasco';

export const ANCHOS_SOMBRA = [20, 28, 32] as const;

function crearSprite(scene: Phaser.Scene, s: SpriteDef): void {
  ORIGENES_OSO.set(s.key, s.origin);
  if (scene.textures.exists(s.key)) return;
  const h = s.frames[0].length, w = s.frames[0][0].length, total = w * s.frames.length;
  const tex = scene.textures.createCanvas(s.key, total, h);
  if (!tex) return;
  const ctx = tex.getContext(), img = ctx.createImageData(total, h);
  s.frames.forEach((rows, f) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const [r, g, b] = rgb(s.pal[ch]), i = (y * total + f * w + x) * 4;
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
  })));
  ctx.putImageData(img, 0, 0);
  s.frames.forEach((_, f) => tex.add(f, 0, f * w, 0, w, h));
  tex.refresh();
}

/** Overlays de la escopeta a la espalda (arte-v2 §2.8), dibujados por código sobre 16×20, como en la arena. */
function crearEscopetas(scene: Phaser.Scene): void {
  const hacer = (key: string, pix: Array<[number, number, string]>): void => {
    ORIGENES_OSO.set(key, [8 / 16, 19 / 20]);
    if (scene.textures.exists(key)) return;
    const tex = scene.textures.createCanvas(key, 16, 20);
    if (!tex) return;
    const ctx = tex.getContext();
    for (const [x, y, k] of pix) { ctx.fillStyle = PAL_ARENA[k]; ctx.fillRect(x, y, 1, 1); }
    tex.refresh();
  };
  const diag: Array<[number, number, string]> = [];
  for (let i = 0; i <= 8; i++) diag.push([4 + i, 15 - Math.round((i * 6) / 8), i < 2 ? 'm' : 'F']);
  for (let i = 2; i <= 8; i++) diag.push([4 + i, 14 - Math.round((i * 6) / 8), 'k']);
  hacer('osos_esc_arriba', diag);
  const lado: Array<[number, number, string]> = [];
  for (let y = 5; y <= 8; y++) lado.push([3, y, 'k'], [4, y, 'F'], [5, y, 'F'], [6, y, 'k']);
  hacer('osos_esc_lado', lado);
}

/** Sombra elíptica de `w` px en un solo escalón de alfa. */
export const claveSombra = (w: number): string => `osos_sombra_${w}`;

function crearSombras(scene: Phaser.Scene): void {
  for (const w of ANCHOS_SOMBRA) {
    const key = claveSombra(w), h = Math.max(3, Math.round(w / 3));
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, w, h);
    if (!tex) continue;
    const ctx = tex.getContext(), im = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x + 0.5 - w / 2) / (w / 2), ny = (y + 0.5 - h / 2) / (h / 2);
      if (nx * nx + ny * ny <= 1) { const i = (y * w + x) * 4; im.data[i] = 26; im.data[i + 1] = 18; im.data[i + 2] = 32; im.data[i + 3] = 70; }
    }
    ctx.putImageData(im, 0, 0);
    tex.refresh();
  }
}

/** Lado del lienzo del aviso: cubre una franja de 150 px girada hacia cualquier lado. */
export const LADO_AVISO = 320;

/** Crea (si no existen) todas las texturas de la vista. Idempotente. */
export function registrarTexturasOsos(scene: Phaser.Scene): void {
  if (!scene.textures.exists('osos_px')) {
    const t = scene.textures.createCanvas('osos_px', 1, 1);
    if (t) { t.getContext().fillStyle = '#ffffff'; t.getContext().fillRect(0, 0, 1, 1); t.refresh(); }
  }
  if (!scene.textures.exists('osos_aviso')) scene.textures.createCanvas('osos_aviso', LADO_AVISO, LADO_AVISO);
  for (const s of [...spritesOso(), ...spritesArena().filter(a => DE_LA_ARENA(a.key))]) crearSprite(scene, s);
  crearEscopetas(scene);
  crearSombras(scene);
}
