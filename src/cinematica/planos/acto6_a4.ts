// Acto VI · El hambre (encargo V12f; V15 lote 10, R16): P6.6, se come los recuerdos. Carga el punto (b) de la prueba a
// ciegas: las luces que el hombre perdía eran sus recuerdos, llegaban por el hilo y la figura se alimentaba de ellos.
// Desde V15 abre con lo que contaba P6.5 (el hilo entra en el hueco del pecho y aviva la brasa) y va en cerrado (×2).
import type { Lienzo } from '../nucleo/tipos';
import { pegar } from '../nucleo/bufer';
import { pm } from '../efectos/base';
import { luzBase } from '../nucleo/luz';
import { emi } from '../nucleo/paleta_cine';
import { entre, mezcla, suave } from '../nucleo/ruido';
import { acercar } from '../nucleo/zoom';
import { enCurva, hilo, luzDorada, PT } from '../efectos/dorado';
import { estampa } from '../efectos/estampa';
import { velo } from '../tiempo/transiciones';
import { claroM, MANCHA_M, PISO_CLARO } from '../escenarios/claro';
import { ancla, hambriento, type OpcionesNegro, type Traje } from '../personajes/negro';
import { fuenteEstampa, RECORTE_ESTAMPA, type Recuerdo } from './acto1';
import { arde, vineta6 } from './acto6_a_comun';

// ── P6.6 · 7 s · M lateral cerrado (viñeta) ────────────────────────────────────────────────────────
// Se ve: la figura negra, sentada en la nieve con un plato claro y redondo en las rodillas. Un hilo dorado llega
//   desde la derecha y le entra en el hueco del pecho, donde hay una brasa casi apagada. Por el hilo viene corriendo
//   una luz dorada; dentro, la escena de las manos que entregan el conejo de madera. La luz cae en el plato; la figura
//   se la lleva a la boca y se la come; la brasa arde de golpe, naranja, y el traje queda impecable. Salto: una luz
//   más chica, con la bufanda; la come; el traje está gastado. Salto: apenas una chispa; la figura, en harapos, lame
//   el plato y mira hacia la derecha con miedo.
// Se entiende: las luces que perdía el hombre eran sus recuerdos felices; llegaban por el hilo y la figura se
//   alimentaba de ellos; ya casi no quedan y vuelve a pasar hambre.
/**
 * Tres saltos en el mismo encuadre. De cada uno (ms desde su inicio): el hilo entra (solo el primero) · la luz corre
 * por el hilo (`corre`) y se queda sobre el plato enseñando su estampa (≥ 1 s a radio ≥ 12, que en cerrado son 24 px
 * de pantalla) · baja y ENTRA en el plato, que se llena de oro (`posa`) · desde `come`, `bocados` veces sube el plato a la boca
 * y hunde la cara (2 cuadros por bocado); el oro del plato baja con cada uno y la brasa crece. `antes`/`traje`: el traje antes
 * y después de comer; `brasa`: cómo arde al acabar. V15 ronda 1: los bocados sustituyen a «se la lleva a la boca con la garra».
 */
export interface Salto {
  desde: number; hasta: number; antes: Traje; traje: Traje; brasa: number; cual: Recuerdo | null; radio: number;
  corre: readonly [number, number]; posa: number; come: number; bocados: number;
}
export const SALTOS: Salto[] = [
  { desde: 0, hasta: 3000, antes: 2, traje: 0, brasa: 3, cual: 'conejo', radio: 16, corre: [400, 1100], posa: 1850, come: 1950, bocados: 3 },
  { desde: 3000, hasta: 5250, antes: 2, traje: 1, brasa: 2, cual: 'bufanda', radio: 14, corre: [0, 650], posa: 1400, come: 1450, bocados: 2 },
  { desde: 5250, hasta: 7000, antes: 2, traje: 2, brasa: 1, cual: null, radio: 0, corre: [0, 450], posa: 550, come: 580, bocados: 2 },
];
/** El hilo entra en el pecho (solo en el primer salto): crece desde el borde derecho en estos ms. */
export const HILO_ENTRA = [0, 380] as const;
const ASOMA = 120, BAJA = 250;
/** Un cuadro de bocado (ms): `lame_1` sube el plato a la boca, `lame_2` hunde la cara en él. */
export const BOCADO = 140;
/** Cuándo acaba de comer un salto (ms desde su inicio): tras el último bocado. */
export const acaba = (s: Salto): number => s.come + 2 * s.bocados * BOCADO;
/** Radio de la estampa a los `e` ms de su salto: asoma, se sostiene mientras corre y se achica al bajar al plato. */
export function radioEstampa(s: Salto, e: number): number {
  if (!s.cual || e < s.corre[0] || e >= s.posa) return 0;
  return mezcla(mezcla(4, s.radio, suave(entre(e, s.corre[0], s.corre[0] + ASOMA))), 3, suave(entre(e, s.posa - BAJA, s.posa)));
}
/** Encuadre cerrado: la figura (pie en x 60) a la izquierda de la viñeta y el hilo ocupando la mitad derecha. */
export const CERRADO_66 = { x: 72, y: 331 };
const X = MANCHA_M.x - 6, PISO = PISO_CLARO;
/** Por dónde corre la luz: asoma por el borde (x 132) y frena en x 100, sin tapar a la figura; luego baja al plato. */
const X_ENTRA = 132, X_PARA = 100;
const HILO_66 = [140, 311, 112, 317, 86, 323, 66, 327, 0, 0];             // el último punto: el hueco del pecho
const EL: OpcionesNegro = { traje: 2, brasa: 1, periodo: 700, filo: 1, filoClave: 'F' };
/** El plato: 15 × 7, redondo y visto desde arriba: aro blanco (`x` brillo, `j`), hondo `a`, canto `i`. Va emisivo: el ambiente
 * `ascua` no lo tiñe de azul (era «una barra azulada»). `HONDO`: las filas y columnas del hondo, donde cae el oro. */
const PLATO_66 = ['....xxxxxxx....', '..xjaaaaaaajx..', '.jaaaaaaaaaaaj.', 'jaaaaaaaaaaaaaj', '.jaaaaaaaaaaaj.', '..jjjaaaaajjj..', '....ijjjjjji...'];
const HONDO = [[2, 3, 11], [3, 2, 12], [4, 3, 11]] as const;   // [fila, desde, hasta]
const EMISIVO_PLATO = { emisivo: true };
const O = emi('o'), D = emi('d'), Y = emi('y'), T = emi('t');

/** Deja en `PT` el punto del hilo que está en la abscisa `x` (el hilo baja de derecha a izquierda sin volver atrás). */
function enHilo(x: number): void {
  let a = 0, b = 1;
  for (let i = 0; i < 12; i++) { const u = (a + b) / 2; enCurva(HILO_66, u); if (PT.x > x) a = u; else b = u; }
  enCurva(HILO_66, (a + b) / 2);
}

export function dibujarP66(l: Lienzo, t: number): void {
  const n = t < SALTOS[1].desde ? 0 : t < SALTOS[2].desde ? 1 : 2, s = SALTOS[n], e = t - s.desde;
  claroM(l, 'mancha');
  // la figura: espera con el plato; cuando la luz entra en él, sube el plato a la boca y hunde la cara (`bocados` veces)
  const k = Math.floor((e - s.come) / BOCADO), fin = 2 * s.bocados, comio = e >= acaba(s);
  let pose = 'plato';
  if (k >= 0 && k < fin) pose = k & 1 ? 'lame_2' : 'lame_1';
  else if (k >= fin && !s.cual) pose = 'lame_3';                            // el plato vacío: mira a la derecha con miedo
  const entra = n === 0 ? entre(e, HILO_ENTRA[0], HILO_ENTRA[1]) : 1;
  EL.traje = comio ? s.traje : s.antes; EL.t = t; EL.tiembla = pose === 'lame_3';
  EL.brasa = comio ? s.brasa : entra >= 1 && e < HILO_ENTRA[1] + 160 ? 2 : 1;     // el hilo, al entrar, la aviva un instante
  const q = hambriento(l, pose, X, PISO, EL);
  const pl = ancla(q, 'plato', X, PISO), px = pl[0], py = pl[1], x0 = px - 7, y0 = py - 3;
  pegar(l, PLATO_66, x0, y0, EMISIVO_PLATO);
  // el oro en el plato: entra con la luz y baja un tercio (o la mitad) con cada bocado
  const hechos = k < 0 ? 0 : Math.min(s.bocados, (k + 1) >> 1), queda = s.cual && e >= s.posa ? 1 - hechos / s.bocados : 0;
  if (queda > 0) for (const [fy, a, b] of HONDO) for (let x = a; x <= b; x++) if ((x - a) / (b - a + 1) < queda) pm(l, x0 + x, y0 + fy, (x + fy) % 3 ? T : fy === 3 ? Y : O);
  const pe = ancla(q, 'pecho', X, PISO), bx = pe[0], by = pe[1];
  const c = ancla(q, 'cabeza', X, PISO), cx = c[0], cy = c[1];
  // el hilo: entra por la derecha y acaba en el hueco del pecho; sus destellos corren hacia él
  HILO_66[8] = bx + 2; HILO_66[9] = by - 2;
  hilo(l, HILO_66, entra, t);
  luzBase(l, 2);
  // la luz: corre por el hilo (con su estampa), baja y entra en el plato; se come a bocados; lo último baja al pecho
  if (s.cual) {
    if (e >= s.corre[0] && e < s.posa) {
      const f = entre(e, s.corre[0], s.corre[1]), x = mezcla(X_ENTRA, X_PARA, 1 - (1 - f) * (1 - f));   // llega deprisa y frena
      enHilo(x);
      const b = suave(entre(e, s.posa - BAJA, s.posa));
      estampa(l, Math.round(mezcla(PT.x, px, b)), Math.round(mezcla(PT.y, py, b)), radioEstampa(s, e), fuenteEstampa(s.cual), t, RECORTE_ESTAMPA[s.cual]);
    } else if (e >= s.posa && e < s.come) luzDorada(l, px, py - 1, t, 1);       // ha entrado: el plato brilla
    else if (comio && e < acaba(s) + 240) {                                       // tragada: lo último baja de la boca al pecho
      const b = (e - acaba(s)) / 240, gx = Math.round(mezcla(cx + 2, bx, b)), gy = Math.round(mezcla(cy + 4, by, b));
      pm(l, gx, gy, Y); pm(l, gx + 1, gy, T); pm(l, gx, gy + 1, T); pm(l, gx + 1, gy + 1, O);
    }
  } else if (e < s.posa + 120) {                                                  // apenas una gota: corre, cae al plato y se apaga
    const va = entre(e, s.corre[0], s.corre[1]), x = mezcla(X_ENTRA, X_PARA, va);
    enHilo(x);
    const b = entre(e, s.corre[1], s.posa), gx = Math.round(mezcla(PT.x, px, b)), gy = Math.round(mezcla(PT.y + 1, py - 1, b * b));
    const c2 = e < s.posa ? T : D;
    pm(l, gx, gy, c2); pm(l, gx + 1, gy, c2); if (e < s.posa) { pm(l, gx, gy - 1, Y); pm(l, gx + 1, gy - 1, T); }
  }
  // la brasa arde naranja: crece con cada bocado y se queda encendida hasta el salto (más cuanto mejor comió)
  const r = s.brasa === 3 ? 8 : 6;
  if (s.cual && hechos > 0) arde(l, bx, by, comio ? r : 2 + Math.round(((r - 2) * hechos) / s.bocados), t);
  acercar(l, CERRADO_66.x, CERRADO_66.y);
  if (n > 0 && e < 90) velo(l, 'k', 1 - e / 90);                                // el salto: un parpadeo negro dentro de la viñeta
  vineta6(l);
}
