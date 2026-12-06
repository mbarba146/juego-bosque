// Fichas de lámina de lo dorado: la luz que vuela, el hilo, la lazada, chispas, resplandor, motas y filo.
import { PROTA_IDLE } from '../../render/matrices';
import { bandas, elipse, limpiar, pegar, rect, tramado } from '../nucleo/bufer';
import { luzBase } from '../nucleo/luz';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { chispas, filoAntes, filoDorado, hilo, latido, lazada, lazadaCae, luzDorada, luzVuela, motas, raiz, resplandorPecho } from './dorado';

/** Del pecho del leñador (a la derecha) hacia la izquierda, entre los árboles: sube, ondea y se pierde. */
const VUELO = [150, 250, 138, 228, 110, 236, 84, 210, 50, 200, 10, 170, -20, 150];
/** Del hueco del pecho negro a la muñeca del hombre, caído sobre la nieve. */
const TENDIDO = [44, 262, 52, 286, 80, 292, 112, 289, 140, 291, 158, 280, 164, 262];
const CORTO = [30, 380, 70, 372, 110, 384, 176, 376];
const LUCES = [0, 0, 0];
const CON_LUCES = { luces: LUCES };
const GRIS = { gris: true };
const FLOJO = { brillo: 0 };
const DETALLE = { rx: 12, ry: 15, grosor: 2, cabo: 9 };
const DETALLE_GRIS = { rx: 12, ry: 15, grosor: 2, cabo: 9, gris: true };
const LAZADA_GRIS = { gris: true };

/** Dos figuras de prueba y el suelo: `claro` = nieve, si no, negro. */
function dosFiguras(l: Lienzo, claro: boolean): void {
  if (claro) { limpiar(l, 'j'); tramado(l, 0, 0, 207, 448, 'j', 'x', 6); bandas(l, 60, 240, 'qqaj', 10); } else { limpiar(l, 'k'); rect(l, 0, 292, 207, 156, 'p'); }
  elipse(l, 38, 270, 13, 24, claro ? 'k' : 'p'); elipse(l, 36, 240, 7, 8, claro ? 'k' : 'p'); rect(l, 40, 258, 6, 7, 'p');
  rect(l, 160, 236, 18, 34, 'e'); rect(l, 162, 220, 14, 16, 's'); rect(l, 160, 216, 18, 6, 'c'); rect(l, 162, 270, 14, 24, 'b');
  rect(l, 160, 256, 4, 8, 's');
}

export const FICHAS_D: Fichas = {
  /** P4.2: la luz sale del pecho y se va volando a la izquierda (t de 0 a 2500). Con --ambiente pintado. */
  luz_vuela(l, t) {
    limpiar(l, 'h');
    bandas(l, 0, 250, 'QQLh', 10);
    for (let i = 0; i < 6; i++) { rect(l, 8 + i * 38, 60, 9, 230, 'c'); elipse(l, 12 + i * 38, 70, 20, 30, i & 1 ? 'l' : 'g'); }
    rect(l, 0, 290, 207, 158, 'l');
    rect(l, 142, 236, 18, 34, 'e'); rect(l, 144, 220, 14, 16, 's'); rect(l, 144, 270, 14, 24, 'b');
    luzVuela(l, VUELO, t / 2500, t, 1);
    luzDorada(l, 40, 380, t, 0); luzDorada(l, 90, 380, t, 1); luzDorada(l, 150, 380, t, 2);
    luzDorada(l, 40, 30, t, 0); luzDorada(l, 90, 30, t, 1); luzDorada(l, 150, 30, t, 2); luzDorada(l, 60, 270, t, 1); luzDorada(l, 100, 270, t, 2);
    rect(l, 0, 400, 207, 48, 'k');
    luzDorada(l, 40, 424, t, 0); luzDorada(l, 90, 424, t, 1); luzDorada(l, 150, 424, t, 2);
  },
  /** P6.8: el hilo aparece sobre la nieve en 1 s. Abajo, el hilo gris y el dorado ya flojo (sin brillo). */
  hilo_nieve(l, t) {
    dosFiguras(l, true);
    hilo(l, TENDIDO, t / 1000, t);
    lazada(l, 162, 260, t);
    for (let i = 0; i < 3; i++) CORTO[i * 2 + 2] = [70, 110, 176][i];
    hilo(l, CORTO, 1, t, GRIS);
    for (let i = 0; i < 8; i += 2) CORTO[i + 1] += 30;
    hilo(l, CORTO, 1, t, FLOJO);
    for (let i = 0; i < 8; i += 2) CORTO[i + 1] -= 30;
  },
  /** Lo mismo sobre fondo negro, con los tres puntos de luz que lo recorren (P3.8). */
  hilo_negro(l, t) {
    dosFiguras(l, false);
    luzBase(l, 2);
    for (let i = 0; i < 3; i++) LUCES[i] = 1 - (t / 1800 - i * 0.22);
    hilo(l, TENDIDO, 1, t, CON_LUCES);
    lazada(l, 162, 260, t);
    hilo(l, CORTO, 1, t, GRIS);
    for (let i = 0; i < 8; i += 2) CORTO[i + 1] += 30;
    hilo(l, CORTO, Math.min(1, t / 1000), t);
    for (let i = 0; i < 8; i += 2) CORTO[i + 1] -= 30;
  },
  /** La lazada: en la muñeca a escala M (dorada y gris), en plano detalle, saliendo y cayendo (t / 1600); y la raíz. */
  lazada(l, t) {
    limpiar(l, 'j');
    rect(l, 0, 224, 207, 224, 'k');
    for (let f = 0; f < 2; f++) {
      const y = f * 224;
      rect(l, 14, y + 30, 26, 5, 's'); lazada(l, 30, y + 32, t);
      rect(l, 60, y + 30, 26, 5, 'a'); lazada(l, 76, y + 32, t, LAZADA_GRIS);
      rect(l, 100, y + 22, 100, 20, 's'); rect(l, 100, y + 22, 40, 20, 'e'); lazada(l, 160, y + 32, t, f ? DETALLE_GRIS : DETALLE);
      rect(l, 10, y + 96, 60, 5, 's'); rect(l, 0, y + 150, 207, 2, f ? 'p' : 'q');
      lazadaCae(l, 40, y + 98, y + 148, Math.min(1, t / 1600), t, 1);
      rect(l, 100, y + 80, 60, 22, 's'); lazadaCae(l, 120, y + 90, y + 142, Math.min(1, t / 1600), t, 1, DETALLE);
    }
    rect(l, 110, 384, 97, 60, 'p'); elipse(l, 150, 414, 30, 26, 'k');
    hilo(l, [10, 400, 60, 420, 122, 414], 1, t);
    raiz(l, 122, 414, 1, 34, Math.min(1, t / 1200));
  },
  /** Chispas (t / 2000), resplandor del pecho que late dos veces, motas y filo de contraluz. Con --ambiente amanecer. */
  dorado_varios(l, t) {
    limpiar(l, 'b');
    bandas(l, 230, 448, 'zotw', 12);
    rect(l, 20, 60, 18, 34, 'e'); rect(l, 150, 50, 18, 34, 'k');
    chispas(l, 158, 62, 30, 72, (t % 2000) / 2000, t);
    chispas(l, 150, 130, 40, 140, (t % 2000) / 2000, t, 1);
    rect(l, 80, 150, 40, 60, 'e'); rect(l, 80, 150, 40, 3, 'd');
    resplandorPecho(l, 104, 172, latido(t, 200, 2, 700));
    filoAntes(l);
    pegar(l, PROTA_IDLE, 60, 300); pegar(l, PROTA_IDLE, 110, 300, { espejo: true }); elipse(l, 160, 330, 12, 20, 'k');
    filoDorado(l, 1, true);
    motas(l, t, { caja: { x: 0, y: 230, w: 207, h: 218 }, cantidad: 30 });
  },
};
