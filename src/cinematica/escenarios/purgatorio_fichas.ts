// Fichas del purgatorio para `scripts/cine-lamina.mjs` (encargo V09). `t` es el número de estado.
import { elipse, limpiar, rect } from '../nucleo/bufer';
import { emi } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { CAM_LINDE, linde, type EstadoLinde } from './linde';
import { CAM_PUESTO, CONEJO, FILA, HOGAR_PUESTO, MOSTRADOR, POSTE, puesto, TRAVELLING, type EstadoPuesto } from './puesto';

export const tope = (t: number, n: number): number => Math.min(n, Math.max(0, Math.floor(t)));
/** Muñeco de prueba (un bloque con cabeza) de w × h, con los pies en (x, y). */
export function bloque(l: Lienzo, x: number, y: number, w: number, h: number, c: string): void {
  const cab = Math.round(w * 0.45);
  rect(l, x - (w >> 1), y - h + cab, w, h - cab, c);
  elipse(l, x, y - h + (cab >> 1) + 1, cab >> 1, cab >> 1, c === 'k' ? 'k' : 's');
  rect(l, x - 1, y - h, 3, 1, 'k');
}
/** Cruz emisiva de 5 px para marcar un anclaje. */
export function marca(l: Lienzo, p: { x: number; y: number }): void {
  rect(l, p.x - 2, p.y, 5, 1, emi('y')); rect(l, p.x, p.y - 2, 1, 5, emi('y'));
}

const P: EstadoPuesto = { t: 0 };
const TAM = [0, 1, 2, 3], RAYAS = [0, 2, 11, 20], LENA = [2, 3, 4, 5];
function limpia(): void {
  P.mostrador = P.tabla = P.rayas = P.lena = P.hogar = P.estacion = P.troncos = undefined;
}

export const FICHAS_PUESTO: Fichas = {
  /** t = 0..3: nada, tabla, toldo y anexos (con las rayas y la leña que les tocan). */
  puesto_tamanos(l, t) {
    const i = tope(t, 3);
    limpiar(l); limpia(); P.mostrador = TAM[i]; P.rayas = RAYAS[i]; P.lena = LENA[i];
    l.cam.x = CAM_PUESTO; puesto(l, P); l.cam.x = 0;
  },
  /** El puesto con toldo, para verlo en `pintado`, `gris` y `amanecer`. t = 0..1: cámara en el puesto y en la fila. */
  puesto(l, t) {
    limpiar(l); limpia(); P.rayas = 20;
    l.cam.x = tope(t, 1) ? 190 : CAM_PUESTO; puesto(l, P); l.cam.x = 0;
  },
  /** t = 0..3: cuatro instantes del travelling de P7.1. */
  puesto_travelling(l, t) {
    limpiar(l); limpia(); P.mostrador = 3; P.rayas = 20;
    l.cam.x = Math.round(TRAVELLING.de + ((TRAVELLING.a - TRAVELLING.de) * tope(t, 3)) / 3);
    L.t = 0; L.mostrador = 3; L.rayas = 20; L.niebla = 'pared'; L.abre = 0;
    linde(l, L); l.cam.x = 0;
  },
  /** t = 0: el fondo sin pintura (P4.7). t = 1: desde detrás de los troncos (P6.7). */
  puesto_otros(l, t) {
    limpiar(l); limpia();
    if (tope(t, 1) === 0) { P.estacion = 'nieve'; l.cam.x = 190; } else { P.troncos = true; l.cam.x = 170; }
    puesto(l, P); l.cam.x = 0;
  },
  /** Proporciones: muñecos de 40 × 60 en el tocón, tras el mostrador y en la fila; marcas en los anclajes. */
  puesto_escala(l, t) {
    limpiar(l); limpia(); P.mostrador = 3; P.rayas = 20;
    l.cam.x = tope(t, 1) ? 190 : CAM_PUESTO; puesto(l, P);
    bloque(l, POSTE.x + 26, 350, 40, 60, 'e'); bloque(l, MOSTRADOR.x - 52, 350, 40, 60, 'b');
    for (const f of FILA) bloque(l, f.x, f.y, 36, 58, 'i');
    for (const p of [POSTE, CONEJO, MOSTRADOR, HOGAR_PUESTO, ...FILA]) marca(l, p);
    l.cam.x = 0;
  },
};
const L: EstadoLinde = { t: 0 };
const ABRE = [0, 0, 12, 20];
const NINA = { x: 412, y: 350, w: 26 }, EL = { x: 416, y: 350, w: 40 };
export const FICHAS_LINDE: Fichas = {
  /** t = 0: `pared`. t = 1..3: `vaho` cerrado, abierto 12 px y abierto 20 px. */
  niebla(l, t) {
    const i = tope(t, 3);
    limpiar(l); L.t = i * 700; L.mostrador = 3; L.rayas = 20; L.niebla = i ? 'vaho' : 'pared'; L.abre = ABRE[i];
    L.quien = i === 2 ? NINA : EL;
    l.cam.x = CAM_LINDE; linde(l, L);
    if (i === 0) bloque(l, 362, 350, 40, 60, 'e');
    if (i === 2) bloque(l, NINA.x, 350, 26, 38, 'y');
    if (i === 3) bloque(l, EL.x, 350, 40, 60, 'e');
    l.cam.x = 0;
  },
};
export const FICHAS: Fichas = { ...FICHAS_PUESTO, ...FICHAS_LINDE };
