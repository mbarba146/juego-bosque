// Acto VI-b (encargo V12g), tercera parte: P6.10, los tres recuerdos se le escapan entre los dedos y vuelven al hombre.
import type { Lienzo } from '../nucleo/tipos';
import { luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { acercar } from '../nucleo/zoom';
import { pm } from '../efectos/base';
import { entre, mezcla, paso } from '../nucleo/ruido';
import { lagrima } from '../efectos/ceniza_niebla';
import { chispas, latido, luzVuela, PT, type OpcionesHilo } from '../efectos/dorado';
import { destelloDorado, estampa, fuenteFija } from '../efectos/estampa';
import { copos } from '../efectos/nieve';
import { claroM } from '../escenarios/claro';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, hambriento, type OpcionesNegro } from '../personajes/negro';
import { ENCUADRE_CLARO as E } from './acto0';
import { cuadroEstampa, fuenteEstampa, RECORTE_ESTAMPA, type Recuerdo } from './acto1_estampas';
import { ARO, aroNieve, COPOS_CLARO, escopetaNieve, hiloClaro, NEGRO_TRAS, PASO_610, QUIETOS, TIRADA } from './acto6_b1';

// ── P6.10 · 7 s · M lateral, con tres destellos a pantalla completa ────────────────────────────────
// Se ve: al dar el hombre el primer paso, el hilo suelto se afloja del todo. La figura se aprieta el pecho con
//   las dos manos para que nada salga, pero entre sus dedos se le escapan tres luces doradas grandes y muchas
//   chispas, que vuelan hacia el hombre. Al entrar cada una en su pecho, la pantalla entera muestra un segundo,
//   en dorado, una escena ya vista: la cena de los tres, la bufanda que anuda la mujer del chal verde, el conejo
//   que pasa de unas manos a otras. El hombre se endereza, su camisa vuelve a ser roja viva y le corre una lágrima.
// Se entiende: sin el hilo la figura no puede retenerlos: se le escapan, y el hombre recupera todos sus recuerdos.
/**
 * Golpes (ms): él, ya vuelto hacia la derecha (P6.9), da el primer paso y el hilo se apaga · la figura se aprieta el pecho · TRES
 * veces (cada `ciclo`): una luz se le escapa entre los dedos y vuela 0,8 s hasta el pecho del hombre; al entrar,
 * la pantalla entera es ese recuerdo en oro (1,1 s) · tras el primero él se vuelve, con la mano en el pecho ·
 * tras el tercero está derecho, con la camisa roja, y le corre una lágrima.
 */
export const G610 = { paso: [150, 650], aprieta: 300, inicio: 500, ciclo: 1900, vuelo: 800, destello: 1100, fin: 500 + 3 * 1900, lagrima: [6250, 7000] };
/** El orden en que vuelven: lo último que se comió la figura sale primero. */
export const ORDEN_610: readonly Recuerdo[] = ['cena', 'bufanda', 'conejo'];
/** Con movimiento reducido no hay destello: el recuerdo se ve en una estampa quieta de este radio, al centro. */
export const RADIO_REDUCIDO = 60;
/**
 * El cuadro fijo de cada destello (V15 B16): el MISMO instante de la estampa (`INSTANTE_ESTAMPA`), recortado a las
 * figuras como el del conejo (lo demás, a oscuras) y ampliado ×2 sobre su recorte para que llene la pantalla. El conejo
 * es el `cuadroEstampa` tal cual: ya la llena.
 */
function cuadroDestello(f: Lienzo, cual: Recuerdo): void {
  cuadroEstampa(f, cual);
  if (cual === 'conejo') return;
  const r = RECORTE_ESTAMPA[cual];
  acercar(f, r.x + r.w / 2, r.y + r.h / 2);
}
const PINTA_DESTELLO: Record<Recuerdo, (f: Lienzo) => void> = {
  cena: f => cuadroDestello(f, 'cena'), bufanda: f => cuadroDestello(f, 'bufanda'), conejo: f => cuadroDestello(f, 'conejo'),
};
const CLAVE_DESTELLO: Record<Recuerdo, string> = { cena: 'V15.cena', bufanda: 'V15.bufanda', conejo: 'V15.conejo' };
/** Sin memoria por cuadro: la clave y la función de pintar de cada destello están hechas de antemano. */
const fuenteDestello = (cual: Recuerdo): Lienzo => fuenteFija(CLAVE_DESTELLO[cual], PINTA_DESTELLO[cual]);
const EL: OpcionesLenador = { edad: 'viejo' };
const NEGRO: OpcionesNegro = { traje: 2, brasa: 2 };
const APAGADO: OpcionesHilo = { brillo: 0 };
const VUELO: number[] = [0, 0, 0, 0, 0, 0, 0, 0];
const PASO_X = PASO_610;
const NUCLEO = emi('x'), CALOR = emi('y'), BORDE = emi('t'), ORILLA = emi('o');

/** Luz redonda y maciza en el pecho (núcleo `x`, cruz `y`, borde `t`/`o`), mayor con cada recuerdo, y su halo de luz. */
function calor(l: Lienzo, x: number, y: number, f: number, n: number): void {
  luzRedonda(l, x, y, 8 + 4 * n * f);
  const r = f > 0.6 ? 2 : 1;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.abs(dx) + Math.abs(dy);
    if (d <= r + (r > 1 ? 1 : 0) && !(r > 1 && Math.abs(dx) === 2 && Math.abs(dy) === 2)) pm(l, x + dx, y + dy, d === 0 ? NUCLEO : d === 1 ? CALOR : d === 2 ? BORDE : ORILLA);
  }
}

export function dibujarP610(l: Lienzo, t: number): void {
  const g = G610, n = Math.floor((t - g.inicio) / g.ciclo), e = t - g.inicio - n * g.ciclo;       // n: cuál recuerdo; e: su reloj
  const llegadas = t < g.inicio ? 0 : Math.min(3, n + (e >= g.vuelo ? 1 : 0));
  claroM(l, 'mancha');
  escopetaNieve(l);
  // la figura: se aprieta el pecho con las dos manos (tiembla entre dos poses); al final, las manos caen
  const vacia = t >= g.fin - g.destello + 200;
  NEGRO.t = t; NEGRO.brasa = vacia ? 1 : 2;
  const q = hambriento(l, t < g.aprieta ? 'tiende_suelo' : vacia ? 'pecho_abierto' : paso(t, 240, 2) ? 'aprieta_b' : 'aprieta_a', NEGRO_TRAS, E.PISO, NEGRO);
  const c = ancla(q, 'pecho', NEGRO_TRAS, E.PISO), cx = c[0], cy = c[1];
  // el hombre: vuelto a la derecha (de espaldas a ella), un paso; al entrarle la primera luz se vuelve con la mano en el pecho; al final, derecho
  let x: number = E.LENADOR_X;
  EL.ojos = undefined; EL.edad = llegadas >= 3 ? 'erguido' : 'viejo';
  if (t < g.paso[0]) { EL.pose = 'de_pie'; EL.cuadro = 0; EL.espejo = false; }
  else if (llegadas === 0) { EL.pose = t < g.paso[1] ? 'caminar' : 'de_pie'; EL.cuadro = t < g.paso[1] ? paso(t - g.paso[0], 110, 8) : 0; EL.espejo = false; x = Math.round(mezcla(E.LENADOR_X, E.LENADOR_X + PASO_X, entre(t, g.paso[0], g.paso[1]))); }
  else if (llegadas < 3) { EL.pose = 'mano_pecho'; EL.cuadro = 2; EL.espejo = true; EL.ojos = 'angustia'; x = E.LENADOR_X + PASO_X; }
  else { EL.pose = 'de_pie'; EL.cuadro = 0; EL.espejo = true; EL.ojos = 'llanto'; x = E.LENADOR_X + PASO_X; }
  lenador(l, x, E.PISO, EL);
  const a = anclasLenador(x, E.PISO, EL), px = a.pechoX, py = a.pechoY, ox = a.ojosX, oy = a.ojosY;
  copos(l, QUIETOS, COPOS_CLARO);
  luzRedonda(l, cx, cy, 12);
  // el hilo suelto: se apaga con el primer paso y se consume hacia el pecho negro
  const suelto = t < g.paso[0] + 150;
  hiloClaro(l, t, cx, cy, TIRADA.x - ARO.rx, TIRADA.y, 1 - entre(t, g.inicio + g.ciclo, g.fin - g.destello), suelto ? undefined : APAGADO);
  aroNieve(l, t, TIRADA.x, TIRADA.y, suelto ? 1 : 0);
  if (n >= 0 && n < 3) {
    // la luz que se le escapa entre los dedos: sube, cruza el claro en arco y le entra al pecho
    VUELO[0] = cx + 3; VUELO[1] = cy - 1; VUELO[2] = cx + 24; VUELO[3] = cy - 30 - n * 7;
    VUELO[4] = px - 30; VUELO[5] = py - 26 + n * 5; VUELO[6] = px; VUELO[7] = py;
    const v = e / g.vuelo;
    chispas(l, cx + 3, cy, px, py, entre(e, -80, g.vuelo + 250), t, n === 2 ? 14 : 13, 22, 13 + n * 7);
    if (v < 1) { luzVuela(l, VUELO, v, t, 2, 12); luzRedonda(l, PT.x, PT.y, 16); }
  }
  // cada luz que entra late en su pecho; desde la primera, el resplandor se queda
  // el calor que vuelve a su pecho: una luz redonda que late y alumbra alrededor (no un parche tramado)
  if (llegadas > 0) calor(l, px, py, Math.max(0.4, latido(t, g.inicio + (llegadas - 1) * g.ciclo + g.vuelo, 1, 500)), llegadas);
  if (llegadas >= 3) lagrima(l, ox - 3, oy + 2, 0.85 * entre(t, g.lagrima[0], g.lagrima[1]), 7);
  // el recuerdo, a pantalla completa y en oro, por corte (V15 B16: el tramado de entrada era un damero)
  if (n >= 0 && n < 3 && e >= g.vuelo) {
    const f = e - g.vuelo < g.destello ? 1 : 0;                                          // entra y sale por corte: sin damero
    const cual = ORDEN_610[n];
    if (!destelloDorado(l, fuenteDestello(cual), f) && f > 0) estampa(l, 103, 224, RADIO_REDUCIDO, fuenteEstampa(cual), t, RECORTE_ESTAMPA[cual]);
  }
}
