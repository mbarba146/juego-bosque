// Fichas del leñador para `scripts/cine-lamina.mjs` (encargo V04): las tiras de cada gesto.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import { siluetaDe } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { lenador, POSES, type OpcionesLenador, type Pose } from './lenador';
import { FICHAS_HOJA } from './lenador_fichas_2';

export const NEGRO = siluetaDe('k');
const O: OpcionesLenador = {};
const BASE: OpcionesLenador = {
  edad: 'joven', pose: 'de_pie', cuadro: 0, mira: undefined, ojos: undefined, lazada: false, espejo: false,
  capa: 'todo', remapa: undefined,
};

const HACHA: [Pose, number][] = [
  ['tomar_hacha', 0], ['tomar_hacha', 1], ['tomar_hacha', 2], ['hacha_alzada', 1], ['hacha_alzada', 2], ['hacha_alzada', 3],
  ['hacha_alzada', 0], ['hacha_baja', 0], ['hacha_baja', 1],
];

export function fondo(l: Lienzo): void {
  limpiar(l);
  bandas(l, 0, 448, 'ffzzff', 10);
}
/** Un leñador con su rayita de suelo. */
export function uno(l: Lienzo, x: number, y: number, mas: OpcionesLenador, suelo = 43): void {
  rect(l, x - (suelo >> 1), y, suelo, 2, 'D');
  lenador(l, x, y, Object.assign(O, BASE, mas));
}
/** Todos los cuadros de una pose, 4 por fila (o `col`): arriba joven, luego viejo, luego silueta. */
function tira(pose: Pose, mas: OpcionesLenador = {}, col = 4): (l: Lienzo) => void {
  return (l) => {
    fondo(l);
    const n = POSES[pose].length, filas = Math.ceil(n / col);
    for (let i = 0; i < n; i++) {
      const x = 28 + (i % col) * Math.floor(200 / col), y = 70 + Math.floor(i / col) * 68;
      uno(l, x, y, { pose, cuadro: i, ...mas });
      uno(l, x, y + filas * 68, { pose, cuadro: i, edad: 'viejo', ...mas });
      uno(l, x, y + filas * 136, { pose, cuadro: i, remapa: NEGRO, ...mas });
    }
  };
}
/** Una pose por fila (hasta 4 cuadros). */
function filas(poses: Pose[], mas: OpcionesLenador = {}): (l: Lienzo) => void {
  return (l) => {
    fondo(l);
    poses.forEach((pose, i) => {
      for (let c = 0; c < Math.min(4, POSES[pose].length); c++) uno(l, 28 + c * 50, 70 + i * 68, { pose, cuadro: c, ...mas });
    });
  };
}

export const FICHAS: Fichas = {
  ...FICHAS_HOJA,
  caminar: tira('caminar'),
  cargar: tira('cargar'),
  hachazo: tira('hachazo'),
  cinturon: tira('cinturon', {}, 3),
  pierna_banquito: tira('pierna_banquito', {}, 3),
  /** R3: tomar el hacha, alzarla y bajarla; abajo, lo mismo en silueta `k` (lo que ve la sombra de P2.6). */
  hacha(l) {
    fondo(l);
    rect(l, 0, 224, 207, 224, 'a');
    HACHA.forEach(([pose, cuadro], i) => {
      const x = 30 + (i % 3) * 66, y = 80 + Math.floor(i / 3) * 72;
      uno(l, x, y, { pose, cuadro });
      uno(l, x, y + 224, { pose, cuadro, remapa: NEGRO }, 1);
    });
  },
  manta: tira('manta'),
  lazada: tira('quitar_lazada', { lazada: true }),
  /** Arriba, el gesto solo; en medio, con un cuerpo de relleno entre las capas 'fondo' y 'brazo'; abajo, silueta. */
  abrazo(l) {
    fondo(l);
    for (let i = 0; i < 6; i++) {
      const x = 22 + (i % 3) * 66, y = 70 + Math.floor(i / 3) * 68;
      uno(l, x, y, { pose: 'abrazo', cuadro: i, edad: 'erguido' });
      uno(l, x, y + 150, { pose: 'abrazo', cuadro: i, edad: 'erguido', capa: 'fondo' });
      const cx = x + [30, 26, 21, 17, 15, 16][i];
      rect(l, cx - 6, y + 106, 13, 44, 'G'); rect(l, cx - 5, y + 94, 11, 12, 'D'); rect(l, cx - 6, y + 105, 13, 3, 'i');
      O.capa = 'brazo';
      lenador(l, x, y + 150, O);
      uno(l, x, y + 300, { pose: 'abrazo', cuadro: i, remapa: NEGRO });
    }
  },
  poses_1: filas(['tender_mano', 'ofrecer_conejo', 'mano_pecho', 'poner_tabla', 'mirar_muneca', 'mano_niebla']),
  poses_2: filas(['inclinarse', 'espalda', 'dejar_carga', 'hacha_alzada', 'palmada', 'de_pie']),
  poses_3: filas(['sentado', 'sentado_manta', 'escopeta_baja']),
  /** B10: la manta puesta (de pie, sentado, quitándosela) y la nuca: joven, viejo y, abajo, en silueta. */
  manta_nuca(l) {
    fondo(l);
    const que: OpcionesLenador[] = [{ pose: 'manta' }, { pose: 'sentado_manta' }, { pose: 'manta', cuadro: 1 }, { pose: 'espalda', cuadro: 2 }];
    que.forEach((o, i) => {
      uno(l, 28 + i * 50, 100, o); uno(l, 28 + i * 50, 200, { ...o, edad: 'viejo' });
      uno(l, 28 + i * 50, 300, { ...o, espejo: true }); uno(l, 28 + i * 50, 400, { ...o, remapa: NEGRO });
    });
  },
  /** V15: quitarse el gorro (viejo y erguido) y la mano a la niebla. */
  gorro(l) {
    filas(['quitar_gorro', 'mano_niebla'], { edad: 'viejo' })(l);
    for (let c = 0; c < 3; c++) {
      uno(l, 28 + c * 50, 206, { pose: 'quitar_gorro', cuadro: c, edad: 'erguido' });
      uno(l, 28 + c * 50, 274, { pose: 'mano_niebla', cuadro: c, edad: 'erguido' });
      uno(l, 28 + c * 50, 342, { pose: 'quitar_gorro', cuadro: c, remapa: NEGRO });
      uno(l, 28 + c * 50, 410, { pose: 'mano_niebla', cuadro: c, remapa: NEGRO });
    }
  },
};
