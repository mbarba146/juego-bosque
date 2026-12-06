// Las 35 claves del juego numeradas, los 9 ambientes y sus tablas de color (tecnica-cinematica.md §4).
// Los colores se importan de src/render/paleta.ts: aquí no se inventa ninguno.
import { PAL2 } from '../../render/paleta';
import { EMISIVO, type Ambiente, type AmbienteId, type Color, type Lienzo } from './tipos';

/** Las 35 claves, en orden: el índice de una clave es su posición + 1 (0 = vacío). */
export const CLAVES: string[] = Object.keys(PAL2);
export const N_CLAVES = CLAVES.length;
export const NIVELES = 5;

const POR_CODIGO = new Uint8Array(128);
CLAVES.forEach((c, i) => { POR_CODIGO[c.charCodeAt(0)] = i + 1; });

/** Índice (1..35) de una clave; 0 si no existe ('.' y ' ' son transparentes). */
export function idx(clave: string): number {
  const c = clave.charCodeAt(0);
  return c < 128 ? POR_CODIGO[c] : 0;
}
/** Índice de una clave marcada como emisiva: `rect(l, x, y, w, h, emi('y'))`. */
export function emi(clave: string): number {
  return idx(clave) | EMISIVO;
}
/** Resuelve un `Color` (clave o índice) a índice. */
export function color(c: Color): number {
  return typeof c === 'number' ? c : idx(c);
}

/** Tabla de sustitución para `pegar(..., { remapa })`: `remapa({ e: 'd', b: 'z' })`. Créala fuera de `dibujar`. */
export function remapa(cambios: Record<string, string>): Uint8Array {
  const t = new Uint8Array(64);
  for (let i = 0; i < 64; i++) t[i] = i;
  for (const [de, a] of Object.entries(cambios)) t[idx(de)] = idx(a);
  return t;
}
/** Tabla que vuelve todo de una sola clave (siluetas): `siluetaDe('k')`. */
export function siluetaDe(clave: string): Uint8Array {
  return new Uint8Array(64).fill(idx(clave));
}

/** Valores de direccion-cinematica.md §3 (dominantes, sombra y acento de cada acto). */
export const AMBIENTES: Record<AmbienteId, Ambiente> = {
  claro:    { sombra: '#454a5a', tinte: '#c4d0e4', fuerza: 0.18, luzBase: 3 }, // presente: nieve, sombra azul gris F
  lumbre:   { sombra: '#3b2433', tinte: '#f09a4a', fuerza: 0.34, luzBase: 1 }, // acto I: cálido, sombra ciruela p
  helada:   { sombra: '#121a30', tinte: '#86a2d8', fuerza: 0.46, luzBase: 2 }, // acto II: azul b casi negro
  trato:    { sombra: '#1a1220', tinte: '#c0453f', fuerza: 0.36, luzBase: 1 }, // acto III: negro k y rojo d/e
  pintado:  { sombra: '#5d5a7e', tinte: '#b4ec6a', fuerza: 0.22, luzBase: 4 }, // acto IV: verdes demasiado limpios
  gris:     { sombra: PAL2.F, tinte: PAL2.i, fuerza: 0.82, luzBase: 3 },       // IV–V: un solo gris, sombra F y tinte i (V15 A2)
  nevado:   { sombra: '#1d3330', tinte: '#e4e9ee', fuerza: 0.30, luzBase: 3 }, // acto V: nieve j, sombra n
  ascua:    { sombra: '#0b0912', tinte: '#4a5aa0', fuerza: 0.50, luzBase: 0 }, // VI: negro y azul noche
  amanecer: { sombra: '#5d5a7e', tinte: '#f7c76a', fuerza: 0.32, luzBase: 3 }, // VII: dorado, sombra malva z
};
export const AMBIENTE_IDS = Object.keys(AMBIENTES) as AmbienteId[];

/** La clave que ningún ambiente tiñe: el amarillo de la bufanda. */
export const SIN_TINTE = 'y';

/** Cuánto se acerca cada nivel de luz (0..4) al color de sombra. Nivel 4 = color pleno. */
const HACIA_SOMBRA = [0.9, 0.7, 0.48, 0.24, 0];

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const claridad = (c: number[]): number => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
/** r, g, b → entero tal como lo lee un Uint32Array sobre un ImageData (bytes R, G, B, A). */
function abgr(r: number, g: number, b: number): number {
  return ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}

/** Colores puros de la paleta por índice (los usan los píxeles emisivos). El 0 (vacío) es `k`. */
export const PUROS = new Uint32Array(64);
PUROS.fill(abgr(...rgb(PAL2.k)));
CLAVES.forEach((c, i) => { PUROS[i + 1] = abgr(...rgb(PAL2[c])); });

/** Tabla de un ambiente: `tabla[nivel * 64 + índice]`. Se calcula una sola vez. */
export function crearTabla(a: Ambiente): Uint32Array {
  const tabla = new Uint32Array(NIVELES * 64);
  const som = rgb(a.sombra), tin = rgb(a.tinte), ct = claridad(tin) || 1, cs = claridad(som) || 1;
  for (let i = 0; i < 64; i++) {
    const clave = CLAVES[i === 0 || i > N_CLAVES ? 0 : i - 1]; // vacío y huecos: como `k`
    const base = rgb(PAL2[clave]);
    // Teñir conservando la claridad: el tinte, escalado a la claridad del color original. El amarillo de
    // Lucía (`y`) no se tiñe en ningún ambiente (V15 A1): solo baja con los niveles de luz.
    const k = claridad(base) / ct, fuerza = clave === SIN_TINTE ? 0 : a.fuerza;
    const c = base.map((v, j) => v + (Math.min(255, tin[j] * k) - v) * fuerza);
    // La sombra nunca aclara: para un color más oscuro que ella, se usa la sombra bajada a esa claridad.
    const q = Math.min(1, claridad(c) / cs);
    for (let n = 0; n < NIVELES; n++) {
      const s = HACIA_SOMBRA[n];
      tabla[n * 64 + i] = abgr(
        c[0] + (som[0] * q - c[0]) * s, c[1] + (som[1] * q - c[1]) * s, c[2] + (som[2] * q - c[2]) * s,
      );
    }
  }
  return tabla;
}

export const TABLAS = Object.fromEntries(
  AMBIENTE_IDS.map(id => [id, crearTabla(AMBIENTES[id])]),
) as Record<AmbienteId, Uint32Array>;

/**
 * Lienzo → RGBA. `salida` mide ancho × alto × 4 (el `data` de un ImageData o un Uint8ClampedArray propio).
 * Cada píxel sale de la tabla del ambiente según su nivel de luz; los emisivos, del color puro.
 * También acepta una tabla ya hecha (`crearTabla`) en vez del nombre.
 */
export function aRGBA(l: Lienzo, ambiente: AmbienteId | Uint32Array, salida: Uint8ClampedArray): void {
  const tabla = typeof ambiente === 'string' ? TABLAS[ambiente] : ambiente;
  const pix = l.pix, luz = l.luz, n = pix.length, puros = PUROS;
  const d = vista(salida);
  for (let i = 0; i < n; i++) {
    const p = pix[i];
    d[i] = p & 128 /* EMISIVO */ ? puros[p & 63] : tabla[luz[i] * 64 + (p & 63)];
  }
}

let ultima: Uint8ClampedArray | null = null;
let ultimaVista: Uint32Array = new Uint32Array(0);
/** Vista de 32 bits del búfer de salida; se guarda para no crear una por cuadro. */
function vista(salida: Uint8ClampedArray): Uint32Array {
  if (salida !== ultima) {
    ultima = salida;
    ultimaVista = new Uint32Array(salida.buffer, salida.byteOffset, salida.byteLength >> 2);
  }
  return ultimaVista;
}
