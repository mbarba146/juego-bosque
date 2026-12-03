// Reserva fija de imágenes para los efectos cortos del monte (garras, salpicaduras, fogonazos, terrones de nieve...).
// Se crean todas al montar la vista y se reciclan: nunca se crean imágenes ni texturas por cuadro.
import * as Phaser from 'phaser';
import { ORIGENES_OSO } from './registro';

interface Sprite { img: Phaser.GameObjects.Image; t: number; dur: number; frames: number; vivo: boolean }
interface Particula { img: Phaser.GameObjects.Image; x: number; y: number; vx: number; vy: number; g: number; t: number; dur: number; vivo: boolean }

export interface OpcionesSprite { flipX?: boolean; profundidad?: number; alfa?: number }

export class PoolEfectos {
  private readonly sprites: Sprite[] = [];
  private readonly particulas: Particula[] = [];
  private sig = 0;
  private sigP = 0;
  /** Generador congruencial propio: los terrones salen siempre igual, sin Math.random. */
  private semilla = 20_251_130;

  constructor(private readonly scene: Phaser.Scene, nSprites = 24, nParticulas = 48, private readonly profundidad = 800_000) {
    for (let i = 0; i < nSprites; i++) {
      const img = scene.add.image(0, 0, 'osos_px').setVisible(false).setDepth(profundidad);
      this.sprites.push({ img, t: 0, dur: 1, frames: 1, vivo: false });
    }
    for (let i = 0; i < nParticulas; i++) {
      const img = scene.add.image(0, 0, 'osos_px').setVisible(false).setDepth(profundidad).setDisplaySize(2, 2);
      this.particulas.push({ img, x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, dur: 1, vivo: false });
    }
  }

  private azar(): number {
    this.semilla = (Math.imul(this.semilla, 1664525) + 1013904223) >>> 0;
    return this.semilla / 4294967296;
  }

  /** Muestra un sprite de `frames` cuadros durante `dur` ms (los cuadros avanzan con el tiempo). */
  sprite(key: string, x: number, y: number, dur: number, frames: number, o: OpcionesSprite = {}): void {
    let s = this.sprites.find(v => !v.vivo);
    if (!s) { s = this.sprites[this.sig++ % this.sprites.length]; }
    const or = ORIGENES_OSO.get(key) ?? [0.5, 0.5];
    s.vivo = true; s.t = 0; s.dur = dur; s.frames = frames;
    s.img.setTexture(key, 0).setOrigin(or[0], or[1]).setPosition(Math.round(x), Math.round(y))
      .setFlipX(!!o.flipX).setAlpha(o.alfa ?? 1).setDepth(o.profundidad ?? this.profundidad).setVisible(true);
  }

  /** Terrones o copos de 2×2 px que saltan y caen. `y` es la altura de salida. */
  particulasDe(x: number, y: number, n: number, color: number, o: { vx?: number; vy?: number; g?: number; dur?: number } = {}): void {
    for (let i = 0; i < n; i++) {
      const p = this.particulas.find(v => !v.vivo) ?? this.particulas[this.sigP++ % this.particulas.length];
      p.vivo = true; p.t = 0; p.dur = (o.dur ?? 600) * (0.7 + this.azar() * 0.6);
      p.x = x + (this.azar() - 0.5) * 10; p.y = y;
      p.vx = ((o.vx ?? 0) + (this.azar() - 0.5) * 50); p.vy = (o.vy ?? -30) * (0.6 + this.azar() * 0.8); p.g = o.g ?? 160;
      p.img.setTint(color).setPosition(Math.round(p.x), Math.round(p.y)).setAlpha(1).setVisible(true);
    }
  }

  /** Cuántas imágenes están en uso (para las pruebas). */
  get activos(): number {
    return this.sprites.filter(s => s.vivo).length + this.particulas.filter(p => p.vivo).length;
  }

  actualizar(dt: number): void {
    for (const s of this.sprites) {
      if (!s.vivo) continue;
      s.t += dt;
      if (s.t >= s.dur) { s.vivo = false; s.img.setVisible(false); continue; }
      s.img.setFrame(Math.min(s.frames - 1, Math.floor((s.t / s.dur) * s.frames)));
    }
    for (const p of this.particulas) {
      if (!p.vivo) continue;
      p.t += dt;
      if (p.t >= p.dur) { p.vivo = false; p.img.setVisible(false); continue; }
      p.vy += (p.g * dt) / 1000;
      p.x += (p.vx * dt) / 1000; p.y += (p.vy * dt) / 1000;
      p.img.setPosition(Math.round(p.x), Math.round(p.y)).setAlpha(Math.min(1, (p.dur - p.t) / 200));
    }
  }

  destruir(): void {
    for (const s of this.sprites) s.img.destroy();
    for (const p of this.particulas) p.img.destroy();
    this.sprites.length = 0; this.particulas.length = 0;
  }
}
