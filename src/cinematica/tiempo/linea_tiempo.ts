// Línea de tiempo: toda la película como función del tiempo. `cuadro(t, lienzo)` dibuja el plano que toca
// y, en sus últimos ms, su transición de salida con el primer cuadro del plano siguiente.
// Puro y determinista: mismo t (y mismas opciones) → mismo búfer, byte a byte. Sin reloj y sin DOM.
import { crearLienzo, limpiar } from '../nucleo/bufer';
import { aRGBA, PUROS, TABLAS } from '../nucleo/paleta_cine';
import type { AmbienteId, Fichas, Lienzo, Plano } from '../nucleo/tipos';
import { PLANOS } from '../planos/indice';
import { TIEMPOS, type SalidaCine } from '../planos/tiempos';
import { aplicarSalida, MARCA, usaSiguiente } from './transiciones';

export interface OpcionesTiempo {
  /** Quita los planos recortables (solo P3.2 desde V15): 276 000 ms en vez de 280 000. */
  sinRecortables?: boolean;
}

/** Dónde cae un instante. `cuadro` devuelve siempre el MISMO objeto (no lo guardes: cópialo). */
export interface Estado {
  /** Posición del plano en la lista. */
  indice: number;
  plano: Plano;
  /** ms de la película en que empieza el plano. */
  inicio: number;
  /** ms dentro del plano, y su fracción 0..1. */
  t: number;
  p: number;
  ambiente: AmbienteId;
  /** Ambiente del plano siguiente si este cuadro mezcla píxeles suyos (fundido, iris que abre); si no, null. */
  otro: AmbienteId | null;
}

interface Tabla { inicio: number[]; ms: number[]; total: number }

export interface LineaTiempo {
  planos: Plano[];
  duracionTotal(o?: OpcionesTiempo): number;
  planoEn(tMs: number, o?: OpcionesTiempo): Estado;
  inicioDe(id: string, o?: OpcionesTiempo): number;
  cuadro(tMs: number, l: Lienzo, o?: OpcionesTiempo): Estado;
  sonidosEntre(desde: number, hasta: number, fn: (id: string, ms: number) => void, o?: OpcionesTiempo): void;
}

const RECORTABLES = new Set(TIEMPOS.filter(t => t.recortable).map(t => t.id));

function dibujarPlano(l: Lienzo, pl: Plano, t: number, ms: number): void {
  l.cam.x = 0; l.cam.y = 0;
  limpiar(l, 0, 4);
  pl.dibujar(l, t, ms > 0 ? t / ms : 0);
  l.cam.x = 0; l.cam.y = 0; l.par = 1;
}

/** Una línea de tiempo sobre cualquier lista de planos (la película usa la de `planos/indice.ts`). */
export function crearLinea(planos: Plano[]): LineaTiempo {
  const tabla = (sinR: boolean): Tabla => {
    const ms = planos.map(p => (sinR && RECORTABLES.has(p.id) ? 0 : p.ms)), inicio: number[] = [];
    let total = 0;
    for (const d of ms) { inicio.push(total); total += d; }
    return { inicio, ms, total };
  };
  const larga = tabla(false), corta = tabla(true);
  const de = (o?: OpcionesTiempo): Tabla => (o?.sinRecortables ? corta : larga);
  const recorta = (tb: Tabla, t: number): number => (t > 0 ? (t < tb.total ? t : tb.total) : 0);
  /** El último plano con duración que ya empezó en t. En un borde exacto gana el plano que empieza. */
  const indiceEn = (tb: Tabla, t: number): number => {
    let i = 0;
    for (let k = 0; k < planos.length; k++) if (tb.ms[k] > 0 && tb.inicio[k] <= t && (t < tb.total || tb.inicio[k] < t)) i = k;
    return i;
  };
  const siguiente = (tb: Tabla, i: number): number => {
    for (let k = i + 1; k < planos.length; k++) if (tb.ms[k] > 0) return k;
    return -1;
  };
  let aux: Lienzo | null = null; // el primer cuadro del plano siguiente; se crea la primera vez que hace falta
  const fijo: Estado = { indice: 0, plano: planos[0], inicio: 0, t: 0, p: 0, ambiente: planos[0].ambiente, otro: null };

  function situar(e: Estado, tb: Tabla, tMs: number): Estado {
    const t = recorta(tb, tMs), i = indiceEn(tb, t);
    e.indice = i; e.plano = planos[i]; e.inicio = tb.inicio[i];
    e.t = t - tb.inicio[i]; e.p = tb.ms[i] > 0 ? e.t / tb.ms[i] : 0;
    e.ambiente = planos[i].ambiente; e.otro = null;
    return e;
  }

  return {
    planos,
    duracionTotal: o => de(o).total,
    planoEn: (tMs, o) => situar({ ...fijo }, de(o), tMs),
    inicioDe(id, o) {
      const i = planos.findIndex(p => p.id === id);
      if (i < 0) throw new Error(`linea_tiempo: no existe el plano "${id}"`);
      return de(o).inicio[i];
    },
    cuadro(tMs, l, o) {
      const tb = de(o), e = situar(fijo, tb, tMs), pl = e.plano, ms = tb.ms[e.indice];
      dibujarPlano(l, pl, e.t, ms);
      const s = pl.salida as SalidaCine | undefined;
      if (!s || s.tipo === 'corte') return e;
      const dura = Math.min(s.ms, ms), falta = ms - e.t;
      if (dura <= 0 || falta >= dura) return e;
      const j = siguiente(tb, e.indice);
      let b: Lienzo | null = null;
      if (j >= 0 && usaSiguiente(s)) {
        b = aux ??= crearLienzo();
        dibujarPlano(b, planos[j], 0, tb.ms[j]);
      }
      if (aplicarSalida(l, b, s, 1 - falta / dura)) e.otro = planos[j].ambiente;
      return e;
    },
    sonidosEntre(desde, hasta, fn, o) {
      const tb = de(o);
      for (let k = 0; k < planos.length; k++) {
        const marcas = planos[k].sonidos;
        if (!marcas || tb.ms[k] <= 0) continue;
        for (const m of marcas) {
          const en = tb.inicio[k] + m.en;
          if (en >= desde && en < hasta) fn(m.id, en);
        }
      }
    },
  };
}

/** La película. */
export const LINEA = crearLinea(PLANOS);
export const duracionTotal = LINEA.duracionTotal;
export const planoEn = LINEA.planoEn;
export const inicioDe = LINEA.inicioDe;
export const cuadro = LINEA.cuadro;
export const sonidosEntre = LINEA.sonidosEntre;

let ultima: Uint8ClampedArray | null = null;
let vista: Uint32Array = new Uint32Array(0);

/**
 * Lienzo → RGBA con el ambiente del cuadro. Si el cuadro mezcla dos planos (`e.otro`), cada píxel usa la
 * tabla del plano del que viene: no se promedian tablas (tecnica-cinematica.md §4).
 */
export function pintar(l: Lienzo, e: Estado, salida: Uint8ClampedArray): void {
  if (e.otro === null || e.otro === e.ambiente) { aRGBA(l, e.ambiente, salida); return; }
  if (salida !== ultima) {
    ultima = salida;
    vista = new Uint32Array(salida.buffer, salida.byteOffset, salida.byteLength >> 2);
  }
  const ta = TABLAS[e.ambiente], tb = TABLAS[e.otro], pix = l.pix, luz = l.luz, marca = MARCA, puros = PUROS, d = vista;
  for (let i = 0, n = pix.length; i < n; i++) {
    const p = pix[i];
    d[i] = p & 128 ? puros[p & 63] : (marca[i] ? tb : ta)[luz[i] * 64 + (p & 63)];
  }
}

/** Para `scripts/cine-lamina.mjs --ficha pelicula --t <ms>`: un cuadro cualquiera de la película. */
export const FICHAS: Fichas = {
  pelicula: (l, t) => { cuadro(t, l); },
  sin_recortables: (l, t) => { cuadro(t, l, { sinRecortables: true }); },
};
