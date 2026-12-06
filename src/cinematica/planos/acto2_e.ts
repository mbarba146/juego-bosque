// Acto II (V15 lote 07, R7), quinta parte: P2.7, los tres golpes. La puerta es la protagonista: en cada golpe la
// luz fría de fuera entra por las rendijas y por debajo, el dintel suelta una cortina de polvo de nieve, las tablas
// saltan y la llama se tumba hacia ella. Él deja de mirar su pierna, se vuelve y baja el hacha. La niña lo ve.
import { camX, camY } from '../nucleo/bufer';
import { luzRedonda } from '../nucleo/luz';
import { idx } from '../nucleo/paleta_cine';
import { azar } from '../nucleo/ruido';
import { ALTO, ANCHO, BAYER, EMISIVO, type Lienzo } from '../nucleo/tipos';
import { acercar } from '../nucleo/zoom';
import { golpe } from '../tiempo/camara';
import { pm } from '../efectos/base';
import { HUECO_PUERTA } from '../escenarios/cabana';
import { matrizLenador, type Matriz, type Pose } from '../personajes/lenador';
import { LUMBRE_2 } from './acto2_luz';
import { EL_6, ESC, escena, pasoEn } from './acto2_d';

// ── P2.7 · 4 s · M lateral ─────────────────────────────────────────────────────────────────────────
// Se ve: la puerta tiembla tres veces; cae polvo de nieve del marco. La llama se inclina hacia la puerta. El
//   hacha se queda en el aire y el hombre voltea. Bajo las mantas, un ojo de la niña se abre.
// Se entiende: alguien toca; la niña está despierta y lo ve todo.
/**
 * Golpes (ms): tres toques cada 500 ms en el general (la puerta a la derecha, él a la izquierda, la sombra en medio) ·
 * cerrado sobre él, con el hacha ya baja, mirando la puerta · cerrado de 0,6 s sobre la niña: el ojo se abre · él otra vez.
 */
export const G27 = { toques: [300, 800, 1300], cerca: 1500, nina: [2800, 3400], abre: 2950 };
/** Encuadres cerrados: él (el de P2.6 con el hacha arriba, ahora baja) y la cara de la niña, con la puerta detrás. */
export const EL_27 = { x: 100, y: 292 }, NINA_27 = { x: 146, y: 300 };
type Paso = readonly [desde: number, pose: Pose, cuadro: number];
/** Al primer golpe gira la cabeza (`tres`); al segundo, el cuerpo (el hacha menos atrás); al tercero, la baja en dos. */
export const PASOS_27: readonly Paso[] = [
  [0, 'hacha_alzada', 3], [G27.toques[1] + 60, 'hacha_alzada', 2], [G27.toques[2] + 80, 'hacha_baja', 0], [G27.toques[2] + 380, 'hacha_baja', 1],
];
const FIGURAS: Matriz[] = PASOS_27.map(([, pose, cuadro]) => matrizLenador({ pose, cuadro }));
const P = HUECO_PUERTA, TABLA = 8, TRAVESANOS = [P.y + 20, P.y + 100], FRIA = idx('j') | EMISIVO, AZUL = idx('q') | EMISIVO, GRIS = idx('q');
/** Salto de cada tabla en el golpe (px; − arriba): saltan 1–2 px y vuelven. */
const SALTO = [-1, -2, 1, -1];

/** ms desde el último golpe (o −1 si aún no hubo) y su número. */
let edad = -1, n = -1;
function ultimo(t: number): void {
  n = -1;
  while (n < 2 && t >= G27.toques[n + 1]) n++;
  edad = n < 0 ? -1 : t - G27.toques[n];
}
/** 0..1: cuánta luz de fuera entra ahora por las rendijas (el destello del golpe; luego queda un hilo). */
function fuerza(): number { return edad < 0 ? 0 : edad < 90 ? 1 : edad < 260 ? 0.7 : edad < 420 ? 0.45 : 0.2; }

/** Corre una franja vertical de la puerta `d` px (pantalla); el hueco que deja se llena de luz de fuera. */
function saltar(l: Lienzo, x0: number, w: number, d: number): void {
  const pix = l.pix, y0 = P.y - camY(l), y1 = y0 + P.h, sx = x0 - camX(l);
  if (d === 0) return;
  for (let k = 0; k < P.h; k++) {
    const y = d < 0 ? y0 + k : y1 - 1 - k, de = y - d;
    for (let x = sx; x < sx + w; x++) {
      if (x < 0 || x >= ANCHO || y < 0 || y >= ALTO) continue;
      pix[y * ANCHO + x] = de >= y0 && de < y1 ? pix[de * ANCHO + x] : FRIA;
    }
  }
}

/** Las rendijas (juntas de las tablas, el canto izquierdo, arriba y debajo) pintadas de luz fría según `f`. */
function rendijas(l: Lienzo, f: number): void {
  if (f <= 0) return;
  const pix = l.pix, ox = camX(l), oy = camY(l);
  const v = f >= 0.9 ? FRIA : f >= 0.4 ? AZUL : GRIS;
  for (let y = P.y; y < P.y + P.h; y++) for (let k = 0; k <= 3; k++) {
    if (y >= TRAVESANOS[0] && y < TRAVESANOS[0] + 7 || y >= TRAVESANOS[1] && y < TRAVESANOS[1] + 7) continue;   // los travesaños tapan la junta
    const x = P.x + k * TABLA - ox, sy = y - oy;
    if (x < 0 || x >= ANCHO || sy < 0 || sy >= ALTO) continue;
    const r = azar(40 + k, Math.floor((y - P.y) / 5));                          // la junta no es recta: tramos que se abren y tramos ciegos
    if (r < 0.3 || (f < 0.4 && BAYER[(sy & 3) * 4 + (x & 3)] >= f * 40)) continue;   // después del destello, un hilo punteado
    pix[sy * ANCHO + x] = r > 0.8 || f >= 0.9 ? v : f >= 0.4 ? GRIS : v;
  }
  for (let x = P.x; x < P.x + P.w; x++) {                                       // por debajo: dos filas
    const sx = x - ox;
    if (sx < 0 || sx >= ANCHO) continue;
    pix[(P.y + P.h - 1 - oy) * ANCHO + sx] = v;
    if (f >= 0.4) pix[(P.y + P.h - oy) * ANCHO + sx] = v;
  }
}

/** Tras el decorado: las tablas que saltan y las rendijas encendidas. */
function puerta(l: Lienzo): void {
  if (edad >= 0 && edad < 160) for (let k = 0; k < 4; k++) saltar(l, P.x + k * TABLA + 1, TABLA - 1, edad < 90 ? SALTO[(k + n) % 4] : Math.sign(SALTO[(k + n) % 4]));
  rendijas(l, fuerza());
}
/** La luz de por debajo de la puerta en el piso: una lengua baja y tramada que se alarga con la fuerza del golpe (no un disco). */
function charco(l: Lienzo, f: number): void {
  if (f <= 0.3) return;
  const ox = camX(l), oy = camY(l), largo = 10 + 30 * f, luz = l.luz;
  for (let y = 0; y < 7; y++) for (let x = -largo; x < P.w + 4; x++) {
    const sx = P.x + Math.round(x) - ox, sy = P.y + P.h + y - oy, d = Math.max(y / 7, x < 0 ? -x / largo : 0);
    if (sx < 0 || sx >= ANCHO || sy >= ALTO || BAYER[(sy & 3) * 4 + (sx & 3)] < d * 16) continue;
    const i = sy * ANCHO + sx, q = d < 0.4 ? 3 : 2;
    if (luz[i] < q) luz[i] = q;
  }
}
const X = idx('x'), J = idx('j'), A = idx('a');
/** Cortina de polvo de nieve que el golpe suelta del dintel: 28 copos a lo ancho de la puerta que caen ~60 px acelerando. */
function cortina(l: Lienzo, edad: number): void {
  const s = 31 + n * 7;
  for (let i = 0; i < 28; i++) {
    const e = (edad - azar(s, i) * 140) / 1000;
    if (e < 0 || e > 0.72) continue;
    const x = P.x - 4 + azar(s + 1, i) * (P.w + 8) + (azar(s + 2, i) - 0.5) * 10 * e, y = P.y - 4 + 18 * e + 100 * e * e;
    pm(l, x, y, e < 0.3 ? X : e < 0.55 ? J : A, e < 0.4 ? 4 : 3);
    if (e < 0.45 && i % 2 === 0) pm(l, x + 1, y, J, 3);                           // los grandes, de 2 × 1
  }
}
/** Tras las luces: lo que la luz fría alumbra del piso y de la puerta, la cortina de polvo y la cara de la niña. */
function fuera(l: Lienzo, t: number): void {
  const f = fuerza();
  charco(l, f);
  if (edad >= 0) cortina(l, edad);
  if (t >= G27.nina[0] && t < G27.nina[1]) luzRedonda(l, NINA_27.x - 2, NINA_27.y, 13, 3);   // su cara, a luz 3 (B1)
}

export function dibujarP27(l: Lienzo, t: number): void {
  ultimo(t);
  const k = pasoEn(PASOS_27, t), [, pose, cuadro] = PASOS_27[k], general = t < G27.cerca, nina = t >= G27.nina[0] && t < G27.nina[1];
  l.cam.x = general && n >= 0 ? golpe(t, G27.toques[n], 180, 1, 2 + n) : 0;
  EL_6.pose = pose; EL_6.cuadro = cuadro; EL_6.espejo = false;
  EL_6.mira = t < G27.toques[0] + 80 ? undefined : 'tres';
  EL_6.ojos = t < G27.toques[0] + 80 ? 'neutro' : 'angustia';
  ESC.radio = LUMBRE_2['P2.7'].radio; ESC.inclina = edad >= 0 && edad < 320 ? 3 : edad >= 0 && edad < 480 ? 1 : 0;
  ESC.banquito = false; ESC.hacha = false; ESC.piel = true;
  ESC.palida = !nina; ESC.ojo = t >= G27.abre; ESC.decorado = puerta; ESC.luz = fuera;
  escena(l, t, FIGURAS[k]);
  if (general) return;
  if (nina) acercar(l, NINA_27.x, NINA_27.y);
  else acercar(l, EL_27.x, EL_27.y);
}
