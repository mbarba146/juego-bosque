// Sprites: de matriz de texto a Uint8Array (una sola vez) y pegado con recorte, espejo, emisivo y remapa.
import { camX, camY } from './bufer';
import { idx } from './paleta_cine';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, EMISIVO, type Caja, type Lienzo, type Sprite } from './tipos';

// Copias locales de lo importado que se usa dentro de bucles por píxel (un acceso local es más rápido
// que uno a través del módulo, sobre todo bajo Vitest).
const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;

const MEMORIA = new WeakMap<string[], Sprite>();
const MASCARAS = new WeakMap<Sprite, Sprite>();

/**
 * Matriz de texto (una cadena por fila, una clave por píxel; '.' o ' ' = transparente) → Sprite.
 * Con memoria: la misma matriz devuelve siempre el mismo Sprite, así que se puede llamar dentro de `dibujar`.
 * Lanza un error si las filas no miden lo mismo o hay una clave que no está en la paleta.
 */
export function sprite(matriz: string[]): Sprite {
  const hecho = MEMORIA.get(matriz);
  if (hecho) return hecho;
  const h = matriz.length, w = h > 0 ? matriz[0].length : 0;
  const pix = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const fila = matriz[y];
    if (fila.length !== w) throw new Error(`sprite: la fila ${y} mide ${fila.length} y no ${w}`);
    for (let x = 0; x < w; x++) {
      const ch = fila[x];
      if (ch === '.' || ch === ' ') continue;
      const i = idx(ch);
      if (i === 0) throw new Error(`sprite: la clave '${ch}' (fila ${y}, columna ${x}) no está en la paleta`);
      pix[y * w + x] = i;
    }
  }
  const s: Sprite = { w, h, pix };
  MEMORIA.set(matriz, s);
  return s;
}

/** Silueta de un sprite (1 donde hay dibujo, 0 donde no), para `sombraPared` y `contraluz`. Con memoria. */
export function mascara(s: Sprite | string[]): Sprite {
  const base = Array.isArray(s) ? sprite(s) : s;
  const hecha = MASCARAS.get(base);
  if (hecha) return hecha;
  const pix = new Uint8Array(base.pix.length);
  for (let i = 0; i < pix.length; i++) pix[i] = base.pix[i] ? 1 : 0;
  const m: Sprite = { w: base.w, h: base.h, pix };
  MASCARAS.set(base, m);
  MASCARAS.set(m, m); // la máscara de una máscara es ella misma
  return m;
}

export interface OpcionesPegar {
  /** Voltea el sprite en horizontal. */
  espejo?: boolean;
  /** Solo se pega esta parte del sprite (en píxeles del sprite, antes del espejo); su esquina cae en (x, y). */
  recorte?: Caja;
  /** Marca los píxeles como emisivos: color puro, sin luz ni tinte. */
  emisivo?: boolean;
  /** Tabla de sustitución de claves (`remapa({ e: 'd' })` o `siluetaDe('k')`, de paleta_cine.ts). */
  remapa?: Uint8Array;
  /** 0..16: cuántos de cada 16 píxeles NO se dibujan (Bayer). 0 = entero, 8 = medio deshecho, 16 = nada. */
  disuelve?: number;
}

const SIN_OPCIONES: OpcionesPegar = {};

/**
 * Pega un sprite con su esquina superior izquierda en (x, y) del mundo. Los píxeles transparentes no
 * tocan el lienzo; lo que cae fuera del borde se recorta. Acepta el Sprite o la matriz de texto.
 */
export function pegar(
  l: Lienzo, s: Sprite | string[], x: number, y: number, o: OpcionesPegar = SIN_OPCIONES,
): void {
  const sp = Array.isArray(s) ? sprite(s) : s;
  const r = o.recorte;
  const rx = r ? Math.max(0, Math.floor(r.x)) : 0, ry = r ? Math.max(0, Math.floor(r.y)) : 0;
  const rw = r ? Math.min(sp.w - rx, Math.floor(r.w)) : sp.w;
  const rh = r ? Math.min(sp.h - ry, Math.floor(r.h)) : sp.h;
  if (rw <= 0 || rh <= 0) return;
  const ox = camX(l), oy = camY(l);
  const px = Math.floor(x) - ox, py = Math.floor(y) - oy; // esquina en pantalla
  const x0 = Math.max(0, px), x1 = Math.min(ANCHO, px + rw);
  const y0 = Math.max(0, py), y1 = Math.min(ALTO, py + rh);
  if (x1 <= x0 || y1 <= y0) return;
  const marca = o.emisivo ? EMISIVO : 0, mapa = o.remapa, dis = o.disuelve ?? 0, esp = o.espejo === true;
  const src = sp.pix, dst = l.pix, w = sp.w;
  for (let sy = y0; sy < y1; sy++) {
    const filaSrc = (ry + sy - py) * w;
    const filaDst = sy * ANCHO;
    const filaBayer = ((sy + oy) & 3) * 4;
    for (let sx = x0; sx < x1; sx++) {
      const c = sx - px;
      let v = src[filaSrc + (esp ? rx + rw - 1 - c : rx + c)];
      if (v === 0) continue;
      if (dis > 0 && BAYER[filaBayer + ((sx + ox) & 3)] < dis) continue;
      if (mapa) { v = mapa[v]; if (v === 0) continue; }
      dst[filaDst + sx] = v | marca;
    }
  }
}
