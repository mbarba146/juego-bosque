// Acto VI · El hambre (encargo V12f; V15 lote 10, B15), quinta parte: P6.7, los hilos grises (el contraplano de P4.8).
import type { Lienzo } from '../nucleo/tipos';
import { linea } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, mezcla, paso, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { luzLumbre, prender, radioPrender } from '../efectos/lumbre';
import { FILA, HOGAR_PUESTO, PISO, puesto, type EstadoPuesto } from '../escenarios/purgatorio';
import { alma, anclasAlma, hiloGris, type OpcionesAlma, type Quien } from '../personajes/almas';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, hambriento, POSES_HAMBRIENTO, type OpcionesNegro } from '../personajes/negro';
import { vinetaLlena } from './acto6_a_comun';

// ── P6.7 · 6 s · M lateral (viñeta) ────────────────────────────────────────────────────────────────
// Se ve: mientras el hombre, lejos, alza la mano ante la niebla, la figura negra, de rodillas junto al
//   mostrador, sopla la lumbre con desesperación hasta prenderla; jala de sus hilos grises a tres personas
//   grises para ponerlas en fila; corre a esconderse tras un tronco y se retuerce las manos mirando al hombre.
//   Cuando el hombre regresa, la figura se deja caer sentada, agotada.
// Se entiende: el que trabajaba sin descanso para que el hombre no se fuera era la figura negra; nada detenía
//   al hombre.
// V15 (B15): 6 s. V15 corta A: en CERRADO (×2) sobre la figura, la lumbre y los hilos (el ciego: «oscuro y diminuto,
//   no se ve nada»). La lumbre alumbra fuerte y la figura queda en silueta negra contra el resplandor, con su filo de
//   fuego; la pared de niebla queda fuera de cuadro y los troncos de primer término ya no se pintan (tapaban su silueta). Ya no corre al tronco: tras jalar a las almas se queda
//   junto a la lumbre retorciéndose las manos, mirando hacia donde está el hombre; cuando él vuelve y entra en cuadro,
//   ella se desploma. La viñeta sigue abriéndose al final.
/** Golpes (ms): sopla tres veces (3 cuadros cada una) y la lumbre prende · tres tirones de hilo, uno por alma · se retuerce las manos junto a la lumbre · el hombre baja la mano y regresa · se desploma · la viñeta se abre. */
export const G67 = {
  sopla: [150, 1500], tiron: [1650, 2100, 2550], dura: 420, espera: 3050, baja: 3900, regresa: 4200,
  desploma: [4450, 4600, 4750], abre: [5000, 5800], mano: [250, 700],
};
/** Cámara: el hogar abajo a la izquierda, el hombre en medio; baja 86 px para que el hogar (primer término) quepa en el óvalo. */
export const CAM_67 = { x: 224, y: 86 };
/** El cerrado (punto de PANTALLA que se amplía ×2): la figura, la lumbre y las tres almas con sus hilos llenan el óvalo. */
export const CERRADO_67 = { cx: 46, cy: 251 };
const SITIO: EstadoPuesto = { t: 0, mostrador: 3, rayas: 20, lena: 6, hogar: true };   // el puesto de P4.8 (V12d)
const HOGAR = { x: HOGAR_PUESTO.x, y: HOGAR_PUESTO.y };
const SOPLA_X = HOGAR.x - 21, SOPLA_Y = HOGAR.y + 2, HOMBRE_X = CAM_67.x + 104;
/** Las tres almas: de dónde las saca (sueltas, a la deriva hacia la niebla) y su sitio en la fila. Miran al mostrador. */
const ALMAS: { quien: Quien; de: number; a: number }[] = [
  { quien: 'sombrero', de: 266, a: FILA[0].x - 8 }, { quien: 'panoleta', de: 288, a: FILA[1].x - 8 }, { quien: 'muchacho', de: 310, a: FILA[2].x - 8 },   // los sitios de P4.8; sin tapar al hombre
];
const GRIS_CLARO = emi('a'), GRIS_HILO = emi('i');
const GRIS: OpcionesAlma = { espejo: true }, EL: OpcionesLenador = { edad: 'viejo', pose: 'mano_niebla', cuadro: 0, lazada: true, ojos: 'vacio', color: true };
/** El filo de la figura es de fuego (`o`), del lado de la lumbre: silueta negra recortada contra el resplandor. */
const NEGRO: OpcionesNegro = { traje: 2, brasa: 1, periodo: 700, filo: 1, filoClave: 'o' };

export function dibujarP67(l: Lienzo, t: number): void {
  l.cam.x = CAM_67.x; l.cam.y = CAM_67.y;
  SITIO.t = t;
  puesto(l, SITIO);
  // el hombre, lejos (fuera de cuadro), ante la niebla: alza la mano y la detiene a un palmo; la baja; regresa y entra en cuadro
  const vuelve = t >= G67.regresa;
  if (vuelve) { EL.pose = 'caminar'; EL.cuadro = paso(t - G67.regresa, 110, 8); EL.espejo = true; }
  else { EL.pose = 'mano_niebla'; EL.espejo = false; EL.cuadro = t >= G67.baja ? 0 : Math.floor(entre(t, G67.mano[0], G67.mano[1]) * 2.99); }
  lenador(l, HOMBRE_X - (vuelve ? Math.round((t - G67.regresa) * 0.028) : 0), PISO, EL);
  // la figura negra: sopla · jala · se retuerce las manos junto a la lumbre · se desploma
  let pose = 'sopla_1', n = -1;
  const x = t < G67.sopla[1] ? SOPLA_X : SOPLA_X + 8, y = SOPLA_Y;
  for (let i = 0; i < 3; i++) if (t >= G67.tiron[i] && t < G67.tiron[i] + G67.dura) n = i;
  const sop = entre(t, G67.sopla[0], G67.sopla[1]);
  if (t < G67.sopla[1]) pose = `sopla_${1 + (Math.floor(sop * 9) % 3)}`;
  else if (t < G67.espera) pose = n < 0 ? 'jala_1' : t < G67.tiron[n] + 130 ? 'jala_1' : t < G67.tiron[n] + 260 ? 'jala_2' : 'jala_3';
  else pose = t < G67.desploma[0] ? (paso(t, 110, 2) ? 'retuerce_b' : 'retuerce_a') : t < G67.desploma[1] ? 'desploma_1' : t < G67.desploma[2] ? 'desploma_2' : 'desploma_3';
  // las almas y sus hilos grises: ella las JALA hasta su sitio (el hilo, tenso, va de la muñeca a su puño)
  for (let i = 0; i < 3; i++) {
    const a = ALMAS[i], va = suave(entre(t, G67.tiron[i] + 100, G67.tiron[i] + G67.dura)), ax = Math.round(mezcla(a.de, a.a, va));
    const jalada = va > 0 && va < 1;
    GRIS.pose = jalada ? 'jalada' : va >= 1 ? 'gesto' : 'de_pie'; GRIS.cuadro = jalada ? paso(t, 90, 2) : va >= 1 ? paso(t, 260, 4) : 0;
    alma(l, a.quien, ax, PISO, GRIS);
    const m = anclasAlma(a.quien, ax, PISO, GRIS), mx = m.munecaX, my = m.munecaY;
    const h = ancla(POSES_HAMBRIENTO[pose][2], 'mano', x, y), hx = h[0], hy = h[1];
    if (i === n) { linea(l, mx, my + 1, hx, hy + 1, GRIS_HILO); linea(l, mx, my, hx, hy, GRIS_CLARO); }   // el tirón: tenso y a la vista
    else { hiloGris(l, mx, my, hx, hy, 7, false); hiloGris(l, mx, my + 1, hx, hy + 1, 7, false); }          // flojo, pero siempre hasta su mano
  }
  NEGRO.t = t; NEGRO.tiembla = pose.startsWith('retuerce');
  hambriento(l, pose, x, y, NEGRO);
  luzBase(l, 2);
  const p = entre(t, G67.sopla[0] + 250, G67.sopla[1]);                        // la lumbre prende igual que en P4.8, y alumbra más
  luzLumbre(l, HOGAR.x, HOGAR.y - 6, 14 + 86 * radioPrender(p), t);
  prender(l, HOGAR.x, HOGAR.y, t, p, 3);
  luzRedonda(l, HOMBRE_X, PISO - 34, 34, 3);
  l.cam.x = 0; l.cam.y = 0;
  acercar(l, CERRADO_67.cx, CERRADO_67.cy);
  vinetaLlena(l, t, G67.abre[0], G67.abre[1]);
}
