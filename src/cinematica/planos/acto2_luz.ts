// Luz del acto II (encargo V12b): la lumbre que se achica plano a plano, la claridad fría de la ventana y la
// sombra que se estira en la pared. Todo es función de lo que recibe: no guarda nada entre cuadros.
import { camX, camY, mascara } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import { ALTO, ANCHO, BAYER, type Lienzo, type Sprite } from '../nucleo/tipos';
import { lumbre, luzLumbre, type OpcionesLumbre } from '../efectos/lumbre';
import { HOGAR, HUECO_VENTANA } from '../escenarios/cabana';

/** Radio de la lumbre al empezar cada plano (los del guion: 60 en P2.2, 36 en P2.5) y tamaño de la llama. */
export const LUMBRE_2 = {
  'P2.2': { radio: 60, tamano: 1 }, 'P2.3': { radio: 52, tamano: 1 }, 'P2.5': { radio: 36, tamano: 0 },
  'P2.6': { radio: 32, tamano: 0 }, 'P2.7': { radio: 30, tamano: 0 },
} as const;
const LLAMA: OpcionesLumbre = { tamano: 1, chispas: 1 };

/** La penumbra azul (`base`), la lumbre del hogar con su radio y la llama. `inclina`: px que la llama se va hacia la puerta. */
export function lumbreFria(l: Lienzo, t: number, radio: number, tamano: number, base = 1, inclina = 0): void {
  luzBase(l, base);
  luzLumbre(l, HOGAR.x, HOGAR.y - 6, radio, t);
  LLAMA.tamano = tamano; LLAMA.chispas = tamano > 0 ? 1 : 0;
  lumbre(l, HOGAR.x + inclina, HOGAR.y, t, LLAMA);
}

/**
 * La claridad de la nieve que entra por la ventana y cae sobre la cama: fría, sin parpadeo, `nivel` 2 o 3. V15 B22: un
 * óvalo bajo y ancho tendido sobre la cama, tramado de punta a punta (no un disco con anillos que trepa por la pared).
 */
export function luzVentana(l: Lienzo, nivel = 3, radio = 64, vidrio = true): void {
  luzOvalo(l, HUECO_VENTANA.x + 26, HUECO_VENTANA.y + 152, radio, Math.round(radio * 0.45), nivel);
  if (vidrio) luzOvalo(l, HUECO_VENTANA.x + 17, HUECO_VENTANA.y + 25, 24, 30, 3);
}

/**
 * Luz oval de centro (x, y): `nivel` en el centro y 0 en el borde, tramada en todo el recorrido (Bayer sobre la caída
 * continua: sin escalones ni anillos). Solo sube la luz. Para caras (B1) y para charcos que no deben leerse como focos.
 */
export function luzOvalo(l: Lienzo, x: number, y: number, rx: number, ry: number, nivel: number): void {
  const ox = camX(l), oy = camY(l), mx = Math.floor(x) - ox, my = Math.floor(y) - oy, luz = l.luz;
  for (let sy = Math.max(0, my - ry); sy <= Math.min(ALTO - 1, my + ry); sy++) {
    for (let sx = Math.max(0, mx - rx); sx <= Math.min(ANCHO - 1, mx + rx); sx++) {
      const dx = (sx - mx) / rx, dy = (sy - my) / ry, d = dx * dx + dy * dy;
      if (d >= 1) continue;
      const f = nivel * Math.min(1, (1 - Math.sqrt(d)) * 2), e = Math.floor(f);
      const q = e + ((f - e) * 16 > BAYER[((sy + oy) & 3) * 4 + ((sx + ox) & 3)] ? 1 : 0), i = sy * ANCHO + sx;
      if (q > luz[i]) luz[i] = q;
    }
  }
}

/**
 * Sombra de pared estirada: la silueta de `s` con la base en `yBase` y la esquina izquierda en `x`, `ex` veces
 * más ancha y `ey` veces más alta (con decimales: así crece de cuadro en cuadro). Baja la luz `baja` niveles;
 * el borde va tramado. Solo toca filas por encima de `yTope` (la pared). `alza` < 1 agranda lo de arriba (la luz está
 * baja: lo que se alza crece más que las piernas). Va después de las luces.
 */
export function sombraEstirada(
  l: Lienzo, s: Sprite | string[], x: number, yBase: number, ex: number, ey: number, baja = 1, espejo = false, yTope = 330, alza = 1,
): void {
  const m = mascara(s), ox = camX(l), oy = camY(l), w = Math.round(m.w * ex), h = Math.round(m.h * ey), luz = l.luz;
  for (let v = 0; v < h; v++) {
    const sy = yBase - h + v - oy, f = Math.min(m.h - 1, Math.floor(m.h * (1 - Math.pow((h - v) / h, alza))));
    if (sy < 0 || sy >= ALTO || sy + oy >= yTope) continue;
    for (let u = 0; u < w; u++) {
      const sx = Math.floor(x) + u - ox, c = Math.min(m.w - 1, Math.floor(u / ex)), cc = espejo ? m.w - 1 - c : c;
      if (sx < 0 || sx >= ANCHO || m.pix[f * m.w + cc] === 0) continue;
      const orilla = cc === 0 || cc === m.w - 1 || f === 0 || m.pix[f * m.w + cc - 1] === 0 || m.pix[f * m.w + cc + 1] === 0
        || m.pix[(f - 1) * m.w + cc] === 0;
      const q = orilla && BAYER[((sy + oy) & 3) * 4 + ((sx + ox) & 3)] < 8 ? baja - 1 : baja, i = sy * ANCHO + sx;
      luz[i] = luz[i] > q ? luz[i] - q : 0;
    }
  }
}
