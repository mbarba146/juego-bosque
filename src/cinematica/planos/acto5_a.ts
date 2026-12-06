// Acto V (encargo V12e), primera parte: P5.1, la hija adulta entra por la niebla y esconde cartas firmadas con un conejo.
import type { Lienzo } from '../nucleo/tipos';
import { luzBase } from '../nucleo/luz';
import { entre, mezcla, paso } from '../nucleo/ruido';
import { dibujar as carta } from '../detalles/d_carta';
import { CAM_LENA, CAM_LINDE, CONEJO, HUECO, LENO_RAJADO, niebla, NIEBLA_X, puesto, type EstadoPuesto, type Quien } from '../escenarios/purgatorio';
import { anclasFamilia, luciaAdulta, type OpcionesAdulta } from '../personajes/familia';
import { objeto, type OpcionesObjeto } from '../personajes/objetos_2';

// ── P5.1 · 5 s · M lateral y D ─────────────────────────────────────────────────────────────────────
// Se ve: de la niebla sale una mujer joven de abrigo gris y bufanda amarilla, con papeles doblados. Mete uno
//   en un leño rajado de la pila, otro en el hueco de un árbol. Detalle: su mano dibuja con carbón, al pie de
//   una hoja llena de rayitas, un conejo de dos orejas.
// Se entiende: la hija, ya adulta, entra y le esconde cartas firmadas con el conejo.
/**
 * Golpes (ms): sale de la niebla, que se aparta, con un papel en la mano · CORTE a la pila · llega · se inclina
 * y mete el papel en el leño rajado · lo deja · se endereza (pausa) · alza otro al hueco del árbol · lo deja y
 * mira lo que hizo · CORTE al detalle: seis trazos de carbón, un conejo (a 1,5 de velocidad: 2 s).
 */
export const G51 = {
  corte: 1050, llega: 1400, inclina: 1550, mete: 1800, endereza: 2050, hueco: [2300, 2500], mira: 2650, detalle: 3000, ritmo: 1.5,
};
const SITIO: EstadoPuesto = { t: 0, mostrador: 3, rayas: 20, lena: 6 };
const HIJA: OpcionesAdulta = { emisivo: true, espejo: true }, PAPEL: OpcionesObjeto = { emisivo: true };
const PASO: Quien = { x: 0, y: 350, w: 24 };
/** Donde se para ante la pila: su mano, inclinada, cae en la grieta del leño. */
export const HIJA_51 = { x: LENO_RAJADO.x + 22, x0: LENO_RAJADO.x + 50, y: 350 };

export function dibujarP51(l: Lienzo, t: number): void {
  const g = G51;
  if (t >= g.detalle) { carta(l, (t - g.detalle) * g.ritmo); return; }
  SITIO.t = t;
  if (t < g.corte) {                                            // primer encuadre: la niebla, como es: se aparta
    const x = Math.round(mezcla(NIEBLA_X + 40, NIEBLA_X - 44, t / g.corte));
    l.cam.x = CAM_LINDE;
    puesto(l, SITIO);
    HIJA.pose = 'caminar'; HIJA.cuadro = paso(t, 100, 8);
    luciaAdulta(l, x, 350, HIJA);
    const a = anclasFamilia('adulta', x, 350, HIJA);
    objeto(l, 'papel_doblado', a.manoX, a.manoY + 2, PAPEL);
    PASO.x = x;
    niebla(l, 'vaho', t, 14, PASO);
    luzBase(l, 3);
    return;
  }
  // segundo encuadre: la pila de leña, el árbol hueco y el poste con el conejo de madera
  const anda = t < g.llega;
  const x = anda ? Math.round(mezcla(HIJA_51.x0, HIJA_51.x, entre(t, g.corte, g.llega))) : HIJA_51.x;
  l.cam.x = CAM_LENA;
  puesto(l, SITIO);
  objeto(l, 'conejo', CONEJO.x, CONEJO.y);
  if (t >= g.mete) objeto(l, 'papel_doblado', LENO_RAJADO.x, LENO_RAJADO.y + 2, PAPEL);
  if (t >= g.hueco[1]) objeto(l, 'papel_doblado', HUECO.x, HUECO.y + 3, PAPEL);
  if (anda) { HIJA.pose = 'caminar'; HIJA.cuadro = paso(t, 100, 8); }
  else if (t < g.hueco[0]) { HIJA.pose = 'esconder_papel'; HIJA.cuadro = t < g.inclina ? 0 : t < g.mete ? 1 : t < g.endereza ? 2 : 3; }
  else if (t < g.mira) { HIJA.pose = 'esconder_papel'; HIJA.cuadro = t < g.hueco[1] ? 0 : 3; }
  else { HIJA.pose = 'de_pie'; HIJA.cuadro = 0; }
  luciaAdulta(l, x, HIJA_51.y, HIJA);
  if (anda) { const a = anclasFamilia('adulta', x, 350, HIJA); objeto(l, 'papel_doblado', a.manoX, a.manoY + 2, PAPEL); }
  luzBase(l, 3);
}
