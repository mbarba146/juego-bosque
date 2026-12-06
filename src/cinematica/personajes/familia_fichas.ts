// Fichas de la familia para `scripts/cine-lamina.mjs` (encargo V05): hoja modelo y tiras de cada gesto.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import { siluetaDe } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { ESPOSA_TODO } from './esposa_2';
import { esposa, luciaAdulta, luciaNina, type OpcionesFamilia, type Quien } from './familia';
import { FICHAS_2 } from './familia_fichas_2';
import { FICHAS_3 } from './familia_fichas_3';
import { lenador } from './lenador';
import { ADULTA_TODO } from './lucia_adulta_2';
import { NINA_TODO } from './lucia_nina_2';

export const NEGRO = siluetaDe('k');
type Pinta = (l: Lienzo, x: number, y: number, o: OpcionesFamilia) => unknown;
const pinta = (q: Quien): Pinta => (q === 'nina' ? luciaNina : q === 'adulta' ? luciaAdulta : esposa) as Pinta;
const POSES = { nina: NINA_TODO, adulta: ADULTA_TODO, esposa: ESPOSA_TODO } as Record<Quien, Record<string, unknown[]>>;

export function fondo(l: Lienzo): void {
  limpiar(l);
  bandas(l, 0, 448, 'ffzzff', 10);
}
/** Una figura con su rayita de suelo. */
export function una(l: Lienzo, quien: Quien, x: number, y: number, o: OpcionesFamilia = {}, suelo = 30): void {
  rect(l, x - (suelo >> 1), y, suelo, 2, 'D');
  pinta(quien)(l, x, y, o);
}
/** Todos los cuadros de una pose, `col` por fila; debajo, sus siluetas. */
export function tira(quien: Quien, pose: string, col = 4, mas: OpcionesFamilia = {}, alto = 66): (l: Lienzo) => void {
  return (l) => {
    fondo(l);
    const n = POSES[quien][pose].length, filas = Math.ceil(n / col), ancho = Math.floor(200 / col);
    for (let i = 0; i < n; i++) {
      const x = (ancho >> 1) + 4 + (i % col) * ancho, y = alto + 4 + Math.floor(i / col) * alto;
      una(l, quien, x, y, { pose, cuadro: i, ...mas });
      una(l, quien, x, y + filas * alto, { pose, cuadro: i, ...mas, remapa: NEGRO });
    }
  };
}
/** Varias poses, una por fila (hasta `col` cuadros de cada una). */
export function filas(quien: Quien, poses: string[], col = 4, alto = 62, mas: OpcionesFamilia = {}): (l: Lienzo) => void {
  return (l) => {
    fondo(l);
    const ancho = Math.floor(200 / col);
    poses.forEach((pose, i) => {
      for (let c = 0; c < Math.min(col, POSES[quien][pose].length); c++) {
        una(l, quien, (ancho >> 1) + 4 + c * ancho, alto + 4 + i * alto, { pose, cuadro: c, ...mas });
      }
    });
  };
}

export const FICHAS: Fichas = {
  ...FICHAS_2,
  ...FICHAS_3,
  /** Arriba: niña, adulta, esposa y el leñador de V04 sobre el mismo suelo. Abajo: lo mismo en `lumbre` no; en silueta. */
  hoja_modelo(l) {
    fondo(l);
    for (const [y, negro] of [[150, false], [260, true]] as const) {
      const o: { remapa?: Uint8Array } = negro ? { remapa: NEGRO } : {};
      rect(l, 6, y, 195, 2, 'D');
      luciaNina(l, 28, y, o);
      luciaAdulta(l, 72, y, o);
      esposa(l, 116, y, o);
      lenador(l, 168, y, { espejo: true, remapa: negro ? NEGRO : undefined });
    }
    rect(l, 6, 370, 195, 2, 'D');
    lenador(l, 40, 370, {});
    luciaNina(l, 62, 370, { espejo: true, ojos: 'sonrie' });
    esposa(l, 110, 370, { ojos: 'sonrie' });
    luciaAdulta(l, 160, 370, { espejo: true, ojos: 'sonrie', punta: 1 });
  },
  correr: tira('nina', 'correr', 3, { punta: 3 }, 50),
  nina_2: filas('nina', ['comer', 'sentada', 'sostener_mano', 'alzar_punta', 'en_cama'], 4, 56),
  caminar_adulta: tira('adulta', 'caminar', 4),
  adulta_1: filas('adulta', ['de_pie', 'manos_pecho', 'esconder_papel', 'cerrar_dedos', 'tocar_cruz', 'muchacha'], 4, 68),
  esposa_1: filas('esposa', ['de_pie', 'mover_olla', 'voltear', 'anudar', 'beso', 'sentada'], 6, 68),
  nina_1: filas('nina', ['de_pie', 'correr', 'caminar', 'andar', 'abrazo_pierna', 'recibir_conejo', 'conejo', 'jalar_manga'], 6, 50),
};
