// Mapa de la escarcha (P1.5): para cada píxel, en qué momento (0..255) lo alcanza el hielo que crece desde
// los bordes, y de qué clave queda. Se calcula una sola vez al cargar; es fijo (no depende de t).
// V15 B2: agujas largas y finas que se adelantan desde los bordes, y relleno LISO (`j`) detrás; sin grano.
// Solo el eje de cada aguja (`x`) y una veta suave (`q`) rompen el plano: se leen como cristales, no como estática.
import { emi } from '../nucleo/paleta_cine';
import { azar, ruido1 } from '../nucleo/ruido';
import { ALTO, ANCHO } from '../nucleo/tipos';

export const FRIO = new Uint8Array(ANCHO * ALTO);
export const FRIO_CLAVE = new Uint8Array(ANCHO * ALTO);

const LISO = emi('j'), EJE = emi('x'), VETA = emi('q');
const MEDIO = (ANCHO - 1) / 2;
/** Cada cuántos px nace una aguja a lo largo del borde, su largo (mín. + azar) y su medio ancho en la base. */
const PASO = 9, LARGO_MIN = 26, LARGO_AZAR = 74, MEDIO_ANCHO = 3.2;
const MAX_ADELANTO = LARGO_MIN + LARGO_AZAR;

/** Cuánto se adelanta al frente el píxel a profundidad `d` y posición `s` del borde `b`; y si cae en un eje. */
let enEje = false;
function adelanto(b: number, s: number, d: number): number {
  let mejor = 0;
  enEje = false;
  const c0 = Math.floor(s / PASO);
  for (let c = c0 - 3; c <= c0 + 3; c++) {
    const n = b * 1000 + c;
    const largo = LARGO_MIN + azar(21, n) * azar(22, n) * LARGO_AZAR * 1.6; // muchas cortas, pocas muy largas
    const sesgo = (azar(23, n) - 0.5) * 0.5;                                // no todas salen a escuadra
    const lado = Math.abs(s - (c * PASO + azar(24, n) * PASO) - sesgo * d);
    if (lado >= MEDIO_ANCHO) continue;
    const a = Math.min(MAX_ADELANTO, largo) * (1 - lado / MEDIO_ANCHO);
    if (a > mejor) { mejor = a; enEje = lado < 0.5; }
  }
  return mejor;
}

for (let y = 0; y < ALTO; y++) {
  for (let x = 0; x < ANCHO; x++) {
    // Distancia al borde más cercano, qué borde es (0 izq., 1 der., 2 arriba, 3 abajo) y posición a lo largo de él.
    const dx = Math.min(x, ANCHO - 1 - x), dy = Math.min(y, ALTO - 1 - y);
    const d = Math.min(dx, dy);
    const b = dx < dy ? (x < MEDIO ? 0 : 1) : y < ALTO / 2 ? 2 : 3, s = dx < dy ? y : x;
    // El frente liso ondula despacio; las agujas se le adelantan.
    const onda = ruido1(11 + b, s / 23) * 14;
    const a = Math.max(onda, adelanto(b, s, d));
    const v = (d - a + MAX_ADELANTO) / (MEDIO + MAX_ADELANTO);
    const i = y * ANCHO + x;
    FRIO[i] = Math.max(0, Math.min(255, Math.floor(v * 255)));
    // Vetas: rayas finas paralelas al borde, a trozos, que siguen la onda del frente.
    const veta = (Math.round(d - onda) % 17 === 0) && ruido1(31 + b, s / 9 + d) > 0.72;
    FRIO_CLAVE[i] = enEje ? EJE : veta ? VETA : LISO;
  }
}
