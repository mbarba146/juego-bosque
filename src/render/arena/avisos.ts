// Avisos en el suelo de la arena (arte-v2 §3.5): zona rayada con contorno en `d` que se llena del origen al borde.
// Siempre sale de la forma que trae la zona (o, si el ataque no creó zona, del área del ataque en data/combate.json).
// La rasterización es pura (sin Phaser): se prueba sin navegador. El dibujo vuelca el resultado a una textura de canvas.
import { puntoEnCirculo, puntoEnCono, puntoEnFranja, puntoEnRect } from '../../game/combate/geometria';
import type { ConfigCombate, EstadoCombate, Vec, Zona } from '../../game/combate/tipos';
import type { FormaZona } from '../../game/combate/tipos_jefe';
import { PAL_ARENA } from './paleta_arena';
import { ESCALON_PX } from './texturas_codigo';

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

/** Colores propios del rayado (clave de PAL_ARENA → hex): el monte los cambia por unos que se leen sobre la nieve. */
export type PaletaAviso = Partial<Record<'d' | 'q' | 'o' | 'e', string>>;

/** Sobre la nieve `j` no se leen `q` ni `o` (guia.md): por alcanzar `z`, alcanzado `e`, golpe `d`; el contorno sigue en `d`. */
export const PALETA_NIEVE_AVISO: PaletaAviso = { q: PAL_ARENA.z, o: PAL_ARENA.e, e: PAL_ARENA.d };

/** Recorte circular: la forma nace en (x, y) del mundo y no se dibuja a `radio` o más del centro de la arena (el borde duro). */
export interface Recorte { x: number; y: number; radio: number }

/** Extras del dibujo: rayas de 1 o 2 px, recorte al borde duro y estilo (el hielo que queda del vaso y el charco de la manta). */
export interface ExtraAviso { rayaPx?: 1 | 2; recorte?: Recorte; estilo?: 'aviso' | 'hielo' | 'charco' | 'vaso' }

/** Si la forma, puesta en (x, y), sale del círculo de `radio` (su caja tiene una esquina fuera). */
export function sobresale(f: FormaAviso, x: number, y: number, radio: number): boolean {
  const c = cajaDe(f);
  return [[c.x0, c.y0], [c.x1, c.y0], [c.x0, c.y1], [c.x1, c.y1]].some(([u, v]) => Math.hypot(x + u, y + v) >= radio);
}

/** Opacidad (0..1) del relleno del vaso de agua: la zona tiene su tamaño final desde el primer cuadro y solo se llena la opacidad. */
export function opacidadVaso(f: FormaAviso, escalon: number): number {
  return OPACIDAD_VASO_MIN + (1 - OPACIDAD_VASO_MIN) * Math.min(1, escalon / escalonesDe(f));
}
const OPACIDAD_VASO_MIN = 0.3;

/** Margen que `nuevaZona` suma a la vida de los avisos (tipos_jefe.ts). */
export const AVISO_MARGEN_MS = 1000;

/** Avance (0..1) del llenado de una zona: los avisos suben durante sus ms reales (activaMs menos el margen); lo que ya pega va lleno. */
export function avanceZona(tipo: string | undefined, tMs: number, activaMs: number): number {
  return tipo === 'aviso' ? Math.min(1, Math.max(0, tMs / Math.max(1, activaMs - AVISO_MARGEN_MS))) : 1;
}

/**
 * Rasteriza el aviso en un arreglo RGBA (w*h*4). Contorno `d` de 1 a 2 px; rayado diagonal de periodo 4 en `q` (por
 * alcanzar), `o` (alcanzado) o `e` (golpe). Los píxeles fuera de la forma (o del recorte) quedan transparentes.
 * Estilo `hielo`: damero `f` con brillos `x` en las rayas, sin contorno. Estilo `charco`: `p` tramado al 50 % con borde `z`.
 */
export function rasterAviso(f: FormaAviso, escalon: number, contorno: 1 | 2 = 2, paleta: PaletaAviso = {}, extra: ExtraAviso = {}): { w: number; h: number; ox: number; oy: number; rgba: Uint8ClampedArray } {
  const c = cajaDe(f);
  const w = c.x1 - c.x0, h = c.y1 - c.y0;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const golpe = escalon >= escalonesDe(f);
  const alcanzado = escalon * ESCALON_PX;
  const rec = extra.recorte, grueso = extra.rayaPx === 2, estilo = extra.estilo ?? 'aviso';
  const dentro = (x: number, y: number): boolean => dentroDe(f, { x: c.x0 + x + 0.5, y: c.y0 + y + 0.5 });
  const color = (k: string): [number, number, number] => {
    const n = parseInt((paleta[k as keyof PaletaAviso] ?? PAL_ARENA[k]).slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const pon = (x: number, y: number, k: string, a = 255): void => {
    const [r, g, b] = color(k), i = (y * w + x) * 4;
    rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = a;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!dentro(x, y)) continue;
      if (rec && Math.hypot(rec.x + c.x0 + x + 0.5, rec.y + c.y0 + y + 0.5) >= rec.radio) continue;
      const par = (((c.x0 + x + c.y0 + y) % 4) + 4) % 4;
      const raya = grueso ? par < 2 : par === 0;
      if (estilo === 'hielo') { if ((x + y) % 2 === 0) pon(x, y, 'f'); else if (raya) pon(x, y, 'x'); continue; }
      let borde = false;
      for (let k = 1; k <= contorno && !borde; k++) {
        borde = !dentro(x + k, y) || !dentro(x - k, y) || !dentro(x, y + k) || !dentro(x, y - k);
      }
      if (estilo === 'charco') { if (borde) pon(x, y, 'z'); else if ((x + y) % 2 === 0) pon(x, y, 'p'); continue; }
      if (borde) { pon(x, y, 'd'); continue; }
      if (estilo === 'vaso') { pon(x, y, 'e', Math.round(255 * opacidadVaso(f, escalon))); continue; }
      if (!raya) continue;
      const d = distLlenado(f, { x: c.x0 + x + 0.5, y: c.y0 + y + 0.5 });
      pon(x, y, golpe ? 'e' : escalon > 0 && d <= alcanzado ? 'o' : 'q');
    }
  }
  return { w, h, ox: c.x0, oy: c.y0, rgba };
}

/** Clave de caché de un aviso: forma redondeada, escalón, estilo y (solo si el recorte cambia el dibujo) dónde está. */
export function claveAviso(f: FormaAviso, escalon: number, extra: ExtraAviso = {}): string {
  const r = extra.recorte && sobresale(f, extra.recorte.x, extra.recorte.y, extra.recorte.radio) ? `@${Math.round(extra.recorte.x)},${Math.round(extra.recorte.y)}` : '';
  const e = `${extra.estilo ?? 'a'}${extra.rayaPx ?? 1}${r}`;
  if (f.tipo === 'circulo') return `c${R(f.r)}:${escalon}:${e}`;
  if (f.tipo === 'rect') return `r${R(f.ancho)}x${R(f.alto)}:${escalon}:${e}`;
  if (f.tipo === 'franja') return `f${R(f.ax)},${R(f.ay)},${R(f.bx)},${R(f.by)},${R(f.ancho)}:${escalon}:${e}`;
  const g = Math.round((Math.atan2(f.dir.y, f.dir.x) * 180) / Math.PI / 3) * 3;
  return `k${R(f.r)},${f.anguloGrados},${g}:${escalon}:${e}`;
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
