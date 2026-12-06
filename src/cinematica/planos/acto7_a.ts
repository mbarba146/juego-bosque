// Acto VII · El sur (encargo V12g), primera parte: P7.1 (se va del puesto) y P7.2 (cruza la niebla). Son UN solo
// movimiento: el travelling de P7.1 termina en el encuadre de P4.8, donde empieza P7.2, con él en el mismo paso.
import { ALTO, ANCHO, BAYER, type Lienzo } from '../nucleo/tipos';
import { crearLienzo, pegar, type OpcionesPegar } from '../nucleo/bufer';
import { luzBase, luzCaja } from '../nucleo/luz';
import { emi, idx } from '../nucleo/paleta_cine';
import { entre, mezcla, paso } from '../nucleo/ruido';
import { copos, type OpcionesCopos } from '../efectos/nieve';
import { brocha, type OpcionesBrocha } from '../efectos/pintura';
import { velo } from '../tiempo/transiciones';
import { CONEJO, FILA, niebla, NIEBLA_X, POSTE, puesto, type EstadoLinde, type Quien } from '../escenarios/purgatorio';
import { alma, anclasAlma, hiloGris, type OpcionesAlma } from '../personajes/almas';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { objeto } from '../personajes/objetos_2';

/** El encuadre de P4.8 (`CAM_48`): ahí termina el travelling y ahí cruza. */
export const CAM_NIEBLA = 232;
/** Él camina 4 px por delante de la fila (pasa ANTE ella), a 57 px por segundo. */
export const PISO_7 = 354, VEL = 0.057;
const BORDE: EstadoLinde = { t: 0, mostrador: 3, rayas: 20, lena: 6, niebla: 'vaho', abre: 0, disuelve: 0 };
const EL: OpcionesLenador = { edad: 'erguido' };
const COLA: OpcionesAlma = { espejo: true };
const QUIENES = ['sombrero', 'panoleta', 'muchacho'] as const;
const POCOS: OpcionesCopos = { cantidad: 14, capas: 2, semilla: 9 };
const HUECO: Quien = { x: 0, y: 350, w: 28 };

/**
 * La fila gris cuando él está en `x`: cada alma sigue con su gesto hasta que él se acerca (deja lo que hacía y
 * vuelve la cabeza) y, al tenerlo delante, se le cae de la muñeca la lazada gris (3 cuadros) y su hilo ya no está.
 */
function fila(l: Lienzo, t: number, x: number): void {
  for (let i = 0; i < 3; i++) {
    const ax = FILA[i].x - 8, cerca = x - (ax - 50), cae = (x - (ax - 42)) / VEL;        // px de más · ms desde que se suelta
    COLA.pose = cerca < 0 ? 'gesto' : 'volver'; COLA.cuadro = cerca < 0 ? paso(t, 250, 4) : cerca < 7 ? 0 : 1; COLA.lazada = cae < 0;
    alma(l, QUIENES[i], ax, 350, COLA);
    const a = anclasAlma(QUIENES[i], ax, 350, COLA);
    if (cae < 0) hiloGris(l, a.munecaX, a.munecaY, a.munecaX - 90, a.munecaY + 6, 6);
    else lazada(l, a.munecaX, a.munecaY, Math.min(2, Math.floor(cae / 160)), 353);
  }
}

/**
 * V15 (B17): la lazada gris que se cae, de trazo doble claro `j` con su sombra `F` (la de almas.ts, de 1 px `i` sobre
 * el gris del alma, no se veía; y `a` se perdía en el suelo ya gris). Cae ANTES de que él pase por delante y la tape. (x, y) = la muñeca · 0 se afloja · 1 a media caída · 2 tendida en el suelo, y se queda.
 */
export const LAZADA: string[][] = [
  ['.jj..', 'j.Fj.', 'j..jF', '.jjF.', '..jF.', '..j..'],
  ['.jjjj.', 'jjF.jj', 'jj..jF', '.jjjF.', '...jF.'],
  ['.jjj.jjj.', 'jjFjjjFjj', '.FFF.FFF.'],
];
const OP_LAZ: OpcionesPegar = {};
function lazada(l: Lienzo, x: number, y: number, k: number, suelo: number): void {
  const m = LAZADA[k], py = k === 0 ? y - 1 : k === 1 ? Math.round((y + suelo) / 2) : suelo - 2;
  pegar(l, m, Math.floor(x) - (k === 2 ? 4 : 2), py, OP_LAZ);
}

/** El invierno gris que deja a su espalda: además de los verdes, TODO lo de color (toldo, banderines, troncos) se apaga. */
const INVIERNO = new Uint8Array(64);
for (const [de, a] of Object.entries({ h: 'a', l: 'i', g: 'G', M: 'F', v: 'G', L: 'a', n: 'F', Q: 'a', A: 'f', e: 'i', d: 'G', r: 'a', o: 'i', t: 'a', y: 'a', m: 'i', c: 'G', u: 'G', s: 'a', N: 'a', w: 'j', C: 'a', D: 'i', p: 'F' })) INVIERNO[idx(de)] = idx(a);
const BROCHA: OpcionesBrocha = { dir: 1, tabla: INVIERNO, semilla: 3 };

/** El frente de color: detrás de él (x de pantalla `frente`) el verde pintado se apaga a invierno gris y queda en sombra; delante, la luz dorada. */
function frenteColor(l: Lienzo, frente: number): void {
  luzBase(l, 4);
  if (frente > 0) luzCaja(l, l.cam.x, 0, Math.min(207, frente - 8), 448, 3);
}

// ── P7.1 · 6 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: el hombre, erguido, toca con la mano las veinte rayas del poste y toma el conejo de madera que sigue
//   encima. Camina hacia la derecha. A su paso, la gente gris de la fila deja lo que hacía, uno por uno, y vuelve
//   la cabeza para verlo pasar; a cada uno se le cae de la muñeca la lazada gris. El verde del bosque se apaga
//   detrás de él y queda un invierno gris; delante, la luz es dorada.
// Se entiende: el hechizo se acabó; él se va y se lleva el conejo.
/** Golpes (ms): la mano sobre las rayas (1 s) · alza la mano y toma el conejo · lo mira en la palma · echa a andar; la cámara lo acompaña hasta el encuadre de la niebla. */
export const G71 = { toca: 1000, toma: [1000, 1250], mira: 1250, anda: 1700 };
export const CAM_71 = 46;
/** Donde está ante el poste y donde lo deja P7.1 (y lo recoge P7.2). */
export const X_POSTE = POSTE.x - 17, X_CORTE = Math.round(X_POSTE + (6000 - 1700) * VEL);

export function dibujarP71(l: Lienzo, t: number): void {
  const g = G71, anda = t >= g.anda, x = anda ? Math.round(X_POSTE + (t - g.anda) * VEL) : X_POSTE;
  l.cam.x = Math.round(mezcla(CAM_71, CAM_NIEBLA, entre(t, g.anda, 6000)));
  BORDE.t = t; BORDE.abre = 0; BORDE.disuelve = 0;
  puesto(l, BORDE);
  if (t < g.toma[0]) objeto(l, 'conejo', CONEJO.x, CONEJO.y);
  if (anda) brocha(l, x - l.cam.x - 10, BROCHA);                 // a su espalda, invierno gris
  fila(l, t, x);
  if (!anda) { EL.pose = t < g.mira ? 'mano_niebla' : 'ofrecer_conejo'; EL.cuadro = t < 150 ? 1 : 2; EL.ojos = t >= g.mira ? 'sonrie' : undefined; }
  else { EL.pose = 'caminar'; EL.cuadro = paso(t - g.anda, 110, 8); EL.ojos = undefined; }
  lenador(l, x, PISO_7, EL);
  const a = anclasLenador(x, PISO_7, EL), k = entre(t, g.toma[0], g.toma[1]);
  if (t >= g.toma[0]) objeto(l, 'conejo', Math.round(mezcla(CONEJO.x, a.palmaX, k)), Math.round(mezcla(CONEJO.y, a.palmaY, k)));
  niebla(l, 'pared');                                           // la niebla, como él la vio en P4.8: una pared
  frenteColor(l, anda ? x - l.cam.x : 0);
  copos(l, t, POCOS);
}

// ── P7.2 · 5 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: el hombre se detiene ante la niebla, donde antes se regresó. Da un paso. La niebla se abre sola,
//   delgada como vaho, igual que se abrió para la niña. Cruza.
// Se entiende: nunca fue una pared.
/**
 * Golpes (ms): llega (sigue el paso de P7.1) · se detiene donde se regresó: PAUSA de 0,8 s · alza la mano (3) · la
 * pared de P4.8 se vuelve vaho (la misma pieza, de un modo al otro, tramado) · se abre un hueco de 20 px a cada lado
 * y por él entra el oro de detrás · entra · la niebla se deshace en 6 pasos y la pantalla se aclara.
 */
const LLEGA = Math.round((NIEBLA_X - 28 - X_CORTE) / VEL);
export const G72 = {
  llega: LLEGA, mano: [LLEGA + 800, LLEGA + 950, LLEGA + 1100], vapor: [LLEGA + 1100, LLEGA + 1700], abre: [LLEGA + 1500, LLEGA + 2400],
  entra: LLEGA + 2500, lento: 0.026, disuelve: [LLEGA + 2800, LLEGA + 4000], aclara: [LLEGA + 3400, 5000],
};
export const ALTO_72 = NIEBLA_X - 28;
const AUX: Lienzo = crearLienzo();
const ORO = emi('t'), CREMA = emi('w');

/**
 * El oro de detrás, que se ve por el hueco: exactamente donde habría niebla (su misma densidad: orilla ondulada y
 * jirones) y el hueco la quitó. Sin contorno: crema dentro, oro tramado hacia los bordes, como luz que entra.
 */
function oroHueco(l: Lienzo, t: number, q: Quien, abre: number): void {
  const ox = Math.round(l.cam.x), medio = (q.w ?? 28) >> 1, pix = l.pix, r = abre + medio;
  for (let y = Math.max(0, q.y - 62 - r); y < Math.min(ALTO, q.y + r); y++) {
    const orilla = NIEBLA_X + Math.round(7 * Math.sin(y / 23 + t / 900) + 3 * Math.sin(y / 9 - t / 600));
    const jiron = Math.round(1.5 * (Math.sin(y / 15 + t / 1300) + Math.sin(y / 37 - t / 2100)));
    const dyq = y > q.y ? y - q.y : y < q.y - 62 ? q.y - 62 - y : 0;
    for (let sx = Math.max(0, orilla - 14 - ox); sx < Math.min(ANCHO, q.x + r + 2 - ox); sx++) {
      const x = sx + ox, dist = Math.hypot(x - q.x, dyq * 0.6) - r, hondo = x - orilla;
      const d0 = (hondo < 0 ? 3 + (hondo >> 2) : Math.min(9, 3 + (hondo >> 2))) + jiron;
      if (dist >= 0 || d0 <= 0) continue;
      const dens = Math.min(16, d0 * 2 - dist * 0.8), b = BAYER[(y & 3) * 4 + (sx & 3)];
      if (b < dens - 5) pix[y * ANCHO + sx] = CREMA; else if (b < dens) pix[y * ANCHO + sx] = ORO;
    }
  }
}

/** La pared (pintada en `AUX`) sobre el vaho, en la zona de la niebla: `umbral` de cada 16 píxeles (16 = toda pared). */
function pared(l: Lienzo, umbral: number): void {
  const x0 = Math.max(0, NIEBLA_X - 30 - Math.round(l.cam.x));
  for (let y = 0; y < ALTO; y++) {
    const fila = (y & 3) * 4;
    for (let sx = x0, i = y * ANCHO + x0; sx < ANCHO; sx++, i++) if (BAYER[fila + (sx & 3)] < umbral) { l.pix[i] = AUX.pix[i]; l.luz[i] = AUX.luz[i]; }
  }
}

export function dibujarP72(l: Lienzo, t: number): void {
  const g = G72, d = t - g.entra;
  const x = t < g.llega ? Math.round(X_CORTE + t * VEL) : d < 0 ? ALTO_72 : Math.round(ALTO_72 + d * g.lento);
  l.cam.x = CAM_NIEBLA;
  BORDE.t = t;
  const abre = Math.round(20 * entre(t, g.abre[0], g.abre[1])), vapor = entre(t, g.vapor[0], g.vapor[1]);
  HUECO.x = x + 8;
  puesto(l, BORDE);
  brocha(l, x - l.cam.x - 10, BROCHA);
  fila(l, t, x);
  if (t < g.llega) { EL.pose = 'caminar'; EL.cuadro = paso(t + (6000 - G71.anda), 110, 8); }
  else if (t < g.mano[0]) { EL.pose = 'de_pie'; EL.cuadro = 0; }
  else if (d < 0) { EL.pose = 'mano_niebla'; EL.cuadro = t < g.mano[1] ? 0 : t < g.mano[2] ? 1 : 2; }
  else { EL.pose = 'caminar'; EL.cuadro = paso(d, 170, 8); }
  EL.ojos = undefined;
  lenador(l, x, PISO_7, EL);
  const a = anclasLenador(x, PISO_7, EL), alza = EL.pose === 'mano_niebla';
  objeto(l, 'conejo', alza ? a.lejosX : a.palmaX, alza ? a.lejosY : a.palmaY);      // con la mano alzada, el conejo va en la otra
  if (vapor < 1) { AUX.pix.set(l.pix); AUX.luz.set(l.luz); AUX.cam.x = l.cam.x; AUX.cam.y = l.cam.y; niebla(AUX, 'pared'); }
  if (abre > 0) oroHueco(l, t + 6000, HUECO, abre);
  niebla(l, 'vaho', t + 6000, abre, HUECO, 0.5 * entre(t, g.disuelve[0], g.disuelve[1]));   // DELANTE de él: entra en ella
  if (vapor < 1) pared(l, Math.round((1 - vapor) * 16));
  frenteColor(l, x - l.cam.x);
  copos(l, t + 6000, POCOS);                                    // el mismo reloj de P7.1: el paso de un plano a otro no se nota
  velo(l, 'x', 0.5 * entre(t, g.aclara[0], g.aclara[1]));      // la pantalla se aclara (y la salida termina en blanco)
}
