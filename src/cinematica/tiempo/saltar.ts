// Saltar la cinemática: hay que MANTENER 1,2 s (dedo, ratón, Espacio o Enter). Un toque corto no hace nada.
// Mientras se mantiene, un anillo de 11 px con dos triángulos se llena en el búfer, abajo a la derecha y
// dentro de la zona segura. Sin reloj propio: el reproductor le pasa el instante (ms) en cada llamada.
import { cuadro } from './linea_tiempo';
import { rect } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import { ANCHO as ANCHO_, type Fichas, type Lienzo } from '../nucleo/tipos';

const ANCHO = ANCHO_;
export const SALTAR_MS = 1200;
/** Centro del anillo en pantalla (su caja va de y 375 a 385: dentro de 56–392). */
export const ANILLO = { cx: 191, cy: 380, radio: 5 };

export interface Saltar {
  /** Empieza a contar (si ya contaba, no reinicia: sirve para la repetición de tecla). */
  pulsar(ahora: number): void;
  /** Deja de contar. Si no llegó al final, no pasa nada. */
  soltar(): void;
  /** ¿Hay algo pulsado? */
  activo(): boolean;
  /** 0..1: cuánto lleva del tiempo necesario. 0 si no hay nada pulsado. */
  avance(ahora: number): number;
  /** true UNA sola vez, cuando el avance llega a 1; después hay que soltar y volver a pulsar. */
  listo(ahora: number): boolean;
}

export function crearSaltar(ms = SALTAR_MS): Saltar {
  let desde = -1, gastado = false;
  const avance = (ahora: number): number => (desde < 0 ? 0 : Math.max(0, Math.min(1, (ahora - desde) / ms)));
  return {
    pulsar(ahora) { if (desde < 0) { desde = ahora; gastado = false; } },
    soltar() { desde = -1; gastado = false; },
    activo: () => desde >= 0,
    avance,
    listo(ahora) {
      if (gastado || avance(ahora) < 1) return false;
      gastado = true;
      return true;
    },
  };
}

const FONDO = emi('k'), APAGADO = emi('i'), LLENO = emi('w');

/**
 * Dibuja el anillo (pantalla, emisivo: se ve igual en todos los ambientes). El aro se llena en el sentido
 * del reloj desde arriba según `avance` 0..1; dentro, dos triángulos que apuntan a la derecha.
 */
export function anillo(l: Lienzo, avance: number): void {
  const { cx, cy, radio } = ANILLO, pix = l.pix;
  for (let dy = -radio; dy <= radio; dy++) {
    for (let dx = -radio; dx <= radio; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > 30) continue;                                   // fuera del disco (radio 5,5)
      let v = FONDO;
      if (d2 >= 21) {                                          // el aro
        let giro = Math.atan2(dx, -dy) / (2 * Math.PI);        // 0 arriba, crece en el sentido del reloj
        if (giro < 0) giro += 1;
        v = giro < avance ? LLENO : APAGADO;
      } else {
        const ancho = 3 - Math.abs(dy);                        // triángulos de 3 × 5: columnas −3..−1 y 1..3
        if (ancho > 0 && ((dx >= -3 && dx < -3 + ancho) || (dx >= 1 && dx < 1 + ancho))) v = LLENO;
      }
      pix[(cy + dy) * ANCHO + cx + dx] = v;
    }
  }
}

/** Láminas: `--ficha anillo --t 0,400,800,1199` (sobre la película) y `--ficha lupa --t 600` (ampliado ×16). */
export const FICHAS: Fichas = {
  anillo: (l, t) => { cuadro(90000, l); anillo(l, t / SALTAR_MS); },
  lupa: (l, t) => {
    cuadro(90000, l);
    anillo(l, t / SALTAR_MS);
    const copia = l.pix.slice();
    for (let y = 0; y < 13; y++) {
      for (let x = 0; x < 13; x++) {
        rect(l, x * 15 + 6, y * 15 + 100, 15, 15, copia[(ANILLO.cy - 6 + y) * ANCHO + ANILLO.cx - 6 + x]);
      }
    }
  },
};
