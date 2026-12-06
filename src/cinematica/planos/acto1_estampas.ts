// Las tres estampas (encargo V12a): los recuerdos que se reutilizan en toda la película (P0.2, P4.2, P4.3,
// P6.5, P6.6, P6.10). Cada una es UN instante de su plano (P1.3, P1.4, P1.5), con recorte cerrado.
//   cuadroEstampa(l, 'conejo' | 'bufanda' | 'cena')  → pinta ese instante en `l` (fondo, figuras y luz)
//   RECORTE_ESTAMPA[cual]                            → la caja (pantalla) que debe pasarse a `estampa()`
//   fuenteEstampa(cual)                              → el lienzo ya pintado (se pinta una sola vez)
// Uso: estampa(l, x, y, radio, fuenteEstampa('cena'), t, RECORTE_ESTAMPA.cena)
import { ALTO, ANCHO, type Caja, type Fichas, type Lienzo } from '../nucleo/tipos';
import { limpiar } from '../nucleo/bufer';
import { idx } from '../nucleo/paleta_cine';
import { estampa, fuenteFija } from '../efectos/estampa';
import { MESA } from '../escenarios/cabana';
import { dibujarP13, dibujarP14, G13, G14, NINA_14 } from './acto1_b';
import { BAJA_15, dibujarP15 } from './acto1_c';
import { AUX } from './acto1_luz';

const FONDO = idx('k');
export type Recuerdo = 'conejo' | 'bufanda' | 'cena';
export const RECUERDOS: readonly Recuerdo[] = ['conejo', 'bufanda', 'cena'];
/** El instante (ms dentro de su plano) de cada estampa: el conejo en las manitas, el nudo recién hecho, las risas. */
export const INSTANTE_ESTAMPA: Record<Recuerdo, number> = { conejo: G13.aprieta + 300, bufanda: G14[5] + 300, cena: 500 };
/** Recorte cuadrado (coordenadas de pantalla del cuadro pintado) centrado en lo que importa. */
export const RECORTE_ESTAMPA: Record<Recuerdo, Caja> = {
  conejo: { x: 44, y: 196, w: 112, h: 112 },
  bufanda: { x: NINA_14.x - 42, y: NINA_14.y - 54, w: 58, h: 58 },
  cena: { x: MESA.x - 45, y: MESA.y - BAJA_15 - 47, w: 92, h: 92 },
};

/** Pinta en `l` el instante de la estampa `cual`, tal como se vio en su plano. Deja la cámara en 0. */
export function cuadroEstampa(l: Lienzo, cual: Recuerdo): void {
  limpiar(l, 0, 4); l.cam.x = 0; l.cam.y = 0;
  const t = INSTANTE_ESTAMPA[cual];
  if (cual === 'conejo') dibujarP13(l, t); else if (cual === 'bufanda') dibujarP14(l, t); else dibujarP15(l, t);
  // El foco: todo lo que no son las figuras (su silueta quedó en `AUX`) ni la mesa se va a negro; ellas, a plena luz.
  const baja = cual === 'cena' ? BAJA_15 : 0;
  if (cual !== 'conejo') {
    for (let sy = 0; sy < ALTO - baja; sy++) {
      const y = sy + baja, mesa = cual === 'cena' && y >= MESA.y - 6 && y < MESA.y + 3;
      for (let sx = 0; sx < ANCHO; sx++) {
        const i = sy * ANCHO + sx;
        if (AUX.pix[y * ANCHO + sx] || (mesa && sx > MESA.x - 26 && sx < MESA.x + 26)) l.luz[i] = 4;
        else { l.pix[i] = FONDO; l.luz[i] = 0; }
      }
    }
  }
  l.cam.x = 0; l.cam.y = 0;
}

/** El lienzo fijo de la estampa (se pinta la primera vez que se pide). Pásalo a `estampa` o a `destelloDorado`. */
export function fuenteEstampa(cual: Recuerdo): Lienzo {
  return fuenteFija(`V12a.${cual}`, (f) => cuadroEstampa(f, cual));
}

/** Lámina de las tres estampas a radio 24 (lo mínimo para reconocerlas), 12, 8 y 44: `--ficha estampas`. */
export const FICHAS: Fichas = {
  estampas(l, t) {
    limpiar(l, 'k');
    RECUERDOS.forEach((r, i) => {
      const f = fuenteEstampa(r), c = RECORTE_ESTAMPA[r];
      estampa(l, 36 + i * 67, 100, 24, f, t, c); estampa(l, 24 + i * 67, 160, 12, f, t, c); estampa(l, 52 + i * 67, 160, 8, f, t, c);
      estampa(l, [52, 154, 103][i], [250, 250, 340][i], 44, f, t, c);
    });
  },
};
