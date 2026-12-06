// Fichas de la familia, tercera parte (encargo V05): los dúos (abrazo, cerrar los dedos, anudar), las tres
// edades de Lucía, la prueba entre grises y la de siluetas.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import { remapa, siluetaDe } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { esposa, luciaAdulta, luciaNina } from './familia';
import { anudar, reencuentro } from './familia_duos';
import { lenador } from './lenador';

const NEGRO = siluetaDe('k');
/** Gente gris de prueba: cualquier figura con todos sus colores llevados a los grises de las almas. */
const GRIS = remapa({
  c: 'G', m: 'i', p: 'F', s: 'a', w: 'a', C: 'a', D: 'i', M: 'G', L: 'i', e: 'G', d: 'F', b: 'F', z: 'G', u: 'G', r: 'i',
  N: 'a', t: 'a', y: 'a', o: 'i', x: 'a', j: 'a',
});
function fondo(l: Lienzo): void {
  limpiar(l);
  bandas(l, 0, 448, 'ffzzff', 10);
}
const suelo = (l: Lienzo, x: number, y: number, w: number): void => rect(l, x, y, w, 2, 'D');

export const FICHAS_3: Fichas = {
  /** El abrazo (6) con el leñador real de V04. Arriba y en medio, a color; abajo, las mismas seis en silueta. */
  abrazo(l) {
    fondo(l);
    for (let i = 0; i < 6; i++) {
      const x = 16 + (i % 3) * 68, y = 78 + Math.floor(i / 3) * 72;
      suelo(l, x - 14, y, 62);
      reencuentro(l, x, y, 'abrazo', i);
      suelo(l, x - 14, y + 200, 62);
      reencuentro(l, x, y + 200, 'abrazo', i, { remapa: NEGRO });
    }
  },
  /** Arriba, él ofrece el conejo (3). En medio, ella le cierra los dedos (4). Abajo, lo mismo en silueta. */
  cerrar_dedos(l) {
    fondo(l);
    for (let i = 0; i < 3; i++) { suelo(l, 4 + i * 68, 80, 62); reencuentro(l, 18 + i * 68, 80, 'ofrecer', i); }
    for (let i = 0; i < 4; i++) {
      const x = 16 + (i % 2) * 100, y = 170 + Math.floor(i / 2) * 76;
      suelo(l, x - 14, y, 62);
      reencuentro(l, x, y, 'cerrar', i);
    }
    for (let i = 0; i < 4; i++) { reencuentro(l, 14 + i * 50, 420, 'cerrar', i, { remapa: NEGRO }); }
  },
  /** Anudar la bufanda (6) y el beso (2): madre e hija juntas. Abajo, en silueta. */
  anudar(l) {
    fondo(l);
    for (let i = 0; i < 8; i++) {
      const x = 44 + (i % 3) * 68, y = 60 + Math.floor(i / 3) * 62;
      suelo(l, x - 40, y, 58);
      anudar(l, x, y, i);
      if (i < 6) { suelo(l, x - 40, y + 240 + (i < 3 ? 0 : 6), 58); anudar(l, x, y + 240 + (i < 3 ? 0 : 6), i, { remapa: NEGRO }); }
    }
  },
  /** Lucía a los 7, de muchacha y adulta, sobre el mismo suelo: a color, en silueta y de espaldas a la luz. */
  misma_persona(l) {
    fondo(l);
    suelo(l, 10, 130, 187); suelo(l, 10, 250, 187); suelo(l, 10, 370, 187);
    luciaNina(l, 40, 130); luciaAdulta(l, 104, 130, { pose: 'muchacha' }); luciaAdulta(l, 168, 130);
    luciaNina(l, 40, 250, { remapa: NEGRO }); luciaAdulta(l, 104, 250, { pose: 'muchacha', remapa: NEGRO }); luciaAdulta(l, 168, 250, { remapa: NEGRO });
    luciaNina(l, 40, 370, { pose: 'andar', cuadro: 0, punta: 2, espejo: true });
    luciaAdulta(l, 104, 370, { pose: 'muchacha', punta: 2, espejo: true, ojos: 'sonrie' });
    luciaAdulta(l, 168, 370, { pose: 'caminar', cuadro: 0, punta: 2, espejo: true });
  },
  /** La adulta entre tres figuras grises (láminala con `--ambiente gris`): ella va emisiva, sin teñir. */
  entre_grises(l) {
    limpiar(l);
    bandas(l, 0, 448, 'aiGGz', 10);
    for (const y of [150, 300]) {
      suelo(l, 6, y, 195);
      lenador(l, 30, y, { remapa: GRIS, edad: 'viejo' });
      esposa(l, 76, y, { remapa: GRIS });
      luciaAdulta(l, 122, y, { emisivo: y === 150, pose: 'caminar', cuadro: 0 });
      luciaAdulta(l, 170, y, { remapa: GRIS, pose: 'muchacha' });
    }
  },
  /** Siluetas de los tres gestos que deben leerse por el contorno: anudar, el brazo que cae y el abrazo. */
  siluetas(l) {
    fondo(l);
    const o = { remapa: NEGRO };
    [1, 3, 5].forEach((k, i) => { suelo(l, 6 + i * 68, 100, 58); anudar(l, 46 + i * 68, 100, k, o); });
    for (let i = 0; i < 3; i++) esposa(l, 12 + i * 68, 200, { pose: 'brazo_cae', cuadro: i, remapa: NEGRO });
    [1, 3, 5].forEach((k, i) => { suelo(l, 4 + i * 68, 340, 62); reencuentro(l, 18 + i * 68, 340, 'abrazo', k, o); });
  },
};
