// Nieve que cae de las ramas (osos-v3 §10.2): 6 copos al recibir un hachazo, y los mismos cuando un oso se estrella contra
// el árbol. Reserva fija de 12 imágenes; con prefers-reduced-motion no cae nada. Sin azar: cada copo sale de su índice.
import type { GameObjects, Scene } from 'phaser';
import { hexNum, PAL2 } from '../paleta';
import { hash32 } from './reloj';

export const COPOS_POR_GOLPE = 6;
const RESERVA = 12;
const CAIDA_MS = 700;
const CAIDA_PX = 26;

interface Copo { img: GameObjects.Image; x: number; y: number; desdeMs: number; vivo: boolean }

export class NieveRamas {
  private readonly copos: Copo[];
  private sig = 0;

  constructor(scene: Scene, private readonly reducido = false) {
    this.copos = Array.from({ length: RESERVA }, () => ({
      img: scene.add.image(0, 0, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL2.x)).setDisplaySize(1, 1).setVisible(false),
      x: 0, y: 0, desdeMs: 0, vivo: false,
    }));
  }

  /** Suelta 6 copos desde la copa del árbol que está en (x, y) (el pivote del pie). */
  soltar(x: number, y: number, ahoraMs: number): void {
    if (this.reducido) return;
    for (let i = 0; i < COPOS_POR_GOLPE; i++) {
      const c = this.copos[this.sig];
      this.sig = (this.sig + 1) % RESERVA;
      const h = hash32(this.sig * 977 + i);
      Object.assign(c, { x: x - 24 + (h % 49), y: y - 74 + ((h >>> 8) % 24), desdeMs: ahoraMs - i * 40, vivo: true });
    }
  }

  sync(ahoraMs: number): void {
    for (const c of this.copos) {
      const t = ahoraMs - c.desdeMs;
      if (c.vivo && t >= CAIDA_MS) c.vivo = false;
      const visible = c.vivo && t >= 0;
      c.img.setVisible(visible);
      if (!visible) continue;
      const f = t / CAIDA_MS;
      c.img.setPosition(c.x, c.y + f * CAIDA_PX).setAlpha(1 - f * f).setDepth(c.y + 40);
    }
  }

  activos(): number { return this.copos.filter(c => c.vivo).length; }

  destroy(): void { for (const c of this.copos) c.img.destroy(); }
}
