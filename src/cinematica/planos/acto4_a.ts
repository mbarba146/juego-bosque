// Acto IV (encargo V12d; P4.1 reencuadrada en V15 lote 09), primera parte: P4.1 (el bosque copiado) y P4.4 (la niña se va).
import { ALTO, ANCHO, type Lienzo } from '../nucleo/tipos';
import { capa, punto, rect, tramado } from '../nucleo/bufer';
import { acercar } from '../nucleo/zoom';
import { luzBase } from '../nucleo/luz';
import { siluetaDe } from '../nucleo/paleta_cine';
import { azar, entre, mezcla, paso } from '../nucleo/ruido';
import { exterior, PUERTA_EXT, SENDA_Y, type EstadoExterior } from '../escenarios/cabana';
import { casa, humo, TEMAS } from '../escenarios/cabana_exterior';
import { arbolCara, type OpcionesArbol } from '../personajes/arbol_cara';
import { lejos, type OpcionesLejos } from '../personajes/lejos';
import { objeto, pajaro } from '../personajes/objetos_2';
import { astillas } from '../efectos/vaho_humo';
import { CONEJO, MOSTRADOR, niebla, POSTE, puesto, type EstadoPuesto, type Quien } from '../escenarios/purgatorio';
import { luciaNina, type OpcionesNina } from '../personajes/familia';
import { lenador, type OpcionesLenador } from '../personajes/lenador';

// ── P4.1 · 5 s · L lateral, exterior ───────────────────────────────────────────────────────────────
// Se ve: la puerta de la cabaña se abre y salen el hombre y la niña de la mano. El bosque está verde y con
//   sol, pero los árboles de la izquierda son el reflejo exacto de los de la derecha, y dos pájaros cruzan el
//   cielo repitiendo el mismo vuelo. Donde estaba el montículo con la cruz solo hay pasto; la niña mira ese
//   lugar. Al fondo, entre los troncos, un árbol blanco con una cara, y un instante, una silueta negra.
// Se entiende: el bosque parece el mismo pero es una copia; algo los vigila.
/**
 * Golpes (ms): puerta cerrada · se abre · salen de la mano y bajan la senda · se paran · ella voltea, se suelta y da unos
 * pasos hacia donde estuvo la tumba; mira el pasto · V15 corta B: CORTE a cerrado ×2 sobre él (lo más contrastado del
 * cuadro: camisa roja y su sombra) y, entre los troncos, la silueta, quieta, que lo vigila casi 2 s y se retira.
 */
export const G41 = { abre: 500, salen: [700, 2000], voltea: 2100, sola: [2200, 2700], corte: 2800, silueta: [2800, 4600], vuelo: 1500 };
/** El cerrado ×2 (pantalla): él abajo a la izquierda; la silueta, a media altura a la derecha, ante la leña de la cabaña. */
export const CERRADO_41 = { x: 150, y: 335 };
const COPIA: EstadoExterior = { tiempo: 'copiado', t: 0, puerta: false, lena: 0 };
/** La silueta, gris pizarra (no negro puro): se lee como alguien entre los troncos, pero él resalta más. */
const EL: OpcionesLejos = {}, ELLA: OpcionesLejos = {}, NEGRO: OpcionesLejos = { remapa: siluetaDe('F') };
const CARA: OpcionesArbol = { fondo: true, cara: 1 };
/** Donde se paran: él en la senda, ella a su izquierda, del lado donde estuvo la tumba. */
export const PADRE_41 = { x: 112, y: SENDA_Y + 6 }, NINA_41 = { x: 97, y: SENDA_Y + 7 };   // V15 A16: 2 px más arriba (zona segura con la cámara baja)
/**
 * El árbol con cara, detrás de la cabaña (asoma la cara sobre el tejado, lejos de la carbonera), y la silueta, entre
 * los troncos del fondo (y, en espejo, nada: es lo único que no se repite).
 */
export const VIGIA = { arbol: { x: 104, y: 258 }, negro: { x: 176, y: 301 } };
/** V15 A16: la cámara baja 64 px: la cabaña queda abajo, como al abrir P1.1. Desde la orilla, el pasto tapa el arroyo. */
export const CAM_41 = -64;
const ORILLA_41 = 341, COPIADO = TEMAS.copiado;

/**
 * V15 corta B: la leña junto a la cabaña, en montón de leños tumbados (la pila de `exterior`, testas en rejilla entre
 * dos estacas, en el cerrado ×2 se leía como una fila de "8"). Cuatro leños, cada uno más corto, x 147–178.
 */
function lenaTumbada(l: Lienzo): void {
  for (const [x, y, w] of [[147, 294, 31], [150, 289, 26], [153, 284, 19], [157, 279, 10]]) {
    rect(l, x, y, w, 5, 'm'); rect(l, x, y, w, 1, 'r'); rect(l, x, y + 4, w, 1, 'p');
    rect(l, x, y + 1, 1, 3, 'c'); rect(l, x + w - 2, y, 2, 4, 't'); punto(l, x + w - 1, y + 2, 'r');   // el cabo y el corte
  }
}

/** Sin arroyo: pasto liso hasta el borde de abajo, y la senda que se borra en él. */
function sinArroyo(l: Lienzo): void {
  const y1 = Math.round(l.cam.y) + ALTO;
  rect(l, 0, ORILLA_41, ANCHO, y1 - ORILLA_41, COPIADO.suelo);
  for (let k = 21; k < 33; k++) {                                // la senda sigue un poco y se pierde
    const w = 12 + k, x = 119 - (w >> 1) - (k >> 1);
    tramado(l, x, 300 + k * 2, w, 2, COPIADO.suelo, COPIADO.suelo2, 11 - (k - 21));
  }
  for (let i = 0; i < 40; i++) {                                // matas de pasto, como las de arriba
    const x = Math.floor(azar(171, i) * ANCHO), y = ORILLA_41 + 2 + Math.floor(azar(173, i) * (y1 - ORILLA_41 - 4));
    rect(l, x, y, 1, 2, COPIADO.suelo2); punto(l, x + 1, y, COPIADO.suelo2);
  }
}

export function dibujarP41(l: Lienzo, t: number): void {
  const p = entre(t, G41.salen[0], G41.salen[1]), anda = p > 0 && p < 1;
  COPIA.t = t; COPIA.puerta = t >= G41.abre;
  l.cam.y = CAM_41;
  exterior(l, COPIA);
  capa(l, 1);
  sinArroyo(l);
  arbolCara(l, VIGIA.arbol.x, VIGIA.arbol.y, CARA);              // detrás de la cabaña: se repinta la cabaña (y su humo) encima
  casa(l, COPIADO, false, COPIA.puerta);
  humo(l, 77, 223, t, 9, 64);
  lenaTumbada(l);
  if (t >= G41.silueta[0] && t < G41.silueta[1]) {                // quieta (sin el balanceo del reposo); al final se deshace hacia atrás
    NEGRO.cuadro = 0; NEGRO.disuelve = Math.round(16 * entre(t, G41.silueta[1] - 300, G41.silueta[1]));
    lejos(l, 'negro_f1_idle', VIGIA.negro.x, VIGIA.negro.y, NEGRO);
  }
  if (t >= G41.salen[0]) {
    const y = Math.round(mezcla(PUERTA_EXT.y, PADRE_41.y, p));
    EL.cuadro = anda ? 1 + paso(t, 160, 2) : 0;
    ELLA.cuadro = anda ? 1 + paso(t + 80, 160, 2) : 0; ELLA.espejo = t >= G41.voltea;
    // FALTA: la niña a escala L solo existe de frente (sprite del juego): no puede volver la cabeza hacia el sitio de la tumba; camina hacia él.
    const q = entre(t, G41.sola[0], G41.sola[1]);
    if (q > 0 && q < 1) ELLA.cuadro = 1 + paso(t, 160, 2);
    lejos(l, 'clienta_0', Math.round(mezcla(PUERTA_EXT.x - 6, NINA_41.x, p) - 17 * q), y + 1, ELLA);   // hacia la tumba, de lado: con la cámara baja no hay sitio para bajar
    const xe = Math.round(mezcla(PUERTA_EXT.x + 5, PADRE_41.x, p));
    rect(l, xe - 6, y, 13, 2, 'v'); rect(l, xe - 4, y + 2, 9, 1, 'v');    // su sombra en el pasto: que resalte él
    lejos(l, 'lenador_caminar', xe, y, EL);
  }
  luzBase(l, 4);                                                // `pintado`: verdes limpios, sin sombras
  // dos pájaros, el mismo vuelo cada 1,5 s: el segundo es el primero, 32 px atrás y 9 abajo
  const v = (t % G41.vuelo) / G41.vuelo, px = Math.round(mezcla(-14, 250, v)), py = 118 + Math.round(10 * Math.sin(v * Math.PI * 2));
  pajaro(l, px, py, paso(t % G41.vuelo, 125, 4));
  pajaro(l, px - 32, py + 9, paso(t % G41.vuelo, 125, 4));
  if (t >= G41.corte) acercar(l, CERRADO_41.x, CERRADO_41.y);
}

// ── P4.4 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la niña, con un atado al hombro y su bufanda, deja el conejo de madera encima del poste; el hombre, a
//   dos pasos, sigue cortando y no voltea. En las muñecas de la niña no hay ningún hilo. Corte al borde de la
//   niebla: la niña mira una vez hacia atrás y entra en la niebla, que se aparta a su paso sin esfuerzo.
// Se entiende: la niña se va sola, le deja el conejo, y la niebla se puede cruzar.
/**
 * Golpes (ms). V15 corta B (O7: que se lea que se VA, viva, y no que se desvanece): alza el conejo · lo deja en el poste ·
 * baja los brazos y lo mira a él, que no voltea · CORTE a cerrado ×2 de los dos: ella se aleja de espaldas a él por el
 * sendero, con el atado al hombro · se para y se vuelve UNA vez a mirarlo; él no levanta la vista del hacha · sigue y sale
 * de cuadro andando · CORTE a cerrado ×2 en la linde: ya dentro, anda por la niebla, que se aparta a su paso (8 px: el
 * hueco justo, con niebla espesa alrededor); sigue entera y en color y sale de cuadro hacia el otro lado.
 */
export const G44 = { deja: 450, baja: 850, corte: 1600, para: 2300, mira: [2400, 3100], linde: 3500, hacha: 130 };
const SITIO: EstadoPuesto = { t: 0, mostrador: 0, lena: 4, hogar: false };
const HIJA: OpcionesNina = {}, PADRE: OpcionesLenador = { pose: 'hachazo', lazada: true, ojos: 'vacio' };
const HUECO: Quien = { x: 0, y: 350, w: 16 };
export const NINA_44 = { x: POSTE.x - 18, y: 350 }, PADRE_44 = { x: MOSTRADOR.x + 6, y: 350 };
/** El primer encuadre: el poste a la izquierda; él, de espaldas, corta sobre el tocón de la derecha. */
export const CAM_POSTE = 58;
/**
 * Cerrados ×2 (mundo): los dos en el sendero y la orilla de la niebla. En el sendero él corta el mismo tocón desde el
 * otro lado, de cara al poste: ella se aleja a su espalda y, cuando se vuelve, solo le ve la espalda y el hacha.
 */
export const CERRADO_44 = { x: 272, y: 297 }, LINDE_44 = { x: 412, y: 297 }, PADRE_SENDA = { x: 250, y: 350 };
/** Por dónde anda ella: en el sendero, de `de` a `para` y fuera de cuadro; en la linde, de `entra` a `sale`. */
export const PASOS_44 = { de: 266, para: 296, entra: 398, sale: 470 };

/** Él, cortando sin alzar la vista, y sus astillas, en (x, 350) (en los dos primeros encuadres). */
function corta(l: Lienzo, t: number, x: number, espejo: boolean): void {
  const k = Math.floor(t / G44.hacha) % 10;
  PADRE.cuadro = Math.min(4, k); PADRE.espejo = espejo;
  lenador(l, x, PADRE_44.y, PADRE);
  if (k === 3 || k === 4) astillas(l, MOSTRADOR.x + 30, 330, (t % (G44.hacha * 10)) - 3 * G44.hacha, 6, 1);
}

export function dibujarP44(l: Lienzo, t: number): void {
  const g = G44, p = PASOS_44;
  SITIO.t = t;
  if (t < g.corte) {                                            // primer encuadre: el poste
    l.cam.x = CAM_POSTE;
    puesto(l, SITIO);
    if (t >= g.deja) objeto(l, 'conejo', CONEJO.x, CONEJO.y);
    objeto(l, 'atado', NINA_44.x - 12, 351);
    HIJA.espejo = false; HIJA.pose = t < g.baja ? 'conejo' : 'de_pie'; HIJA.cuadro = t < g.deja ? 1 : t < g.baja ? 3 : 0;
    luciaNina(l, NINA_44.x, NINA_44.y, HIJA);
    corta(l, t, PADRE_44.x, false);
    luzBase(l, 4);
    return;
  }
  HIJA.pose = 'caminar';                                        // `caminar` lleva el atado al hombro; parada, su cuadro 1
  if (t < g.linde) {                                            // segundo: se aleja de él, lo mira una vez y sigue
    const anda = t < g.para || t >= g.mira[1];
    const x = t < g.para ? mezcla(p.de, p.para, entre(t, g.corte, g.para)) : t < g.mira[1] ? p.para : p.para + (t - g.mira[1]) * 0.09;
    l.cam.x = CERRADO_44.x - 103;
    puesto(l, SITIO);
    corta(l, t, PADRE_SENDA.x, true);
    HIJA.cuadro = anda ? paso(t, 110, 6) : 1; HIJA.espejo = t >= g.mira[0] && t < g.mira[1];
    luciaNina(l, Math.round(x), 350, HIJA);
    luzBase(l, 4);
    acercar(l, 103, CERRADO_44.y);
    return;
  }
  // tercero: la linde. La niebla, como es: un vaho que se aparta; ella sigue andando, entera, hacia el otro lado
  const x = Math.round(mezcla(p.entra, p.sale, entre(t, g.linde, 5000)));
  l.cam.x = LINDE_44.x - 103;
  puesto(l, SITIO);
  HIJA.cuadro = paso(t, 110, 6); HIJA.espejo = false;
  luciaNina(l, x, 350, HIJA);
  HUECO.x = x + 2;
  niebla(l, 'vaho', t, Math.round(8 * entre(t, g.linde, g.linde + 300)), HUECO);   // el hueco justo: niebla espesa alrededor
  luzBase(l, 4);
  acercar(l, 103, LINDE_44.y);
}
