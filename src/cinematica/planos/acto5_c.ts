// Acto V (encargo V12e; montaje V15 lote 09), tercera parte: P5.3, bosque adentro. Cada papel lo despierta; arriba, en
// la nieve, su escopeta. El decorado es el de V15 B7: los troncos que tala (`TALAS`), las hojas dobladas que quedan a su
// pie (`PAPELES`), el listón que se mece y la escopeta, que deja de colgar cuando él la toma.
import { ALTO, ANCHO, BAYER, EMISIVO, type Lienzo } from '../nucleo/tipos';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { entre, mezcla, paso, suave } from '../nucleo/ruido';
import { chispas, luzDorada } from '../efectos/dorado';
import { astillas } from '../efectos/vaho_humo';
import { bosqueAdentro, ESCOPETA, hojaDoblada, PAPELES, sendaX, VIAJE, type OpcionesBosque } from '../escenarios/bosque_adentro';
import { lejos, type OpcionesLejos } from '../personajes/lejos';

// ── P5.3 · 6 s · L cenital ──────────────────────────────────────────────────────────────────────────
// Se ve: el leñador, viejo, sube por el bosque. A su paso tala, y de cada tronco salta un papel doblado que cae a su
//   pie; con cada papel, una chispa dorada entra en su pecho y le vuelve el color. El bosque cambia: verde, luego
//   árboles viejos con un listón amarillo atado a una rama, luego nieve y árboles blancos con cara. De una rama cuelga
//   una escopeta, la misma que colgaba sobre la puerta de la cabaña; él la descuelga y se la echa al hombro.
// Se entiende: cada carta lo despierta y lo lleva más adentro, hasta donde sigue el invierno; recupera lo suyo.
/**
 * Golpes (ms). Tres veces lo mismo: dos hachazos · del tajo salta una hoja doblada y cae al pie del tronco · de la
 * hoja, una chispa a su pecho · le vuelve un tercio del color · sigue subiendo. Luego la nieve: llega bajo la rama ·
 * alza los brazos (pausa) · la rama queda vacía: la escopeta la lleva al hombro · quieto, de espaldas, mirando al norte.
 */
export const G53 = {
  tala: [0, 1900, 3500], dura: 600, carta: 180, cae: 200, chispa: [380, 640], llega: 4840, descuelga: 5250, hacha: 110,
};
/** Dónde tala (sus pies, a la izquierda de cada tronco de `TALAS`) y dónde queda bajo la rama. */
export const PARADAS = [{ x: 122, y: 745 }, { x: 78, y: 521 }, { x: 100, y: 346 }, { x: ESCOPETA.x + 4, y: ESCOPETA.y + 44 }];
/** A qué altura de la pantalla va él mientras la cámara sube. */
const ALTURA = 262;
// FALTA: no hay leñador L canoso y erguido: la postura en 3 pasos del guion (encorvado → derecho) no se ve. Lo cuenta
// el color: el viejo L (`viejo: true`) y, encima, el mismo viejo sin teñir, que aparece por tercios con cada papel.
const EL: OpcionesLejos = { viejo: true }, VIVO: OpcionesLejos = { viejo: true, emisivo: true }, BOSQUE: OpcionesBosque = {};

/** Sus pies en el instante t: sube de parada en parada, con arranque y frenado suaves. */
const POS = { x: 0, y: 0, anda: false, tala: -1 };
function donde(t: number): void {
  const g = G53;
  POS.anda = false; POS.tala = -1;
  for (let i = 0; i < 3; i++) {
    const fin = g.tala[i] + g.dura, sig = i < 2 ? g.tala[i + 1] : g.llega;
    if (t < fin) { POS.x = PARADAS[i].x; POS.y = PARADAS[i].y; POS.tala = i; return; }
    if (t < sig) {
      const p = suave((t - fin) / (sig - fin)), y = mezcla(PARADAS[i].y, PARADAS[i + 1].y, p), orilla = Math.sin(p * Math.PI);
      POS.x = Math.round(mezcla(mezcla(PARADAS[i].x, PARADAS[i + 1].x, p), sendaX(y), orilla)); POS.y = Math.round(y); POS.anda = true;
      return;
    }
  }
  POS.x = PARADAS[3].x; POS.y = PARADAS[3].y;
}

/** Cuántos tajos tienen ya `t - tajo >= desde` (las hojas que ya cayeron; las chispas que ya entraron). Sin listas nuevas. */
function cuantas(t: number, desde: number): number {
  let n = 0;
  for (const a of G53.tala) if (t - a >= desde) n++;
  return n;
}

/** La hoja que va por el aire: salta del tajo (a la altura del hachazo) y cae, con un brinco, al pie del tronco. */
function hojaEnElAire(l: Lienzo, k: number, t: number): void {
  const e = t - G53.tala[k] - G53.carta;
  if (e < 0 || e >= G53.cae) return;
  const q = e / G53.cae, x0 = PARADAS[k].x + 12, y0 = PARADAS[k].y - 12, p = PAPELES[k];
  hojaDoblada(l, Math.round(mezcla(x0, p.x, q)), Math.round(mezcla(y0, p.y, q * q) - 6 * Math.sin(q * Math.PI)), (k & 1) === 1);
}

export function dibujarP53(l: Lienzo, t: number): void {
  const g = G53;
  donde(t);
  const x = POS.x, y = POS.y, i = POS.tala, cam = Math.max(VIAJE.a, Math.min(VIAJE.de, y - ALTURA)), n = cuantas(t, G53.chispa[1]);
  l.cam.y = cam;
  BOSQUE.escopeta = t < g.descuelga; BOSQUE.t = t; BOSQUE.papeles = cuantas(t, g.carta + g.cae);
  bosqueAdentro(l, BOSQUE);
  for (let k = 0; k < 3; k++) hojaEnElAire(l, k, t);
  // él: el viejo L apagado y, encima, el mismo sin teñir, que vuelve por tercios (una chispa, un tercio)
  const arma = t >= g.descuelga;
  const nombre = i >= 0 ? 'lenador_talar' : arma ? 'lenador_espaldas' : t >= g.llega ? 'lenador_disparo' : 'lenador_vistas';
  const cuadro = i >= 0 ? paso(t - g.tala[i], g.hacha, 2) : arma ? 0 : t >= g.llega ? 4 : POS.anda ? 3 + paso(t, 120, 2) : 3;
  EL.cuadro = cuadro;
  if (n < 3) lejos(l, nombre, x, y, EL);
  if (n > 0) { VIVO.cuadro = cuadro; VIVO.disuelve = n >= 3 ? 0 : 16 - n * 5; lejos(l, nombre, x, y, VIVO); }
  luzBase(l, 2);                                                // el bosque, apagado; la luz va con él
  luzRedonda(l, x, y - 8, 40);
  // arriba sigue el invierno de verdad: la nieve no es gris (deja de teñirse, con la orilla tramada)
  for (let sy = 0; sy < ALTO; sy++) {
    const d = (266 - (sy + cam)) / 3;
    if (d <= 0) break;
    for (let sx = 0, j = sy * ANCHO; sx < ANCHO; sx++, j++) if (l.pix[j] && BAYER[(sy & 3) * 4 + (sx & 3)] < d) l.pix[j] |= EMISIVO;
  }
  if (i >= 0) {
    const e = t - g.tala[i];
    if (e % (g.hacha * 2) >= g.hacha) astillas(l, x + 12, y - 12, (e % (g.hacha * 2)) - g.hacha, 4, 1);
  }
  for (let k = 0; k < 3; k++) {
    const e = t - g.tala[k], p = PAPELES[k];
    if (e >= g.chispa[0] && e < g.chispa[1]) chispas(l, p.x, p.y - 3, PARADAS[k].x, PARADAS[k].y - 9, entre(e, g.chispa[0], g.chispa[1]), t, 1);
    if (e >= g.chispa[1] && e < g.chispa[1] + 350) luzDorada(l, x, y - 9, t, e < g.chispa[1] + 180 ? 1 : 0);   // ya dentro: se apaga
  }
}
