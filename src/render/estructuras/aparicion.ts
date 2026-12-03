// Aparición de una pieza (guia.md "Aparición"): polvo, subida de 4 px, tres martillazos y un parpadeo del listón.
// Todos los tiempos salen de data/mundo_layout.json → structures.aparicion. La cámara no se mueve.
import * as Phaser from 'phaser';
import type { EstructurasLayout } from '../../game/tipos';

const DEPTH_FX = 6000;

/** Nube de polvo en los pies de la pieza: el `poof` de 3 frames que ya existe. */
function polvo(scene: Phaser.Scene, x: number, y: number, ms: number): void {
  const p = scene.add.image(x, y - 3, 'poof', 0).setDepth(DEPTH_FX);
  const o = { f: 0 };
  scene.tweens.add({ targets: o, f: 2.99, duration: ms, ease: 'Linear', onUpdate: () => p.setFrame(Math.floor(o.f)), onComplete: () => p.destroy() });
}

/** Una astilla que salta a un lado y cae. */
function astilla(scene: Phaser.Scene, x: number, y: number, lado: number): void {
  const s = scene.add.image(x, y, 'astilla').setDepth(DEPTH_FX);
  const o = { p: 0 };
  scene.tweens.add({
    targets: o, p: 1, duration: 320, ease: 'Quad.easeOut',
    onUpdate: () => s.setPosition(Math.round(x + lado * 7 * o.p), Math.round(y + 6 * o.p - Math.sin(Math.PI * o.p) * 9)),
    onComplete: () => s.destroy(),
  });
}

/**
 * Hace aparecer una copia de pieza en `retardo` ms. Deja la imagen quieta, sin alfa ni escala raros, al terminar.
 * `pies` es (x, y) de los pies; `ancho` el ancho de la pieza, para repartir las astillas.
 */
export function aparecer(scene: Phaser.Scene, a: EstructurasLayout['aparicion'], img: Phaser.GameObjects.Image, pies: [number, number], retardo: number, poof: boolean): void {
  const [x, y] = pies;
  img.setVisible(false);
  scene.time.delayedCall(retardo, () => {
    img.setVisible(true).setAlpha(0).setY(y + a.subida).setScale(1, 1);
    if (poof) polvo(scene, x, y, a.polvo_ms);
    scene.tweens.add({ targets: img, alpha: 1, y, duration: a.polvo_ms, ease: 'Sine.easeOut' });
    a.golpes_ms.forEach((t, i) => {
      scene.time.delayedCall(t, () => { img.setScale(1, a.golpe_escala); astilla(scene, x + (i - 1) * 4, y - 2, i % 2 ? 1 : -1); });
      scene.time.delayedCall(t + a.golpe_ms, () => img.setScale(1, 1));
    });
    scene.time.delayedCall(a.ms, () => img.setAlpha(1).setPosition(x, y).setScale(1, 1));
  });
}
