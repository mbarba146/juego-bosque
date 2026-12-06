// Fichas de demostración del núcleo (encargo V01). Sirven de ejemplo de uso y de prueba de las láminas:
//   node scripts/cine-lamina.mjs --modulo src/cinematica/nucleo/muestra.ts --ficha lumbre --t 0,250,500,750 \
//        --ambiente lumbre --salida <ruta>.png
import { PROTA_IDLE } from '../../render/matrices';
import { bandas, elipse, limpiar, pegar, punto, rect, tramado } from './bufer';
import { figura, type Cabeza, type Pieza, type Piernas, type Piezas, type Torso } from './figura';
import { iris, luzBase, luzCaja, luzRedonda, parpadeo, sombraPared, vineta } from './luz';
import { CLAVES, emi, siluetaDe } from './paleta_cine';
import { entre, mezcla, paso } from './ruido';
import type { Fichas, Lienzo } from './tipos';

/** Repite una fila n veces (para escribir piezas de prueba sin llenar el archivo). */
const rep = (n: number, fila: string): string[] => Array.from({ length: n }, () => fila);

// ── Muñeco de prueba, 40 × 60, por piezas ────────────────────────────────────────────────────────────
const PIERNAS: Piernas = {
  m: ['kkkkkkkkkkkkkk', ...rep(3, 'kbbbbbbbbbbbbk'), ...rep(15, 'kbbbbk..kbbbbk'), ...rep(4, 'kppppk..kppppk'), 'kkkkkk..kkkkkk'],
  ax: 7, ay: 23, cadera: [7, 0],
};
const PIERNAS_PASO: Piernas = {
  m: [
    '..kkkkkkkkkkkkkk..', ...rep(3, '..kbbbbbbbbbbbbk..'), ...rep(7, '.kbbbbbk..kbbbbk..'),
    ...rep(8, 'kbbbbbk....kbbbbk.'), ...rep(4, 'kppppk......kppppk'), 'kkkkkk......kkkkkk',
  ],
  ax: 9, ay: 23, cadera: [9, 0],
};
const TORSO: Torso = {
  m: [
    '....kkkkkkkk....', '..kkeeeeeeeekk..', ...rep(16, 'keebeeeeeeebeedk'),
    ...rep(2, 'kbbbbbbbbbbbbbbk'), ...rep(2, 'kmmmmmmttmmmmmmk'), 'kkkkkkkkkkkkkkkk',
  ],
  ax: 8, ay: 22, cuello: [8, 0], hombro: [12, 3],
};
const CABEZA: Cabeza = {
  m: [
    '...kkkkkkkkkk...', '..kcccccccccck..', ...rep(2, '.kcccccccccccck.'), '.krrrrrrrrrrrrk.',
    ...rep(4, '.kssssssssssssk.'), ...rep(2, '.ksccccccccccsk.'), '.kcccccccccccck.',
    '..kcccccccccck..', '...kcccccccck...', '....kkkkkkkk....',
  ],
  ax: 8, ay: 14, ojos: [6, 6],
};
const OJOS: Pieza = { m: ['wk..wk'], ax: 0, ay: 0 };
const OJOS_CERRADOS: Pieza = { m: ['kk..kk'], ax: 0, ay: 0 };
const BRAZO_ABAJO: Pieza = { m: ['.kkkk.', ...rep(13, 'keeedk'), ...rep(3, 'kssssk'), '.kkkk.'], ax: 3, ay: 1 };
const BRAZO_ALZADO: Pieza = { m: ['.kkkk.', ...rep(3, 'kssssk'), ...rep(13, 'keeedk'), '.kkkk.'], ax: 3, ay: 16 };
const BRAZO_FRENTE: Pieza = {
  m: ['.kkkkkkkkkkkkkkkk.', ...rep(4, 'keeeeeeeeeeeessssk'), '.kkkkkkkkkkkkkkkk.'], ax: 2, ay: 2,
};

const DE_PIE: Piezas = { piernas: PIERNAS, torso: TORSO, cabeza: CABEZA, ojos: OJOS, brazos: BRAZO_ABAJO };
const CAMINA: Piezas = { piernas: PIERNAS_PASO, torso: TORSO, cabeza: CABEZA, ojos: OJOS, brazos: BRAZO_FRENTE, brazoAtras: BRAZO_ABAJO };
const SALUDA: Piezas = { piernas: PIERNAS, torso: TORSO, cabeza: CABEZA, ojos: OJOS_CERRADOS, brazos: BRAZO_ALZADO };
const NEGRO = siluetaDe('k');
const ESPEJO = { espejo: true };

/** Marca las cuatro esquinas de una caja con puntos emisivos (para ver qué devolvió `figura`). */
function esquinas(l: Lienzo, c: { x: number; y: number; w: number; h: number }): void {
  const y = emi('y');
  punto(l, c.x, c.y, y); punto(l, c.x + c.w - 1, c.y, y);
  punto(l, c.x, c.y + c.h - 1, y); punto(l, c.x + c.w - 1, c.y + c.h - 1, y);
}

// ── Escenas de fondo ─────────────────────────────────────────────────────────────────────────────────
function cuarto(l: Lienzo, t: number): void {
  rect(l, 0, 0, 207, 300, 'm');                                   // pared de tablas
  for (let y = 20; y < 300; y += 28) rect(l, 0, y, 207, 1, 'c');
  for (let x = 30; x < 207; x += 62) rect(l, x, 0, 1, 300, 'c');
  rect(l, 0, 300, 207, 148, 'u');                                 // piso
  tramado(l, 0, 300, 207, 8, 'u', 'c', 8);
  for (let y = 322; y < 448; y += 22) rect(l, 0, y, 207, 1, 'c');
  rect(l, 22, 246, 60, 56, 'i'); rect(l, 26, 250, 52, 4, 'a');    // hogar de piedra
  rect(l, 32, 262, 40, 40, 'k');
  const c = paso(t, 125, 6), alto = 9 + ((c * 5) % 4);            // llama: 6 cuadros a 125 ms
  elipse(l, 52, 296 - alto, 11 - (c & 1), alto, emi('o'));
  elipse(l, 52 + (c % 3) - 1, 298 - alto * 0.7, 7, alto * 0.7, emi('t'));
  elipse(l, 52, 297, 4, 4, emi('y'));
  rect(l, 38, 299, 30, 3, 'c');                                   // leños
}

function nevada(l: Lienzo): void {
  bandas(l, 0, 250, 'bbzzfqj', 10);                               // cielo por franjas
  rect(l, 0, 250, 207, 198, 'j');
  tramado(l, 0, 250, 207, 6, 'j', 'q', 8);
  for (let i = 0; i < 5; i++) {                                   // troncos
    rect(l, 14 + i * 44, 150 + (i & 1) * 12, 9, 104, 'c');
    rect(l, 14 + i * 44, 150 + (i & 1) * 12, 2, 104, 'm');
  }
  pegar(l, PROTA_IDLE, 96, 262);
}

// ── Fichas ───────────────────────────────────────────────────────────────────────────────────────────
export const FICHAS: Fichas = {
  /** Las 35 claves (filas, en el orden de CLAVES) × 5 niveles de luz (columnas: 0 a la izquierda, 4 a la derecha). */
  paleta(l) {
    limpiar(l, 'k', 0);
    for (let i = 0; i < CLAVES.length; i++) rect(l, 1, 14 + i * 12, 205, 11, CLAVES[i]);
    for (let n = 0; n < 5; n++) luzCaja(l, 1 + n * 41, 14, 41, 420, n);
  },

  /** Un cuarto con lumbre que parpadea, el leñador del juego y su sombra de pared ×3. */
  lumbre(l, t) {
    limpiar(l, 'p');
    cuarto(l, t);
    pegar(l, PROTA_IDLE, 92, 282);
    luzBase(l, 1);
    luzRedonda(l, 52, 290, 150 + parpadeo(t));
    sombraPared(l, PROTA_IDLE, 124, 196, { escala: 3 });
  },

  /** El muñeco de 40 × 60 en 3 poses (arriba) y las mismas piezas con espejo, en silueta y deshechas (abajo). */
  figura(l, t) {
    limpiar(l);
    bandas(l, 0, 448, 'zzGGiaa', 12);
    rect(l, 0, 200, 207, 3, 'F'); rect(l, 0, 380, 207, 3, 'F');
    const c = paso(t, 250, 2);
    esquinas(l, figura(l, DE_PIE, 36, 200));
    esquinas(l, figura(l, c ? CAMINA : DE_PIE, 104, 200, { torsoDy: c ? -1 : 0, cabezaDx: 1 }));
    esquinas(l, figura(l, SALUDA, 170, 200, { cabezaDy: 2, brazosDy: -c }));
    figura(l, CAMINA, 36, 380, ESPEJO);
    figura(l, SALUDA, 104, 380, { remapa: NEGRO });
    figura(l, DE_PIE, 170, 380, { disuelve: 8 });
  },

  /** De 0 a 1000 ms se cierra la viñeta; de 1000 a 2000, el iris. Hoja: --t 0,333,666,1000,1250,1500,1750,2000 */
  transiciones(l, t) {
    limpiar(l);
    nevada(l);
    luzBase(l, 4);
    vineta(l, 104, 270, mezcla(260, 40, entre(t, 0, 1000)), 70);
    if (t > 1000) iris(l, 104, 270, mezcla(240, 0, entre(t, 1000, 2000)));
  },
};
