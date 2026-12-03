// Qué ataque usa un oso (osos-v3 §5.4 regla 2, y el salto de R8e): el que planea al empezar el acecho y el que lanza al
// terminarlo según la distancia. Con `peso_salto` 0 el salto no existe y todo queda como antes. El azar sale de `rand(state)`.
import { rand } from '../rules';
import { empezarAviso } from './ataques_oso';
import { cambiar, indDe, type Ctx } from './ctx';
import { puedeSaltar } from './salto_oso';
import type { AtaqueOso, Oso } from './tipos';

export function repetido(o: Oso, a: AtaqueOso, n: number): boolean {
  return o.hist.length >= n && o.hist.slice(-n).every(x => x === a);
}

/** Elige el ataque que piensa usar: pesos del carácter y el mismo no sale tres veces seguidas (ni el salto en enfriamiento). */
export function elegirProximo(c: Ctx, o: Oso): AtaqueOso {
  const ind = indDe(c, o);
  const n = c.data.osos.ataques.max_repeticiones;
  let pe = repetido(o, 'embestida', n) ? 0 : ind.peso_embestida;
  let pz = repetido(o, 'zarpazo', n) ? 0 : ind.peso_zarpazo;
  const ps = repetido(o, 'salto', n) || o.saltoEnfMs > 0 ? 0 : ind.peso_salto;
  if (pe + pz + ps <= 0) { pe = ind.peso_embestida; pz = ind.peso_zarpazo; }
  const r = rand(c.state) * (pe + pz + ps);
  return r < pe ? 'embestida' : r < pe + pz ? 'zarpazo' : 'salto';
}

/** Distancia a la que se coloca para el ataque que piensa usar. */
export function distanciaObjetivo(c: Ctx, o: Oso, prox: AtaqueOso): number {
  const A = c.data.osos.ataques;
  const K = c.data.osos.acecho;
  const pref = indDe(c, o).distancia_preferida_px;
  if (prox === 'zarpazo') return Math.min(pref, A.zarpazo.usar_hasta_px - K.margen_zarpazo_px);
  if (prox === 'salto') return (A.salto.usar_desde_px + A.salto.usar_hasta_px) / 2;
  return Math.max(Math.min(pref, A.embestida.usar_hasta_px - K.margen_embestida_px), A.embestida.usar_desde_px + K.margen_embestida_px);
}

/**
 * Al terminar el acecho con la ficha libre: el ataque planeado si alcanza; si no, el salto si el jugador quedó justo fuera
 * del zarpazo (cierra la zona muerta entre zarpazo y embestida); pasado `reintento_ms`, cualquier otro que alcance.
 */
export function lanzarAtaque(c: Ctx, o: Oso, d: number, prox: AtaqueOso): void {
  const A = c.data.osos.ataques;
  const n = A.max_repeticiones;
  const puede = (a: AtaqueOso): boolean => !repetido(o, a, n) && (a === 'zarpazo' ? d <= A.zarpazo.usar_hasta_px
    : a === 'salto' ? puedeSaltar(c, o, d) : d >= A.embestida.usar_desde_px && d <= A.embestida.usar_hasta_px);
  if (puede(prox)) { empezarAviso(c, o, prox, 0); return; }
  if (puede('salto')) { empezarAviso(c, o, 'salto', 0); return; }
  if (o.tEstado < o.acechoMs + c.data.osos.acecho.reintento_ms) return;
  for (const a of ['zarpazo', 'embestida'] as const) if (a !== prox && puede(a)) { empezarAviso(c, o, a, 0); return; }
}

/**
 * Tras el derrape de una embestida doble: la segunda carrera solo si el jugador sigue al alcance de la embestida (J3: todo
 * aviso nace a 140 px o menos). Si no, queda como una embestida sencilla: el resto de su recuperación y sin segundo golpe.
 */
export function segundaCarrera(c: Ctx, o: Oso, d: number): void {
  const E = c.data.osos.ataques.embestida;
  if (d <= E.usar_hasta_px) { empezarAviso(c, o, 'embestida', 1); return; }
  o.dobleEnCurso = false;
  c.m.ficha = null;
  cambiar(o, 'RECUPERACION', Math.max(0, E.recuperacion_ms - E.doble.derrape_ms));
}
