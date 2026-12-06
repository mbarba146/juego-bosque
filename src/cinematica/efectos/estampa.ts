// La estampa (encargo V10): un recuerdo es una luz dorada con una escena dentro. Se toma un cuadro ya
// dibujado en un lienzo auxiliar (la `fuente`), se reduce promediando su claridad, se pasa a los 4 tonos
// dorados (`p`, `o`, `t`, `x`) y se recorta en círculo con halo. Y el destello de P6.10: el mismo cuadro,
// entero, en dorado. Los lienzos auxiliares se crean UNA vez (por clave) y se reutilizan.
import { PAL2 } from '../../render/paleta';
import { crearLienzo } from '../nucleo/bufer';
import { CLAVES, emi } from '../nucleo/paleta_cine';
import { ALTO as ALTO_, ANCHO as ANCHO_, BAYER as BAYER_, type Caja, type Lienzo } from '../nucleo/tipos';
import { AJUSTES } from '../tiempo/camara';
import { pm } from './base';

const ANCHO = ANCHO_, ALTO = ALTO_, BAYER = BAYER_;
/** Los 4 tonos dorados, de sombra a luz. Son las únicas claves que pinta una estampa (más `y` en el aro). */
export const TONOS_ORO = ['p', 'o', 't', 'x'] as const;
const ORO = new Uint8Array(TONOS_ORO.map((c) => emi(c)));
const ARO = emi('y'), HALO = emi('o');
/** Claridad 0..255 de cada clave de la paleta (índice 0 = vacío = negro). */
const CLARIDAD = new Uint8Array(64);
CLAVES.forEach((c, i) => {
  const n = parseInt(PAL2[c].slice(1), 16);
  CLARIDAD[i + 1] = Math.round(0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255));
});
/** Cuánto pesa la luz del píxel (nivel 0..4) en su claridad: un rincón a oscuras sale oscuro en la estampa. */
const PESO_LUZ = new Float32Array([0.5, 0.64, 0.78, 0.9, 1]);
const RADIO_MAX = 64;
const VALOR = new Float32Array((RADIO_MAX * 2 + 1) * (RADIO_MAX * 2 + 1));

const FUENTES = new Map<string, Lienzo>();
/**
 * Lienzo auxiliar con un cuadro fijo: la primera vez que se pide `clave` se crea el lienzo y se llama a
 * `pintar(lienzo)` (fondo, personajes y luz, como en un plano); después se devuelve el mismo, sin repintar.
 * Para las tres estampas (conejo, bufanda, cena) son tres lienzos y tres pintadas en toda la película.
 */
export function fuenteFija(clave: string, pintar: (l: Lienzo) => void): Lienzo {
  let f = FUENTES.get(clave);
  if (!f) { f = crearLienzo(); pintar(f); f.cam.x = 0; f.cam.y = 0; FUENTES.set(clave, f); }
  return f;
}
/** Un lienzo auxiliar que se repinta cada cuadro (si la escena de dentro debe moverse). Uno por clave. */
export function fuenteViva(clave: string): Lienzo {
  let f = FUENTES.get(clave);
  if (!f) { f = crearLienzo(); FUENTES.set(clave, f); }
  return f;
}

function claridad(f: Lienzo, i: number): number {
  const v = f.pix[i];
  return v & 128 ? CLARIDAD[v & 63] : CLARIDAD[v & 63] * PESO_LUZ[f.luz[i]];
}

/** Reparto de claridades (64 escalones) y los 3 cortes entre los 4 tonos. Se reutilizan. */
const HIST = new Uint16Array(64), CORTE = new Float32Array(3);
/** Parte de los píxeles que queda por debajo de cada corte: 28 % sombra `p`, 38 % `o`, 29 % `t`, 5 % luz `x`. */
const REPARTO = [0.28, 0.66, 0.95];
/** Pone los cortes donde el reparto lo pide: así las 4 tintas se usan siempre, sea la escena clara u oscura. */
function cortes(cuenta: number): void {
  let suma = 0, c = 0;
  for (let b = 0; b < 64 && c < 3; b++) {
    suma += HIST[b];
    while (c < 3 && suma >= cuenta * REPARTO[c]) CORTE[c++] = (b + 1) * 4;
  }
  while (c < 3) CORTE[c++] = 256;
}

const TODO: Caja ={ x: 0, y: ALTO / 2 - ANCHO / 2, w: ANCHO, h: ANCHO };
/**
 * Estampa redonda de `radio` px con centro en (x, y) del mundo: la parte `recorte` de la `fuente` (por
 * defecto, el cuadrado central de 207 px), reducida y en 4 tonos dorados, con un aro `y` y un halo que
 * respira. Cuanto más cerrado el recorte sobre lo que importa (las manos, el conejo), mejor se reconoce.
 * Los tonos se reparten solos: el 28 % más oscuro del recorte va a `p` y el 5 % más claro a `x`.
 */
export function estampa(l: Lienzo, x: number, y: number, radio: number, fuente: Lienzo, t: number, recorte: Caja = TODO): void {
  const r = Math.max(2, Math.min(RADIO_MAX, Math.round(radio))), d = r * 2 + 1;
  const paso = recorte.w / d, pasoY = recorte.h / d, k = paso <= 1 ? 1 : paso < 3 ? 2 : 3, r2 = (r + 0.5) * (r + 0.5);
  HIST.fill(0);
  let cuenta = 0;
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < d; i++) {
      const dx = i - r, dy = j - r;
      if (dx * dx + dy * dy > r2) continue;
      let s = 0, n = 0;
      for (let b = 0; b < k; b++) {
        const fy = Math.floor(recorte.y + (j + (b + 0.5) / k) * pasoY);
        if (fy < 0 || fy >= ALTO) continue;
        for (let a = 0; a < k; a++) {
          const fx = Math.floor(recorte.x + (i + (a + 0.5) / k) * paso);
          if (fx >= 0 && fx < ANCHO) { s += claridad(fuente, fy * ANCHO + fx); n++; }
        }
      }
      // Foco: el centro pesa más y la orilla se oscurece (la escena queda dentro de una gota de luz).
      const v = (n ? s / n : 0) * (1 - (0.4 * (dx * dx + dy * dy)) / r2);
      VALOR[j * d + i] = v;
      HIST[v >> 2]++; cuenta++;
    }
  }
  const late = Math.floor(t / 250) & 1;
  cortes(cuenta);
  for (let j = -r - 3; j <= r + 3; j++) {
    for (let i = -r - 3; i <= r + 3; i++) {
      const q = i * i + j * j;
      if (q <= r2) {
        const v = VALOR[(j + r) * d + i + r];
        pm(l, x + i, y + j, ORO[v < CORTE[0] ? 0 : v < CORTE[1] ? 1 : v < CORTE[2] ? 2 : 3]);
      } else if (q <= (r + 1.5) * (r + 1.5)) pm(l, x + i, y + j, ARO);
      else if (q <= (r + 3.2) * (r + 3.2) && ((i + j + late) & 1) === 0 && q <= (r + 2.5 + late) * (r + 2.5 + late)) pm(l, x + i, y + j, HALO);
    }
  }
}

/**
 * Destello a pantalla completa (P6.10): el cuadro de la `fuente`, entero, en los 4 tonos dorados y emisivo.
 * `fuerza` 0..1 lo hace entrar y salir tramado sobre lo que ya hay (1 = toda la pantalla). Con movimiento
 * reducido (`reducido`, por defecto lo que diga el reproductor) NO se pinta: quien arma el plano puede
 * poner en su lugar una `estampa` grande, que no deslumbra. Devuelve si pintó.
 */
export function destelloDorado(l: Lienzo, fuente: Lienzo, fuerza: number, reducido: boolean = AJUSTES.reducido): boolean {
  if (reducido || fuerza <= 0) return false;
  const umbral = Math.round(Math.min(1, fuerza) * 16), pix = l.pix;
  HIST.fill(0);
  let cuenta = 0;
  for (let i = 0; i < ANCHO * ALTO; i += 7, cuenta++) HIST[claridad(fuente, i) >> 2]++;   // los tonos, con una muestra
  cortes(cuenta);
  for (let sy = 0, i = 0; sy < ALTO; sy++) {
    const fila = (sy & 3) * 4;
    for (let sx = 0; sx < ANCHO; sx++, i++) {
      if (BAYER[fila + (sx & 3)] >= umbral) continue;
      const v = claridad(fuente, i);
      pix[i] = ORO[v < CORTE[0] ? 0 : v < CORTE[1] ? 1 : v < CORTE[2] ? 2 : 3];
    }
  }
  return true;
}
