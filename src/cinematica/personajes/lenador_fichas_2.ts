// Fichas del leñador, segunda parte (encargo V04): hoja modelo, ojos, luz y siluetas.
import { PROTA_IDLE } from '../../render/matrices';
import { rect, sprite } from '../nucleo/bufer';
import { alma } from './almas';
import { luzBase, luzRedonda } from '../nucleo/luz';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { OJOS } from './lenador_cabeza';
import { fondo, NEGRO, uno } from './lenador_fichas';
import type { Edad, Pose } from './lenador';

/** Pega una matriz del juego ampliada (solo en la hoja modelo: es la referencia, no arte de la cinemática). */
function ampliada(l: Lienzo, m: string[], x: number, y: number, n: number): void {
  const s = sprite(m);
  for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
    const c = s.pix[j * s.w + i];
    if (c) rect(l, x + i * n, y + j * n, n, n, c);
  }
}

const EDADES: Edad[] = ['joven', 'viejo', 'erguido'];
// El cuadro que mejor cuenta cada pose, para la prueba de siluetas.
const CLAVE: [Pose, number][] = [
  ['de_pie', 0], ['caminar', 0], ['cargar', 3], ['dejar_carga', 1], ['hachazo', 0], ['hachazo', 3],
  ['hacha_alzada', 3], ['sentado', 0], ['cinturon', 2], ['cinturon', 4], ['manta', 0], ['manta', 4],
  ['tender_mano', 2], ['palmada', 1], ['mano_niebla', 2], ['escopeta_baja', 0], ['quitar_lazada', 3], ['ofrecer_conejo', 2],
  ['mano_pecho', 1], ['poner_tabla', 1], ['mirar_muneca', 2], ['inclinarse', 3], ['abrazo', 4], ['espalda', 2],
];

export const FICHAS_HOJA: Fichas = {
  /** El sprite del juego ×3 y, a su lado, joven, viejo y erguido. Abajo, los tres de espaldas y caminando. */
  hoja_modelo(l) {
    fondo(l);
    ampliada(l, PROTA_IDLE, 4, 80, 3);
    rect(l, 2, 140, 52, 2, 'D');
    EDADES.forEach((edad, i) => {
      uno(l, 82 + i * 48, 140, { edad, mira: 'tres' }, 39);
      uno(l, 82 + i * 48, 230, { edad }, 39);
      uno(l, 82 + i * 48, 320, { edad, pose: 'espalda', cuadro: 2 }, 39);
      uno(l, 82 + i * 48, 410, { edad, pose: 'caminar', cuadro: 0 }, 39);
    });
    uno(l, 28, 230, { pose: 'sentado' }, 39);
    uno(l, 28, 320, { pose: 'manta' }, 39);
    uno(l, 28, 410, { pose: 'cargar', cuadro: 2 }, 39);
  },
  /** Los 5 parches de ojos y los ojos cerrados: perfil y tres cuartos, joven y viejo. */
  ojos(l) {
    fondo(l);
    OJOS.forEach((ojos, i) => {
      uno(l, 18 + i * 34, 90, { ojos }, 29);
      uno(l, 18 + i * 34, 190, { ojos, mira: 'tres' }, 29);
      uno(l, 18 + i * 34, 290, { ojos, edad: 'viejo' }, 29);
      uno(l, 18 + i * 34, 390, { ojos, mira: 'tres', edad: 'viejo' }, 29);
    });
  },
  /** De pie con una luz redonda a su izquierda: joven, viejo y erguido. Se pide con --ambiente lumbre,helada,… */
  luz(l) {
    fondo(l);
    rect(l, 0, 150, 207, 60, 'u');
    EDADES.forEach((edad, i) => uno(l, 70 + i * 48, 150, { edad, lazada: i === 1 }, 1));
    luzBase(l, 1);
    luzRedonda(l, 20, 130, 150);
  },
  /**
   * A3 (pídase con --ambiente gris): arriba, viejo y erguido con `color: true` entre dos almas; en medio, como salían
   * antes (sin la opción); abajo, las siluetas: joven, viejo, erguido y un alma.
   */
  viejo_gris(l) {
    fondo(l);
    rect(l, 0, 0, 207, 448, 'a');
    for (let f = 0; f < 2; f++) {
      const y = 130 + f * 110, color = f === 0;
      alma(l, 'sombrero', 26, y); alma(l, 'panoleta', 128, y);
      uno(l, 76, y, { edad: 'viejo', color }, 1); uno(l, 176, y, { edad: 'erguido', color, pose: 'caminar', cuadro: 1 }, 1);
    }
    EDADES.forEach((edad, i) => uno(l, 26 + i * 50, 360, { edad, remapa: NEGRO }, 1));
    alma(l, 'sombrero', 176, 360, { remapa: NEGRO });
  },
  /** Todas las poses en negro sólido (su cuadro clave), 4 por fila. */
  siluetas(l) {
    fondo(l);
    rect(l, 0, 0, 207, 448, 'a');
    CLAVE.forEach(([pose, cuadro], i) => {
      uno(l, 24 + (i % 4) * 51, 70 + Math.floor(i / 4) * 74, { pose, cuadro, remapa: NEGRO }, 1);
    });
  },
};
