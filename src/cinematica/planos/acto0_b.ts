// Acto 0 (encargo V12a), segunda parte: P0.2, el hueco del pecho y la entrada al recuerdo. V15 lote 11 (A12):
// suelta la escopeta, se acerca y se inclina; corte a cerrado ×2 y el hueco crece DENTRO de la silueta.
import type { Lienzo } from '../nucleo/tipos';
import { elipse } from '../nucleo/bufer';
import { luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, mezcla, ruido1, suave } from '../nucleo/ruido';
import { acercarA } from '../nucleo/zoom';
import { pm } from '../efectos/base';
import { copos, type OpcionesCopos } from '../efectos/nieve';
import { luzDorada } from '../efectos/dorado';
import { estampa } from '../efectos/estampa';
import { claroM, PISO_CLARO } from '../escenarios/claro';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, hambriento, POSES_HAMBRIENTO, type OpcionesNegro } from '../personajes/negro';
import { objeto } from '../personajes/objetos_2';
import { fuenteEstampa, RECORTE_ESTAMPA } from './acto1_estampas';

const NEGRO_X = 66, LENADOR_X = 150;
const C = ancla(POSES_HAMBRIENTO.rodillas_a[2], 'pecho', NEGRO_X, PISO_CLARO);
/** El hueco del pecho en el encuadre fijo del claro: centro del iris de P6.1. */
export const CENTRO_HUECO: readonly [number, number] = [C[0], C[1]];

// ── P0.2 · 4 s · M lateral → cerrado ×2 ────────────────────────────────────────────────────────────
// Se ve: la figura negra, encorvada y raída, tiene un hueco en el pecho con una brasa débil. El hombre, que
//   tiene la barba gris, da un paso y se inclina a mirar. Dentro del hueco, alrededor de la brasa, giran tres
//   luces doradas pequeñas; en la más cercana se distingue una escena diminuta: tres personas sentadas a una
//   mesa. La imagen entra por el hueco hasta esa escena.
// Se entiende: la figura guarda dentro algo que tiene que ver con el hombre; lo que sigue es lo que hay ahí.
/**
 * Golpes (ms): con la escopeta baja, como acaba P0.1 · la suelta en la nieve (donde sigue en el acto VI) · se
 * acerca · se inclina (4 cuadros) · CORTE a cerrado ×2 (F1) · el hueco crece dentro de la silueta: cabeza con su
 * cara, lomo y rodillas asoman alrededor hasta el final · la escena, 1 s (y el iris, desde el hueco).
 */
export const G02 = { suelta: 250, paso: [350, 1000], inclina: [1050, 1550], cerrado: 1500, entra: [1750, 2500], iris: 3400 };
/** Hasta dónde se acerca (los pies): en el cerrado caben los dos, él inclinado sobre la figura. */
export const LLEGA_02 = 128;
/**
 * El cerrado (F1): el punto del mundo 3 px abajo y atrás del pecho (la brasa dentro del hueco, la cara fuera) cae en
 * pantalla JUSTO en el hueco del encuadre fijo, `HUECO_02` (el iris de la tabla y el de P6.1). La figura a la izquierda,
 * él inclinado a la derecha; las cabezas hacia y 265–290 de pantalla.
 */
export const CERRADO_02 = { cx: C[0] - 3, cy: C[1] + 3 };
export const HUECO_02: readonly [number, number] = [C[0], C[1]];
/** Radio del hueco (pantalla, en el cerrado) y de la estampa de la cena: la silueta debe asomar alrededor. */
export const R_HUECO = 18;
const R_ESTAMPA = 14;
const EL: OpcionesLenador = { edad: 'viejo', espejo: true }, NEGRO: OpcionesNegro = { traje: 2, brasa: 2, periodo: 1100 };
/** Cómo es la figura en el claro (traje, brasa y latido): P0.1 la pinta igual, para que el corte case. */
export const NEGRO_02: Readonly<OpcionesNegro> = { ...NEGRO };
/** Dónde está él al abrir P0.2 (y al cerrar P0.1): con la escopeta baja, 12 px por detrás del encuadre fijo. */
export const DESDE_02 = LENADOR_X + 12;
/** La nieve del claro de lado, detenida desde que él baja el arma (P0.1) hasta P6.11: la de P5.6 y P6.1. */
export const COPOS_CLARO: OpcionesCopos = { cantidad: 34, capas: 2, semilla: 5 };
export const NIEVE_QUIETA = 1000;
const K = emi('k'), P = emi('p'), D = emi('d'), O = emi('o');

/** El hueco de cerca: negro, con el borde roto como la tela raída (jirones de 0 a 4 px) y un filo ciruela por dentro. */
function hueco(l: Lienzo, x: number, y: number, r: number): void {
  for (let dy = -r - 5; dy <= r + 5; dy++) {
    for (let dx = -r - 5; dx <= r + 5; dx++) {
      const d = Math.hypot(dx, dy), a = ((Math.atan2(dy, dx) + Math.PI) * 5.5) / Math.PI;      // 11 jirones, desiguales
      const borde = r + Math.round((ruido1(23, a) * 3 + ruido1(5, a * 3.1) * 1.2) * Math.min(1, r / 20));
      if (d <= borde) pm(l, x + dx, y + dy, d > r - 2 && d <= r ? P : K);
    }
  }
}

/** Las tres luces: giran alrededor de (x, y), a `r` px. Ninguna sale del hueco. `salta` deja libre el sitio de la estampa. */
export function luces(l: Lienzo, x: number, y: number, t: number, r: number, tam: number, salta: boolean): void {
  for (let i = 0; i < 3; i++) {
    const a = t / 520 + (i * Math.PI * 2) / 3;
    if (salta && i === 0) continue;
    luzDorada(l, x + Math.round(Math.cos(a) * r), y + Math.round(Math.sin(a) * r * 0.8), t, tam);
  }
}

export function dibujarP02(l: Lienzo, t: number): void {
  const g = G02;
  claroM(l, 'mancha');
  if (t >= g.suelta) objeto(l, 'escopeta', LENADOR_X + 24, PISO_CLARO + 6);
  NEGRO.t = t;
  hambriento(l, Math.floor(t / 900) & 1 ? 'rodillas_b' : 'rodillas_a', NEGRO_X, PISO_CLARO, NEGRO);
  // él: con la escopeta baja; la suelta; se acerca; se inclina a mirar
  const pe = entre(t, g.paso[0], g.paso[1]);
  if (t < g.suelta) { EL.pose = 'escopeta_baja'; EL.cuadro = 0; }
  else if (t < g.paso[0]) { EL.pose = 'de_pie'; EL.cuadro = 0; }
  else if (t < g.paso[1]) { EL.pose = 'caminar'; EL.cuadro = Math.floor((t - g.paso[0]) / 100); }
  else { EL.pose = 'inclinarse'; EL.cuadro = Math.max(0, Math.min(3, Math.floor((t - g.inclina[0]) / 125))); }
  lenador(l, Math.round(mezcla(DESDE_02, LLEGA_02, pe)), PISO_CLARO, EL);
  copos(l, NIEVE_QUIETA, COPOS_CLARO);                                // quietos en el aire, como los dejó P0.1
  luzRedonda(l, C[0], C[1], 12);                                       // las luces alumbran el borde del hueco
  const z = suave(entre(t, g.entra[0], g.entra[1]));
  if (z <= 0) luces(l, C[0], C[1], t, 3, 0, false);
  if (t >= g.cerrado) acercarA(l, CERRADO_02.cx, CERRADO_02.cy, HUECO_02[0], HUECO_02[1]);
  if (z <= 0) return;
  // la imagen entra por el hueco: lo de dentro crece desde el pecho, sin tapar la cabeza ni las rodillas
  const [x, y] = HUECO_02, r = Math.round(R_HUECO * z);
  hueco(l, x, y, r);
  elipse(l, x, y + Math.round(r * 0.62), Math.round(r * 0.3), Math.round(r * 0.14), D);      // la brasa, débil, al fondo
  elipse(l, x - 1, y + Math.round(r * 0.62), Math.round(r * 0.14), Math.max(1, Math.round(r * 0.06)), O);
  luzRedonda(l, x, y, r + 12);
  luces(l, x, y, t, Math.round(r * 0.74), z > 0.5 ? 1 : 0, z > 0.35);
  if (z > 0.35) estampa(l, x, y - Math.round(3 * z), Math.max(3, Math.round(R_ESTAMPA * (z - 0.35) / 0.65)), fuenteEstampa('cena'), t, RECORTE_ESTAMPA.cena);
}
