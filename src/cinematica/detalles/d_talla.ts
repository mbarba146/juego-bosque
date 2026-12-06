// P1.3 · La talla del conejo (encargo V11a). Aquí vive también la mano del leñador, que comparten
// todos los detalles: ancha, de dedos gruesos, con la cicatriz cruzada en el dorso.
import { limpiar, pegar, rect, tramado, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo } from '../nucleo/luz';
import { idx } from '../nucleo/paleta_cine';
import { azar, entre, suave } from '../nucleo/ruido';
import { BAYER, type Fichas, type Lienzo } from '../nucleo/tipos';
import { CONEJO, CONEJO_BASE } from './d_conejo';
import { escalar, type TipoMano } from './d_mano';
import { manita, manoNavaja, manoSosten } from './d_talla_piezas';
import { tela, type Tela, type Tonos } from './d_trazo';
import { UNA } from './d_tipos';

const PIEL_JOVEN: Tonos = { luz: 's', base: 'r', sombra: 'm', linea: 'k', brillo: 'w' };
const PIEL_VIEJA: Tonos = { luz: 'C', base: 'r', sombra: 'u', linea: 'k', brillo: 'w' };
/** La cicatriz: del centro del dorso hacia el nudillo del anular. La misma en todos los detalles. */
const CICATRIZ = [0.34, -0.1, 0.74, 0.16] as const;

/**
 * La mano del leñador. `joven` (P1.3, P3.3, P3.8) y `vieja` (P4.7, P5.2, P6.8, P7.5) son la misma mano:
 * cambian tres tonos y las dos arrugas. Se pinta con `mano(tela, MANO_LENADOR.joven, pose, x, y, ang)`
 * de `d_mano.ts`, y la manga con `manga(tela, x, y, ang, 21, largo, MANO_LENADOR.manga.joven, MANO_LENADOR.puno.joven)`.
 */
export const MANO_LENADOR: {
  joven: TipoMano; vieja: TipoMano;
  manga: { joven: Tonos; vieja: Tonos }; puno: { joven: Tonos; vieja: Tonos };
} = {
  joven: { piel: PIEL_JOVEN, ancho: 46, palma: 44, dedo: 1, grosor: 0.122, unas: UNA, nudillos: true, arrugas: false, cicatriz: CICATRIZ },
  vieja: { piel: PIEL_VIEJA, ancho: 46, palma: 44, dedo: 1, grosor: 0.122, unas: UNA, nudillos: true, arrugas: true, cicatriz: CICATRIZ },
  manga: {
    joven: { luz: 'e', base: 'e', sombra: 'd', linea: 'k', brillo: 'o' },
    vieja: { luz: 'd', base: 'd', sombra: 'p', linea: 'k' },
  },
  puno: {
    joven: { luz: 'o', base: 'e', sombra: 'd', linea: 'k' },
    vieja: { luz: 'e', base: 'd', sombra: 'p', linea: 'k' },
  },
};

const J = escalar(MANO_LENADOR.joven, 1.2), MJ = MANO_LENADOR.manga.joven, PJ = MANO_LENADOR.puno.joven;
const SOSTEN = manoSosten(J, MJ, PJ), NAVAJA = manoNavaja(J, MJ, PJ);
const NINA = [manita(false), manita(true)];
const ESPEJO: OpcionesPegar = { espejo: true };
/**
 * La lumbre, desenfocada, detrás de la madera (V15-manos): un disco tramado de `p` a `d`, `e` y `o`. El conejo
 * es de nogal oscuro: contra esta mancha clara se recorta entero, y las manos, que son claras, se funden.
 */
const HALO_R = 96, HALO: Tela = (() => {
  const t = tela(HALO_R * 2, HALO_R * 2), tonos = [0, idx('d'), idx('e'), idx('o')];
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) {
    const f = Math.max(0, 1 - Math.hypot(x - HALO_R, (y - HALO_R) * 0.86) / HALO_R) * 3.4;
    const n = Math.min(3, Math.floor(f) + ((f % 1) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? 1 : 0));
    t.pix[y * t.w + x] = tonos[n];
  }
  return t;
})();
/** Base del conejo mientras se talla y cuánto baja en la entrega. */
const RX = 100, RY = 262, BAJA = 44, JUNTA = 8;
/** Momentos (ms): fin de las 3 pasadas, giro, entrega, se cierran las manitas. */
export const TIEMPOS_TALLA = { pasada: 800, pasadas: 2400, giro: 2500, entrega: 3300, suelta: 4050, aprieta: 4500, fin: 5000 };
const T = TIEMPOS_TALLA;

/** Avance de la navaja en su pasada (0 arriba, 1 abajo) y si está cortando. */
function pasada(t: number): number {
  if (t >= T.pasadas) return 0;
  const u = (t % T.pasada) / T.pasada;
  return u < 0.55 ? suave(u / 0.55) : 1 - suave((u - 0.55) / 0.45);
}
const corta = (t: number): boolean => t < T.pasadas && (t % T.pasada) / T.pasada < 0.55;

/** Anclas en el instante t. El objeto se reutiliza: `virutas` es la punta de la navaja (y `cae`, si suelta virutas). */
const A = { virutas: { x: 0, y: 0 }, cae: false, conejo: { x: RX, y: RY }, manitas: { x: RX, y: RY + BAJA } };
export function anclas(t: number): typeof A {
  const s = pasada(t), fuera = Math.round(130 * suave(entre(t, T.pasadas, T.pasadas + 500)));
  A.virutas.x = RX + 16 + Math.round(8 * s) + fuera; A.virutas.y = RY - 62 + Math.round(34 * s);
  A.cae = corta(t);
  A.conejo.y = RY + Math.round(BAJA * suave(entre(t, T.entrega, T.entrega + 600)));
  return A;
}

export interface OpcionesTalla { /** Con `false` no pinta sus virutas (las pone el ensamblador con las de V10). */ virutas?: boolean }

export function dibujar(l: Lienzo, t: number, o: OpcionesTalla = {}): void {
  limpiar(l, 'p');
  tramado(l, 0, 0, 207, 150, 'k', 'p', 5);                    // el cuarto, detrás
  tramado(l, 0, 150, 207, 60, 'p', 'k', 4);
  rect(l, 0, 318, 207, 130, 'b');                             // las rodillas del hombre: el overol
  tramado(l, 0, 318, 207, 14, 'p', 'b', 8);
  tramado(l, 0, 360, 207, 88, 'b', 'k', 7);
  const a = anclas(t), cy = a.conejo.y;
  pegar(l, HALO, RX - 8 - HALO_R, cy - 58 - HALO_R);
  const vista = t < T.giro ? 0 : Math.min(3, 1 + Math.floor((t - T.giro) / 190));
  const sube = Math.round(230 * (1 - suave(entre(t, T.entrega - 200, T.entrega + 500))));
  const cerrada = t >= T.aprieta ? 1 : 0;
  const bote = t >= T.aprieta && t < T.aprieta + 160 ? 1 : 0;   // el apretón: 1 px de rebote
  const n = NINA[cerrada], my = RY + BAJA + sube + bote;
  if (!cerrada) {                                             // abiertas: el conejo se posa delante de las palmas
    pegar(l, n.t, RX - Math.round(n.ancla[0]), my - Math.round(n.ancla[1]));
    pegar(l, n.t, RX - (n.t.w - 1 - Math.round(n.ancla[0])), my - Math.round(n.ancla[1]), ESPEJO);
  }
  const seVa = Math.round(150 * suave(entre(t, T.suelta, T.suelta + 450)));
  const sx = RX - Math.round(SOSTEN.ancla[0]) - seVa, sy = cy - Math.round(SOSTEN.ancla[1]);
  pegar(l, SOSTEN.t, sx, sy);                                 // palma y dedos: detrás de la madera
  pegar(l, CONEJO[vista], RX - CONEJO_BASE.x, cy - CONEJO_BASE.y + bote);
  if (SOSTEN.frente) pegar(l, SOSTEN.frente, sx, sy);         // solo el pulgar cruza por delante
  if (cerrada) {                                              // cerradas: se juntan y los dedos quedan por delante
    pegar(l, n.t, RX - Math.round(n.ancla[0]) + JUNTA, my - Math.round(n.ancla[1]) - 3);
    pegar(l, n.t, RX - (n.t.w - 1 - Math.round(n.ancla[0])) - JUNTA, my - Math.round(n.ancla[1]) - 3, ESPEJO);
  }
  const s = pasada(t), fuera = a.virutas.x - (RX + 16 + Math.round(8 * s));
  pegar(l, NAVAJA.t, a.virutas.x - Math.round(NAVAJA.ancla[0]), a.virutas.y - Math.round(NAVAJA.ancla[1]) - Math.round(fuera / 6));
  if (o.virutas !== false && t < T.pasadas + 700) {           // 8 virutas: nacen en la punta y caen girando
    for (let i = 0; i < 8; i++) {
      const nace = Math.floor(i / 3) * T.pasada + 120 + (i % 3) * 110, e = t - nace;
      if (e < 0 || e > 900) continue;
      const x = RX + 26 + (i % 3) * 3 + Math.round((azar(3, i) * 26 + 4) * (e / 900));
      const y = RY - 56 + (i % 3) * 9 + Math.round(e * e * 0.00013 + e * 0.03);
      const g = Math.floor(e / 120 + i) % 2;
      rect(l, x, y, g ? 5 : 3, g ? 3 : 5, 'c'); rect(l, x + 1, y + 1, g ? 3 : 1, g ? 1 : 3, 'r'); rect(l, x + (g ? 4 : 0), y + (g ? 0 : 4), 1, 1, 'm');
    }
  }
  luzBase(l, 1);                                              // el foco va con el conejo: las mangas y el puño quedan en penumbra
  luzRedonda(l, RX - 6, cy - 52, 158 + parpadeo(t));
}

export const FICHAS: Fichas = {
  /** t en ms (0..5000): tres pasadas, giro, entrega y apretón. */
  talla(l, t) { dibujar(l, t); },
  /** Las cuatro vistas del conejo, sueltas. t = 0..3. */
  conejo(l, t) {
    limpiar(l, 'z');
    for (let i = 0; i < 4; i++) pegar(l, CONEJO[i], i * 50 - 6, 120 + (Math.floor(t) === i ? -6 : 0));
  },
};
