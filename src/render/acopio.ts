// Fichas de carga (plan-v3 §1c): fila de íconos de 8 px con su número, sobre el puesto de acopio y sobre cada carreta.
// Reserva fija de imágenes: no se crean objetos ni texturas por cuadro (los números salen de textKey, que ya las cachea).
import type * as Phaser from 'phaser';

export interface FichaVista {
  /** Textura del ícono (null: ficha de solo texto, como "+N"). */
  tex: string | null;
  tint: number | null;
  texto: string;
}

export type FabricaTexto = (texto: string, rojo: boolean) => string;

const ICONO_PX = 8;
const HUECO = 3;

export class FichasCarga {
  private readonly iconos: Phaser.GameObjects.Image[] = [];
  private readonly textos: Phaser.GameObjects.Image[] = [];

  /** `crear` hace una imagen nueva (con el origen que use la escena); solo se llama `max` veces, al construir. */
  constructor(max: number, crear: () => Phaser.GameObjects.Image, private readonly claveTexto: FabricaTexto, private readonly placa?: Phaser.GameObjects.Image) {
    placa?.setVisible(false);
    for (let i = 0; i < max; i++) {
      this.iconos.push(crear().setVisible(false));
      this.textos.push(crear().setVisible(false));
    }
  }

  get capacidad(): number { return this.textos.length; }

  ocultar(): void {
    for (let i = 0; i < this.textos.length; i++) { this.iconos[i].setVisible(false); this.textos[i].setVisible(false); }
    this.placa?.setVisible(false);
  }

  /** Dibuja la fila centrada en `cx`, con la base en `y`, a la profundidad `depth`. `rojo` tiñe los números. */
  mostrar(fichas: readonly FichaVista[], cx: number, y: number, depth: number, rojo = false): void {
    const n = Math.min(fichas.length, this.textos.length);
    const anchos: number[] = [];
    let total = 0;
    for (let i = 0; i < n; i++) {
      const t = this.textos[i];
      t.setTexture(this.claveTexto(fichas[i].texto, rojo));
      const w = (fichas[i].tex ? ICONO_PX + 1 : 0) + t.width;
      anchos.push(w);
      total += w + (i > 0 ? HUECO : 0);
    }
    // Placa oscura detrás de la fila (2 px de margen) para que se lea sobre el pasto y el camino (R2 M6).
    this.placa?.setPosition(cx, y - 3).setDisplaySize(total + 4, ICONO_PX + 4).setDepth(depth - 0.001).setVisible(n > 0);
    let x = Math.round(cx - total / 2);
    for (let i = 0; i < this.textos.length; i++) {
      const ic = this.iconos[i], t = this.textos[i];
      if (i >= n) { ic.setVisible(false); t.setVisible(false); continue; }
      const f = fichas[i];
      let tx = x;
      if (f.tex) {
        ic.setTexture(f.tex);
        if (f.tint === null) ic.clearTint(); else ic.setTint(f.tint);
        ic.setScale(ICONO_PX / Math.max(1, ic.width)).setPosition(x + ICONO_PX / 2, y - 3).setDepth(depth).setVisible(true);
        tx = x + ICONO_PX + 1;
      } else ic.setVisible(false);
      t.setPosition(tx + t.width / 2, y - 3).setDepth(depth + 0.001).setVisible(true);
      x += anchos[i] + HUECO;
    }
  }
}
