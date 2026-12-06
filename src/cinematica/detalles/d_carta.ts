// P5.1 y P5.2 · La carta (encargo V11b). Dos vistas de la misma hoja:
//   'dibuja' (P5.1): la mano de Lucía dibuja con carbón, al pie de una hoja de rayitas, un conejo en seis trazos.
//   'leida'  (P5.2): la hoja desdoblada en las manos del leñador viejo; el conejo se enciende.
// Ninguna letra: los renglones son rayas de largo variable. Lucía trae su color: su mano va sin teñir.
import { limpiar, pegar, rect, tramado, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, suave } from '../nucleo/ruido';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { halo } from './d_b_comun';
import { carbon, CONEJO_EN, hoja, HOJA_W, MANO_CARBON, manoSosten, OJO_CONEJO, TRAZOS } from './d_carta_piezas';

/** Esquina de la hoja en cada vista. */
const DIBUJA = { x: 22, y: 62 }, LEIDA = { x: 34, y: 60 };
/** Momentos (ms). `dibuja`: empieza, cada trazo (con su pausa), el ojo y la mano que se retira. `leida`: se enciende. */
export const TIEMPOS_CARTA = { inicio: 300, trazo: 400, pinta: 300, ojo: 2750, fin: 3000, brilla: 900, brillaFin: 2000 };
const T = TIEMPOS_CARTA;
/** Centro del conejo dibujado en cada vista (de ahí sale la chispa en P5.2) y la punta del carbón al empezar. */
export const ANCLAS = {
  conejo: { x: DIBUJA.x + CONEJO_EN.x + 37, y: DIBUJA.y + CONEJO_EN.y + 42 },
  conejoLeida: { x: LEIDA.x + CONEJO_EN.x + 37, y: LEIDA.y + CONEJO_EN.y + 42 },
};

export interface OpcionesCarta {
  vista?: 'dibuja' | 'leida';
  /** 0..6: cuántos trazos del conejo hay hechos (con decimales, el trazo a medias). Sin él, sale de `t`. */
  trazos?: number;
  /** `false`: la mano de Lucía se tiñe como todo lo demás. Por defecto conserva su color (emisiva). */
  color?: boolean;
  /** 0..1 (vista 'leida'): cuánto del conejo es ya oro. Sin él, sale de `t`. */
  brillo?: number;
}

const PUNTA = { x: 0, y: 0 };
/** Pinta el conejo hasta `n` trazos y deja en `PUNTA` dónde va el carbón. `oro` 0..1 lo enciende. */
function conejo(l: Lienzo, x: number, y: number, n: number, oro: number): void {
  const c1 = oro >= 1 ? emi('y') : oro > 0 ? emi('t') : 'k', c2 = oro >= 1 ? emi('x') : oro > 0 ? emi('o') : 'G';
  PUNTA.x = x + TRAZOS[0][0]; PUNTA.y = y + TRAZOS[0][1];
  for (let i = 0; i < 6; i++) {
    const pts = TRAZOS[i], total = pts.length >> 1, u = n - i;
    if (u <= 0) {                                             // antes de este trazo: el carbón viaja en el aire hacia su inicio
      if (u > -1 && i > 0) {
        const ant = TRAZOS[i - 1], k = ant.length - 2, v = suave(entre(u, -0.25, 0));
        PUNTA.x = x + Math.round(ant[k] + (pts[0] - ant[k]) * v); PUNTA.y = y + Math.round(ant[k + 1] + (pts[1] - ant[k + 1]) * v) - Math.round(Math.sin(v * Math.PI) * 5);
      }
      break;
    }
    const hechos = Math.max(1, Math.round(total * Math.min(1, u / 0.75)));   // el trazo ocupa 3/4 de su tiempo; el resto es viaje
    carbon(l, pts, hechos, x, y, c1, c2);
    PUNTA.x = x + pts[(hechos - 1) * 2]; PUNTA.y = y + pts[(hechos - 1) * 2 + 1];
  }
  if (n >= 6) rect(l, x + OJO_CONEJO.x, y + OJO_CONEJO.y, 3, 3, c1);
}

const COLOR: OpcionesPegar = { emisivo: true }, TENIDA: OpcionesPegar = {}, ESPEJO: OpcionesPegar = { espejo: true };
const SOSTEN = manoSosten(false, false), PULGAR = manoSosten(true, false), SOSTEN_D = manoSosten(false, true);

function dibuja(l: Lienzo, t: number, o: OpcionesCarta): void {
  limpiar(l, 'c');                                            // el tocón donde apoya la hoja
  tramado(l, 0, 0, 207, 448, 'c', 'p', 7);
  for (let i = 0; i < 7; i++) tramado(l, 0, 30 + i * 62, 207, 3, 'p', 'k', 6);   // vetas
  tramado(l, 0, 0, 207, 70, 'p', 'k', 9); tramado(l, 0, 400, 207, 48, 'p', 'k', 9);
  hoja(l, DIBUJA.x, DIBUJA.y, false);
  const n = o.trazos ?? (t < T.inicio ? 0 : Math.min(6, (t - T.inicio) / T.trazo));
  conejo(l, DIBUJA.x + CONEJO_EN.x, DIBUJA.y + CONEJO_EN.y, n, 0);
  const hecho = o.trazos === undefined && t >= T.ojo;
  if (n >= 6 && !hecho && o.trazos === undefined) { PUNTA.x = DIBUJA.x + CONEJO_EN.x + OJO_CONEJO.x + 1; PUNTA.y = DIBUJA.y + CONEJO_EN.y + OJO_CONEJO.y + 2; }
  const entra = o.trazos === undefined ? Math.round((1 - suave(entre(t, 0, T.inicio))) * 60) : 0;
  const sale = hecho ? Math.round(suave(entre(t, T.ojo, T.fin + 300)) * 90) : 0;
  const mx = PUNTA.x - Math.round(MANO_CARBON.ancla[0]) + entra + sale, my = PUNTA.y - Math.round(MANO_CARBON.ancla[1]) + Math.round(entra / 3) + Math.round(sale / 3);
  pegar(l, MANO_CARBON.t, mx, my, o.color === false ? TENIDA : COLOR);
  luzBase(l, 3);
  luzRedonda(l, 70, 250, 230);
}

function leida(l: Lienzo, t: number, o: OpcionesCarta): void {
  limpiar(l, 'b');                                            // detrás: su ropa, en sombra
  tramado(l, 0, 0, 207, 448, 'b', 'k', 8);
  tramado(l, 0, 120, 207, 200, 'b', 'F', 3);
  const tiembla = Math.floor(t / 420) % 2;                    // el pulso del viejo: 1 px
  const x0 = LEIDA.x, y0 = LEIDA.y + tiembla, hx = -8, hy = y0 + 236;
  pegar(l, SOSTEN, hx, hy);
  pegar(l, SOSTEN_D, 207 + 8 - SOSTEN.w, hy + 5, ESPEJO);
  hoja(l, x0, y0, true);
  const oro = o.brillo ?? entre(t, T.brilla, T.brillaFin);
  const cx = ANCLAS.conejoLeida.x, cy = ANCLAS.conejoLeida.y + tiembla;
  if (oro > 0) halo(l, cx, cy, 30 + oro * 26, emi('t'), 0.25 + oro * 0.5);
  conejo(l, x0 + CONEJO_EN.x, y0 + CONEJO_EN.y, 6, oro >= 1 ? 1 : oro > 0.4 ? 0.5 : 0);
  pegar(l, PULGAR, hx, hy);
  pegar(l, PULGAR, 207 + 8 - SOSTEN.w, hy + 5, ESPEJO);
  luzBase(l, 2);
  luzRedonda(l, 104, 250, 210);
  if (oro > 0) luzRedonda(l, cx, cy, 40 + oro * 60);
}

export function dibujar(l: Lienzo, t: number, o: OpcionesCarta = {}): void {
  if ((o.vista ?? 'dibuja') === 'dibuja') dibuja(l, t, o); else leida(l, t, o);
}

export const FICHAS: Fichas = {
  /** P5.1 · t en ms (0..3000): la mano entra, seis trazos, el ojo, y se retira. */
  carta_dibuja(l, t) { dibujar(l, t, { vista: 'dibuja' }); },
  /** P5.2 · t en ms (0..2500): la hoja desdoblada; el conejo se enciende. */
  carta_leida(l, t) { dibujar(l, t, { vista: 'leida' }); },
};
