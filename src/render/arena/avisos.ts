// Avisos en el suelo de la arena (arte-v2 §3.5): zona rayada con contorno en `d` que se llena del origen al borde.
// Siempre sale de la forma que trae la zona (o, si el ataque no creó zona, del área del ataque en data/combate.json).
// La rasterización es pura (sin Phaser): se prueba sin navegador. El dibujo vuelca el resultado a una textura de canvas.
import * as Phaser from 'phaser';
import { puntoEnCirculo, puntoEnCono, puntoEnFranja, puntoEnRect } from '../../game/combate/geometria';
import type { ConfigCombate, EstadoCombate, Vec, Zona } from '../../game/combate/tipos';
import type { FormaZona } from '../../game/combate/tipos_jefe';
import { PAL_ARENA } from './paleta_arena';
import { ESCALON_PX, zonaCobija } from './texturas_codigo';

/** Forma de un aviso, relativa a su origen (0,0). */
export type FormaAviso = FormaZona;

export interface CajaAviso { x0: number; y0: number; x1: number; y1: number }

const R = (n: number): number => Math.round(n * 1000) / 1000;

/** Caja entera (en px relativos al origen) que contiene la forma, con 2 px de margen para el contorno. */
export function cajaDe(f: FormaAviso): CajaAviso {
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  const abarca = (x: number, y: number): void => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  };
  if (f.tipo === 'circulo') { abarca(-f.r, -f.r); abarca(f.r, f.r); }
  else if (f.tipo === 'rect') { abarca(-f.ancho / 2, -f.alto / 2); abarca(f.ancho / 2, f.alto / 2); }
  else if (f.tipo === 'franja') {
    const dx = f.bx - f.ax, dy = f.by - f.ay, l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * (f.ancho / 2), ny = (dx / l) * (f.ancho / 2);
    for (const [x, y] of [[f.ax, f.ay], [f.bx, f.by]]) { abarca(x + nx, y + ny); abarca(x - nx, y - ny); }
  } else {
    abarca(0, 0);
    const a0 = Math.atan2(f.dir.y, f.dir.x), m = (f.anguloGrados / 2) * Math.PI / 180;
    for (let i = 0; i <= 24; i++) {
      const a = a0 - m + (2 * m * i) / 24;
      abarca(Math.cos(a) * f.r, Math.sin(a) * f.r);
    }
  }
  return { x0: Math.floor(x0) - 2, y0: Math.floor(y0) - 2, x1: Math.ceil(x1) + 2, y1: Math.ceil(y1) + 2 };
}

/** Si el punto (relativo al origen) cae dentro de la forma. */
export function dentroDe(f: FormaAviso, p: Vec): boolean {
  if (f.tipo === 'circulo') return puntoEnCirculo({ x: 0, y: 0 }, f.r, p);
  if (f.tipo === 'rect') return puntoEnRect({ x: 0, y: 0 }, f.ancho, f.alto, p);
  if (f.tipo === 'franja') return puntoEnFranja({ x: f.ax, y: f.ay }, { x: f.bx, y: f.by }, f.ancho, p);
  return puntoEnCono({ x: 0, y: 0 }, f.dir, f.r, f.anguloGrados, p);
}

/** Distancia máxima de la forma a su punto de llenado (el centro, el vértice o el inicio de la franja). */
export function alcanceDe(f: FormaAviso): number {
  if (f.tipo === 'circulo' || f.tipo === 'cono') return f.r;
  if (f.tipo === 'rect') return Math.hypot(f.ancho, f.alto) / 2;
  return Math.hypot(f.bx - f.ax, f.by - f.ay);
}

function distLlenado(f: FormaAviso, p: Vec): number {
  if (f.tipo === 'franja') return Math.hypot(p.x - f.ax, p.y - f.ay);
  return Math.hypot(p.x, p.y);
}

/** Escalones de llenado posibles (el último es el golpe, todo en `e`). */
export function escalonesDe(f: FormaAviso): number {
  return Math.floor(alcanceDe(f) / ESCALON_PX) + 1;
}

/** Escalón de llenado (0 .. escalonesDe) para un avance de 0 a 1. Avanza de 4 px en 4 px, no continuo. */
export function escalonDe(f: FormaAviso, avance: number): number {
  if (avance >= 1) return escalonesDe(f);
  return Math.max(0, Math.floor((Math.max(0, avance) * alcanceDe(f)) / ESCALON_PX));
}

/**
 * Rasteriza el aviso en un arreglo RGBA (w*h*4). Contorno `d` de 1 a 2 px; rayado diagonal de periodo 4 en `q` (por
 * alcanzar), `o` (alcanzado) o `e` (golpe). Los píxeles fuera de la forma quedan transparentes.
 */
export function rasterAviso(f: FormaAviso, escalon: number, contorno: 1 | 2 = 2): { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray } {
  const c = cajaDe(f);
  const w = c.x1 - c.x0, h = c.y1 - c.y0;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const golpe = escalon >= escalonesDe(f);
  const alcanzado = escalon * ESCALON_PX;
  const dentro = (x: number, y: number): boolean => dentroDe(f, { x: c.x0 + x + 0.5, y: c.y0 + y + 0.5 });
  const color = (k: string): [number, number, number] => {
    const n = parseInt(PAL_ARENA[k].slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const pon = (x: number, y: number, k: string): void => {
    const [r, g, b] = color(k), i = (y * w + x) * 4;
    rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!dentro(x, y)) continue;
      let borde = false;
      for (let k = 1; k <= contorno && !borde; k++) {
        borde = !dentro(x + k, y) || !dentro(x - k, y) || !dentro(x, y + k) || !dentro(x, y - k);
      }
      if (borde) { pon(x, y, 'd'); continue; }
      if ((x + y) % 4 !== 0) continue;
      const d = distLlenado(f, { x: c.x0 + x + 0.5, y: c.y0 + y + 0.5 });
      pon(x, y, golpe ? 'e' : escalon > 0 && d <= alcanzado ? 'o' : 'q');
    }
  }
  return { w, h, ox: c.x0, oy: c.y0, rgba };
}

/** Clave de caché de un aviso: forma redondeada y escalón. */
export function claveAviso(f: FormaAviso, escalon: number): string {
  if (f.tipo === 'circulo') return `c${R(f.r)}:${escalon}`;
  if (f.tipo === 'rect') return `r${R(f.ancho)}x${R(f.alto)}:${escalon}`;
  if (f.tipo === 'franja') return `f${R(f.ax)},${R(f.ay)},${R(f.bx)},${R(f.by)},${R(f.ancho)}:${escalon}`;
  const g = Math.round((Math.atan2(f.dir.y, f.dir.x) * 180) / Math.PI / 3) * 3;
  return `k${R(f.r)},${f.anguloGrados},${g}:${escalon}`;
}

/** Forma de un ataque que no creó zona, a partir del área de data/combate.json y la dirección fijada al inicio del aviso. */
export function formaDeAtaque(cfg: ConfigCombate, fase: number, ataque: string, dir: Vec): FormaAviso | null {
  const a = cfg.jefe.fases.find(x => x.id === fase)?.ataques.find(x => x.id === ataque);
  const area = a?.area;
  if (!area) return null;
  const r = Number(area.radio_px), ang = Number(area.angulo_grados);
  if ((area.forma === 'cono' || area.forma === 'semicirculo') && r > 0) {
    const l = Math.hypot(dir.x, dir.y) || 1;
    return { tipo: 'cono', r, anguloGrados: ang || 180, dir: { x: dir.x / l, y: dir.y / l } };
  }
  return null;
}


// ---- Dibujo en Phaser --------------------------------------------------------------------------------------------

const MAX_CACHE = 160;

/** Pinta los avisos, zonas persistentes y la cobija. Una imagen por zona, reutilizadas entre cuadros. */
export class AvisosArena {
  private readonly imgs: Phaser.GameObjects.Image[] = [];
  private readonly cache: string[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  private textura(f: FormaAviso, escalon: number): { key: string; ox: number; oy: number } {
    const key = `aviso:${claveAviso(f, escalon)}`;
    const c = cajaDe(f);
    if (!this.scene.textures.exists(key)) {
      const r = rasterAviso(f, escalon);
      const tex = this.scene.textures.createCanvas(key, r.w, r.h);
      if (tex) {
        const ctx = tex.getContext();
        const im = ctx.createImageData(r.w, r.h);
        im.data.set(r.rgba);
        ctx.putImageData(im, 0, 0);
        tex.refresh();
        this.cache.push(key);
        if (this.cache.length > MAX_CACHE) {
          const viejo = this.cache.shift() as string;
          if (this.scene.textures.exists(viejo)) this.scene.textures.remove(viejo);
        }
      }
    }
    return { key, ox: c.x0, oy: c.y0 };
  }

  private imagen(i: number): Phaser.GameObjects.Image {
    let im = this.imgs[i];
    if (!im) {
      im = this.scene.add.image(0, 0, 'arena_px').setOrigin(0, 0);
      this.imgs[i] = im;
    }
    return im.setVisible(true).setAlpha(1).setFlipX(false);
  }

  /** Pone una forma en el suelo. Los avisos van bajo todo lo que tiene altura (depth negativo). */
  private poner(i: number, f: FormaAviso, x: number, y: number, escalon: number): void {
    const t = this.textura(f, escalon);
    this.imagen(i).setTexture(t.key).setPosition(Math.round(x + t.ox), Math.round(y + t.oy)).setDepth(-5000);
  }

  actualizar(c: EstadoCombate, cfg: ConfigCombate): void {
    let n = 0;
    const idsConZona = new Set<string>();
    for (const z of c.zonas as Zona[]) {
      idsConZona.add(z.dueno);
      const activa = z.tMs >= z.avisoMs;
      if (z.dueno === 'cobija' && activa && z.forma.tipo === 'circulo') {
        const d = z.forma.r * 2;
        const key = `cobija:${d}:${Math.floor(c.tMs / 500) % 2}`;
        if (!this.scene.textures.exists(key)) {
          const filas = zonaCobija((Math.floor(c.tMs / 500) % 2) as 0 | 1, d, d);
          const tex = this.scene.textures.createCanvas(key, d, d);
          if (tex) {
            const ctx = tex.getContext(), im = ctx.createImageData(d, d);
            filas.forEach((fila, y) => [...fila].forEach((ch, x) => {
              if (ch === '.') return;
              const v = parseInt(PAL_ARENA[ch].slice(1), 16), k = (y * d + x) * 4;
              im.data[k] = (v >> 16) & 255; im.data[k + 1] = (v >> 8) & 255; im.data[k + 2] = v & 255; im.data[k + 3] = 255;
            }));
            ctx.putImageData(im, 0, 0);
            tex.refresh();
          }
        }
        this.imagen(n++).setTexture(key).setPosition(Math.round(z.x - z.forma.r), Math.round(z.y - z.forma.r)).setDepth(-5000);
        continue;
      }
      const nivel = activa ? 1 : z.tMs / Math.max(1, z.avisoMs);
      this.poner(n++, z.forma, z.x, z.y, escalonDe(z.forma, nivel));
    }
    const j = c.jefe;
    if (j.ataque && (j.estado === 'TELEGRAPH' || j.estado === 'ACTIVO') && !idsConZona.has(j.ataque)) {
      const forma = formaDeAtaque(cfg, j.fase, j.ataque, j.apunta);
      const at = cfg.jefe.fases.find(f => f.id === j.fase)?.ataques.find(a => a.id === j.ataque);
      if (forma && at) {
        const nivel = j.estado === 'ACTIVO' ? 1 : j.tEstado / Math.max(1, at.telegraph_ms);
        this.poner(n++, forma, j.x, j.y, escalonDe(forma, nivel));
      }
    }
    for (let i = n; i < this.imgs.length; i++) this.imgs[i].setVisible(false);
  }
}
