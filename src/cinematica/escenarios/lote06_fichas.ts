// Fichas de lámina del lote 06 de V15 (escenarios y vaho), para `scripts/cine-lamina.mjs`. `t` = estado.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import { vahoUno } from '../efectos/vaho';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { acercar } from '../nucleo/zoom';
import { AIRE_ABRAZO, afueraM, arbolReal, campo, cieloSur, lomas, PISO_SUR } from './afuera';
import { cabanaLejos, tumbaGrande, type OpcionesTumba } from './tumba_grande';
import { bosqueAdentro, ESCOPETA, LISTON, PAPELES, TALAS, VIAJE, type OpcionesBosque } from './bosque_adentro';
import { bloque, marca, tope } from './purgatorio_fichas';
import { CAM_PUESTO, POSTE, puesto, type EstadoPuesto } from './puesto';
import { poste } from './puesto_piezas';

/** Muñecos de 40 × 60 y 36 × 58 donde se abrazan (P7.5) y las cuatro esquinas del aire que debe quedar limpio. */
function abrazo(l: Lienzo): void {
  bloque(l, 84, PISO_SUR + 4, 40, 60, 'e'); bloque(l, 111, PISO_SUR + 4, 36, 58, 'z');
  const a = AIRE_ABRAZO;
  for (const [x, y] of [[a.x, a.y], [a.x + a.w - 1, a.y], [a.x, a.y + a.h - 1], [a.x + a.w - 1, a.y + a.h - 1]]) marca(l, { x, y });
}

const TG: OpcionesTumba = {};
const PU: EstadoPuesto = { t: 0, mostrador: 3, rayas: 20, lena: 6 };
const CUENTAS = [0, 4, 5, 9, 13, 20, 25];
const BO: OpcionesBosque = {};
const FONDO = { fondo: true }, SIN_FONDO = {};
/** Las paradas del leñador en P5.3 (copia de `PARADAS` de acto5_c.ts) para ver que cada papel queda junto a su tronco. */
const PARADAS = [{ x: 122, y: 745 }, { x: 78, y: 521 }, { x: 100, y: 346 }];
/** El fondo de P7.6 (amanecer) o de P2.4 (ventisca), con la cabaña lejos a la izquierda y dos muñecos M detrás de la tumba. */
function fondoTumba(l: Lienzo, helada: boolean): void {
  if (helada) { bandas(l, 0, 340, 'Ffqqqaa', 20); rect(l, 0, 336, 207, 112, 'j'); } else { cieloSur(l, 0, 336, 168, 312, 14); lomas(l, 336, -10, 260); campo(l, 332, -10, 300, 10); }
  cabanaLejos(l, 34, 334, helada);
  bloque(l, 104, 352, 40, 60, 'e'); bloque(l, 132, 352, 36, 58, 'z');
}

export const FICHAS: Fichas = {
  /** t = 0: el afuera M. t = 1: con los dos muñecos del abrazo y las esquinas del aire limpio. t = 2: cerrado ×2 sobre ellos. */
  afuera_m(l, t) {
    const i = tope(t, 2);
    limpiar(l); afueraM(l);
    if (i === 1) abrazo(l);
    if (i === 2) acercar(l, 100, 300);
  },
  /** t = 0..4: P7.6, flores 0..4 (deshielo). t = 5, 6: P2.4, nieve fresca y ventisca (dos cuadros del chal). t = 7: sola y cerca. */
  tumba_grande(l, t) {
    const i = tope(t, 7), helada = i === 5 || i === 6;
    limpiar(l);
    if (i < 7) fondoTumba(l, helada); else rect(l, 0, 0, 207, 448, 'j');
    TG.flores = helada ? 0 : i === 7 ? 4 : i; TG.nieve = helada ? (i === 5 ? 0.5 : 1) : 0.25; TG.viento = helada; TG.t = i * 140;
    tumbaGrande(l, i === 7 ? 103 : 60, i === 7 ? 260 : 380, TG);
    if (i === 7) { TG.viento = true; TG.nieve = 1; TG.flores = 0; tumbaGrande(l, 103, 400, TG); }
  },
  /** t = 0: postes con 0, 4, 5, 9, 13, 20 y 25 rayas. t = 1: el puesto con 20 (general). t = 2: cerrado ×2 sobre el poste. */
  poste_rayas(l, t) {
    const i = tope(t, 2);
    limpiar(l);
    if (i === 0) { rect(l, 0, 0, 207, 448, 'i'); rect(l, 0, 300, 207, 148, 'a'); CUENTAS.forEach((n, k) => poste(l, 14 + k * 30, 290 + (k & 1) * 70, n)); return; }
    l.cam.x = CAM_PUESTO; puesto(l, PU); l.cam.x = 0;
    if (i === 2) acercar(l, POSTE.x - CAM_PUESTO, POSTE.y - 30);
  },
  /**
   * Bosque adentro. t = 0: el listón (mundo y 330..778) con los papeles. t = 1, 2: el listón meciéndose (otros instantes).
   * t = 3: la nieve sin la escopeta. t = 4: el verde con su papel. t = 5: como 0, con muñecos L en las paradas y marcas.
   */
  bosque(l, t) {
    const i = tope(t, 5);
    limpiar(l);
    l.cam.y = i === 3 ? VIAJE.a : i === 4 ? VIAJE.de : 250;
    BO.escopeta = i !== 3; BO.t = i === 1 ? 600 : i === 2 ? 1300 : 0; BO.papeles = 3;
    bosqueAdentro(l, BO);
    if (i === 5) { for (const p of PARADAS) bloque(l, p.x, p.y, 16, 20, 'e'); for (const p of [...PAPELES, ...TALAS, LISTON, ESCOPETA]) marca(l, p); }
    l.cam.y = 0;
    if (i === 1 || i === 2) acercar(l, LISTON.x, LISTON.y - 250);
  },
  /**
   * El vaho. Columnas: fuerza 3, 2, 1 y 0,4; filas: sus tres tiempos (150, 450, 750 ms; la de 0,4 a la mitad).
   * Arriba sobre pared oscura (luz 1); abajo sobre cielo claro con `{ fondo: true }`. t = 1: abajo SIN fondo, para comparar.
   */
  vaho(l, t) {
    const sin = tope(t, 1) === 1;
    limpiar(l); rect(l, 0, 0, 207, 224, 'p'); rect(l, 0, 224, 207, 224, 'j'); luzBase(l, 3); rect(l, 0, 0, 207, 224, 'p');
    for (let y = 0; y < 224; y++) for (let x = 0; x < 207; x++) l.luz[y * 207 + x] = 1;
    for (let f = 0; f < 4; f++) for (let k = 0; k < 3; k++) {
      const fuerza = [3, 2, 1, 0.4][f], edad = (150 + k * 300) * (fuerza < 1 ? 0.55 : 1);
      vahoUno(l, 22 + f * 48, 50 + k * 60, edad, fuerza, 1);
      vahoUno(l, 22 + f * 48, 270 + k * 60, edad, fuerza, 1, sin ? SIN_FONDO : FONDO);
    }
  },
  /** Árboles sueltos sobre cielo y nieve. t = 0: pelados; 1: torcidos; 2: pinos; 3: los tres tipos a tamaño de fondo. */
  arboles(l, t) {
    const i = tope(t, 3);
    limpiar(l); bandas(l, 0, 380, 'zQQaaassttwx', 12); rect(l, 0, 380, 207, 68, 'j');
    if (i === 0) { arbolReal(l, 30, 400, 8, 260, 0, 431); arbolReal(l, 120, 400, 6, 200, 0, 419); arbolReal(l, 170, 400, 4, 120, 0, 557); }
    if (i === 1) { arbolReal(l, 20, 400, 5, 96, 2, 433); arbolReal(l, 90, 400, 4, 70, 2, 421); arbolReal(l, 150, 400, 3, 40, 2, 409); arbolReal(l, 180, 400, 2, 30, 2, 509); }
    if (i === 2) { arbolReal(l, 30, 400, 6, 120, 1, 443); arbolReal(l, 110, 400, 3, 60, 1, 401); arbolReal(l, 170, 400, 2, 30, 1, 503); }
    if (i === 3) for (let k = 0; k < 9; k++) arbolReal(l, 8 + k * 22, 400, 2 + (k % 3), 60 + ((k * 37) % 70), k % 4 === 3 ? 1 : k % 3 === 2 ? 2 : 0, 470 + k * 3);
  },
};
