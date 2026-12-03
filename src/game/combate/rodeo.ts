// DUEÑO: agente B
// Rodeo de la lumbre y la mesa para el jefe de la fase 1. Solo actúa si esos objetos son sólidos en la config.
import { distancia, distanciaPuntoSegmento, sacarDeCirculo, sacarDeRect, segmentoCruzaRect } from './geometria';
import type { ConfigCombate, Vec } from './tipos';

const LADOS_LUMBRE = 32;

/**
 * Punto hacia el que camina el jefe de la fase 1 para llegar a `metaRecta`: la propia meta si el tramo recto está
 * libre; si cruza la lumbre o la mesa (inflados con el radio del jefe), el primer vértice del camino más corto por un
 * grafo de esquinas de la mesa y un polígono circunscrito a la lumbre (la arena también cierra pasos). Empates: el
 * primer candidato, siempre el mismo. No consume azar.
 */
export function destinoRodeando(cfg: ConfigCombate, radio: number, j: Vec, metaRecta: Vec): Vec {
  const L = cfg.arena.lumbre;
  const M = cfg.arena.mesa;
  // Sin sólidos (la arena de la fase B) el camino es recto: nada que rodear.
  if (!L.solida && !M.solida) return metaRecta;
  const meta = sacarDeRect(sacarDeCirculo(metaRecta, L, L.radio_px, radio), M, M.ancho_px, M.alto_px, radio);
  const R = L.radio_px + radio;
  const hx = M.ancho_px / 2 + radio;
  const hy = M.alto_px / 2 + radio;
  const rArena = cfg.arena.radio_px - radio + 1e-6;
  const libre = (a: Vec, b: Vec): boolean => {
    if (segmentoCruzaRect(a, b, M, hx, hy)) return false;
    // Si el jefe ya está un poco dentro del círculo inflado, se le deja salir sin pedirle más que no se hunda más.
    const dentro = distancia(a, L);
    const umbral = dentro < R - 1e-6 ? dentro - 4 : R - 1e-6;
    return distanciaPuntoSegmento(L, a, b) >= umbral;
  };
  if (libre(j, meta)) return meta;
  const nodos: Vec[] = [j];
  for (const sx of [1, -1]) for (const sy of [1, -1]) nodos.push({ x: M.x + sx * hx, y: M.y + sy * hy });
  const rv = R / Math.cos(Math.PI / LADOS_LUMBRE);
  for (let i = 0; i < LADOS_LUMBRE; i++) {
    const g = (2 * Math.PI * i) / LADOS_LUMBRE;
    nodos.push({ x: L.x + Math.cos(g) * rv, y: L.y + Math.sin(g) * rv });
  }
  const validos = nodos.map((v, i) => i === 0 || (Math.hypot(v.x, v.y) <= rArena && distancia(v, L) >= R - 1e-6 && !(Math.abs(v.x - M.x) < hx - 1e-6 && Math.abs(v.y - M.y) < hy - 1e-6)));
  nodos.push(meta);
  validos.push(true);
  const n = nodos.length;
  const dist = nodos.map(() => Infinity);
  const prev = nodos.map(() => -1);
  const hecho = nodos.map(() => false);
  dist[0] = 0;
  for (let k = 0; k < n; k++) {
    let u = -1;
    for (let i = 0; i < n; i++) if (!hecho[i] && validos[i] && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] === Infinity) break;
    hecho[u] = true;
    for (let v = 0; v < n; v++) {
      if (hecho[v] || !validos[v] || !libre(nodos[u], nodos[v])) continue;
      const d = dist[u] + distancia(nodos[u], nodos[v]);
      if (d < dist[v] - 1e-9) {
        dist[v] = d;
        prev[v] = u;
      }
    }
  }
  if (prev[n - 1] < 0) return meta;
  let v = n - 1;
  while (prev[v] > 0) v = prev[v];
  return nodos[v];
}
