// Poste de las marcas contables: geometría de las marcas y texto al acercarse (design/narrativa-v2.md §5.2).
// Sin Phaser: el dibujo y las pruebas usan las mismas funciones.
import { dist } from './estado';
import { readCards } from './cartas';
import type { GameData, Pole, State } from './tipos';

export interface Mark { x: number; y: number; w: number; h: number }

/** Ancho de un manojo: n marcas de mark_w con mark_gap entre una y otra. */
function groupWidth(p: Pole, n: number): number {
  return n * p.mark_w + (n - 1) * p.mark_gap;
}

/** Tamaño del sprite del poste en píxeles de arte. */
export function poleSize(p: Pole): { w: number; h: number } {
  const widest = Math.max(...p.groups.map(n => groupWidth(p, n)));
  const marksH = p.groups.length * p.mark_h + (p.groups.length - 1) * p.group_gap;
  return { w: widest + 2 * p.pad_x, h: p.pad_top + marksH + p.pad_bottom };
}

/** Cada marca como rectángulo dentro del sprite: los manojos van uno bajo otro (se cuentan de arriba abajo). */
export function poleMarks(p: Pole): Mark[] {
  const { w } = poleSize(p);
  const out: Mark[] = [];
  p.groups.forEach((n, g) => {
    const x0 = Math.floor((w - groupWidth(p, n)) / 2);
    const y = p.pad_top + g * (p.mark_h + p.group_gap);
    for (let i = 0; i < n; i++) out.push({ x: x0 + i * (p.mark_w + p.mark_gap), y, w: p.mark_w, h: p.mark_h });
  });
  return out;
}

/** Texto del poste si el jugador está a su alcance; desde que LEYÓ la carta after_card cambia de "rayas" a "inviernos". */
export function poleText(state: State, data: GameData): string | null {
  const p = data.layout.pole;
  if (dist(state.player.x, state.player.y, p.x, p.y) > p.range) return null;
  return readCards(state).includes(p.after_card) ? p.text_after : p.text;
}
