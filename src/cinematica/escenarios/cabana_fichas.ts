// Fichas de la cabaña para `scripts/cine-lamina.mjs` (encargo V08). En las hojas de estados, `t` es el
// número de estado (0, 1, 2…), no un tiempo.
import { elipse, limpiar, rect } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { interior } from './cabana';
import { HUECO_PUERTA, HUECO_VENTANA, type EstadoInterior } from './cabana_interior';
import { ALMOHADA, BANCO_1, BANCO_2, CAMA, HOGAR, MESA, PUERTA, SUELO_Y } from './cabana_muebles';
import { FICHAS_EXTERIOR } from './cabana_fichas_ext';
import { escarcha, vista, type Afuera, type EstadoAfuera } from './cabana_ventana';

const CLIMAS: Afuera[] = ['atardecer', 'nevada', 'ventisca', 'noche', 'deshielo'];
/** Los tres momentos del interior: la lumbre (acto I), la helada (II) y la noche del trato (III). */
const MOMENTOS: (EstadoInterior & { radio: number; base: number })[] = [
  { t: 0, afuera: 'atardecer', radio: 110, base: 1 },
  { t: 0, afuera: 'ventisca', escarcha: 0.55, mantas: 4, lena: 1, estante: false, jarra: false, radio: 56, base: 1 },
  { t: 0, afuera: 'ventisca', escarcha: 0.7, mantas: 5, lena: 0, estante: false, puerta: 3, radio: 70, base: 0 },
];
const E: EstadoInterior = { t: 0 };
const AF: EstadoAfuera = { clima: 'atardecer', t: 0 };

/** Muñeco de prueba (un bloque con cabeza) de w × h, con los pies en (x, y). */
function bloque(l: Lienzo, x: number, y: number, w: number, h: number, c: string): void {
  const cab = Math.round(w * 0.45);
  rect(l, x - (w >> 1), y - h + cab, w, h - cab, c);
  elipse(l, x, y - h + (cab >> 1) + 1, cab >> 1, cab >> 1, c === 'k' ? 'k' : 's');
  rect(l, x - 1, y - h, 3, 1, 'k');
}
/** Cruz emisiva de 5 px para marcar un anclaje. */
function marca(l: Lienzo, p: { x: number; y: number }): void {
  rect(l, p.x - 2, p.y, 5, 1, emi('y')); rect(l, p.x, p.y - 2, 1, 5, emi('y'));
}

export const FICHAS: Fichas = {
  ...FICHAS_EXTERIOR,

  /** El interior a plena luz, tal como se pinta. */
  interior(l, t) {
    limpiar(l);
    E.t = t;
    interior(l, E);
  },

  /** t = 0, 1, 2: mesa `centro`, `lumbre` y `no`; t = 3..5: lo mismo con 4 mantas y sin jarra (acto II). */
  interior_mesa(l, t) {
    limpiar(l);
    const i = Math.floor(t);
    const e: EstadoInterior = { t: 0, mesa: (['centro', 'lumbre', 'no'] as const)[i % 3] };
    if (i >= 3) { e.mantas = 4; e.jarra = false; e.afuera = 'ventisca'; }
    interior(l, e);
  },

  /** t = 0, 1, 2: lumbre, helada y trato, con una luz redonda de prueba en HOGAR. Úsese con su ambiente. */
  interior_luz(l, t) {
    limpiar(l);
    const m = MOMENTOS[Math.min(2, Math.max(0, Math.floor(t)))];
    interior(l, m);
    elipse(l, HOGAR.x, HOGAR.y - 5, 5, 6, emi('o')); elipse(l, HOGAR.x, HOGAR.y - 3, 3, 3, emi('t'));
    luzBase(l, m.base);
    luzRedonda(l, HOGAR.x, HOGAR.y - 6, m.radio);
  },

  /** t = 0..4 mantas 1→5 · 5..8 leña llena→nada · 9, 10 estante lleno y vacío · 11..14 puerta en 4 cuadros. */
  interior_estados(l, t) {
    limpiar(l);
    const i = Math.floor(t);
    const e: EstadoInterior = { t: 0, afuera: 'nevada' };
    if (i <= 4) e.mantas = i + 1;
    else if (i <= 8) e.lena = 8 - i;
    else if (i <= 10) e.estante = i === 9;
    else e.puerta = i - 11;
    interior(l, e);
  },

  /** Arriba, los 5 exteriores por la ventana; luego la escarcha en 4 pasos, el verde en 4 y el vano de la puerta. */
  ventana(l, t) {
    limpiar(l, 'p');
    const v = HUECO_VENTANA, h = HUECO_PUERTA;
    for (let i = 0; i < 5; i++) {
      AF.clima = CLIMAS[i]; AF.t = t; AF.pintado = 0; AF.copos = undefined;
      rect(l, 5 + i * 40 - 2, 10, v.w + 4, v.h + 4, 'c');
      vista(l, 5 + i * 40, 12, v.w, v.h, 12 + v.hy - v.y, AF);
      rect(l, 5 + i * 40 - 2, 300, h.w + 4, h.h + 4, 'c');
      vista(l, 5 + i * 40, 302, h.w, h.h, 302 + h.hy - h.y, AF);
    }
    for (let i = 0; i < 4; i++) {
      const x = 12 + i * 48;
      AF.clima = 'nevada'; AF.pintado = 0;
      rect(l, x - 2, 76, v.w + 4, v.h + 4, 'c');
      vista(l, x, 78, v.w, v.h, 78 + v.hy - v.y, AF);
      escarcha(l, x, 78, v.w, v.h, (i + 1) / 4);
      AF.clima = 'deshielo'; AF.pintado = [0, 0.35, 0.7, 1][i];
      rect(l, x - 2, 142, v.w + 4, v.h + 4, 'c');
      vista(l, x, 144, v.w, v.h, 144 + v.hy - v.y, AF);
      rect(l, x - 2, 208, v.w + 4, v.h + 4, 'c');
      AF.pintado = 0; AF.clima = 'ventisca';
      vista(l, x, 210, v.w, v.h, 210 + v.hy - v.y, AF);
      escarcha(l, x, 210, v.w, v.h, 1 - i / 3.2);
    }
  },

  /** Muñeco de 40 × 60 junto a la cama y junto a la puerta. t = 1: puerta abierta con el caballero de 96. */
  proporciones(l, t) {
    limpiar(l);
    const abierta = Math.floor(t) === 1;
    E.t = 0; E.afuera = 'ventisca'; E.puerta = abierta ? 3 : 0;
    interior(l, E);
    E.afuera = undefined; E.puerta = undefined;
    bloque(l, 118, SUELO_Y, 40, 60, 'e');
    if (abierta) bloque(l, PUERTA.x, PUERTA.y, 26, 96, 'k');
    else bloque(l, 176, SUELO_Y, 40, 60, 'b');
    for (const p of [HOGAR, CAMA, ALMOHADA, MESA, BANCO_1, BANCO_2, PUERTA]) marca(l, p);
  },
};
