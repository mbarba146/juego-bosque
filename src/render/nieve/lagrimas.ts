// Lágrimas de savia de los árboles blancos (osos-v3 §10.2): una imagen pequeña por ojo encima de la textura fija del árbol,
// y 1 px rojo en la mancha de nieve del pie cuando cae la gota. El reloj de cada árbol sale de su `id` (ver reloj.ts).
import type { GameObjects, Scene } from 'phaser';
import { hexNum, PAL2 } from '../paleta';
import { manchaVisible, marcoLagrima } from './reloj';

/** Pivote del árbol en su matriz de 64×80. */
const PIVOTE = { x: 32, y: 78 };
/** Esquina superior izquierda de la lágrima de cada ojo, en la matriz del árbol (el ojo derecho va volteado). */
const OJO_IZQ = { x: 26, y: 51 };
const OJO_DER = { x: 35, y: 51 };
/** El píxel de la nieve del pie: dentro de la mancha de 5×2 en (30–34, 76–77). */
const PIE = { x: 32, y: 76 };

export interface ArbolLagrima {
  id: number; x: number; y: number;
}

interface Entrada {
  ojos: [GameObjects.Image, GameObjects.Image];
  pie: GameObjects.Image;
}

export class Lagrimas {
  private readonly entradas = new Map<number, Entrada>();

  /** `reducido`: con prefers-reduced-motion no hay gota; quedan los rastros pintados en el árbol. */
  constructor(private readonly scene: Scene, private readonly reducido = false, private readonly profundidad = 0.1) {}

  private crear(): Entrada {
    const ojo = (volteado: boolean) => this.scene.add.image(0, 0, 'lagrima', 0).setOrigin(0, 0).setFlipX(volteado).setVisible(false);
    const pie = this.scene.add.image(0, 0, 'pixel').setOrigin(0, 0).setTint(hexNum(PAL2.e)).setDisplaySize(1, 1).setVisible(false);
    return { ojos: [ojo(false), ojo(true)], pie };
  }

  /** Dibuja la lágrima de cada árbol en pie en el instante `tMs`. Los árboles que ya no vienen en la lista se ocultan. */
  sync(arboles: readonly ArbolLagrima[], tMs: number): void {
    const vivos = new Set<number>();
    for (const a of arboles) {
      vivos.add(a.id);
      let e = this.entradas.get(a.id);
      if (!e) { e = this.crear(); this.entradas.set(a.id, e); }
      if (this.reducido) { e.ojos[0].setVisible(false); e.ojos[1].setVisible(false); e.pie.setVisible(false); continue; }
      const x0 = a.x - PIVOTE.x, y0 = a.y - PIVOTE.y;
      const prof = a.y + this.profundidad;
      e.ojos.forEach((img, i) => {
        const m = marcoLagrima(a.id, i as 0 | 1, tMs);
        const o = i === 0 ? OJO_IZQ : OJO_DER;
        if (m.frame === null) { img.setVisible(false); return; }
        img.setFrame(m.frame).setPosition(x0 + o.x, y0 + o.y).setDepth(prof).setVisible(true);
      });
      // El píxel del pie lo deja la gota del ojo izquierdo: basta una marca por árbol.
      const mostrar = manchaVisible(marcoLagrima(a.id, 0, tMs));
      e.pie.setVisible(mostrar);
      if (mostrar) e.pie.setPosition(x0 + PIE.x, y0 + PIE.y).setDepth(prof);
    }
    for (const [id, e] of this.entradas) {
      if (vivos.has(id)) continue;
      e.ojos[0].setVisible(false); e.ojos[1].setVisible(false); e.pie.setVisible(false);
    }
  }

  destroy(): void {
    for (const e of this.entradas.values()) { e.ojos[0].destroy(); e.ojos[1].destroy(); e.pie.destroy(); }
    this.entradas.clear();
  }
}
