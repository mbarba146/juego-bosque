// Luz del acto I (encargo V12a): la lumbre de la cabaña y el "teatro de sombras" de la pared.
// Las figuras se pintan otra vez, en silueta, en un lienzo auxiliar (uno solo, del módulo); `sombras` proyecta
// esa silueta ampliada ×2 sobre la pared, alejándose del hogar, y le baja la luz con el borde tramado.
import { crearLienzo } from '../nucleo/bufer';
import { siluetaDe } from '../nucleo/paleta_cine';
import { ALTO, ANCHO, BAYER, type Lienzo } from '../nucleo/tipos';
import { lumbre, luzLumbre, type OpcionesLumbre } from '../efectos/lumbre';
import { HOGAR, PARED_Y, SUELO_Y } from '../escenarios/cabana';

export const AUX: Lienzo = crearLienzo();
export const SILUETA = siluetaDe('k');
/** Franja del lienzo auxiliar donde caben las figuras de pie (pies en `SUELO_Y`). */
const Y0 = SUELO_Y - 66, ALTO_F = 68;

/** Vacía la franja de las figuras del lienzo auxiliar. Llámala antes de pintar las siluetas. */
export function limpiaAux(): void {
  AUX.pix.fill(0, Y0 * ANCHO, (Y0 + ALTO_F) * ANCHO);
  AUX.cam.x = 0; AUX.cam.y = 0; AUX.par = 1;
}

/**
 * Proyecta en la pared lo pintado en `AUX`: la silueta se ensancha `abre` veces alejándose del hogar y sube
 * el doble de su altura sobre el piso. Solo oscurece la pared (y < `PARED_Y`), `baja` niveles; borde tramado.
 */
export function sombras(l: Lienzo, baja = 2, abre = 1.15, techo = 96): void {
  const luz = l.luz, a = AUX.pix, oy = Math.round(l.cam.y);
  for (let y = techo; y < PARED_Y; y++) {
    const sy = y - oy, fy = SUELO_Y - ((PARED_Y - y) >> 1) - 1;          // fila de la figura que cae aquí
    if (fy < Y0 || sy < 0 || sy >= ALTO) continue;
    const fila = fy * ANCHO, b = (sy & 3) * 4;
    for (let sx = 0; sx < ANCHO; sx++) {
      const u = HOGAR.x + Math.round((sx - HOGAR.x) / abre);
      if (u < 1 || u >= ANCHO - 1 || a[fila + u] === 0 || a[y * ANCHO + sx] !== 0) continue;   // no sobre las propias figuras
      const orilla = a[fila + u - 1] === 0 || a[fila + u + 1] === 0 || a[fila - ANCHO + u] === 0;
      const i = sy * ANCHO + sx, q = orilla && BAYER[b + (sx & 3)] < 8 ? baja - 1 : baja;
      luz[i] = luz[i] > q ? luz[i] - q : 0;
    }
  }
}

const LLAMA: OpcionesLumbre = { tamano: 2 };
/** La lumbre del hogar con su luz: `radio` del guion (110 en P1.2), base 1 (el ambiente `lumbre`). */
export function lumbreHogar(l: Lienzo, t: number, radio: number, tamano = 2, base = 1): void {
  LLAMA.tamano = tamano;
  l.luz.fill(base);
  luzLumbre(l, HOGAR.x, HOGAR.y - 8, radio, t);
  lumbre(l, HOGAR.x, HOGAR.y, t, LLAMA);
}
