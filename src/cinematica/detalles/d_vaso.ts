// P3.3 · El vaso (encargo V11a). Una mano curtida sostiene un vaso que se llena de una jarra; lo acerca
// a un guante negro de puño blanco, que lo toma del borde con dos dedos y se lo lleva.
// V15 (R20): manos por masas (manos-trucos.md); el guante toma el vaso por fuera, con índice y pulgar.
import { elipse, limpiar, pegar, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, suave } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { escalar, manga } from './d_mano';
import { GUANTE, PUNO_BLANCO, SACO } from './d_tipos';
import { dedos, pulgar, surcos, type Pieza } from './d_apreton_piezas';
import { MANO_LENADOR } from './d_talla';
import { cadena, masa, tela, type Capsula, type Punto, type Tela, type Tonos } from './d_trazo';

const LEN = escalar(MANO_LENADOR.joven, 1.1), W = LEN.ancho, E = W / 55;
const VW = 48, VH = 92;                                       // el vaso
/** Centro de la base del vaso dentro de la tela de la mano del hombre. */
const B: Punto = [160, 150];
/**
 * La mano del hombre (V15, receta de manos-trucos): entra por la izquierda y la manga roja se corta con el borde
 * del cuadro. Palma y dedos van DETRÁS del vaso; por delante solo cruzan el pulgar y las cuatro yemas que lo
 * rodean. `suelta`: la mano abierta, ya sin vaso (dedos tendidos, pulgar arriba).
 */
function manoVaso(suelta: boolean): Pieza {
  const t = tela(210, 180), frente = tela(210, 180), piel = LEN.piel, P = (x: number, y: number): Punto => [B[0] + x * E, B[1] + y * E];
  const largos = suelta ? [46, 50, 48, 41] : [61, 64, 62, 56];
  const d = dedos(P(-32, -38), suelta ? 0.1 : -0.04, 46 * E, largos.map(v => v * E), suelta ? 0.07 : 0.02);
  const p0 = P(-80, -31), p1 = P(-38, -37);
  masa(t, [[p0[0], p0[1], 0.4 * W, p1[0], p1[1], 0.4 * W], ...d], piel);
  surcos(t, d, piel.sombra, 0.12, 0.92);
  manga(t, p0[0], p0[1], -0.1, W * 0.46, 150, MANO_LENADOR.manga.joven, MANO_LENADOR.puno.joven);
  if (suelta) pulgar(t, [P(-60, -40), P(-46, -66), P(-36, -84)], [12 * E, 9.5 * E, 8 * E], LEN);
  else {
    const yemas: Capsula[] = d.map(c => [c[3], c[4], c[5], c[3] - 13 * E, c[4] + 1, c[5] * 0.94]);   // las puntas vuelven por delante del vidrio
    masa(frente, yemas, piel);
    surcos(frente, yemas, piel.sombra, 0, 1);
    pulgar(frente, [P(-56, -26), P(-36, -40), P(-17, -47)], [12.5 * E, 10 * E, 8.5 * E], LEN);
  }
  return { t, ancla: B, frente };
}
const TIENDE = manoVaso(false), SUELTA = manoVaso(true);

/** Borde del vaso (su centro) dentro de la tela del guante. */
const R: Punto = [70, 150];
/**
 * La mano negra: baja desde arriba a la derecha, con su manga y el puño blanco, y toma el vaso POR FUERA del borde:
 * el pulgar en una pared y el índice en la otra. Los otros tres dedos cuelgan recogidos, detrás. Nada entra en el agua.
 */
const GUANTE_T: Tela = (() => {
  const t = tela(180, 200), P = (x: number, y: number): Punto => [R[0] + x, R[1] + y], h = VW / 2;
  for (let i = 2; i >= 0; i--) {                              // medio, anular y meñique: tres ganchos flojos
    masa(t, cadena([P(28 + i * 8, -46 - i * 5), P(41 + i * 8, -33 - i * 4), P(35 + i * 8, -22 - i * 3)], [6.5, 6, 5]), GUANTE);
  }
  const m = P(52, -74);                                       // la muñeca
  masa(t, [[P(6, -50)[0], P(6, -50)[1], 15, P(34, -60)[0], P(34, -60)[1], 16], [P(30, -58)[0], P(30, -58)[1], 15, m[0], m[1], 12]], GUANTE);
  masa(t, cadena([P(22, -44), P(h + 9, -24), P(h + 6, -6), P(h + 2, 9)], [7, 6, 5.2, 4.4]), GUANTE);       // índice: por fuera, pared derecha
  masa(t, cadena([P(2, -44), P(-h - 4, -30), P(-h - 6, -8), P(-h - 2, 9)], [8, 7, 6, 5]), GUANTE);       // pulgar: por fuera, pared izquierda
  manga(t, m[0], m[1], 2.1, 15, 150, SACO, PUNO_BLANCO, 8, 7);
  return t;
})();

const BARRO: Tonos = { luz: 'C', base: 'D', sombra: 'G', linea: 'k', brillo: 'x' };
const PICO: Punto = [88, 82];                                 // por donde sale el agua, dentro de su tela
const JARRA: Tela = (() => {                                  // jarra de barro, volcada: entra por arriba a la izquierda
  const t = tela(110, 100);
  masa(t, cadena([[22, 10], [50, 8], [70, 30], [72, 52]], [4, 4.5, 4.5, 4]), BARRO);   // el asa, por arriba
  masa(t, [[28, 36, 25, 46, 50, 23]], BARRO);                                   // la panza
  masa(t, [[58, 58, 14, 74, 70, 12]], BARRO);                                   // el cuello
  masa(t, [[70, 84, 4, 90, 64, 4]], BARRO);                                     // el labio
  masa(t, [[74, 80, 1.5, 87, 67, 1.5]], { luz: 'k', base: 'k', sombra: 'k', linea: '' });   // la boca, oscura
  for (const d of [0, 5]) masa(t, [[52 + d, 28 + d, 1, 26 + d, 62 + d, 1]], { luz: 'd', base: 'd', sombra: 'd', linea: '' });   // dos rayas pintadas
  return t;
})();

/** Momentos (ms) del plano de 4 s. */
export const TIEMPOS_VASO = { llena: 150, lleno: 1650, acerca: 2000, pinza: 2900, toma: 3300, fin: 4000 };
const T = TIEMPOS_VASO;
/** El agua es emisiva: conserva su azul claro en el rojo de `trato`. */
const AGUA = emi('Q'), HONDA = emi('A'), CRESTA = emi('x');
/** Centro de la base del vaso al llenarse y el borde por donde lo toma el guante. */
export const ANCLAS = { vaso: { x: 108, y: 300 }, borde: { x: 124, y: 208 }, pico: { x: 96, y: 196 } };
export interface OpcionesVaso { /** 0..1: nivel del agua (sin él, sube solo mientras cae el chorro). */ nivel?: number }

function vaso(l: Lienzo, x: number, y: number, nivel: number): void {
  const x0 = x - VW / 2, y0 = y - VH;
  tramado(l, x0 + 1, y0, VW - 2, VH - 3, '.', 'q', 3);        // el vidrio apenas vela lo que hay detrás
  const alto = Math.round(nivel * (VH - 18));
  if (alto > 0) {                                             // el agua: el único azul claro del cuadro
    rect(l, x0 + 2, y - 4 - alto, VW - 4, alto, AGUA);
    tramado(l, x0 + 2, y - 4 - Math.floor(alto / 2), VW - 4, Math.floor(alto / 2), AGUA, HONDA, 6);
    rect(l, x0 + 2, y - 4 - alto, VW - 4, 2, CRESTA); rect(l, x0 + 5, y - 1 - alto, 10, 1, CRESTA);
  }
  rect(l, x0, y0, 1, VH, 'a'); rect(l, x0 + VW - 1, y0, 1, VH, 'a');            // paredes
  rect(l, x0, y - 4, VW, 4, 'q'); rect(l, x0 + 1, y - 1, VW - 2, 1, 'i'); rect(l, x0, y - 4, VW, 1, 'a');   // fondo grueso
  elipse(l, x, y0, VW / 2, 2, 'a'); elipse(l, x, y0, VW / 2 - 2, 1, 'p');       // la boca
  rect(l, x0 + 4, y0 + 6, 2, VH - 20, 'x'); rect(l, x0 + 7, y0 + 10, 1, 16, 'x'); rect(l, x0 + VW - 5, y0 + 8, 1, 10, 'x');   // un brillo en el vidrio
}

export function dibujar(l: Lienzo, t: number, o: OpcionesVaso = {}): void {
  limpiar(l, 'p');
  tramado(l, 0, 0, 207, 110, 'k', 'p', 7);
  tramado(l, 0, 110, 207, 240, 'p', 'c', 6);
  rect(l, 0, 350, 207, 98, 'c'); tramado(l, 0, 350, 207, 98, 'c', 'k', 9); rect(l, 0, 350, 207, 2, 'm');   // la mesa
  const va = suave(entre(t, T.acerca, T.acerca + 800)), toma = suave(entre(t, T.toma, T.fin));
  const hx = ANCLAS.vaso.x + Math.round(va * 16), hy = ANCLAS.vaso.y - Math.round(va * 4);   // la base del vaso en la mano
  const vx = hx, vy = hy - Math.round(toma * 22);             // el vaso, ya del guante: sube
  const nivel = o.nivel ?? entre(t, T.llena, T.lleno);
  const m = t < T.toma ? TIENDE : SUELTA, mx = hx - B[0] - Math.round(toma * 70), my = hy - B[1] + Math.round(toma * 14);   // la del hombre suelta y se retira
  pegar(l, m.t, mx, my);
  if (t < T.lleno + 500) {                                    // la jarra y su chorro
    const sale = Math.round(suave(entre(t, T.lleno, T.lleno + 450)) * 120), jx = ANCLAS.pico.x - PICO[0] - sale, jy = ANCLAS.pico.y - PICO[1] - sale;
    if (t >= 60 && t < T.lleno) {
      const cx = ANCLAS.pico.x + 2, y0 = ANCLAS.pico.y - 2, y1 = hy - 5 - Math.round(nivel * (VH - 18)), f = Math.floor(t / 80) % 5;
      rect(l, cx, y0, 4, y1 - y0, AGUA); rect(l, cx + (f & 1), y0, 1, y1 - y0, CRESTA);
      for (let i = 0; i < 4; i++) rect(l, cx + ((i + f) % 3), y0 + ((i * 17 + f * 9) % Math.max(1, y1 - y0)), 2, 3, HONDA);
      rect(l, cx - 3 + f, y1 - 2, 2, 1, CRESTA); rect(l, cx + 4 - (f % 3), y1 - 3, 1, 1, CRESTA);   // salpica
    }
    pegar(l, JARRA, jx, jy);
  }
  vaso(l, vx, vy, nivel);
  if (m.frente) pegar(l, m.frente, mx, my);                   // el pulgar y las yemas, por delante del vidrio
  const llega = suave(entre(t, T.acerca + 200, T.pinza)), lejos = Math.round((1 - llega) * 260);
  pegar(l, GUANTE_T, vx - R[0] + Math.round(lejos * 0.9), vy - VH - R[1] - Math.round(lejos * 0.45));   // baja por su manga hasta el borde
  luzBase(l, 2);
  luzRedonda(l, vx - 20, vy - 60, 250 + parpadeo(t));
}

export const FICHAS: Fichas = {
  /** t en ms (0..4000): se llena, lo acerca, el guante lo pinza y se lo lleva. */
  vaso(l, t) { dibujar(l, t); },
};
