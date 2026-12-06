// Acto VI · El hambre (encargo V12f), primera parte: P6.1 (vuelta al claro) y P6.2 (dos moribundos).
import type { Lienzo } from '../nucleo/tipos';
import { rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda, vineta } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, paso, suave } from '../nucleo/ruido';
import { pm } from '../efectos/base';
import { copos, type OpcionesCopos } from '../efectos/nieve';
import { ultimoAliento, vahoUno } from '../efectos/vaho_humo';
import { exterior, VENTANA_EXT, type EstadoExterior } from '../escenarios/cabana';
import { claroL, claroM, MANCHA, SUR_CLARO } from '../escenarios/claro';
import { lejos, type OpcionesLejos } from '../personajes/lejos';
import { lenador, type OpcionesLenador } from '../personajes/lenador';
import { ancla, hambriento, type OpcionesNegro } from '../personajes/negro';
import { acercar } from '../nucleo/zoom';
import { velo } from '../tiempo/transiciones';
import { ENCUADRE_CLARO as E } from './acto0';
import { arde, subir, vinetaAbre } from './acto6_a_comun';

// ── P6.1 · 4 s · L cenital → M lateral ─────────────────────────────────────────────────────────────
// Se ve: el claro de nieve, la figura negra de rodillas, el hombre de barba gris de pie con la escopeta baja;
//   los copos siguen quietos en el aire. En el hueco del pecho de la figura, la brasa parpadea. La imagen se
//   cierra en círculo sobre ese hueco.
// Se entiende: volvimos al presente; ahora vamos a ver lo que guarda la figura.
/** Golpes (ms): abre desde blanco · el claro de lejos, quieto · corte al encuadre de P0.2 · la penumbra se cierra hacia el pecho (y el iris). */
export const G61 = { velo: 400, corte: 2000, cierra: [2500, 3400] };
const QUIETOS = 1000;                                  // el tiempo de la nieve donde P0.1 la dejó: `frenar(t ≥ 2000)`
const COPOS_L: OpcionesCopos = { cantidad: 60, sombra: true }, COPOS_M: OpcionesCopos = { cantidad: 34, capas: 2, semilla: 5 };
const NEGRO_L: OpcionesLejos = {}, HOMBRE_L: OpcionesLejos = { cuadro: 1 };
const EL: OpcionesLenador = { edad: 'viejo', espejo: true, pose: 'escopeta_baja', cuadro: 0 };
const NEGRO: OpcionesNegro = { traje: 2, brasa: 1, periodo: 700 };
const O = emi('o'), T = emi('t');

export function dibujarP61(l: Lienzo, t: number): void {
  if (t < G61.corte) {                                 // el encuadre de P0.1, tal como quedó: todo detenido
    claroL(l, 'mancha');
    lejos(l, 'negro_f3_rendido', MANCHA.x, MANCHA.y + 4, NEGRO_L);
    if (t % 700 < 250) { pm(l, MANCHA.x, MANCHA.y - 5, T); pm(l, MANCHA.x + 1, MANCHA.y - 5, O); } else pm(l, MANCHA.x, MANCHA.y - 5, O);
    lejos(l, 'escopeta', SUR_CLARO.x + 6, SUR_CLARO.y - 6);
    lejos(l, 'lenador_vistas', SUR_CLARO.x, SUR_CLARO.y, HOMBRE_L);
    copos(l, QUIETOS, COPOS_L);
    velo(l, 'j', 1 - entre(t, 0, G61.velo));           // volvemos del disparo: un parpadeo blanco
    return;
  }
  claroM(l, 'mancha');                                 // el encuadre de P0.2
  NEGRO.t = t;
  hambriento(l, Math.floor(t / 900) & 1 ? 'rodillas_b' : 'rodillas_a', E.NEGRO_X, E.PISO, NEGRO);
  lenador(l, E.LENADOR_X, E.PISO, EL);
  copos(l, QUIETOS, COPOS_M);
  luzRedonda(l, E.cx, E.cy, 12);
  // "avance hacia el pecho" sin zoom: la penumbra se cierra sobre el hueco; el iris de salida termina el gesto
  const c = suave(entre(t, G61.cierra[0], G61.cierra[1]));
  if (c > 0) vineta(l, E.cx, E.cy, Math.round(260 - 215 * c), 40);
}

// ── P6.2 · 6 s · L lateral, exterior (viñeta) ──────────────────────────────────────────────────────
// Se ve: la misma cabaña en la misma ventisca, de noche. Por la nieve se arrastra una figura negra chica y
//   raída, sin traje, con una brasa casi apagada en el pecho. En la ventana encendida se ve el vaho de la niña:
//   el vaho de la niña y la brasa de la figura se van apagando a la vez, cada uno a su propio compás, los dos
//   cada vez más lentos. La figura cae de bruces. Levanta la cabeza hacia la ventana dorada.
// Se entiende: aquella misma noche, afuera, el visitante también se estaba muriendo.
// V15 (A9, B13): general hasta 1,4 s (la cabaña, la figura que entra a gatas) y corte a cerrado (×2) sobre la ventana y la
//   figura. Gatea con `gatear` (cabeza, brazos y rodillas: una persona); la brasa late en su ancla `pecho` también tendida,
//   naranja sobre el cuerpo; el vaho de la niña es nube (≥ 2 px) contra la mitad de arriba del vidrio, que es el cuarto a
//   oscuras. La ventisca va en copos-raya (140), sin las cortinas tramadas de bordes rectos.
/** Golpes (ms): la viñeta abre · corte a cerrado · gatea (6 cuadros, con huella) · se le doblan los brazos y cae (3) · tendido, quieto · alza la cabeza a la ventana. */
export const G62 = { abre: 500, cerrado: 1400, gatea: [0, 3100], cae: [3100, 3550], mira: 4500 };
/** Dos pulsos que se apagan en PARALELO, cada uno a su compás y desfasados: la brasa (700 → 1 500 ms) y el vaho (900 → 1 600). */
export const PULSO_62 = { brasa: [700, 1500], vaho: [900, 1600], desfase: 180, dura: 5200 };
/** Encuadre cerrado: la ventana arriba a la izquierda, la figura abajo; acaba tendida mirando a la ventana. */
export const CERRADO_62 = { x: 112, y: 304 };
const NOCHE: EstadoExterior = { tiempo: 'noche', t: 0 };
const RAIDO: OpcionesNegro = { traje: 2, brasa: 1, espejo: true, filo: 1, filoClave: 'F' };
const RACHA: OpcionesCopos = { cantidad: 140, viento: -140, rayas: true, capas: 3 };
const X0 = 186, X1 = 128, PISO_62 = 339;
/** Donde respira la niña, tras el vidrio: la boca, abajo a la izquierda; el vaho sube por la mitad de arriba, oscura. */
const BOCA_62 = { x: 87, y: 283 };

export function dibujarP62(l: Lienzo, t: number): void {
  NOCHE.t = t;
  exterior(l, NOCHE);
  rect(l, 85, 275, 13, 6, 'k'); rect(l, 91, 275, 1, 6, 'c');                    // el cuarto, a oscuras sobre la lumbre
  // la huella: un surco desde el borde hasta donde va el cuerpo
  const va = entre(t, G62.gatea[0], G62.gatea[1]), x = Math.round(X0 + (X1 - X0) * va);
  tramado(l, x + 8, PISO_62 - 4, 207 - x, 4, '.', 'b', 11); rect(l, x + 8, PISO_62 - 5, 207 - x, 1, 'q');
  // la figura: gatea hacia la casa, cae de bruces, alza la cabeza
  const k = Math.floor(entre(t, G62.cae[0], G62.cae[1]) * 3);
  const pose = t < G62.cae[0] ? `gatear_${1 + paso(t, 160, 6)}` : k < 3 ? `cae_${k + 1}` : t < G62.mira ? 'cae_3' : 'cae_mira';
  // su brasa: late cada vez más despacio (su propio compás)
  const b0 = ultimoAliento(t, PULSO_62.brasa[0], PULSO_62.brasa[1], PULSO_62.dura);
  const cada = PULSO_62.brasa[0] + (PULSO_62.brasa[1] - PULSO_62.brasa[0]) * Math.min(1, b0 / PULSO_62.dura);
  RAIDO.t = t - b0; RAIDO.periodo = cada;
  const q = hambriento(l, pose, x, PISO_62, RAIDO);
  luzBase(l, 2);
  luzRedonda(l, VENTANA_EXT.x, VENTANA_EXT.y + 6, 46, 3);              // la ventana: la única luz cálida
  if (q.anclas.pecho && (t - b0) / cada < 0.35) { const c = ancla(q, 'pecho', x, PISO_62, true); arde(l, c[0], c[1], 4, t); }
  copos(l, t, RACHA);
  // el vaho de la niña, tras el vidrio: el otro pulso, con su compás y desfasado; cada vez más chico
  const tv = t - PULSO_62.desfase;
  if (tv >= 0) {
    const v0 = ultimoAliento(tv, PULSO_62.vaho[0], PULSO_62.vaho[1], PULSO_62.dura);
    vahoUno(l, BOCA_62.x, BOCA_62.y, tv - v0, 2.4 - 1.2 * Math.min(1, v0 / PULSO_62.dura), 1);   // de mayor a menor
  }
  if (t >= G62.cerrado) acercar(l, CERRADO_62.x, CERRADO_62.y); else subir(l);
  vinetaAbre(l, t, E.cx, E.cy, G62.abre);
}
