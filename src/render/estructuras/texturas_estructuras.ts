// Texturas de las estructuras: una por matriz y lugar, creadas una sola vez al arrancar (nunca por cuadro).
// En la base se pintan con PAL2 y en el campamento con la paleta de la zona 3, como el resto del entorno (guia.md, regla 7).
import * as Phaser from 'phaser';
import type { GameData } from '../../game/tipos';
import { PAL2, PAL_ZONA } from '../paleta';
import { mostrador } from '../sprites';
import { addSheet } from '../texturas';
import { MATRICES, sinToldo } from './matrices';

export const CLAVE_SIN_TOLDO = 'est_mostrador_sin_toldo';

/** Qué textura y frame dibuja cada pieza del layout (las que ya existen, como la leñera, se reutilizan). */
export interface Dibujo { key: string; frame: number; w: number; h: number }

export function crearTexturasEstructuras(scene: Phaser.Scene, data: GameData): Map<string, Dibujo> {
  const L = data.layout.structures;
  const out = new Map<string, Dibujo>();
  for (const [id, p] of Object.entries(L.piezas)) {
    if (p.sprite) {
      const f = scene.textures.getFrame(p.sprite, p.frame ?? 0);
      out.set(id, { key: p.sprite, frame: p.frame ?? 0, w: f.width, h: f.height });
      continue;
    }
    const rows = MATRICES[p.matriz!];
    const key = `est_${p.matriz}_${p.lugar}`;
    if (!scene.textures.exists(key)) addSheet(scene, key, [rows], p.lugar === 'campamento' ? PAL_ZONA[3] : PAL2);
    out.set(id, { key, frame: 0, w: rows[0].length, h: rows.length });
  }
  // El mostrador sin toldo: el mismo dibujo de siempre sin sus filas de arriba.
  if (!scene.textures.exists(CLAVE_SIN_TOLDO)) addSheet(scene, CLAVE_SIN_TOLDO, [sinToldo(mostrador(), L.toldo_filas)], PAL2);
  return out;
}
