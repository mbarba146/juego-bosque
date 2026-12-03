// Placa de la ofrenda (R8d): sobre el círculo, un renglón por recurso con su ícono propio, «tengo/pide», una marca
// verde al completarse y, cerca del círculo, la pista de dónde sale lo que falta. Sin Phaser lógico: solo dibuja.
import * as Phaser from 'phaser';
import { PAL, hexNum } from './paleta';
import { textKey } from './texturas';
import type { FilaOfrenda } from './ofrenda_filas';

const ALTO_FILA = 13, PAD = 3, COL_ICONO = 9, COL_NUM = 17, MARGEN = 5, ALTO_ICONO_MAX = 12;

interface Renglon { icono: Phaser.GameObjects.Image; num: Phaser.GameObjects.Image; marca: Phaser.GameObjects.Image; pista: Phaser.GameObjects.Image }

export class OfrendaVista {
  private readonly placa: Phaser.GameObjects.Image;
  private readonly renglones: Renglon[] = [];

  constructor(private readonly scene: Phaser.Scene, depth: number, maxFilas = 3) {
    const base = (k: string) => scene.add.image(0, 0, k).setDepth(depth + 1).setVisible(false);
    this.placa = scene.add.image(0, 0, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL.k)).setAlpha(0.82).setDepth(depth).setVisible(false);
    for (let i = 0; i < maxFilas; i++) {
      this.renglones.push({
        icono: base('tronco'), num: base('pixel').setOrigin(0, 0.5), marca: base('pixel').setOrigin(0, 0.5), pista: base('pixel').setOrigin(0, 0.5),
      });
    }
  }

  ocultar(): void {
    this.placa.setVisible(false);
    for (const r of this.renglones) { r.icono.setVisible(false); r.num.setVisible(false); r.marca.setVisible(false); r.pista.setVisible(false); }
  }

  /** `x`,`yBase`: centro y borde inferior de la placa; `izq`/`der`: límites visibles de la pantalla; `cerca`: muestra las pistas. */
  mostrar(filas: readonly FilaOfrenda[], x: number, yBase: number, izq: number, der: number, cerca: boolean): void {
    const n = Math.min(filas.length, this.renglones.length);
    const textos = filas.slice(0, n).map(f => {
      const num = textKey(this.scene, `${f.paid}/${f.need}`, f.completo ? PAL.h : PAL.w, 8);
      const marca = f.completo ? textKey(this.scene, 'LISTO', PAL.h, 8) : null;
      const pista = cerca && !f.completo && f.pista ? textKey(this.scene, f.pista, PAL.t, 8) : null;
      return { num, marca, pista };
    });
    const anchoDe = (k: string | null) => (k ? this.scene.textures.get(k).getSourceImage().width : 0);
    const anchoNum = Math.max(...textos.map(t => anchoDe(t.num)), 0);
    const anchoPista = Math.max(...textos.map(t => Math.max(anchoDe(t.pista), anchoDe(t.marca))), 0);
    const ancho = Math.min(der - izq - 2 * MARGEN, Math.max(COL_NUM + anchoNum + PAD, COL_NUM + anchoNum + 4 + anchoPista + PAD));
    const alto = n * ALTO_FILA + PAD * 2;
    const x0 = Math.round(Math.min(Math.max(x - ancho / 2, izq + MARGEN), Math.max(izq + MARGEN, der - MARGEN - ancho)));
    const y0 = Math.round(yBase - alto);
    this.placa.setVisible(true).setPosition(x0, y0).setDisplaySize(ancho, alto);
    this.renglones.forEach((r, i) => {
      const f = filas[i];
      if (!f || i >= n) { r.icono.setVisible(false); r.num.setVisible(false); r.marca.setVisible(false); r.pista.setVisible(false); return; }
      const cy = y0 + PAD + i * ALTO_FILA + ALTO_FILA / 2;
      const t = textos[i];
      r.icono.setTexture(f.tex).setVisible(true).setPosition(x0 + COL_ICONO, Math.round(cy)).setAlpha(f.completo ? 0.75 : 1);
      if (r.icono.height > ALTO_ICONO_MAX) r.icono.setScale(ALTO_ICONO_MAX / r.icono.height); else r.icono.setScale(1);
      r.num.setTexture(t.num).setVisible(true).setPosition(x0 + COL_NUM, Math.round(cy) + 1);
      const colX = x0 + COL_NUM + anchoNum + 2;
      if (t.marca) r.marca.setTexture(t.marca).setVisible(true).setPosition(colX, Math.round(cy) + 1); else r.marca.setVisible(false);
      if (t.pista) r.pista.setTexture(t.pista).setVisible(true).setPosition(colX, Math.round(cy) + 1); else r.pista.setVisible(false);
    });
  }
}
