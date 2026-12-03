// Escena de Phaser falsa para probar la vista sin navegador: cuenta texturas e imágenes y deja pasar todas las llamadas.
import type * as Phaser from 'phaser';

class Lienzo {
  getContext(): unknown {
    return {
      fillStyle: '', fillRect: () => undefined, clearRect: () => undefined, putImageData: () => undefined,
      createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    };
  }
  add(): void {}
  refresh(): void {}
  clear(): void {}
}

/** Imagen que acepta cualquier llamada encadenada; guarda lo que importa para las pruebas. */
export class ImagenFalsa {
  visible = true;
  texture = '';
  frame: number | string = 0;
  x = 0;
  y = 0;
  depth = 0;
  alpha = 1;
  displayHeight = 26;
  [k: string]: unknown;

  constructor(textura: string) {
    this.texture = textura;
    const proxy: ImagenFalsa = new Proxy(this, {
      get: (t, p: string) => {
        if (p in t) return t[p];
        return (...a: unknown[]): unknown => {
          if (p === 'setVisible') t.visible = !!a[0];
          else if (p === 'setTexture') { t.texture = String(a[0]); t.frame = (a[1] as number) ?? 0; }
          else if (p === 'setFrame') t.frame = a[0] as number;
          else if (p === 'setPosition') { t.x = a[0] as number; t.y = a[1] as number; }
          else if (p === 'setDepth') t.depth = a[0] as number;
          else if (p === 'setAlpha') t.alpha = a[0] as number;
          return proxy;
        };
      },
    });
    return proxy;
  }

  destroy(): void {
    this.visible = false;
  }
}

export class EscenaFalsa {
  readonly claves = new Set<string>();
  readonly imagenes: ImagenFalsa[] = [];
  readonly lienzos = new Map<string, Lienzo>();
  readonly textures = {
    exists: (k: string): boolean => this.claves.has(k),
    createCanvas: (k: string): Lienzo => { this.claves.add(k); const l = new Lienzo(); this.lienzos.set(k, l); return l; },
    get: (k: string): Lienzo => this.lienzos.get(k) as Lienzo,
    getTextureKeys: (): string[] => [...this.claves],
  };
  readonly add = {
    image: (_x: number, _y: number, k: string): unknown => {
      const im = new ImagenFalsa(k);
      this.imagenes.push(im);
      return im;
    },
  };

  get comoEscena(): Phaser.Scene {
    return this as unknown as Phaser.Scene;
  }
}
