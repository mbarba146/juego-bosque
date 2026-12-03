// Estructuras que crecen al contratar (B6): qué piezas se ven y en qué nivel está el conjunto. Lógica pura, sin Phaser.
// Todo sale de data/ (balance.json → structures, mundo_layout.json → structures): ni un umbral ni una posición aquí.
import { isBought } from './mejoras';
import type { GameData, PiezaEstructura, Pos, State } from './tipos';

/** Cuántas contrataciones lleva la partida: las mejoras de tipo `employee` ya compradas (sirve igual con un guardado viejo). */
export function contrataciones(state: State, data: GameData): number {
  return data.balance.upgrades.filter(u => u.kind === 'employee' && isBought(state, u.id)).length;
}

/** Nivel del conjunto (0 a niveles.length): cuántos umbrales de `structures.niveles` ya se alcanzaron. */
export function nivelConjunto(state: State, data: GameData): number {
  const n = contrataciones(state, data);
  return data.balance.structures.niveles.filter(u => n >= u).length;
}

/** El mostrador lleva toldo: siempre si `toldo_desde` es null; si no, desde que se compra esa contratación. */
export function toldoVisible(state: State, data: GameData): boolean {
  const d = data.balance.structures.toldo_desde;
  return d === null || isBought(state, d);
}

/** Las piezas visibles (ids, en el orden del layout): las del nivel, las de cada mejora comprada, sin las que otra sustituye. */
export function piezasVisibles(state: State, data: GameData): string[] {
  const b = data.balance.structures;
  if (b.apagar) return [];
  const activas = new Set<string>();
  const nivel = nivelConjunto(state, data);
  for (let n = 0; n <= nivel; n++) for (const id of b.piezas[`nivel_${n}`] ?? []) activas.add(id);
  for (const u of state.upgrades.bought) for (const id of b.piezas[u] ?? []) activas.add(id);
  const piezas = data.layout.structures.piezas;
  const tapadas = new Set<string>();
  for (const id of activas) { const s = piezas[id]?.sustituye; if (s) tapadas.add(s); }
  return Object.keys(piezas).filter(id => activas.has(id) && !tapadas.has(id));
}

/** Los pies de cada copia de la pieza (una sola, o `rep.n` desde los pies de la primera). */
export function piesDe(p: PiezaEstructura): Pos[] {
  const n = p.rep?.n ?? 1;
  return Array.from({ length: n }, (_, i): Pos => [p.x + i * (p.rep?.dx ?? 0), p.y + i * (p.rep?.dy ?? 0)]);
}

/** Pies de todas las piezas que se paran en el suelo (no las calcomanías), vean o no ya: los árboles no nacen ahí. */
export function piesOcupados(data: GameData): Pos[] {
  return Object.values(data.layout.structures.piezas).filter(p => p.capa !== 'suelo').flatMap(piesDe);
}

/** Zona vedada a los pies de un árbol o animal. */
export interface Reserva { x0: number; y0: number; x1: number; y1: number }

/**
 * Dónde no puede haber pies de árbol: alrededor de TODA pieza (calcomanías de suelo incluidas, vean o no ya)
 * con `reserva_px` de margen; y como la copa de un árbol que está delante sube `copa_alto` y ocupa `copa_ancho`,
 * el rectángulo crece esos px hacia el sur y a los lados para que ninguna copa tape la pieza.
 */
export function reservas(data: GameData, arbol = true): Reserva[] {
  const { reserva_px: m, copa_ancho, copa_alto } = data.layout.placement;
  const cw = arbol ? copa_ancho : 0, ch = arbol ? copa_alto : 0; // un animal no tiene copa
  return Object.values(data.layout.structures.piezas).flatMap(p => piesDe(p).map(([x, y]): Reserva => {
    const [w, h] = p.tam;
    const x0 = x - Math.floor(w / 2);
    return { x0: x0 - m - cw / 2, x1: x0 + w + m + cw / 2, y0: y - h - m, y1: y + ch };
  }));
}

/** Profundidad de una pieza: la del suelo, la de su anfitrión + delta (pegada) o la `y` de sus pies (orden-y). */
export function profundidadDe(data: GameData, id: string, copia = 0): number {
  const L = data.layout.structures;
  const p = L.piezas[id];
  if (p.capa === 'suelo') return L.capas.suelo;
  if (p.capa === 'pegada' && p.pegada_a) {
    const c = data.layout.counter;
    const host = p.pegada_a === 'mostrador' ? c.y : p.pegada_a === 'lenera' ? c.lenera_y : profundidadDe(data, p.pegada_a);
    return host + L.capas.pegada_delta;
  }
  return piesDe(p)[copia][1];
}
