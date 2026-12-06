// Acto II (encargo V12b; V15 lote 07, A4), segunda parte: la cama. P2.2 (la madre enferma) y P2.3 (la madre muere).
// P2.2 sitúa en general 1,2 s y corta al cerrado ×2 sobre la cama; P2.3 llega por fundido sobre el mismo cerrado.
import type { Lienzo, Sprite } from '../nucleo/tipos';
import { remapa } from '../nucleo/paleta_cine';
import { entre } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { vaho, vahoUno, type OpcionesVaho } from '../efectos/vaho_humo';
import { CAMA, interior, primerTermino, type EstadoInterior } from '../escenarios/cabana';
import { PUNTAS } from '../personajes/bufanda';
import { chal, esposa, luciaNina, pintaCuadro, POSES_ESPOSA, POSES_NINA, type OpcionesEsposa, type OpcionesNina } from '../personajes/familia';
import { fn, OJOS_NINA } from '../personajes/lucia_nina';
import { anclasLenador, lenador, type OpcionesLenador } from '../personajes/lenador';
import { LUMBRE_2, lumbreFria, luzOvalo, luzVentana, sombraEstirada } from './acto2_luz';

/** La madre, acostada con la cabeza en la almohada (a la derecha) y la mano hacia la niña; la niña, junto a la cama; el padre, a la cabecera, ante la puerta. */
export const MADRE = { x: 152, y: CAMA.y }, NINA = { x: MADRE.x - 47, y: 334 }, PADRE = { x: 172, y: 340 };
/** De dónde sale el vaho de la madre y de la niña (el de él sale de su boca, según la pose: `anclasLenador`). */
export const BOCAS = { madre: { x: MADRE.x - 9, y: MADRE.y - 13 }, nina: { x: NINA.x + 8, y: NINA.y - 28 } };
/** El cerrado ×2 de los dos planos: la cama entera, la niña a los pies y él a la cabecera; caras y manos entre y 190 y 250. */
export const CAMA_CERCA = { x: 130, y: 300 };
/** Las caras de la madre y de la niña (centro): luz 3 aunque la lumbre esté lejos (B1). La de él va con sus ojos. */
const CARAS = { madre: [MADRE.x - 7, MADRE.y - 12], nina: [NINA.x + 4, NINA.y - 33] } as const;

// ── P2.2 · 5 s · M lateral, interior ───────────────────────────────────────────────────────────────
// Se ve: la lumbre es pequeña. La mujer está en la cama del fondo y tose. El hombre le pone encima otra manta.
//   La niña, con su bufanda, le sostiene la mano. Se ve el vaho de los tres.
// Se entiende: la madre enfermó de frío.
/**
 * Golpes (ms): general · corte al cerrado · tose (dos sacudidas cada vez) · tose otra vez · él se quita su manta (4 cuadros)
 * y se la tiende encima: la colcha roja de ella queda tapada por la manta de él (la misma `D` que llevaba al hombro) · quietos.
 */
export const G22 = { cerca: 1200, tos: [1500, 2150], manta: [2600, 2850, 3100, 3350, 3650], puesta: 3650 };
/** Dentro de cada tos (ms desde su inicio): sacudida, respiro, sacudida; luego el vaho que suelta. */
const TOS = [0, 220, 330, 520];
const CASA: EstadoInterior = { t: 0, afuera: 'ventisca', mesa: 'no', mantas: 1, lena: 2, escarcha: 0.25, primerTermino: false };
/** Antes de la manta de él, la madre está bajo la colcha roja de la cama (su manta `D` es la de él: V15 lote 05). */
const COLCHA = remapa({ D: 'd' });
const ELLA: OpcionesEsposa = { pose: 'toser', espejo: true }, HIJA: OpcionesNina = { pose: 'sostener_mano', cuadro: 0 };
const EL: OpcionesLenador = { pose: 'manta', cuadro: 0, espejo: true };
const V_MADRE: OpcionesVaho = { intervalo: 1500, fuerza: 2, dir: -1, desfase: 250 };
const V_NINA: OpcionesVaho = { intervalo: 1300, fuerza: 2, desfase: 700 }, V_PADRE: OpcionesVaho = { intervalo: 1900, fuerza: 3, dir: -1, desfase: 100 };

/** ms desde que empezó la tos en curso (o −1). */
function tosEn(t: number): number {
  for (let i = 0; i < G22.tos.length; i++) if (t >= G22.tos[i] && t < G22.tos[i] + 900) return t - G22.tos[i];
  return -1;
}
/**
 * Las caras a luz 3 (B1), con la caída tramada: tras la sombra y la lumbre, para que el ojo `k` se lea. Con `aliento`, el
 * vaho de él (en P2.3 no: saldría junto a la cara de ella, y lo único que se mira ahí es que ya no sale nada).
 */
function caras(l: Lienzo, t: number, nina: number, aliento: boolean): void {
  const o = anclasLenador(PADRE.x, PADRE.y, EL);
  luzOvalo(l, CARAS.madre[0], CARAS.madre[1], 7, 6, 3);
  luzOvalo(l, CARAS.nina[0] + nina, CARAS.nina[1], 7, 6, 3);
  luzOvalo(l, o.ojosX + 1, o.ojosY + 2, 7, 7, 3);
  if (aliento) vaho(l, o.ojosX - 4, o.ojosY + 6, t, V_PADRE);
}

export function dibujarP22(l: Lienzo, t: number): void {
  const e = tosEn(t), sacude = e >= TOS[0] && e < TOS[1] || e >= TOS[2] && e < TOS[3];
  let k = 0;
  while (k < 5 && t >= G22.manta[k]) k++;
  CASA.t = t;
  interior(l, CASA);
  ELLA.pose = 'toser'; ELLA.cuadro = sacude ? 1 : 0; ELLA.remapa = t < G22.puesta ? COLCHA : undefined;
  esposa(l, MADRE.x, MADRE.y, ELLA);
  EL.pose = 'manta'; EL.cuadro = k; EL.ojos = 'angustia';
  lenador(l, PADRE.x, PADRE.y, EL);
  HIJA.pose = 'sostener_mano'; HIJA.cuadro = 0;
  luciaNina(l, NINA.x, NINA.y, HIJA);
  primerTermino(l);
  lumbreFria(l, t, LUMBRE_2['P2.2'].radio, LUMBRE_2['P2.2'].tamano, 2);
  luzVentana(l);
  caras(l, t, 0, true);
  if (e >= TOS[0]) vahoUno(l, BOCAS.madre.x, BOCAS.madre.y - 2, e < TOS[2] ? e : e - TOS[2], 3, -1);   // cada sacudida, su nube
  else vaho(l, BOCAS.madre.x, BOCAS.madre.y, t, V_MADRE);
  vaho(l, BOCAS.nina.x, BOCAS.nina.y, t, V_NINA);
  if (t >= G22.cerca) acercar(l, CAMA_CERCA.x, CAMA_CERCA.y);
}

// ── P2.3 · 4 s · M lateral, cerrado ────────────────────────────────────────────────────────────────
// Se ve: la mano de la mujer se suelta de la mano de la niña y cuelga quieta. El chal verde resbala al piso.
//   Ya no sale vaho de la cama. El hombre agacha la cabeza; la niña no suelta la mano. La lumbre baja otro poco.
// Se entiende: la madre murió.
/** Golpes (ms): un último vaho, chico · la mano se suelta (3 cuadros) y cuelga; la niña la sigue · el chal resbala (5) · él agacha la cabeza · ella la suya, sin soltar. */
export const G23 = { ultimo: 150, suelta: [1000, 1160], chal: 1200, chalCada: 140, padre: [2500, 2700], nina: 3100 };
const CASA_3: EstadoInterior = { t: 0, afuera: 'ventisca', mesa: 'no', mantas: 1, lena: 2, escarcha: 0.35, primerTermino: false };
/**
 * El bulto de la cama (la mujer acostada, sin el brazo) que la lumbre proyecta en la pared: el perfil de cada columna,
 * suavizado de 9 en 9, para que la sombra crezca como una loma limpia (cabeza y cuerpo) y no como un serrucho.
 */
const BULTO: Sprite = (() => {
  const m = POSES_ESPOSA.toser[0].m, H = 20, W = m[0].length, alto: number[] = [], pix = new Uint8Array(W * H);
  for (let x = 0; x < W; x++) { let y = 0; while (y < H && m[y][x] === '.') y++; alto.push(H - y); }
  for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let d = -4; d <= 4; d++) if (x + d >= 0 && x + d < W) { s += alto[x + d]; n++; }
    for (let y = H - Math.round(s / n); y < H; y++) pix[y * W + x] = 1;
  }
  return { w: W, h: H, pix };
})();
/**
 * La niña que no suelta (pedido a lote 05: que sean cuadros de `sostener_mano`): sus manos bajan con la de su madre —
 * se inclina y da medio paso (`dx`) hasta tenerla colgando entre las suyas — y al final agacha la cabeza sin soltarla.
 */
const AGARRA = [
  { dx: 0, c: POSES_NINA.sostener_mano[0] },
  { dx: 3, c: fn({ punta: PUNTAS[0], inc: 1, c: [4, 3, 9, 5], l: [4, 3, 9, 6] }) },
  { dx: 5, c: fn({ punta: PUNTAS[0], inc: 2, c: [4, 4, 8, 7], l: [4, 4, 8, 8] }) },
  { dx: 5, c: fn({ punta: PUNTAS[0], inc: 2, c: [4, 4, 8, 7], l: [4, 4, 8, 8], cab: [1, 2] }) },
];

export function dibujarP23(l: Lienzo, t: number): void {
  const p = entre(t, 0, 4000), mano = t < G23.suelta[0] ? 0 : t < G23.suelta[1] ? 1 : 2;
  CASA_3.t = t;
  interior(l, CASA_3);
  ELLA.pose = 'brazo_cae'; ELLA.cuadro = mano; ELLA.remapa = undefined;
  esposa(l, MADRE.x, MADRE.y, ELLA);
  if (t >= G23.chal) chal(l, MADRE.x - 22, 331, 'cae', Math.min(4, Math.floor((t - G23.chal) / G23.chalCada)), ELLA);
  EL.pose = 'inclinarse'; EL.cuadro = t < G23.padre[0] ? 0 : t < G23.padre[1] ? 1 : 2; EL.ojos = t < G23.padre[0] ? 'angustia' : 'cerrados';
  lenador(l, PADRE.x, PADRE.y, EL);
  const a = AGARRA[mano < 2 ? mano : t < G23.nina ? 2 : 3];
  HIJA.pose = 'sostener_mano'; HIJA.cuadro = 0;
  pintaCuadro(l, a.c, OJOS_NINA, NINA.x + a.dx, NINA.y, HIJA);
  primerTermino(l);
  lumbreFria(l, t, Math.round(LUMBRE_2['P2.3'].radio - 8 * p), LUMBRE_2['P2.3'].tamano, 2);
  luzVentana(l);
  sombraEstirada(l, BULTO, MADRE.x - 52, MADRE.y - 13, 0.9, 0.5 + 1.7 * p, 2, true, MADRE.y - 13);   // la sombra de la cama se alarga en la pared
  caras(l, t, a.dx, false);
  if (t < G23.ultimo + 900) vahoUno(l, BOCAS.madre.x, BOCAS.madre.y, t - G23.ultimo, 1, -1);
  vaho(l, BOCAS.nina.x + a.dx, BOCAS.nina.y, t, V_NINA);
  acercar(l, CAMA_CERCA.x, CAMA_CERCA.y);
}
