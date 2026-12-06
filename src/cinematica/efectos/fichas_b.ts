// Fichas de lámina de la nieve y las hojas (encargo V10).
import { elipse, limpiar, rect, tramado } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { exterior, interior, PUERTA, SUELO_Y, type EstadoExterior, type EstadoInterior } from '../escenarios/cabana';
import { frenar, reanudar } from './base';
import { copos, hojas, nieveEntra, polvoNieve, ventisca } from './nieve';

const NOCHE: EstadoExterior = { tiempo: 'noche', t: 0 };
const BLANCO: EstadoExterior = { tiempo: 'ventisca', t: 0 };
const OTONO: EstadoExterior = { tiempo: 'otono', t: 0 };
const ABIERTA: EstadoInterior = { t: 0, afuera: 'ventisca', puerta: 3 };
const NEVADA = { cantidad: 90 };
const CENITAL = { cantidad: 60, sombra: true, viento: 4 };
const HOJAS = { cantidad: 20 };

/** Claro cenital de prueba (P0.1): nieve, cerco de árboles blancos, mancha de ceniza y dos figuras. */
export function claro(l: Lienzo): void {
  limpiar(l, 'j');
  tramado(l, 0, 0, 207, 448, 'j', 'x', 5);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.2832, x = 103 + Math.cos(a) * 92, y = 224 + Math.sin(a) * 150;
    elipse(l, x, y, 15, 13, 'q'); elipse(l, x, y - 3, 11, 9, 'a');
  }
  elipse(l, 103, 224, 20, 12, 'G'); elipse(l, 103, 216, 6, 9, 'k');
  rect(l, 97, 330, 12, 18, 'e'); rect(l, 99, 322, 8, 8, 'c');
}

export const FICHAS_B: Fichas = {
  /** Nevada tranquila en 3 capas sobre el exterior de noche. Con --ambiente ascua. */
  nevada(l, t) {
    limpiar(l);
    NOCHE.t = t; exterior(l, NOCHE);
    copos(l, t, NEVADA);
  },
  /** Ventisca de 140 copos sobre la cabaña (P2.1). Con --ambiente helada. */
  ventisca(l, t) {
    limpiar(l);
    BLANCO.t = t; exterior(l, BLANCO);
    ventisca(l, t);
  },
  /** P0.1: los copos frenan en 2 s (t 0..2000) y, desde 3000, vuelven a caer (P6.11). */
  copos_se_detienen(l, t) {
    claro(l);
    copos(l, t < 3000 ? frenar(t) : reanudar(t - 3000), CENITAL);
  },
  /** Hojas de otoño sobre el exterior (P1.1). Con --ambiente lumbre. */
  hojas(l, t) {
    limpiar(l);
    OTONO.t = t; exterior(l, OTONO);
    hojas(l, t, HOJAS);
  },
  /** Puerta abierta: polvo de nieve del golpe (t = ms desde el golpe) y la nieve que entra por el suelo. */
  puerta_nieve(l, t) {
    limpiar(l);
    ABIERTA.t = t; interior(l, ABIERTA);
    luzBase(l, 2);
    polvoNieve(l, PUERTA.x - 40, 205, t, 6);
    polvoNieve(l, 60, 120, t, 6, 40);
    nieveEntra(l, PUERTA.x - 6, SUELO_Y - 4, t, Math.min(1, t / 500));
  },
};
