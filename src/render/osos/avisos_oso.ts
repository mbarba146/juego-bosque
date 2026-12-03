// Aviso en el suelo de los osos: la forma sale del evento `oso_aviso` y se pinta con `rasterAviso` de la arena (mismo
// dibujo rayado). No se crea ninguna textura nueva: todo se vuelca a un lienzo fijo de 320×320 que solo se repinta
// cuando cambia la forma, el escalón o la opacidad.
import * as Phaser from 'phaser';
import type { Vec } from '../../game/combate/tipos';
import type { FormaAviso as FormaOso } from '../../game/osos/tipos';
import { escalonDe, rasterAviso, type FormaAviso as FormaZona, type PaletaAviso } from '../arena/avisos';

/** Rayado para la nieve (#d6e2ef): por alcanzar 4,6:1, alcanzado 3,6:1 y golpe 5,5:1 (WCAG 1.4.11, R2 M4). */
export const PALETA_NIEVE: PaletaAviso = { q: '#5d5a7e', o: '#c4502a', e: '#9e2f3b' };
import { LADO_AVISO } from './registro';

/** Opacidad de la franja de la embestida mientras sigue al jugador (al fijarse pasa a 1). */
export const ALFA_FRANJA_TENUE = 0.45;

/** Redondea un ángulo a pasos de 2° para que la franja que gira reutilice su dibujo. */
function cuantizar(d: Vec): Vec {
  const a = Math.round((Math.atan2(d.y, d.x) * 180) / Math.PI / 2) * 2 * (Math.PI / 180);
  return { x: Math.cos(a), y: Math.sin(a) };
}

/** Forma del evento a forma de la arena, relativa al centro del oso. `dir` sustituye la dirección de cono y franja. */
export function formaZonaDe(f: FormaOso, dir?: Vec): FormaZona {
  if (f.tipo === 'circulo') return { tipo: 'circulo', r: f.radio };
  const d = cuantizar(dir ?? f.dir);
  if (f.tipo === 'cono') return { tipo: 'cono', r: f.radio, anguloGrados: f.grados, dir: d };
  return { tipo: 'franja', ax: 0, ay: 0, bx: d.x * f.largo, by: d.y * f.largo, ancho: f.ancho };
}

export class AvisoOso {
  private readonly img: Phaser.GameObjects.Image;
  private readonly tex: Phaser.Textures.CanvasTexture | null;
  private clave = '';

  constructor(private readonly scene: Phaser.Scene, profundidad: number) {
    const t = scene.textures.get('osos_aviso');
    this.tex = t as Phaser.Textures.CanvasTexture;
    this.img = scene.add.image(0, 0, 'osos_aviso').setOrigin(0, 0).setDepth(profundidad).setVisible(false);
  }

  /** Pone el aviso con origen en (x, y); `avance` va de 0 a 1 y `alfa` es la opacidad de toda la forma. */
  mostrar(f: FormaZona, x: number, y: number, avance: number, alfa: number): void {
    const esc = escalonDe(f, avance);
    const clave = `${JSON.stringify(f)}:${esc}`;
    if (clave !== this.clave && this.tex) {
      this.clave = clave;
      const r = rasterAviso(f, esc, 2, PALETA_NIEVE);
      const ctx = this.tex.getContext();
      ctx.clearRect(0, 0, LADO_AVISO, LADO_AVISO);
      const im = ctx.createImageData(r.w, r.h);
      im.data.set(r.rgba);
      ctx.putImageData(im, LADO_AVISO / 2 + r.ox, LADO_AVISO / 2 + r.oy);
      this.tex.refresh();
    }
    this.img.setPosition(Math.round(x - LADO_AVISO / 2), Math.round(y - LADO_AVISO / 2)).setAlpha(alfa).setVisible(true);
  }

  ocultar(): void {
    this.img.setVisible(false);
  }

  get visible(): boolean {
    return this.img.visible;
  }

  destruir(): void {
    this.img.destroy();
    this.scene.textures.exists('osos_aviso') && this.tex?.clear();
  }
}
