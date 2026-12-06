// Acto VII · El sur (encargo V12g), segunda parte: P7.3 (afuera amanece y ella lo espera) y P7.4 (en su ojo, la
// niña se vuelve la mujer). Lo común del afuera M (dónde se paran los dos, la nieve lisa, sus sombras, el
// contraluz y el vaho con contorno) lo usa también P7.5. V15 lote 11 (B19): los dos en cerrado ×2.
import type { Lienzo } from '../nucleo/tipos';
import { crearLienzo, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { color } from '../nucleo/paleta_cine';
import { entre, mezcla, paso } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { filoAntes, filoDorado } from '../efectos/dorado';
import { vaho, type OpcionesVaho } from '../efectos/vaho_humo';
import { dibujar as detalleOjo, type OpcionesOjo } from '../detalles/d_ojo';
import { mancha } from '../escenarios/cabana_exterior';
import { afueraM, arbolReal, PISO_SUR, SOL_M } from '../escenarios/purgatorio';
import { anclasFamilia, luciaAdulta, type OpcionesAdulta } from '../personajes/familia';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { objeto, pajaro } from '../personajes/objetos_2';
import { puntos } from './acto7_d';

/**
 * Donde se detiene él al salir de entre los árboles, y donde espera ella (y hasta dónde da su paso). V15: los pies
 * bajan 14 px, del camino a la nieve lisa de delante, para que las sombras se lean (sobre el camino no se veían).
 */
export const SUR = { el: 84, ella0: 142, ella: 128, y: PISO_SUR + 18 };
/**
 * Zonas del filo (pantalla): él y el frente de ella, solo de los hombros abajo (en la cara, a ×2, el filo se leía
 * como unas gafas amarillas); y la espalda de ella, entera (pelo incluido). En medio del abrazo no (salpicaba).
 */
const IZQ = { x: 0, y: SUR.y - 44, w: 0, h: 41 }, DER = { x: 0, y: 0, w: 207, h: SUR.y - 3 };

/**
 * Sombra de una figura con el sol bajo, a la derecha y algo detrás: va hacia la izquierda Y hacia la cámara
 * (baja 1 px cada 3), así que dos personas separadas echan dos bandas paralelas con nieve en medio, y al
 * abrazarse se funden en una. `ancho` se adelgaza hacia la punta.
 */
export function sombraFigura(l: Lienzo, x: number, y: number, ancho: number, largo: number): void {
  for (let k = 0; k < largo; k++) {
    const w = Math.max(2, Math.round(ancho * (1 - (k / largo) * 0.5)));
    tramado(l, x - k, y + Math.floor(k / 3) - (w >> 1), 1, w, '.', 'z', k > largo - 10 ? 7 : 12);
  }
}

/** El afuera M con la nieve lisa donde están y las sombras de los dos (pies en `x1` y `x2`). Luego las figuras y `luzSur`. */
export function sur(l: Lienzo, x1: number, x2: number, largo = 52): void {
  afueraM(l);
  mancha(l, 92, SUR.y + 9, 104, 13, 'j', 15); mancha(l, 70, SUR.y + 16, 70, 6, 'x', 6);      // nieve lisa: tapa camino y parches
  sombraFigura(l, x1 - 2, SUR.y, 6, largo); sombraFigura(l, x2 - 2, SUR.y, 6, largo);
  filoAntes(l);                                                                              // desde aquí, lo que se pinte lleva filo de sol
}
/** Tras las figuras: la luz (el sol bajo, a la derecha, es lo más claro), el filo dorado de contraluz y las motas (puntos). */
export function luzSur(l: Lienzo, t: number, ex: number): void {
  luzBase(l, 3);
  luzRedonda(l, SOL_M.x, SOL_M.y, 150);
  IZQ.w = ex - 5; DER.x = ex + 6;
  filoDorado(l, 1, false, IZQ); filoDorado(l, 1, false, DER);
  puntos(l, t);
}

const AUX: Lienzo = crearLienzo();
const CONTORNO = color('i');
/**
 * El vaho con fondo oscuro propio (V15): un contorno `i` de 1 px que sigue a la nube (no el halo tramado de
 * `fondo`, que salía dentado). Se pinta en un lienzo auxiliar y se calca, con su contorno, en la caja (x ± 24, y ± 14).
 */
export function vahoContorno(l: Lienzo, x: number, y: number, t: number, o: OpcionesVaho): void {
  const x0 = Math.max(1, x - 24), x1 = Math.min(206, x + 24), y0 = Math.max(1, y - 16), y1 = Math.min(447, y + 8), W = 207;
  for (let yy = y0 - 1; yy <= y1; yy++) AUX.pix.fill(0, yy * W + x0 - 1, yy * W + x1 + 1);
  vaho(AUX, x, y, t, o);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0, i = yy * W + x0; xx < x1; xx++, i++) {
      if (AUX.pix[i] !== 0) continue;
      if (AUX.pix[i - 1] !== 0 || AUX.pix[i + 1] !== 0 || AUX.pix[i - W] !== 0 || AUX.pix[i + W] !== 0) l.pix[i] = CONTORNO;
    }
  }
  for (let yy = y0; yy < y1; yy++) for (let i = yy * W + x0, f = yy * W + x1; i < f; i++) if (AUX.pix[i] !== 0) { l.pix[i] = AUX.pix[i]; l.luz[i] = AUX.luz[i]; }
}

// ── P7.3 · 6 s · L → M lateral, exterior ───────────────────────────────────────────────────────────
// Se ve: amanece sobre un campo con nieve que se derrite. Los árboles son distintos entre sí y un pájaro vuela
//   libre, sin repetirse. Al borde del bosque espera una mujer joven de abrigo gris y bufanda amarilla; su vaho
//   es fuerte y parejo. El hombre sale de entre los árboles. Ella da un paso; él se detiene y la mira de frente.
// Se entiende: afuera el mundo es real, y ella lo estaba esperando; por primera vez él la mira.
/**
 * Golpes (ms): el campo en general, ella espera (vaho cada 900 ms), el pájaro arranca · él asoma entre los troncos ·
 * CERRADO ×2 sobre los dos (F1) · él entra y se detiene al verla · ella da un paso · manos al pecho (3 cuadros) · se miran.
 */
export const G73 = { sale: [500, 2600], cerrado: 1500, paso: [3100, 3600], manos: [3750, 3900, 4050] };
/** El punto del cerrado: entre los dos, con las cabezas hacia y 190 de pantalla y los pies hacia y 300. */
export const CERRADO_73 = { cx: 107, cy: 328 };
const EL: OpcionesLenador = { edad: 'erguido' };
const ELLA: OpcionesAdulta = { espejo: true };
const ALIENTO: OpcionesVaho = { intervalo: 900, fuerza: 2, dir: -1 };

export function dibujarP73(l: Lienzo, t: number): void {
  const g = G73;
  const da = entre(t, g.paso[0], g.paso[1]), ex = Math.round(mezcla(SUR.ella0, SUR.ella, da));
  const s = entre(t, g.sale[0], g.sale[1]), x = Math.round(mezcla(SUR.el - 100, SUR.el, s));
  sur(l, x, ex);
  // el pájaro: un solo vuelo, bajo, que cruza el cuadro cerrado por encima de ellos y se pierde hacia el sol
  const v = entre(t, 200, 5600);
  if (v > 0 && v < 1) pajaro(l, Math.round(mezcla(-10, 215, v)), Math.round(262 - 26 * Math.sin(v * 2.6) + 5 * Math.sin(v * 9)), paso(t, 140, 3));
  // ella: espera; da un paso; manos al pecho
  if (da > 0 && da < 1) { ELLA.pose = 'caminar'; ELLA.cuadro = paso(t - g.paso[0], 125, 4); }
  else if (t >= g.manos[0]) { ELLA.pose = 'manos_pecho'; ELLA.cuadro = t < g.manos[1] ? 0 : t < g.manos[2] ? 1 : 2; }
  else { ELLA.pose = 'de_pie'; ELLA.cuadro = 0; }
  ELLA.punta = paso(t, 320, 3);
  luciaAdulta(l, ex, SUR.y, ELLA);
  const a = anclasFamilia('adulta', ex, SUR.y, ELLA), bx = a.ojoX - 6, by = a.ojoY + 4;
  // él: sale de entre los árboles con el conejo; al verla se detiene
  if (s > 0) {
    EL.pose = s < 1 ? 'caminar' : 'de_pie'; EL.cuadro = s < 1 ? paso(t - g.sale[0], 110, 8) : 0; EL.ojos = s < 1 ? undefined : 'angustia';
    lenador(l, x, SUR.y, EL);
    const m = anclasLenador(x, SUR.y, EL);
    objeto(l, 'conejo', m.palmaX, m.palmaY);
  }
  arbolReal(l, 44, 343, 9, 250, 0, 431); arbolReal(l, -8, 352, 24, 470, 0, 439);      // sale de DETRÁS de estos troncos
  luzSur(l, t, ex);
  vahoContorno(l, bx, by, t, ALIENTO);
  if (t >= g.cerrado) acercar(l, CERRADO_73.cx, CERRADO_73.cy);
}

// ── P7.4 · 5 s · D ─────────────────────────────────────────────────────────────────────────────────
// Se ve: en el ojo del hombre se refleja una niña de trenzas con bufanda amarilla. El reflejo cambia despacio,
//   en el mismo sitio y con la misma bufanda, a la mujer que tiene enfrente. Se le llena el ojo de agua y cae
//   una lágrima.
// Se entiende: la reconoce: la niña y la mujer son la misma.
/** Golpes: los de `TIEMPOS_OJO.reflejo` (V11b): la niña 1,5 s · encadenado de 1,5 s a la mujer · el agua · la lágrima en 5 cuadros. */
const OJO: OpcionesOjo = { guion: 'reflejo', sol: 1 };

export function dibujarP74(l: Lienzo, t: number): void {
  detalleOjo(l, t, OJO);
}
