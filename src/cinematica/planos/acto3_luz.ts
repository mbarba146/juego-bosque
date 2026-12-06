// Acto III · El trato (encargo V12c): el escenario común. La cabaña de la noche del trato, la niña en la cama,
// la lumbre roja y la luz del vano. Todo es función de lo que recibe: nada se guarda entre cuadros.
//
// Puesta en escena (decisión del lote): el visitante se sienta junto a la lumbre, mirando a +x; el hombre queda
// a su derecha, de cara a él, y la cama de la niña a la espalda del hombre. Así los tres gestos del trato van
// todos hacia delante: abajo (el venado), de largo por encima del hombro del hombre (la niña) y al pecho.
import { ALTO, ANCHO, type Lienzo } from '../nucleo/tipos';
import { crearLienzo, pegar, rect } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import { luzBase, luzCaja, luzRedonda } from '../nucleo/luz';
import { lumbre, luzLumbre, type OpcionesLumbre } from '../efectos/lumbre';
import { vahoUno } from '../efectos/vaho_humo';
import { ALMOHADA, BANCO_1, BANCO_2, CAMA, HOGAR, HUECO_PUERTA, HUECO_VENTANA, interior, SUELO_Y, type EstadoInterior } from '../escenarios/cabana';
import { luciaNina, type OpcionesNina } from '../personajes/familia';
import { POSES_CABALLERO } from '../personajes/negro';

/** La cabaña como la dejó el acto II: ventisca afuera, sin mesa, sin leña, el estante vacío. Desde P3.2 una de las cinco mantas la lleva él. */
export const CASA: EstadoInterior = {
  t: 0, afuera: 'ventisca', mesa: 'no', mantas: 4, lena: 0, estante: false, escarcha: 0.6, puerta: 0, primerTermino: false,
};
/** La niña en la cama (cara en la almohada) y su boca, de donde sale el vaho. */
export const NINA = { x: ALMOHADA.x + 3, y: CAMA.y, bocaX: ALMOHADA.x - 10, bocaY: CAMA.y - 17 };
/**
 * El visitante sentado junto a la lumbre y el hombre sentado enfrente, un paso hacia la cámara: su cabeza queda por debajo
 * del brazo que señala a la niña. `NEGRO.y` es el ancla de las poses sentadas, `ALZA` px sobre el suelo: así cabe debajo su
 * banquito (V15 B10) y las espinillas bajan hasta el suelo (ver `visita` en acto3_b.ts).
 */
export const ALZA = 6;
export const NEGRO = { x: BANCO_1.x + 21, y: SUELO_Y - ALZA }, HOMBRE = { x: BANCO_2.x + 2, y: SUELO_Y + 15 };
/** El venado tendido entre los dos. */
export const VENADO = { x: 110, y: SUELO_Y + 9 };
const HIJA: OpcionesNina = { pose: 'en_cama', cuadro: 0, espejo: true, mejillas: 'palida' };
const LLAMA: OpcionesLumbre = { tamano: 1, roja: true };

/** El decorado y la niña en su cama. `ojo`: abierto bajo las mantas. */
export function casa(l: Lienzo, t: number, puerta = 0, ojo = false, mantas = 4): void {
  CASA.t = t; CASA.puerta = puerta; CASA.mantas = mantas;
  interior(l, CASA);
  HIJA.cuadro = ojo ? 1 : 0;
  luciaNina(l, NINA.x, NINA.y, HIJA);
}

/**
 * La luz del trato: penumbra `base`, la lumbre roja con su `radio` (los del guion: 70 en P3.2, 90 en P3.5) y la
 * llama de tamaño `tamano` (−1 = solo el rescoldo). `calma` (P3.7): casi no parpadea.
 */
export function lumbreTrato(l: Lienzo, t: number, radio: number, tamano = 1, base = 1, calma = false): void {
  luzBase(l, base);
  if (radio >= 60) luzRedonda(l, HOGAR.x, HOGAR.y - 8, radio * 2.1, 2);   // el resplandor que llega al resto del cuarto
  luzLumbre(l, HOGAR.x, HOGAR.y - 8, radio, t, calma);
  LLAMA.tamano = Math.max(0, tamano); LLAMA.chispas = tamano < 1 ? 0 : undefined;
  if (tamano >= 0) lumbre(l, HOGAR.x, HOGAR.y, calma ? Math.floor(t / 375) * 125 : t, LLAMA);
}

/** La claridad de la ventisca en el vidrio, y un poco sobre la almohada: la cara de la niña nunca se pierde. */
export function luzNina(l: Lienzo, nivel = 3, radio = 13): void {
  luzCaja(l, HUECO_VENTANA.x, HUECO_VENTANA.y, HUECO_VENTANA.w, HUECO_VENTANA.h, 3);
  luzRedonda(l, NINA.x - 5, NINA.y - 9, radio, nivel);
}

const ANCHO_VANO = [0, 9, 20, 28];
/** La ventisca que entra por el vano abierto (`puerta` 1..3): el hueco a plena luz y un charco claro en el piso. */
export function luzVano(l: Lienzo, puerta: number): void {
  if (puerta <= 0) return;
  const h = HUECO_PUERTA, w = ANCHO_VANO[Math.min(3, puerta)];
  luzCaja(l, h.x, h.y, w, h.h, 4);
  luzCaja(l, h.x - 4 * puerta, h.y + h.h, w + 4 * puerta, 8, 3);
  luzCaja(l, h.x - 9 * puerta, h.y + h.h + 8, w + 9 * puerta, 14, 2);
}

/** El banco en que se sienta el hombre (el leñador sentado no trae el suyo): como los de la casa, arrimado a la lumbre. */
export function bancoHombre(l: Lienzo): void {
  const x = HOMBRE.x + 9, y = HOMBRE.y - 14;
  rect(l, x - 6, y + 3, 2, 11, 'c'); rect(l, x + 5, y + 3, 2, 11, 'c'); rect(l, x - 6, y + 9, 13, 1, 'c');
  rect(l, x - 8, y, 17, 3, 'r'); rect(l, x - 8, y, 17, 1, 't'); rect(l, x - 8, y + 3, 17, 1, 'c');
}

/** Un vaho de la niña, `edad` ms después de exhalar. */
export function vahoNina(l: Lienzo, edad: number, fuerza: number): void {
  if (edad >= 0) vahoUno(l, NINA.bocaX, NINA.bocaY, edad, fuerza, -1);
}

/** La pose `ofrece` trae la sonrisa; la sonrisa va solo en P3.6. Estos son sus píxeles (k entre cara) vueltos cara. */
const OFRECE = POSES_CABALLERO.ofrece, BOCA = OFRECE.anclas.boca ?? [0, 0];
export const SIN_SONRISA: string[] = OFRECE.m.map((fila, y) => [...fila].map((c, x) =>
  c === 'k' && OFRECE.m[y - 1]?.[x] === 'a' && OFRECE.m[y + 1]?.[x] === 'a' && Math.abs(x - BOCA[0]) <= 5 && Math.abs(y - BOCA[1]) <= 3 ? 'a' : '.').join(''));
/** Borra la sonrisa del visitante que espera con la mano tendida (llamar justo después de `caballero(l, 'ofrece', x, y)`). */
export function serio(l: Lienzo, x: number, y: number): void {
  pegar(l, SIN_SONRISA, Math.round(x) - OFRECE.ax, Math.round(y) - OFRECE.ay);
}

const SOLO: Lienzo = crearLienzo(), BORDE = emi('o'), ARISTA = emi('t');
/**
 * V15 corta C · El borde cálido: la lumbre (a la izquierda, fuera del cerrado) perfila la figura que `pinta` dibuja. Cada
 * píxel suyo sin figura a la izquierda se vuelve `o` emisivo, y `t` si tampoco la tiene encima (la arista que más recibe).
 * `pinta` se llama en un lienzo aparte, con la misma cámara; solo se mira la caja (x, y, w, h) del mundo.
 */
export function bordeCalido(l: Lienzo, t: number, pinta: (l: Lienzo, t: number) => void, x: number, y: number, w: number, h: number): void {
  const s = SOLO, ox = Math.round(l.cam.x), oy = Math.round(l.cam.y), sp = s.pix, lp = l.pix;
  sp.fill(0); s.cam.x = l.cam.x; s.cam.y = l.cam.y; s.par = l.par;
  pinta(s, t);
  const x0 = Math.max(1, x - ox), x1 = Math.min(ANCHO, x + w - ox), y0 = Math.max(1, y - oy), y1 = Math.min(ALTO, y + h - oy);
  for (let sy = y0; sy < y1; sy++) {
    for (let sx = x0, i = sy * ANCHO + x0; sx < x1; sx++, i++) if (sp[i] && !sp[i - 1]) lp[i] = sp[i - ANCHO] ? BORDE : ARISTA;
  }
}
