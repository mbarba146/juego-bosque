// Acto VII · El sur, cuarta parte (V15 lote 11, fila A8): P7.6, la tumba grande. Va en archivo hermano para que
// acto7_c.ts no pase de 200 líneas; acto7_c.ts lo reexporta (acto7.ts no cambia).
import type { Lienzo } from '../nucleo/tipos';
import { capa, pegar, rect, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi, remapa } from '../nucleo/paleta_cine';
import { azar, entre, mezcla, paso, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { px } from '../efectos/base';
import { arbolReal, camino, campo, cieloSur, lomas, rastrojo, sombraLarga } from '../escenarios/afuera';
import { cabanaLejos, tumbaGrande, TUMBA_GRANDE, type OpcionesTumba } from '../escenarios/tumba_grande';
import { luciaAdulta, type OpcionesAdulta } from '../personajes/familia';
import { LEJOS, VIEJO_L } from '../personajes/lejos';
import { lenador, type OpcionesLenador } from '../personajes/lenador';

// ── P7.6 · 8 s · M lateral, exterior ───────────────────────────────────────────────────────────────
// Se ve: en primer término, grande, el montículo de piedras con la cruz y el chal verde anudado, y flores que
//   asoman de la nieve. Detrás de la tumba pasan los dos. Se detienen. La mujer apoya la mano en la cruz; el
//   hombre se quita el gorro y baja la cabeza. Se lo pone; siguen caminando juntos hacia el sol, cada vez más
//   pequeños. Al fondo, a la izquierda, la cabaña con el techo nevado y el bosque quieto. La luz crece hasta
//   volver la pantalla de color crema.
// Se entiende: se van juntos; la madre se queda en paz; terminó.
/**
 * Golpes (ms): general (1,5 s): entran por la izquierda, detrás de la tumba · CERRADO ×2 sobre la cruz (F1): se
 * paran a cada lado (él se vuelve hacia ella); ella apoya la mano en la punta de la cruz (3 cuadros) y la deja 1,2 s;
 * él se quita el gorro, lo sostiene al pecho con la cabeza baja 1 s y se lo pone; las flores abren en 4 pasos ·
 * echan a andar · general: siguen hacia el sol · CORTE de tamaño: ya son pequeños, lejos (escala L) · la grúa sube
 * 60 px desde los 4 s · crema (la salida, 2 s).
 */
export const G76 = {
  paran: 1500, cerrado: [1500, 3800], toca: [1650, 1800], suelta: [3000, 3200], gorro: [1950, 2100, 3150, 3300],
  flores: [1900, 2300, 2700, 3100], siguen: 3500, lejos: 4600, fin: 8000, grua: [4000, 7800],
};
/** El punto del cerrado: la cruz, con las dos cabezas hacia y 160 y las flores hacia y 350 de pantalla. */
export const CERRADO_76 = { cx: 64, cy: 330 };
/** La grúa sube 60 px (cam.y de 0 a −60). */
export const GRUA_76 = -60;
/** Pie de la tumba (primer término, a la izquierda) y dónde se paran los dos: ella con la mano en la punta de la cruz. */
export const TUMBA_76 = { x: 60, y: 380 };
export const PARADA_76 = { ella: 46, ellaY: 358, el: 86, elY: 356 };
const SOL = { x: 166, y: 316 };
/** Caminan a 46 px/s; él entra 38 px por delante de ella. */
const VEL = 0.046;
const PADRE: OpcionesLenador = { edad: 'erguido' }, HIJA: OpcionesAdulta = {};
const TG: OpcionesTumba = { nieve: 0.25 };
const PUNTO = emi('x'), BAJO = emi('o'), TIBIO = emi('t');

/** El campo: cielo y sol (0,1), lomas (0,25), el bosque quieto y la cabaña al fondo (0,5), y la nieve de delante (1). */
function fondo(l: Lienzo, t: number): void {
  capa(l, 0.1); cieloSur(l, -150, 340, SOL.x, SOL.y, 13);
  capa(l, 0.25); lomas(l, 338, -10, 260); rect(l, -10, 341, 280, 40, 'z');   // (debajo, para que la grúa no abra un hueco)
  capa(l, 0.5);
  campo(l, 334, -10, 300, 4);
  for (let i = 0; i < 8; i++) {                                    // el bosque, atrás a la izquierda: quieto, en invierno
    const x = -8 + i * 9 + Math.floor(azar(601, i) * 6), alto = 34 + Math.floor(azar(603, i) * 46);
    arbolReal(l, x, 334 + Math.floor(azar(607, i) * 3), 2 + (i % 2), alto, i % 3 === 1 ? 1 : 0, 611 + i * 5);
  }
  cabanaLejos(l, 22, 337);
  arbolReal(l, 196, 336, 2, 22, 2, 653);
  camino(l, 96, 240, 343, 337, 2);                                 // el camino sigue, lejos, hacia el sol
  if (t >= G76.lejos) lejanos(l, t);
  capa(l, 1);
  campo(l, 346, -10, 300, 16);
  camino(l, -10, 230, 364, 350, 5);                                // por donde pasan, detrás de la tumba
  rastrojo(l, 396, 446, 14);
}

/**
 * Los dos de ESPALDAS, a escala L (se van): transformaciones puras de las matrices del elenco L, hechas al cargar.
 * Él: el torso de espaldas de `lenador_vistas` (viejo, canoso) con las piernas andando de `lenador_espaldas`, sin
 * la escopeta. Ella: `clienta_2` con la cara vuelta pelo (de espaldas solo se ven el pelo, la bufanda y el abrigo).
 */
const ANDA_EL: string[][] = VIEJO_L.lenador_espaldas.f.map((f) => [...VIEJO_L.lenador_vistas.f[1].slice(0, 16), ...f.slice(16)]);
const ANDA_ELLA: string[][] = LEJOS.clienta_2.f.map((f) => {
  const cuello = f.findIndex((fila) => fila.includes('y'));
  return f.map((fila, y) => (y >= cuello || !/s/.test(fila) ? fila : fila.replace(/k([^.]*)k/, (_, d: string) => `k${d.replace(/[sek]/g, 'c')}k`)));
});
const OP_EL: OpcionesPegar = { remapa: remapa({ d: 'e', p: 'd' }) }, OP_ELLA: OpcionesPegar = {};   // él, con la camisa roja de `erguido`

/** Después del corte: los dos, pequeños, de espaldas por el camino lejano hacia el sol. */
function lejanos(l: Lienzo, t: number): void {
  const x = Math.round(mezcla(118, 150, entre(t, G76.lejos, G76.fin))), a = VIEJO_L.lenador_espaldas, b = LEJOS.clienta_2;
  sombraLarga(l, x - 1, 341, 3, 20); sombraLarga(l, x + 11, 342, 3, 20);
  pegar(l, ANDA_EL[paso(t, 210, 3)], x - a.ax, 341 - a.ay, OP_EL);
  pegar(l, ANDA_ELLA[paso(t + 90, 210, 3)], x + 12 - b.ax, 342 - b.ay, OP_ELLA);
}

/** Él: entra andando, se para a la derecha de la cruz y se vuelve hacia ella; se quita el gorro, se lo pone y sigue. */
function padre(l: Lienzo, t: number): void {
  const g = G76, P = PARADA_76, anda = t < g.paran || t >= g.siguen;
  const x = t < g.paran ? Math.round(P.el - (g.paran - t) * VEL) : t < g.siguen ? P.el : Math.round(P.el + (t - g.siguen) * VEL);
  PADRE.espejo = !anda; PADRE.ojos = undefined;
  if (anda) { PADRE.pose = 'caminar'; PADRE.cuadro = paso(t, 115, 8); }
  else if (t >= g.gorro[0] && t < g.gorro[3]) { PADRE.pose = 'quitar_gorro'; PADRE.cuadro = t < g.gorro[1] ? 0 : t < g.gorro[2] ? 1 : 2; }
  else { PADRE.pose = 'de_pie'; PADRE.cuadro = 0; }
  sombraLarga(l, x - 2, P.elY, 7, 60);
  lenador(l, x, P.elY, PADRE);
}

/** Ella: entra detrás de él, se para a la izquierda de la cruz y apoya la mano en su punta; luego siguen. */
function hija(l: Lienzo, t: number): void {
  const g = G76, P = PARADA_76, anda = t < g.paran || t >= g.siguen;
  const x = t < g.paran ? Math.round(P.ella - (g.paran - t) * VEL) : t < g.siguen ? P.ella : Math.round(P.ella + (t - g.siguen) * VEL);
  if (anda) { HIJA.pose = 'caminar'; HIJA.cuadro = paso(t + 60, 120, 6); }
  else if (t >= g.toca[0] && t < g.suelta[1]) { HIJA.pose = 'tocar_cruz'; HIJA.cuadro = t < g.toca[1] ? 0 : t < g.suelta[0] ? 1 : 2; }
  else { HIJA.pose = 'de_pie'; HIJA.cuadro = 0; }
  HIJA.punta = paso(t, 320, 3);
  sombraLarga(l, x - 2, P.ellaY, 7, 60);
  luciaAdulta(l, x, P.ellaY, HIJA);
}

/** Motas doradas como PUNTOS (nunca cruces): un píxel claro sobre uno naranja, que suben despacio. De pantalla. */
export function puntos(l: Lienzo, t: number): void {
  for (let i = 0; i < 26; i++) {
    const vida = (t / 1000) * (0.25 + azar(661, i) * 0.2) + azar(663, i), f = vida - Math.floor(vida);
    if (f > 0.75) continue;
    const x = Math.floor(azar(667, i) * 207 + Math.sin(t / 1400 + i) * 3), y = Math.floor(60 + azar(671, i) * 330 - (t / 1000) * (2 + azar(673, i) * 3));
    px(l, x, y, f > 0.3 && f < 0.5 ? PUNTO : TIBIO); px(l, x, y + 1, BAJO);
  }
}

export function dibujarP76(l: Lienzo, t: number): void {
  const g = G76;
  l.cam.y = Math.round(GRUA_76 * suave(entre(t, g.grua[0], g.grua[1])));
  fondo(l, t);
  if (t < g.lejos) { padre(l, t); hija(l, t); }                    // pasan DETRÁS: la tumba se pinta después
  let n = 0;
  while (n < 4 && t >= g.flores[n]) n++;
  TG.flores = n; TG.t = t;
  sombraLarga(l, TUMBA_76.x - 6, TUMBA_76.y - 1, 16, 58);
  tumbaGrande(l, TUMBA_76.x, TUMBA_76.y, TG);
  luzBase(l, 4);
  capa(l, 0.1); luzRedonda(l, SOL.x, SOL.y, 170); capa(l, 1);
  puntos(l, t);
  if (t >= g.cerrado[0] && t < g.cerrado[1]) acercar(l, CERRADO_76.cx, CERRADO_76.cy);
}
/** Para las pruebas: la punta de la cruz (donde apoya ella la mano). */
export const CIMA_CRUZ = { x: TUMBA_76.x - 1, y: TUMBA_76.y + TUMBA_GRANDE.cima };
