// Acto VII · El sur (encargo V12g), tercera parte: P7.5 (el conejo y el abrazo), en cerrado ×2 desde V15 (B19).
// P7.6 (la tumba; se van juntos; crema) está en acto7_d.ts y se reexporta desde aquí.
import { ALTO, ANCHO, BAYER, type Lienzo } from '../nucleo/tipos';
import { crearLienzo } from '../nucleo/bufer';
import { entre, mezcla, paso } from '../nucleo/ruido';
import { dibujar as detalleManos } from '../detalles/d_conejo_manos';
import { acercar } from '../nucleo/zoom';
import { reencuentro, type Fase, type OpcionesDuo } from '../personajes/familia_duos';
import { luzSur, sur, SUR } from './acto7_b';

export { dibujarP76, G76, GRUA_76 } from './acto7_d';

// ── P7.5 · 6 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: el hombre le ofrece el conejo de madera en la palma abierta. Ella, con las dos manos, le cierra los
//   dedos sobre el conejo. Se abrazan; la punta de la bufanda amarilla queda sobre el hombro de él. En la nieve,
//   sus dos sombras largas se juntan en una.
// Se entiende: padre e hija se reencuentran; el conejo se queda con él.
/**
 * Golpes (ms): él alza el conejo en la palma (3 cuadros) · PAUSA · la imagen se encadena al DETALLE de las manos
 * (1,5 s: ella le cierra los dedos en 4 cuadros y asienta) y vuelve, ya con el puño cerrado · PAUSA · el abrazo
 * en 6 cuadros, con un asentamiento de 1 px · se quedan abrazados; las dos sombras ya son una.
 */
export const G75 = { ofrece: 150, detalle: [1000, 1250], vuelve: [2750, 3000], abrazo: 3350, cuadro: 130, asienta: [4200, 4330], junta: [3350, 4600] };
/** V15 (B19): todo el plano en cerrado ×2 entre los dos (P7.3 ya situó el sitio), cabezas hacia y 190 de pantalla. */
export const CERRADO_75 = { cx: 98, cy: 328 };
const DUO: OpcionesDuo = {};
const AUX: Lienzo = crearLienzo();

/** Encadenado tramado dentro del plano (no es un corte): `umbral` de cada 16 píxeles pasan a ser los de `b`. */
function encadena(l: Lienzo, b: Lienzo, umbral: number): void {
  for (let y = 0, i = 0; y < ALTO; y++) {
    const fila = (y & 3) * 4;
    for (let x = 0; x < ANCHO; x++, i++) if (BAYER[fila + (x & 3)] < umbral) { l.pix[i] = b.pix[i]; l.luz[i] = b.luz[i]; }
  }
}

export function dibujarP75(l: Lienzo, t: number): void {
  const g = G75, d = Math.min(entre(t, g.detalle[0], g.detalle[1]), 1 - entre(t, g.vuelve[0], g.vuelve[1]));   // cuánto detalle (0..1)
  if (d < 1) {
    const k = Math.floor((t - g.abrazo) / g.cuadro), abraza = t >= g.abrazo;
    const fase: Fase = abraza ? 'abrazo' : t >= g.detalle[1] ? 'cerrar' : 'ofrecer';
    const cuadro = abraza ? Math.min(5, k) : fase === 'cerrar' ? 3 : Math.min(2, Math.floor(t / g.ofrece));
    const y = SUR.y + (t >= g.asienta[0] && t < g.asienta[1] ? 1 : 0);
    // las sombras: dos bandas paralelas con nieve en medio que, tras el abrazo, se funden en una sola
    const ex = SUR.el + (abraza ? Math.round(mezcla(27, 16, Math.min(1, k / 5))) : 27), junta = entre(t, g.junta[0], g.junta[1]);
    sur(l, SUR.el, Math.round(mezcla(ex, SUR.el + 3, junta)));
    DUO.vaiven = paso(t, 260, 4);
    reencuentro(l, SUR.el, y, fase, cuadro, DUO);
    luzSur(l, t, ex);
    acercar(l, CERRADO_75.cx, CERRADO_75.cy);
  }
  if (d > 0) {
    detalleManos(AUX, t - g.detalle[1] + 100);
    if (d >= 1) { l.pix.set(AUX.pix); l.luz.set(AUX.luz); } else encadena(l, AUX, Math.round(d * 16));
  }
}
