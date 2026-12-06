// Acto V (encargo V12e; montaje V15 R19), cuarta parte: el claro. P5.4 (lumbre y carne para llamarlo) y P5.5 (la mano
// tendida; él se mira la muñeca y dispara). Tras 1,5 s cenitales, a escala M en el claro de lado: el decorado y la
// composición de P0.2 y P6.1 (la mancha de la lumbre en x 66, él a la derecha, de cara a ella).
import type { Lienzo } from '../nucleo/tipos';
import { pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { acercar } from '../nucleo/zoom';
import { entre, mezcla } from '../nucleo/ruido';
import { bocanada, pm } from '../efectos/base';
import { lumbre, luzLumbre, prender, radioPrender, type OpcionesLumbre } from '../efectos/lumbre';
import { copos, type OpcionesCopos } from '../efectos/nieve';
import { claroL, claroM, MANCHA, MANCHA_M, PISO_CLARO } from '../escenarios/claro';
import { lejos, type OpcionesLejos } from '../personajes/lejos';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, caballero, type OpcionesNegro } from '../personajes/negro';
import { ESCOPETA_M } from '../personajes/objetos_2';
import { destello } from '../tiempo/transiciones';
import { CARNE } from '../../render/matrices';

/**
 * El claro de lado (P5.4–P5.6): la lumbre en la mancha; la figura a su izquierda (`negroX`), él a la derecha (`elX`,
 * mirando a la izquierda) y, al final de P5.6, en `finX`: el sitio de P0.2 y P6.1. `cerrado` = punto del ×2 de P5.5.
 */
export const CLARO_5 = { fuegoX: MANCHA_M.x, fuegoY: MANCHA_M.y, negroX: 36, elX: 114, finX: 150, piso: PISO_CLARO, cerrado: { x: 74, y: 298 } };
export const VENTISCA: OpcionesCopos = { cantidad: 70, viento: -70, capas: 3, semilla: 5 };
const LLAMA: OpcionesLumbre = { tamano: 2 }, EL: OpcionesLenador = { edad: 'viejo', espejo: true, lazada: true };
const NEGRO: OpcionesNegro = { filo: 1, filoClave: 'd' }, OP: OpcionesPegar = { espejo: true };
export type Arma = 'baja' | 'muneca' | 'medio' | 'apunta';
/** Dónde queda la boca del cañón del último `viejo5` que apuntó (para el destello). */
export const BOCA = { x: 0, y: 0 };

/**
 * Él, de cara a la izquierda, con la escopeta: `baja` (en la mano de cerca, hacia el suelo) · `muneca` (se mira la
 * muñeca de la lazada, cuadro 0..2; la escopeta pasa a la otra mano, baja y horizontal) · `medio` / `apunta` (la
 * escopeta horizontal al hombro, a dos manos; `medio` 3 px más baja: el cuadro de en medio al alzarla). `retro` 0..1
 * (V15 corta B): el culatazo del disparo: el hombro y el cuerpo se van 2 px atrás y la boca del cañón sube 2 px.
 */
// FALTA: el leñador M no tiene pose de apuntar: se arma con `quitar_lazada[3]` (los dos brazos al frente) y la escopeta
// M encima, con la culata al hombro; el brazo de cerca se repinta delante (pedido en V15-lote-09.md).
export function viejo5(l: Lienzo, x: number, arma: Arma, cuadro = 0, retro = 0): void {
  const y = CLARO_5.piso, r = Math.round(2 * retro);
  x += r;
  EL.capa = 'todo'; EL.cuadro = cuadro;
  if (arma === 'baja') { EL.pose = 'escopeta_baja'; lenador(l, x, y, EL); return; }
  if (arma === 'muneca') {
    EL.pose = 'mirar_muneca';
    const a = anclasLenador(x, y, EL);
    pegar(l, ESCOPETA_M, a.lejosX - 28, a.lejosY - 6, OP);                      // en la mano de lejos, detrás del cuerpo
    lenador(l, x, y, EL);
    return;
  }
  EL.pose = 'quitar_lazada'; EL.cuadro = 3; EL.capa = 'fondo';
  const a = anclasLenador(x, y, EL), gx = a.palmaX - 28 + r, gy = a.palmaY - 7 + (arma === 'medio' ? 3 : 0) - r;
  lenador(l, x, y, EL);
  pegar(l, ESCOPETA_M, gx, gy, OP);
  EL.capa = 'brazo'; lenador(l, x, y, EL);
  BOCA.x = gx; BOCA.y = gy + 3;
}

const EX = emi('x'), EY = emi('y'), EO = emi('o'), HUMO = idx('i'), HUMO_CLARO = idx('a');
/**
 * El tiro, que se vea (V15 corta B; antes, un destello de 100 ms que tapaba el cuadro): en la boca del cañón (x, y), hacia
 * `dir`, 80 ms de fogonazo grande (bola blanca y amarilla, lengua de 20 px y cuatro puntas, que alumbra 70 px) y humo de
 * pólvora gris que sale de la boca, crece, sube y se queda en el aire hasta 1,2 s. `edad` = ms desde el tiro.
 */
export function tiro(l: Lienzo, x: number, y: number, edad: number, dir = -1): void {
  if (edad < 0 || edad >= 1200) return;
  if (edad < 80) {
    const g = edad < 45 ? 1 : 0.6;
    luzRedonda(l, x, y, Math.round(70 * g));
    bocanada(l, x + dir * 5, y, 6 * g, EY, 16); bocanada(l, x + dir * 4, y, 3.5 * g, EX, 16);
    for (let j = 0; j < 20 * g; j++) { pm(l, x + dir * (6 + j), y, j < 10 ? EX : EY); pm(l, x + dir * (6 + j), y + (j & 1) - 1, j < 6 ? EX : EO); }
    for (let j = 0; j < 8 * g; j++) {
      pm(l, x + dir * (4 + j), y - 3 - j, j < 4 ? EY : EO); pm(l, x + dir * (4 + j), y + 3 + j, j < 4 ? EY : EO);
      pm(l, x - dir * Math.round(j * 0.5), y - 4 - j, EO); pm(l, x - dir * Math.round(j * 0.5), y + 4 + j, EO);
    }
  }
  for (let k = 0; k < 3; k++) {                                                // tres bocanadas, una tras otra
    const b = (edad - 40 - k * 90) / 1100;
    if (b <= 0) continue;
    bocanada(l, x + dir * (5 + k * 5 + b * 16), y - 1 - b * 18 - k * 2, 3 + b * 8 + k, k === 1 ? HUMO_CLARO : HUMO, Math.round(13 * (1 - b)) + 2);
  }
}

const K = idx('k'), PP = idx('p');
/**
 * Donde le pega (x, y), `edad` ms después del tiro: 120 ms de chispas que saltan en estrella y, hasta 0,7 s, jirones negros
 * que le salen del pecho hacia atrás y arriba (no sangra: no es de carne). V15 corta B: que se vea que le dio.
 */
export function impacto(l: Lienzo, x: number, y: number, edad: number): void {
  if (edad < 0 || edad >= 700) return;
  if (edad < 120) {
    const n = 2 + Math.round(edad / 20);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + 0.4, ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 1; j <= n; j++) pm(l, x + Math.round(ca * j), y + Math.round(sa * j), j < 3 ? EX : j < 6 ? EY : EO);
    }
  }
  const b = edad / 700;
  for (let k = 0; k < 5; k++) bocanada(l, x - 3 - b * (10 + k * 4), y - b * (8 + k * 5) + (k - 2) * 3, 1.5 + b * 2.5, k & 1 ? PP : K, Math.round(16 * (1 - b)));
}

/** La lumbre en la mancha, con su luz: lo único cálido del claro. */
function fuego(l: Lienzo, t: number): void {
  luzLumbre(l, CLARO_5.fuegoX, CLARO_5.fuegoY - 10, 56, t);
  lumbre(l, CLARO_5.fuegoX, CLARO_5.fuegoY, t, LLAMA);
}
const carne = (l: Lienzo): void => pegar(l, CARNE, CLARO_5.fuegoX + 9, CLARO_5.fuegoY - 7);

// ── P5.4 · 4 s · L cenital (1,5 s) y M lateral ─────────────────────────────────────────────────────
// Se ve: desde arriba, el leñador solo en el centro del claro, y una lumbre que prende. De lado: el viejo, de pie junto
//   a la lumbre, pone carne junto al fuego, igual que aquella noche en la cabaña, y espera con la escopeta baja. Entre
//   los troncos, a la izquierda, sale de la ventisca una figura negra muy alta, de traje impecable, y se detiene al
//   otro lado del fuego.
// Se entiende: repite aquella noche —lumbre y cena— para llamarlo, y viene.
/** Golpes (ms): agachado junto a la leña, la lumbre prende en 3 pasos · deja la carne · CORTE a M: él espera con la escopeta baja · la figura sale de la ventisca (1,5 s) y se detiene al otro lado del fuego. */
export const G54 = { prende: [200, 1000], carne: 1100, corte: 1500, entra: [2200, 3700] };
const ARRIBA: OpcionesLejos = { viejo: true };
/** El claro cenital, 30 px más abajo (la lumbre en y 254). */
const BAJA_L = 30;

export function dibujarP54(l: Lienzo, t: number): void {
  const g = G54, c = CLARO_5;
  if (t < g.corte) {                                                             // desde arriba: solo, junto a la leña
    const fx = MANCHA.x, fy = MANCHA.y + BAJA_L, p = entre(t, g.prende[0], g.prende[1]);
    l.cam.y = -BAJA_L;
    claroL(l, 'lena');
    l.cam.y = 0;
    if (t >= g.carne) pegar(l, CARNE, fx + 6, fy - 2);
    ARRIBA.espejo = false; lejos(l, 'lenador_agachado', fx - 12, fy + 6, ARRIBA);
    luzBase(l, 2);
    if (p > 0) luzLumbre(l, fx, fy - 4, Math.round(58 * radioPrender(p)), t);
    prender(l, fx, fy, t, p, 2);
    copos(l, t, VENTISCA);
    return;
  }
  claroM(l, 'lena');
  if (t >= g.entra[0]) {                                                         // nace deshecho en la ventisca y se hace sólido
    const p = entre(t, g.entra[0], g.entra[1]);
    NEGRO.disuelve = Math.round(14 * (1 - p)); NEGRO.espejo = false;
    caballero(l, 'de_pie', Math.round(mezcla(c.negroX - 22, c.negroX, p)), c.piso, NEGRO);
    NEGRO.disuelve = 0;
  }
  carne(l);
  viejo5(l, c.elX, 'baja');
  luzBase(l, 2);
  fuego(l, t);
  copos(l, t, VENTISCA);
}

// ── P5.5 · 5 s · M lateral cerrado ─────────────────────────────────────────────────────────────────
// Se ve: la figura negra, alta y recta, tiende el brazo largo hacia el leñador con la palma abierta: la misma silueta
//   de aquella noche en la cabaña. La mano queda quieta en el aire sobre la lumbre. El viejo mira la mano. Se mira la
//   muñeca. No la toma: levanta la escopeta, horizontal, hacia la figura, y dispara. Destello blanco.
// Se entiende: le ofrece otro trato y esta vez él dice que no.
/**
 * Golpes (ms): quietos · tiende la mano y la SOSTIENE sobre la lumbre (no la baja) · él la mira, quieto, 2 s · se alza
 * la muñeca de la lazada y la mira (3 cuadros, pausa) · baja la muñeca y alza la escopeta (3 cuadros) · apunta (pausa) ·
 * V15 corta B: DISPARA y se ve: fogonazo en la boca del cañón, culatazo (el arma sube, el hombro atrás), un relámpago
 * de 30 ms, humo; le da: chispas y jirones negros del pecho, abre los brazos y va atrás · PAUSA: humo, y él, doblado ·
 * destello blanco en que empieza a crecer, y corte dentro de él (`blanco`).
 */
export const G55 = { mano: 400, muneca: [2400, 2550, 2700], arma: [3200, 3350, 3500], disparo: 3960, retro: 180, golpe: 260, blanco: 4880 };

export function dibujarP55(l: Lienzo, t: number): void {
  const g = G55, c = CLARO_5, e = t - g.disparo, disparo = e >= 0;
  claroM(l, 'lena');
  NEGRO.disuelve = 0; NEGRO.espejo = false;
  // la figura: tiende la mano; el tiro la echa atrás con los brazos abiertos y luego se dobla (y ahí se queda, encajándolo)
  const pose = caballero(l, t < g.mano ? 'de_pie' : !disparo ? 'ofrece_pie' : e < g.golpe ? 'sale_2' : 'inclina', c.negroX - (disparo ? (e < 60 ? 2 : 4) : 0), c.piso, NEGRO);
  const [px, py] = ancla(pose, 'pecho', c.negroX - 4, c.piso);
  carne(l);
  if (t < g.muneca[0]) viejo5(l, c.elX, 'baja');
  else if (t < g.arma[0]) viejo5(l, c.elX, 'muneca', t < g.muneca[1] ? 0 : t < g.muneca[2] ? 1 : 2);
  else if (t < g.arma[1]) viejo5(l, c.elX, 'muneca', 1);
  else viejo5(l, c.elX, t < g.arma[2] ? 'medio' : 'apunta', 0, disparo && e < g.retro ? 1 - e / g.retro : 0);
  luzBase(l, 2);
  fuego(l, t);
  copos(l, t, VENTISCA);
  tiro(l, BOCA.x, BOCA.y, e);                                                   // fogonazo y humo
  impacto(l, px, py, e);                                                        // y le da
  acercar(l, c.cerrado.x, c.cerrado.y);
  if (e >= 0 && e < 30) destello(l, 'j', 0.6);                                   // el relámpago del tiro: corto, para que se vea el fogonazo
  if (t >= g.blanco + 20) destello(l, 'j', 1);                                   // el destello blanco: el plano corta dentro de él
}
