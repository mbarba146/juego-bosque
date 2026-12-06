// Láminas del hombre de negro (encargo V06), primera parte. Cada ficha pone las poses sobre nieve `j` (arriba)
// y sobre pared oscura (abajo), salvo las que son una escena de prueba.
//   node scripts/cine-lamina.mjs --modulo src/cinematica/personajes/negro.ts --ficha contraste --t 0 --salida <ruta>.png
import { F1_IDLE_A } from '../../render/arena/matrices_umbral_f1_a';
import { F3_RENDIDO } from '../../render/arena/matrices_umbral_f3_a';
import { limpiar, linea, pegar, rect, tramado } from '../nucleo/bufer';
import { contraluz, luzBase, luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { lenador } from './lenador';
import { ancla, ASTAS, caballero, hambriento, PLATO, POSES_CABALLERO, type OpcionesNegro, type Traje } from './negro';
import { FICHAS_2 } from './negro_fichas_2';

/** Fondo de lámina: nieve hasta y = 224 y pared de tablas oscura debajo. Suelos en y = 209 y y = 433. */
export function fondo(l: Lienzo): void {
  limpiar(l, 'j');
  tramado(l, 0, 210, 207, 14, 'j', 'q', 6);
  rect(l, 0, 224, 207, 224, 'c');
  for (let x = 20; x < 207; x += 46) rect(l, x, 224, 1, 210, 'p');
  rect(l, 0, 434, 207, 14, 'p');
}
export const SUELOS = [209, 433];
/** Banco bajo (6 px) bajo la cadera de una pose sentada cuyo apoyo está en x. */
export function banco(l: Lienzo, x: number, y: number): void { rect(l, x - 25, y - 6, 20, 6, 'm'); rect(l, x - 25, y - 6, 20, 1, 'r'); }
/** Amplía ×2 una matriz del juego (solo para comparar en lámina: la película nunca mezcla tamaños de píxel). */
function doble(m: string[]): string[] {
  return m.flatMap((f) => { const g = f.split('').map((c) => c + c).join(''); return [g, g]; });
}
const F1X2 = doble(F1_IDLE_A.filas), F3X2 = doble(F3_RENDIDO.filas);
const cab = (l: Lienzo, n: string, x: number, y: number, o?: OpcionesNegro): void => { caballero(l, n, x, y, o); };
const ham = (l: Lienzo, n: string, x: number, y: number, traje: Traje = 2, brasa?: number, t = 0): void => { hambriento(l, n, x, y, { traje, brasa, t }); };
/** Reparte poses del hambriento en `filas` renglones por suelo, de arriba abajo. */
export function rejilla(l: Lienzo, nombres: string[], columnas: number, alto = 56, traje: Traje = 2, brasa?: number): void {
  const filas = Math.ceil(nombres.length / columnas);
  for (const y of SUELOS) nombres.forEach((n, i) => ham(l, n, (207 / columnas) * ((i % columnas) + 0.42), y - (filas - 1 - Math.floor(i / columnas)) * alto, traje, brasa));
}

export const FICHAS: Fichas = {
  ...FICHAS_2,
  /** PODEROSO y DÉBIL juntos: el contraste del que depende el giro. Arriba, de pie y de rodillas; abajo, la misma mano tendida. */
  contraste(l, t) {
    fondo(l);
    cab(l, 'de_pie', 62, 209); ham(l, 'rodillas_a', 146, 209, 2, 1, t);
    banco(l, 62, 433); cab(l, 'ofrece', 62, 433); ham(l, 'suplica_3', 136, 433, 2, 1, t);
  },
  /** Hoja modelo: caballero, leñador y hambriento (de pie como puede y de rodillas). */
  hoja_modelo(l, t) {
    fondo(l);
    for (const y of SUELOS) { cab(l, 'de_pie', 28, y); lenador(l, 82, y); ham(l, 'encorvado', 130, y, 2, 1, t); ham(l, 'rodillas_a', 176, y, 2, 1, t); }
  },
  /** Continuidad con el juego: `idle_a` (F1) y `rendido` (F3) ampliados ×2, junto a las poses nuevas. */
  continuidad(l, t) {
    fondo(l);
    for (const y of SUELOS) {
      pegar(l, F1X2, 6, y - 95); cab(l, 'de_pie', 72, y);
      pegar(l, F3X2, 104, y - 47); ham(l, 'rodillas_a', 176, y, 2, 1, t);
    }
  },
  /** P3.1: a contraluz en el vano blanco, con el venado al hombro (astas de prueba; el venado es de V07). */
  puerta(l, t) {
    limpiar(l, 'c');
    for (let x = 14; x < 207; x += 30) rect(l, x, 0, 1, 330, 'p');
    rect(l, 0, 330, 207, 118, 'u');
    rect(l, 96, 196, 64, 134, 'x'); tramado(l, 96, 196, 64, 134, 'x', 'q', 4);
    for (let i = 0; i < 40; i++) rect(l, 98 + ((i * 37 + Math.floor(t / 40)) % 60), 198 + ((i * 53 + Math.floor(t / 25)) % 130), 2, 1, 'j');
    rect(l, 92, 192, 4, 138, 'p'); rect(l, 160, 192, 4, 138, 'p'); rect(l, 92, 192, 72, 4, 'p');
    tramado(l, 60, 330, 104, 10, 'u', 'j', 7);                                   // la nieve que entra por el piso
    const pose = t < 1500 ? 'carga' : t < 2000 ? 'reverencia_1' : t < 2500 ? 'reverencia_2' : 'reverencia_3';
    const p = caballero(l, pose, 128, 330, { espejo: true });
    const h = ancla(p, 'hombro', 128, 330, true);
    rect(l, h[0] - 4, h[1] - 7, 22, 8, 'k'); pegar(l, ASTAS[5].m, h[0] + 2, h[1] - 40);   // bulto y astas de prueba
    lenador(l, 40, 330);
    luzBase(l, 1); luzRedonda(l, 128, 262, 150);
    const m = POSES_CABALLERO[pose];
    contraluz(l, m.m, 128 - (m.m[0].length - 1 - m.ax), 330 - m.ay, 1, 1, 3, true);
  },
  /** P3.6: los cuatro gestos del trato, sentado: señalar abajo (el venado), al fondo (la niña), palma al pecho, mano tendida. */
  gestos(l) {
    fondo(l);
    for (const y of SUELOS) {
      banco(l, 42, y - 96); cab(l, 'senala_abajo', 42, y - 96); banco(l, 136, y - 96); cab(l, 'senala_fondo', 136, y - 96);
      banco(l, 42, y); cab(l, 'palma_pecho', 42, y); banco(l, 136, y); cab(l, 'ofrece', 136, y);
    }
  },
  /** P3.4–P3.5: sentarse (3), y sentado con la manta y el vaso. */
  sentado(l) {
    fondo(l);
    for (const y of SUELOS) {
      cab(l, 'sentarse_1', 40, y - 62); cab(l, 'sentarse_2', 112, y - 62); banco(l, 180, y - 62); cab(l, 'sentado', 180, y - 62);
      banco(l, 60, y); cab(l, 'sentado_vaso', 60, y, { vaso: 'lleno' }); banco(l, 150, y); cab(l, 'sentado_vaso', 150, y, { manta: true, vaso: 'lleno' });
    }
  },
  /** P6.4: bebe a dos manos, tirita (2 cuadros) y, en seco, compuesto. Mismos pies y mismo asiento. */
  tirita_compuesto(l, t) {
    fondo(l);
    for (const y of SUELOS) {
      banco(l, 42, y - 70); cab(l, 'bebe', 42, y - 70); banco(l, 136, y - 70); cab(l, t % 166 < 83 ? 'tirita_a' : 'tirita_b', 136, y - 70);
      banco(l, 42, y); cab(l, 'tirita_b', 42, y); banco(l, 136, y); cab(l, 'sentado_vaso', 136, y, { vaso: 'vacio' });
    }
  },
  /** P6.2: gateo de 6 cuadros. */
  gatear(l) { fondo(l); rejilla(l, ['gatas_1', 'gatas_2', 'gatas_3', 'gatas_4', 'gatas_5', 'gatas_6'], 3, 44, 2, 1); },
  /** P6.6: sentado con el plato, comer (5) y lamer (3); arriba impecable, en medio gastado, abajo harapos. */
  comer(l, t) {
    fondo(l);
    const n = ['plato', 'come_1', 'come_2', 'come_3', 'come_4', 'come_5', 'lame_1', 'lame_2', 'lame_3'];
    for (const y of SUELOS) n.forEach((nombre, i) => {
      const x = 69 * ((i % 3) + 0.42), yy = y - (2 - Math.floor(i / 3)) * 56, traje = Math.floor(i / 3) as Traje;
      const p = hambriento(l, nombre, x, yy, { traje, brasa: 3 - traje, t });
      const pl = ancla(p, 'plato', x, yy); pegar(l, PLATO, pl[0] - 5, pl[1] - 1);
      if (i > 0 && i < 5) { const m = ancla(p, 'mano', x, yy); rect(l, m[0] + 1, m[1] - 3, 3, 3, emi('y')); }
    });
  },
  /** P6.9: tirar del hilo (4): no sale. El hilo de prueba va de las manos a la derecha. */
  tirar_hilo(l, t) {
    fondo(l);
    for (const y of SUELOS) ['tira_1', 'tira_2', 'tira_3', 'tira_4'].forEach((n, i) => {
      const x = 104 * ((i % 2) + 0.36), yy = y - (1 - Math.floor(i / 2)) * 60, p = hambriento(l, n, x, yy, { brasa: 1, t });
      const m = ancla(p, 'mano', x, yy), c = ancla(p, 'pecho', x, yy, false, [0, 0]);
      linea(l, c[0] + 3, c[1], m[0] + 2, m[1], emi('t')); linea(l, m[0] + 2, m[1], x + 62, yy - 1, emi('t'));
    });
  },
};
