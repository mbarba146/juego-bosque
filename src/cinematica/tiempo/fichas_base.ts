// Fichas de comprobación del lote base de V15 (encuadre cerrado, viñeta ovalada, ambientes y escarcha).
//   node scripts/cine-lamina.mjs --modulo src/cinematica/tiempo/fichas_base.ts --ficha cerrado --t 0,1,2 --ambiente trato --salida <ruta>.png
import { crearLienzo, limpiar, rect } from '../nucleo/bufer';
import { luzCaja } from '../nucleo/luz';
import type { Fichas, Lienzo, Plano } from '../nucleo/tipos';
import { acercar, acercarA, partir } from '../nucleo/zoom';
import { esposa, luciaAdulta, luciaNina } from '../personajes/familia';
import { lenador } from '../personajes/lenador';
import { PLANOS } from '../planos/indice';
import { escarcha, vinetaRecuerdo } from './transiciones';

const planoDe = (id: string): Plano => PLANOS.find(p => p.id === id) as Plano;
function dibuja(l: Lienzo, id: string, ms: number): void {
  const pl = planoDe(id);
  limpiar(l, 0, 4);
  l.cam.x = 0; l.cam.y = 0;
  pl.dibujar(l, ms, ms / pl.ms);
  l.cam.x = 0; l.cam.y = 0; l.par = 1;
}
/** [plano, ms dentro del plano, punto (cx, cy) del encuadre cerrado]. */
const CERRADOS: Record<string, [string, number, number, number]> = {
  cerrado: ['P3.6', 4200, 104, 318],
  cerrado_14: ['P1.4', 2500, 152, 300],
};
/** t = 0: plano general · 1: cerrado ×2 · 2: cerrado con la viñeta ovalada del acto VI (100 × 140, centro y 224). */
const cerrado = (nombre: string) => (l: Lienzo, t: number): void => {
  const [id, ms, cx, cy] = CERRADOS[nombre];
  dibuja(l, id, ms);
  if (t >= 1) acercar(l, cx, cy);
  if (t >= 2) vinetaRecuerdo(l, 103, 224, 100, 24, 140);
};

let otro: Lienzo | null = null;

export const FICHAS: Fichas = {
  cerrado: cerrado('cerrado'),
  cerrado_14: cerrado('cerrado_14'),
  /** Tres franjas a luz 4, 2 y 1 con la niña, la adulta, la esposa y el leñador de frente: bufanda y ojos por ambiente. */
  niveles: l => {
    limpiar(l, 'c', 4);
    [4, 2, 1].forEach((nivel, i) => {
      const y = 140 + i * 140;
      rect(l, 0, y, 207, 8, 'm');
      luciaNina(l, 30, y, {}); luciaAdulta(l, 78, y, {}); esposa(l, 126, y, {});
      lenador(l, 174, y, { espejo: true });
      luzCaja(l, 0, y - 132, 207, 140, nivel);
    });
  },
  /** La escarcha de P1.5 sobre su propio plano: t = avance × 1000. */
  escarcha: (l, t) => {
    dibuja(l, 'P1.5', 3000);
    escarcha(l, t / 1000);
  },
  /** Cuadro partido: arriba P3.6 en cerrado, abajo P1.4 en cerrado con su asunto en la mitad inferior. */
  partido: l => {
    const o = (otro ??= crearLienzo());
    dibuja(o, 'P1.4', 2500); acercarA(o, 152, 300, 103, 336);
    dibuja(l, 'P3.6', 4200); acercarA(l, 104, 318, 103, 112);
    partir(l, o, 223);
  },
};
