// Fichas de lámina de la estampa, la ceniza, la niebla, los destellos y la pintura verde (encargo V10).
import { elipse, limpiar, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { exterior, HOGAR, interior, type EstadoExterior, type EstadoInterior } from '../escenarios/cabana';
import { agua, ceniza, chorro, destelloDisparo, lagrima, niebla } from './ceniza_niebla';
import { luzDorada } from './dorado';
import { destelloDorado, estampa, fuenteFija } from './estampa';
import { claro } from './fichas_b';
import { lumbre } from './lumbre';
import { apagarVerde, pintarVerde } from './pintura';

const CUARTO: EstadoInterior = { t: 0, afuera: 'atardecer' };
const NEVADO: EstadoExterior = { tiempo: 'ventisca', t: 0, carbonera: false };
const CERRADO = { x: 58, y: 262, w: 92, h: 92 };
const MANOS = { x: 80, y: 296, w: 46, h: 46 };

/** Fuente de prueba (hasta que existan P1.3–P1.5): un hombre arrodillado le da un conejo a una niña, junto a la lumbre. */
export function fuentePrueba(l: Lienzo): void {
  limpiar(l);
  interior(l, CUARTO);
  rect(l, 62, 318, 20, 30, 'e'); rect(l, 60, 340, 30, 10, 'b'); elipse(l, 72, 308, 8, 9, 's');      // el hombre, de rodillas
  rect(l, 63, 297, 18, 7, 'c'); rect(l, 66, 310, 12, 8, 'c'); rect(l, 80, 322, 16, 5, 'e'); rect(l, 94, 322, 5, 5, 's');
  rect(l, 120, 322, 14, 22, 'A'); rect(l, 122, 344, 10, 6, 'b'); elipse(l, 127, 313, 7, 7, 's');       // la niña
  rect(l, 120, 304, 14, 5, 'c'); rect(l, 119, 320, 16, 4, 'y'); rect(l, 110, 325, 12, 4, 'A'); rect(l, 107, 325, 4, 4, 's');
  elipse(l, 102, 320, 5, 4, 'c'); rect(l, 99, 310, 2, 7, 'm'); rect(l, 103, 311, 2, 6, 'c'); rect(l, 104, 319, 1, 1, 'k');   // el conejo (nogal)
  lumbre(l, HOGAR.x, HOGAR.y, 0);
  luzBase(l, 1);
  luzRedonda(l, HOGAR.x, HOGAR.y - 8, 60);
  luzRedonda(l, 102, 322, 46);                                         // un foco sobre lo que importa: así se lee en la estampa
}

export const FICHAS_E: Fichas = {
  /**
   * t = 0 la fuente; 1 estampas de radio 48 (plano entero), 48 (recorte cerrado), 24, 14 y 8 sobre negro y
   * nieve; 2 destello entero; 3 destello a media fuerza sobre el claro; 4 y 5 recorte de las manos.
   */
  estampa(l, t) {
    const f = fuenteFija('prueba', fuentePrueba), i = Math.floor(t);
    if (i === 0) { l.pix.set(f.pix); l.luz.set(f.luz); return; }
    if (i === 2 || i === 3) { claro(l); destelloDorado(l, f, i === 2 ? 1 : 0.5, false); return; }
    limpiar(l, 'k'); rect(l, 0, 224, 207, 224, 'j');
    if (i >= 4) { estampa(l, 103, 110, 60, f, 0, MANOS); estampa(l, 60, 320, 24, f, 0, MANOS); estampa(l, 150, 320, 14, f, 250, MANOS); return; }
    estampa(l, 54, 60, 48, f, 0); estampa(l, 152, 150, 48, f, 0, CERRADO);
    estampa(l, 40, 290, 24, f, 0, CERRADO); estampa(l, 100, 290, 14, f, 250, CERRADO); estampa(l, 140, 290, 8, f, 0, CERRADO);
    estampa(l, 40, 390, 24, f, 0, MANOS); estampa(l, 100, 390, 14, f, 250, MANOS); luzDorada(l, 140, 390, 0, 2);
  },
  /** P6.11: la figura se vuelve ceniza que se va a la izquierda (t / 3000 = avance). */
  ceniza(l, t) {
    claro(l);
    rect(l, 0, 0, 207, 448, 'j'); tramado(l, 0, 300, 207, 148, 'j', 'a', 5);
    const p = t / 3000;
    elipse(l, 120, 300, 24, 5, 'G');
    if (p < 0.55) { tramado(l, 110, 258 + p * 40, 20, 42 - p * 40, '.', 'k', 16 - p * 20); }
    ceniza(l, 120, 300, p, t, 30, 20, 42);
  },
  /** P4.4 y P7.2: niebla de 3 bandas; se abre alrededor de x = 120 (t 0..2000) y luego se disuelve en 6 pasos. */
  niebla_abre(l, t) {
    limpiar(l, 'g');
    rect(l, 0, 0, 207, 180, 'Q'); rect(l, 0, 300, 207, 148, 'l');
    for (let i = 0; i < 7; i++) rect(l, 6 + i * 31, 80, 8, 220, 'c');
    rect(l, 115, 262, 10, 38, 'e'); elipse(l, 120, 256, 5, 6, 's');
    const paso = t <= 2000 ? 0 : Math.min(6, Math.floor((t - 2000) / 300));
    niebla(l, 120, 330, t, { abreX: 120, abre: Math.min(20, t / 100), densidad: 1 - paso / 6, desdeX: 30 });
  },
  /** Destello del disparo (t = ms desde el tiro; a la derecha, con movimiento reducido), lágrima y agua del vaso. */
  destellos(l, t) {
    limpiar(l, 'F');
    rect(l, 0, 150, 207, 298, 'p');
    rect(l, 30, 78, 50, 4, 'k'); destelloDisparo(l, 81, 80, t, 1, false);
    rect(l, 120, 78, 30, 4, 'k'); destelloDisparo(l, 151, 80, t, 1, true);
    luzBase(l, 2); destelloDisparo(l, 81, 80, t, 1, false);
    rect(l, 30, 190, 40, 50, 's'); rect(l, 40, 204, 8, 4, 'k');
    lagrima(l, 44, 209, t / 600, 22);
    rect(l, 110, 180, 3, 60, 'a'); rect(l, 150, 180, 3, 60, 'a'); rect(l, 110, 240, 43, 3, 'a');
    agua(l, 113, 182, 37, 58, Math.min(0.8, t / 600), t);
    if (t < 520) chorro(l, 128, 150, 240 - Math.min(0.8, t / 600) * 58, t, 3);
    rect(l, 30, 300, 6, 30, 'a'); rect(l, 60, 300, 6, 30, 'a'); agua(l, 36, 300, 24, 30, 0.6, t); chorro(l, 46, 270, 312, t, 2, 0.4);
  },
  /** P3.10: el verde avanza como una mano de pintura (t / 2000); después (t > 2500) se apaga desde la izquierda. */
  pintura(l, t) {
    limpiar(l);
    NEVADO.t = t; exterior(l, NEVADO);
    pintarVerde(l, Math.min(1, t / 2000));
    if (t > 2500) apagarVerde(l, (t - 2500) / 8);
  },
};
