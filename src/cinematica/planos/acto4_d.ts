// Acto IV (encargo V12d; montaje V15 R18), cuarta parte: P4.6, los veinte inviernos. 1,5 s del puesto de lejos (L) y
// tres saltos a escala M, cerrados (×2) sobre el poste y el mostrador, separados por un parpadeo claro. Lo gobierna
// UNA función de estado: `estado46(t)` dice qué salto es, cuántas rayas hay, la edad del hombre y la de ella.
import { rect } from '../nucleo/bufer';
import { ALTO, ANCHO, EMISIVO, type Lienzo } from '../nucleo/tipos';
import { luzBase } from '../nucleo/luz';
import { emi, remapa } from '../nucleo/paleta_cine';
import { acercar } from '../nucleo/zoom';
import { paso, suave } from '../nucleo/ruido';
import { luzVuela } from '../efectos/dorado';
import { velo } from '../tiempo/transiciones';
import { fondoPuesto, MOSTRADOR, MOSTRADOR_L, mostrador, PISO, poste, puestoLejos, SENDA_L, sueloPuesto, type EstadoLejos } from '../escenarios/purgatorio';
import { muesca } from '../escenarios/puesto_piezas';
import { alma, type OpcionesAlma } from '../personajes/almas';
import { luciaAdulta, pintaCuadro, type OpcionesAdulta } from '../personajes/familia';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { GRIS_L, lejos, type NombreLejos, type OpcionesLejos } from '../personajes/lejos';
import { NINA_MONEDA } from '../personajes/lucia_adulta_2';
import { OJOS_NINA } from '../personajes/lucia_nina';

// ── P4.6 · 8 s · L lateral (1,5 s) y M lateral ────────────────────────────────────────────────────
// Se ve: de lejos, el puesto ya con mostrador y una fila de gente gris. De cerca, salto 1: todo a color; en el poste,
//   cinco mordidas de hacha en el canto; el leñador, de barba castaña y camisa roja, despacha sin alzar la vista; ante
//   el mostrador, la niña de la bufanda amarilla, de puntillas, deja una moneda y no se lleva nada. Salto 2: el color
//   se está yendo; muchas más rayas; la barba entrecana y la espalda cae; una luz dorada sale de su pecho hacia la
//   izquierda; la fila gris repite el mismo gesto; la muchacha deja una moneda. Salto 3: todo gris; el poste lleno; él
//   viejo, de barba blanca, encorvado, con la camisa de un rojo desteñido; la mujer deja una moneda, lo mira, y él no
//   levanta la vista.
// Se entiende: pasan veinte inviernos de la misma rutina; él envejece y olvida; su hija crece y sigue viniendo a verlo.
/** Golpes (ms): el puesto de lejos · corte a cerrado · tres saltos de 2,1 s; entre uno y otro, un parpadeo `x` de 120. */
export const J46 = { lejos: 1500, saltos: [1500, 3720, 5940] as readonly number[], dura: 2100, parpadeo: 120 };
/** Cuándo aparece cada raya (ms): 5, 7 y 8 por salto, cada vez más seguidas. La vigésima, antes del fundido (7 400). */
export const T_RAYA: number[] = [];
for (const [k, n, cada] of [[0, 5, 320], [1, 7, 200], [2, 8, 170]]) for (let i = 0; i < n; i++) T_RAYA.push(J46.saltos[k] + 150 + i * cada);
/** Las tres visitas (ms): [empieza, acaba, edad]. Una por salto, cada una entera: el MISMO gesto de dejar la moneda. */
export const VISITAS: readonly (readonly [number, number, 0 | 1 | 2])[] = ([0, 1, 2] as const).map(k => [J46.saltos[k], J46.saltos[k] + J46.dura, k] as const);
/** El gesto dentro de la visita (ms): la trae · la alarga (la moneda queda en el tablero) · la suelta · baja la mano y lo mira. */
export const GESTO_46 = [350, 900, 1300];
/** Cuándo (ms dentro del salto) baja otro paso el gris, y hasta qué fila (mundo) llega: las copas y, luego, el toldo. */
export const GRIS_46 = { baja: 1000, copas: 250, toldo: 274 };
/** En qué salto se le escapa una luz dorada (un recuerdo más) y cuándo, dentro del salto. */
export const LUZ_46 = { salto: 1, en: 700, dura: 900 };

export interface Estado46 {
  /** −1 el puesto de lejos; 0, 1, 2 los tres saltos. `parpadeo`: el destello claro de antes de un salto. */
  salto: -1 | 0 | 1 | 2; parpadeo: boolean;
  /** Rayas talladas (0..20) y avance hacia la siguiente (0..1): cada raya es un invierno. */
  rayas: number; f: number;
  /** 2 mostrador con toldo · 3 con anexos. */
  mostrador: number; lena: number;
  /** Edad del hombre: 0 castaño · 1 entrecano y caído · 2 viejo y encorvado. */
  hombre: 0 | 1 | 2;
  /** Edad de ella (0 niña, 1 muchacha, 2 mujer), −1 si no está; `visita` 0..1; `gesto` el cuadro de dejar la moneda. */
  bufanda: -1 | 0 | 1 | 2; visita: number; gesto: number;
  /**
   * Cuánto se ha ido el color, a pasos (sin tramado), bajando desde arriba y sin esperar a nadie (V15 corta B: no debe
   * parecer que lo trae la compra de la muchacha): 0 pintado · 0,25 las copas, ya en el salto 1 · 0,5 el bosque y el
   * suelo · 0,75 también el toldo · 1 todo, menos ella y la camisa de él.
   */
  gris: number;
  /** Monedas que ella ha dejado ya en el mostrador (se juntan: él nunca las toma). */
  monedas: number;
}
const E: Estado46 = { salto: -1, parpadeo: false, rayas: 0, f: 0, mostrador: 2, lena: 2, hombre: 0, bufanda: -1, visita: 0, gesto: 0, gris: 0, monedas: 0 };
const ANTES = [0, 3, 7];
/** El estado del montaje en el instante t (ms). Función pura; reutiliza un objeto si no se le da otro. */
export function estado46(t: number, e: Estado46 = E): Estado46 {
  let n = 0;
  while (n < 20 && t >= T_RAYA[n]) n++;
  e.rayas = n; e.f = n === 0 ? 0 : Math.min(1, (t - T_RAYA[n - 1]) / 160);
  let s = -1;
  for (let k = 0; k < 3; k++) if (t >= J46.saltos[k]) s = k;
  e.salto = s as Estado46['salto'];
  e.parpadeo = s < 2 && s >= 0 && t >= J46.saltos[s] + J46.dura;
  e.hombre = (s < 0 ? 0 : s) as Estado46['hombre'];
  e.mostrador = s < 1 ? 2 : 3; e.lena = s < 0 ? 2 : 3 + s;
  const tarde = s >= 0 && t - J46.saltos[s] >= GRIS_46.baja;
  e.gris = s < 0 ? 0 : s === 0 ? (tarde ? 0.25 : 0) : s === 1 ? (tarde ? 0.75 : 0.5) : 1;
  e.bufanda = -1; e.visita = 0; e.gesto = 0; e.monedas = 0;
  if (s >= 0 && !e.parpadeo) {
    const v = t - J46.saltos[s];
    e.bufanda = s as Estado46['bufanda']; e.visita = Math.min(1, v / J46.dura);
    e.gesto = v < GESTO_46[0] ? 0 : v < GESTO_46[1] ? 1 : v < GESTO_46[2] ? 2 : 3;
    e.monedas = ANTES[s] + (v >= GESTO_46[1] ? 1 : 0);
  }
  return e;
}

// ── El puesto de lejos ──────────────────────────────────────────────────────────────────────────────
const SITIO: EstadoLejos = { t: 0 }, FIG: OpcionesLejos = {};
const GENTE: NombreLejos[] = ['cliente_0', 'cliente_1', 'cliente_2'];
/** Él, a la izquierda del mostrador; la fila, del mostrador hacia la niebla. */
const FRENTE_L = MOSTRADOR_L.x + 32, HOMBRE_L = MOSTRADOR_L.x - 20;
/** Lo que se sube el cuadro de lejos para que la franja de la acción (la senda, y 322) quede al centro. */
export const SUBE_46 = 82;

/**
 * V15 corta B: la pila de lejos, en montón de leños tumbados (tres, cada vez más cortos, sin estacas). La de
 * `puesto_lejos` (testas en rejilla de 2 × 4 entre dos estacas) se leía "8888"; se pide sin rejilla a quien la lleve.
 */
function pilaLejos(l: Lienzo): void {
  for (const [x, y, w] of [[5, SENDA_L - 6, 25], [8, SENDA_L - 10, 19], [12, SENDA_L - 14, 10]]) {
    rect(l, x, y, w, 4, 'm'); rect(l, x, y, w, 1, 'r'); rect(l, x, y + 3, w, 1, 'p');
    rect(l, x, y + 1, 1, 2, 'c'); rect(l, x + w - 2, y, 2, 3, 't');            // el cabo oscuro y el corte, claro
  }
}

function lejosPuesto(l: Lienzo, t: number): void {
  SITIO.t = t; SITIO.mostrador = 2; SITIO.rayas = 0; SITIO.lena = 0;
  puestoLejos(l, SITIO);
  pilaLejos(l);
  const gesto = paso(t, 250, 4) === 2 ? 1 : 0;                                   // la fila: todos el mismo gesto, a la vez
  FIG.gris = true; FIG.espejo = true;
  for (let i = 4; i >= 0; i--) { FIG.cuadro = gesto; lejos(l, GENTE[i % 3], FRENTE_L + 13 * i, SENDA_L, FIG); }
  // FALTA: no hay atado de leña a escala L: va un bulto de 6 × 3 px sobre el mostrador.
  rect(l, MOSTRADOR_L.x + 4, SENDA_L - 17, 6, 3, 'F'); rect(l, MOSTRADOR_L.x + 5, SENDA_L - 17, 4, 1, 'i');
  FIG.gris = false; FIG.espejo = false; FIG.cuadro = gesto;
  lejos(l, 'lenador_caminar', HOMBRE_L, SENDA_L + 5, FIG);
  luzBase(l, 4);
  // la franja de la acción al centro: todo sube; abajo se repite el pasto (periodo de 24 filas), sin memoria nueva
  const d = SUBE_46 * ANCHO;
  l.pix.copyWithin(0, d); l.luz.copyWithin(0, d);
  for (let y = ALTO - SUBE_46; y < ALTO; y++) { l.pix.copyWithin(y * ANCHO, (y - 24) * ANCHO, (y - 23) * ANCHO); l.luz.copyWithin(y * ANCHO, (y - 24) * ANCHO, (y - 23) * ANCHO); }
}

// ── Los tres saltos, cerrados ───────────────────────────────────────────────────────────────────────
/**
 * El cerrado junta lo que cuenta en 104 px: el poste pegado al mostrador (el tocón y la pila quedan fuera de cuadro),
 * él tras el tablero (lo tapa de la cintura abajo), ella delante y de cara a él, y la fila gris a su espalda.
 * `CERRADO_46` es el centro del cerrado en el MUNDO: la cámara lo lleva al centro de la pantalla antes de ampliar.
 */
export const POSTE_46 = { x: 144, y: PISO - 2 }, HOMBRE_46 = { x: 172, y: PISO }, ELLA_46 = { x: 205, y: PISO + 1 };
export const CERRADO_46 = { x: 188, y: 314 };
const EL: OpcionesLenador = { ojos: 'cerrados' }, ELLA: OpcionesAdulta = { espejo: true, emisivo: true };
const COLA: OpcionesAlma = { espejo: true, pose: 'moneda' };
/** La barba entrecana del salto 2: el pelo oscuro del viejo vuelve a ser castaño a medias; la camisa sigue roja. */
const ENTRECANO = remapa({ a: 'i', i: 'm', d: 'e', p: 'd' });
const X = emi('x'), Y = emi('y'), O = emi('o'), SALIDA: number[] = [0, 0, 0, 0, 0, 0, 0, 0];

/** Todo lo que no es emisivo, de la fila `hasta` para arriba, pasa a su gris (la tabla del juego), sin tramado. */
function agrisar(l: Lienzo, hasta = ALTO): void {
  const pix = l.pix, fin = Math.min(ALTO, hasta) * ANCHO;
  for (let i = 0; i < fin; i++) { const v = pix[i]; if (v !== 0 && v < EMISIVO) pix[i] = GRIS_L[v]; }
}

function salto(l: Lienzo, t: number, e: Estado46): void {
  const s = e.salto as 0 | 1 | 2, v = t - J46.saltos[s];
  l.cam.x = CERRADO_46.x - 103;
  fondoPuesto(l); sueloPuesto(l);
  if (e.gris >= 0.5) agrisar(l); else if (e.gris > 0) agrisar(l, GRIS_46.copas);  // el color se va de arriba abajo: copas, bosque…
  poste(l, POSTE_46.x, POSTE_46.y, e.rayas);
  // él: despacha inclinado sobre el tablero, sin alzar la vista; el mismo gesto, cada salto más viejo y más lento
  EL.edad = s === 0 ? 'joven' : 'viejo'; EL.color = s === 2; EL.remapa = s === 1 ? ENTRECANO : undefined;
  EL.pose = s === 0 ? 'poner_tabla' : 'inclinarse'; EL.cuadro = s === 0 ? 1 + paso(v, 380, 2) : 2;
  lenador(l, HOMBRE_46.x - (s > 0 ? 4 : 0), HOMBRE_46.y, EL);                // doblado, se aparta un poco de la mano de ella
  mostrador(l, MOSTRADOR.x, MOSTRADOR.y, e.mostrador, 3);
  for (let k = 0; k < e.monedas; k++) {                                          // las de ella, juntas en el tablero (k 0 = la última)
    const mx = 189 - (k % 4) * 4 - (k >> 2) * 2, my = PISO - 32 - (k >> 2) * 2;
    rect(l, mx, my, 3, 2, O); rect(l, mx, my, 1, 1, Y);
  }
  if (s >= 1) {                                                                  // la fila gris, detrás de ella: el mismo gesto
    COLA.cuadro = e.gesto === 0 ? 0 : 1;
    alma(l, s === 1 ? 'panoleta' : 'sombrero', ELLA_46.x + 22, PISO, COLA);
  }
  ELLA.cuadro = e.gesto;
  if (s === 0) pintaCuadro(l, NINA_MONEDA[e.gesto], OJOS_NINA, ELLA_46.x, ELLA_46.y, ELLA);
  else { ELLA.pose = s === 1 ? 'muchacha_moneda' : 'dejar_moneda'; luciaAdulta(l, ELLA_46.x, ELLA_46.y, ELLA); }
  if (e.gris >= 1) agrisar(l); else if (e.gris > 0.5) agrisar(l, GRIS_46.toldo);  // …el toldo (él y ella quedan debajo)…
  luzBase(l, 4);
  if (e.rayas > 0 && e.f < 1) muesca(l, POSTE_46.x, POSTE_46.y, e.rayas - 1, X);  // la mordida recién tallada brilla un instante
  if (s === LUZ_46.salto && v >= LUZ_46.en && v <= LUZ_46.en + LUZ_46.dura) {                                                      // otro recuerdo que se le va, a la izquierda
    const a = anclasLenador(HOMBRE_46.x - 4, HOMBRE_46.y, EL);
    SALIDA[0] = a.pechoX; SALIDA[1] = a.pechoY; SALIDA[2] = a.pechoX - 16; SALIDA[3] = a.pechoY - 30;
    SALIDA[4] = a.pechoX - 40; SALIDA[5] = a.pechoY - 26; SALIDA[6] = POSTE_46.x - 30; SALIDA[7] = a.pechoY - 60;
    luzVuela(l, SALIDA, suave((v - LUZ_46.en) / LUZ_46.dura), t, 1, 0);
  }
  acercar(l, 103, CERRADO_46.y);
}

export function dibujarP46(l: Lienzo, t: number): void {
  const e = estado46(t);
  if (e.salto < 0) { lejosPuesto(l, t); return; }
  salto(l, t, e);
  if (e.parpadeo) velo(l, 'x', 1);                                               // el salto: un parpadeo claro
}
