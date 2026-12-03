// Cálculo puro del clima de la arena (arena.md, "Clima y velo por fase"): copos, vetas de la banda de ventisca, vetas del
// aviso de viento y velo. Sin Phaser: devuelve rectángulos de 1 px en coordenadas de mundo para que el dibujo los pinte.
import type { Vec } from '../../game/combate/tipos';

export interface Trazo { x: number; y: number; w: number; h: number; k: 'x' | 'q' }
export interface Copo { x: number; y: number; q: boolean }

/** Copos, vetas y velo por fase. Fase 3: ni nieve ni vetas. */
export const CLIMA: Record<number, { copos: number; vel: number; angulo: number; vetas: number; velVetas: number; velo: [string, number] | null }> = {
  1: { copos: 30, vel: 20, angulo: 0, vetas: 12, velVetas: 40, velo: null },
  2: { copos: 60, vel: 110, angulo: Math.PI / 6, vetas: 28, velVetas: 90, velo: ['b', 0.25] },
  3: { copos: 0, vel: 0, angulo: 0, vetas: 0, velVetas: 0, velo: ['t', 0.08] },
};
export const VETAS_VIENTO = 5;
export const LARGO_VETA_VIENTO = 24;

/** Copos de partida, deterministas, repartidos por toda la pantalla (W × H). */
export function crearCopos(fase: number, W: number, H: number): Copo[] {
  const n = CLIMA[fase]?.copos ?? 0;
  return Array.from({ length: n }, (_, i) => ({ x: (i * 97.3) % W, y: (i * 211.7) % H, q: i % 3 === 2 }));
}

/** Avanza los copos `dtMs`. Caen recto (F1) o a 30° (F2); en la racha del viento van por su dirección, acostados del todo. */
export function moverCopos(copos: Copo[], fase: number, dtMs: number, W: number, H: number, viento: Vec | null): void {
  const c = CLIMA[fase];
  if (!c) return;
  const dx = viento ? viento.x : Math.sin(c.angulo), dy = viento ? viento.y : Math.cos(c.angulo), s = (c.vel * dtMs) / 1000;
  for (const p of copos) {
    p.x = (((p.x + dx * s) % W) + W) % W;
    p.y = (((p.y + dy * s) % H) + H) % H;
  }
}

/** Trazos de un copo: F1, un punto `x` (o `q` de 2 × 1, uno de cada tres); F2, tres puntos `x` en la dirección de la caída. */
export function trazosCopo(p: Copo, fase: number, viento: Vec | null): Trazo[] {
  const x = Math.floor(p.x), y = Math.floor(p.y);
  if (fase === 1) return [{ x, y, w: p.q ? 2 : 1, h: 1, k: p.q ? 'q' : 'x' }];
  const a = CLIMA[2].angulo, dx = viento ? viento.x : Math.sin(a), dy = viento ? viento.y : Math.cos(a);
  return [0, 1, 2].map(k => ({ x: Math.floor(p.x + k * dx * 1.2), y: Math.floor(p.y + k * dy * 1.2), w: 1, h: 1, k: 'x' as const }));
}

/** Vetas `x` de 6 × 1 px que corren por la banda de ventisca en el sentido del reloj. `radio` es el borde duro. */
export function vetasBanda(fase: number, tMs: number, radio: number, ancho: number): Trazo[] {
  const c = CLIMA[fase];
  if (!c || !c.vetas) return [];
  const out: Trazo[] = [];
  for (let i = 0; i < c.vetas; i++) {
    const r = radio - ancho + 2 + ((i * 5) % (ancho - 4));
    const th = (i / c.vetas) * 2 * Math.PI + ((tMs / 1000) * c.velVetas) / r;
    for (let k = 0; k < 6; k++) {
      const a = th + (k - 3) / r;
      out.push({ x: Math.round(r * Math.cos(a) - 0.5), y: Math.round(r * Math.sin(a) - 0.5), w: 1, h: 1, k: 'x' });
    }
  }
  return out;
}

/** Aviso de la ventisca: 5 vetas de 24 × 2 px cruzan el claro en la dirección del empuje (`q` en el aviso, `x` en la racha). */
export function vetasViento(dir: Vec, avance: number, racha: boolean): Trazo[] {
  const out: Trazo[] = [], px = -dir.y, py = dir.x, horiz = Math.abs(dir.x) >= Math.abs(dir.y);
  for (let i = 0; i < VETAS_VIENTO; i++) {
    const s = ((avance * 1.2 + i * 0.13) % 1) * 300 - 150, off = (i - (VETAS_VIENTO - 1) / 2) * 36;
    for (let k = 0; k < LARGO_VETA_VIENTO; k++) {
      const t = s + k - LARGO_VETA_VIENTO / 2;
      const x = Math.round(dir.x * t + px * off), y = Math.round(dir.y * t + py * off);
      const kk = racha ? 'x' : 'q';
      out.push({ x, y, w: 1, h: 1, k: kk }, horiz ? { x, y: y + 1, w: 1, h: 1, k: kk } : { x: x + 1, y, w: 1, h: 1, k: kk });
    }
  }
  return out;
}
