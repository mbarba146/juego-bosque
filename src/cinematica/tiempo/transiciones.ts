// Transiciones de salida: corte, fundido tramado, iris, escarcha, blanco y crema; y la viñeta de los
// recuerdos. Todas son de PANTALLA (no miran la cámara) y van al final del cuadro. Sin transparencias:
// todo es tramado con Bayer 4 × 4 o un borde que avanza.
import { iris, vineta } from '../nucleo/luz';
import { color } from '../nucleo/paleta_cine';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, EMISIVO, type Color, type Lienzo } from '../nucleo/tipos';
import type { SalidaCine } from '../planos/tiempos';
import { AJUSTES } from './camara';
import { FRIO, FRIO_CLAVE } from './escarcha';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;

/**
 * Qué píxeles del último cuadro vienen del plano SIGUIENTE (1) y cuáles del que termina (0). Solo vale
 * cuando `aplicarSalida` devolvió true; lo usa `pintar` para dar a cada píxel la tabla de su ambiente.
 */
export const MARCA = new Uint8Array(ANCHO * ALTO);

/** Distancia del punto a la esquina más lejana de la pantalla: el radio que la cubre entera. */
export function radioTotal(cx: number, cy: number): number {
  const dx = Math.max(cx, ANCHO - 1 - cx), dy = Math.max(cy, ALTO - 1 - cy);
  return Math.ceil(Math.sqrt(dx * dx + dy * dy)) + 1;
}

/** Fundido tramado: `umbral` de cada 16 píxeles (0..16) pasan a ser los de `b`. */
export function fundir(l: Lienzo, b: Lienzo, umbral: number): void {
  const pa = l.pix, la = l.luz, pb = b.pix, lb = b.luz, marca = MARCA;
  for (let y = 0, i = 0; y < ALTO; y++) {
    const fila = (y & 3) * 4;
    for (let x = 0; x < ANCHO; x++, i++) {
      if (BAYER[fila + (x & 3)] < umbral) { pa[i] = pb[i]; la[i] = lb[i]; marca[i] = 1; } else marca[i] = 0;
    }
  }
}

/** Iris que abre: dentro del círculo se ve `b`; lo bordea un aro de 2 px de la clave `aro` (emisivo). */
export function irisAbre(l: Lienzo, b: Lienzo, cx: number, cy: number, r: number, aro: Color = 0): void {
  const pa = l.pix, la = l.luz, pb = b.pix, lb = b.luz, marca = MARCA;
  const r2 = r > 0 ? r * r : -1, e2 = r > 0 ? (r + 2) * (r + 2) : -1, v = color(aro) | EMISIVO;
  for (let y = 0, i = 0; y < ALTO; y++) {
    const dy = y - cy;
    for (let x = 0; x < ANCHO; x++, i++) {
      const dx = x - cx, d2 = dx * dx + dy * dy;
      marca[i] = 0;
      if (d2 <= r2) { pa[i] = pb[i]; la[i] = lb[i]; marca[i] = 1; } else if (d2 < e2 && v !== EMISIVO) pa[i] = v;
    }
  }
}

/**
 * Velo de un color puro (emisivo). Sin centro: parejo, `avance` (0..1) es la parte de píxeles tapados.
 * Con centro: un disco que crece desde (cx, cy) con una orilla tramada de 24 px, hasta cubrir todo.
 */
export function velo(l: Lienzo, c: Color, avance: number, cx?: number, cy?: number): void {
  const v = color(c) | EMISIVO, pix = l.pix;
  if (avance <= 0) return;
  if (cx === undefined || cy === undefined) {
    const umbral = Math.round(avance * 16);
    for (let y = 0, i = 0; y < ALTO; y++) {
      const fila = (y & 3) * 4;
      for (let x = 0; x < ANCHO; x++, i++) if (BAYER[fila + (x & 3)] < umbral) pix[i] = v;
    }
    return;
  }
  const r = avance * (radioTotal(cx, cy) + 24);
  for (let y = 0, i = 0; y < ALTO; y++) {
    const dy = y - cy, fila = (y & 3) * 4;
    for (let x = 0; x < ANCHO; x++, i++) {
      const dx = x - cx, falta = r - Math.sqrt(dx * dx + dy * dy);
      if (falta > 0 && (falta >= 24 || (falta / 24) * 16 > BAYER[fila + (x & 3)])) pix[i] = v;
    }
  }
}

/** Destello a pantalla completa (P6.10): velo parejo de fuerza 0..1. Con movimiento reducido no pinta. */
export function destello(l: Lienzo, c: Color, fuerza: number): void {
  if (!AJUSTES.reducido) velo(l, c, fuerza);
}

/** Escarcha que crece desde los bordes del vidrio; con `avance` = 1 cubre toda la pantalla. */
export function escarcha(l: Lienzo, avance: number): void {
  if (avance <= 0) return;
  const tope = Math.ceil(avance * 255), pix = l.pix, frio = FRIO, clave = FRIO_CLAVE;
  for (let i = 0, n = pix.length; i < n; i++) if (frio[i] <= tope) pix[i] = clave[i];
}

/**
 * Viñeta de recuerdo (acto VI): se ve un círculo de radio `r` con centro (cx, cy); alrededor la luz cae
 * tramada en `borde` px y más allá todo es negro. Para abrirla o cerrarla, anima `r` (hasta `radioTotal`).
 * Con `ry` es un óvalo de radios `r` (horizontal) y `ry` (vertical): el de V15 es
 * `vinetaRecuerdo(l, 103, 224, 100, 24, 140)`. El borde se estira en vertical en la misma proporción.
 */
export function vinetaRecuerdo(l: Lienzo, cx: number, cy: number, r: number, borde = 24, ry?: number): void {
  if (ry === undefined || ry === r || r <= 0 || ry <= 0) {
    vineta(l, cx, cy, r - borde, borde);
    iris(l, cx, cy, r);
    return;
  }
  // Lo mismo que `vineta` + `iris`, midiendo la distancia con la vertical encogida a r / ry.
  const pix = l.pix, luz = l.luz, k = r / ry, negro = color('k') | EMISIVO;
  const ri = r - borde, ri2 = ri > 0 ? ri * ri : 0, r2 = r * r, e2 = (r + 2) * (r + 2);
  for (let y = 0, i = 0; y < ALTO; y++) {
    const dy = (y - cy) * k, fila = (y & 3) * 4;
    for (let x = 0; x < ANCHO; x++, i++) {
      const dx = x - cx, d2 = dx * dx + dy * dy;
      if (d2 <= ri2) continue;
      const b = BAYER[fila + (x & 3)];
      if (d2 > r2 && !(d2 < e2 && b < 8)) { pix[i] = negro; continue; }
      const f = 4 - ((Math.sqrt(d2) - ri) / borde) * 4;
      let n = Math.floor(f);
      if ((f - n) * 16 > b) n++;
      if (n < 0) n = 0;
      if (n < luz[i]) luz[i] = n;
    }
  }
}

/** ¿Esta salida necesita el primer cuadro del plano siguiente? */
export function usaSiguiente(s: SalidaCine): boolean {
  return s.tipo === 'fundido' || (s.tipo === 'iris' && s.abre === true) || (s.tipo === 'blanco' && AJUSTES.reducido);
}

/**
 * Aplica sobre `l` (el plano que termina, ya dibujado) su salida al `avance` 0..1. `b` es el primer cuadro
 * del plano siguiente, o null si no hay o no hace falta. Devuelve true si mezcló píxeles de `b` (ver MARCA).
 */
export function aplicarSalida(l: Lienzo, b: Lienzo | null, s: SalidaCine, avance: number): boolean {
  const cx = s.cx ?? (ANCHO - 1) / 2, cy = s.cy ?? (ALTO - 1) / 2;
  switch (s.tipo) {
    case 'fundido':
      if (b) { fundir(l, b, Math.round(avance * 16)); return true; }
      velo(l, 'k', avance); return false;
    case 'iris':
      if (s.abre && b) { irisAbre(l, b, cx, cy, avance * radioTotal(cx, cy), s.clave ?? 0); return true; }
      iris(l, cx, cy, (1 - avance) * radioTotal(cx, cy) - 1, s.clave ?? 'k'); return false; // −1: cierra del todo
    case 'escarcha': escarcha(l, avance); return false;
    case 'blanco':
      if (AJUSTES.reducido && b) { fundir(l, b, Math.round(avance * 16)); return true; }
      velo(l, s.clave ?? 'w', avance, s.cx, s.cy); return false;
    case 'crema': velo(l, 'x', avance); return false;
    default: return false;
  }
}
