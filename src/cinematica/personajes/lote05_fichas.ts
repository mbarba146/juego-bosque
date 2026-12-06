// Fichas de lámina del lote 05 de V15 (familia y elenco lejano), para `scripts/cine-lamina.mjs`.
//   caras_frio  → B1: las caras de la familia con luz 4, 2 y 1 (lamínala con `--ambiente helada,trato`).
//                 t = 0 tamaño real · t = 1 la niña ×2 · t = 2 madre y adulta ×2.
//   cama        → A4: la madre en la cama de verdad (t = 0, 1 tose; 2, 3, 4 el brazo que cae), la niña al lado; t + 10, cerrado ×2.
//   elenco_l    → A5: cada figura M junto a su versión L (niña, muchacha, mujer; leñador joven y viejo). t = 1: ×2.
//   dejar_conejo → la niña deja el conejo con el atado al hombro (3), a color y en silueta.
//   p22_cerca, p23_cerca, p24_cerca → el plano de verdad en t, ampliado ×2 sobre la cama o el abrazo.
import { bandas, limpiar, rect } from '../nucleo/bufer';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { siluetaDe } from '../nucleo/paleta_cine';
import { acercar } from '../nucleo/zoom';
import { CAMA, interior, type EstadoInterior } from '../escenarios/cabana';
import { dibujarP24 } from '../planos/acto2_a';
import { dibujarP22, dibujarP23 } from '../planos/acto2_b';
import { chal, esposa, luciaAdulta, luciaNina, type OpcionesEsposa } from './familia';
import { lenador } from './lenador';
import { lejos, LEJOS, type NombreLejos } from './lejos';

/** Pone el nivel de luz `n` en las filas [y0, y1). */
function luz(l: Lienzo, y0: number, y1: number, n: number): void {
  l.luz.fill(n, y0 * 207, y1 * 207);
}
const suelo = (l: Lienzo, x: number, y: number, w: number): void => rect(l, x, y, w, 2, 'D');

export const FICHAS: Fichas = {
  /** B1: niña (de pie, sosteniendo la mano, abrazando la pierna, en cama), madre (de pie, en cama) y adulta, con luz 4 · 2 · 1. */
  caras_frio(l, t) {
    limpiar(l);
    bandas(l, 0, 448, 'FFbbFF', 10);
    [4, 2, 1].forEach((n, i) => {
      const y = 160 + i * 72;
      luz(l, y - 60, y + 12, n);
      suelo(l, 2, y, 100);
      luciaNina(l, 14, y);
      luciaNina(l, 42, y, { pose: 'sostener_mano' });
      luciaNina(l, 72, y, { pose: 'abrazo_pierna', cuadro: 1 });
      luciaNina(l, 4, y - 44, { pose: 'en_cama', cuadro: 1 });
      luciaNina(l, 54, y - 44, { pose: 'en_cama', cuadro: 0, mejillas: 'palida' });
      esposa(l, 128, y);
      luciaAdulta(l, 160, y);
      esposa(l, 108, y - 64, { pose: 'toser', cuadro: 0 });
    });
    if (t === 1) acercar(l, 52, 214);
    if (t === 2) acercar(l, 152, 214);
  },
  p22_cerca(l, t) { dibujarP22(l, t); acercar(l, 128, 300); },
  p23_cerca(l, t) { dibujarP23(l, t); acercar(l, 128, 300); },
  p24_cerca(l, t) { dibujarP24(l, t); acercar(l, 112, 320); },
  /** ×4 sobre un punto (t = x * 1000 + y): para mirar una cara de cerca dentro del plano P2.3. */
  p23_x4(l, t) { dibujarP23(l, 2200); acercar(l, Math.floor(t / 1000), t % 1000); acercar(l, 103, 224); },
  cama(l, t) {
    const k = Math.floor(t) % 10, o: OpcionesEsposa = k < 2 ? { pose: 'toser', cuadro: k, espejo: true } : { pose: 'brazo_cae', cuadro: k - 2, espejo: true };
    CASA.t = t; CASA.mantas = k < 1 ? 1 : 2;
    interior(l, CASA);
    esposa(l, CAMA.x + 22, CAMA.y, o);
    if (k > 2) chal(l, CAMA.x, 331, 'cae', k === 3 ? 2 : 4, o);
    luciaNina(l, CAMA.x - 25, 334, { pose: 'sostener_mano', cuadro: k > 3 ? 1 : 0 });
    if (t >= 10) acercar(l, CAMA.x, CAMA.y);
  },
  elenco_l(l, t) {
    limpiar(l, 'j');
    bandas(l, 300, 448, 'llgg', 8);
    const L = (n: NombreLejos, x: number, y: number, cuadro = 0, viejo = false): void => lejos(l, n, x + LEJOS[n].ax, y, { cuadro, viejo });
    suelo(l, 2, 100, 203);
    luciaNina(l, 16, 100); L('clienta_0', 30, 100); L('clienta_0', 48, 100, 1);
    luciaAdulta(l, 82, 100, { pose: 'muchacha' }); L('clienta_1', 96, 100);
    luciaAdulta(l, 140, 100); L('clienta_2', 160, 100);
    suelo(l, 2, 180, 203);
    lenador(l, 20, 180); L('lenador_caminar', 40, 180); L('lenador_vistas', 58, 180, 2); L('lenador_vistas', 76, 180, 1);
    L('lenador_espaldas', 94, 180, 1); L('lenador_agachado', 112, 180); L('lenador_talar', 130, 180); L('lenador_disparo', 152, 180, 4);
    suelo(l, 2, 260, 203);
    lenador(l, 20, 260, { edad: 'viejo' }); L('lenador_caminar', 40, 260, 0, true); L('lenador_vistas', 58, 260, 2, true);
    L('lenador_vistas', 76, 260, 1, true); L('lenador_espaldas', 94, 260, 1, true); L('lenador_espaldas', 112, 260, 2, true);
    L('lenador_agachado', 130, 260, 0, true); L('lenador_escopeta', 152, 260, 0, true);
    suelo(l, 2, 340, 203);
    L('lenador_escopeta', 4, 340); L('lenador_rodar', 22, 340); L('lenador_vistas', 40, 340, 3); L('lenador_vistas', 58, 340, 4, true);
    L('carne', 80, 330); L('carta', 98, 330); L('lenador_talar', 116, 340, 1, true); L('lenador_disparo', 140, 340, 4, true);
    if (t === 1) acercar(l, 100, 180);
    if (t === 2) acercar(l, 100, 300);
  },
  dejar_conejo(l) {
    limpiar(l);
    bandas(l, 0, 448, 'ffzzff', 10);
    for (let i = 0; i < 3; i++) {
      suelo(l, 20 + i * 60, 120, 50); luciaNina(l, 45 + i * 60, 120, { pose: 'dejar_conejo', cuadro: i });
      suelo(l, 20 + i * 60, 200, 50); luciaNina(l, 45 + i * 60, 200, { pose: 'dejar_conejo', cuadro: i, remapa: NEGRO });
    }
  },
};
const NEGRO = siluetaDe('k');
const CASA: EstadoInterior = { t: 0, afuera: 'ventisca', mesa: 'no', mantas: 1, lena: 2, escarcha: 0.25, primerTermino: false };
