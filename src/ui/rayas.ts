// Rayas de conteo del encabezado de la carta (design/narrativa-v2.md §2): manojos de cuatro verticales y una cruzada.
// Pura geometría para poder probarla sin DOM; `dibujarRayas` las pinta en un SVG.

export interface Raya { x1: number; y1: number; x2: number; y2: number }

const ALTO = 10;      // alto de cada raya, en unidades del SVG
const PASO = 3;       // distancia entre rayas verticales dentro del manojo
const ENTRE = 5;      // espacio entre manojos

/** Cada raya como segmento. n rayas = manojos de 5 (4 verticales + 1 cruzada) y un manojo final incompleto. */
export function rayasSegmentos(n: number): Raya[] {
  const out: Raya[] = [];
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / 5), k = i % 5;
    const x0 = g * (4 * PASO + ENTRE);
    if (k < 4) out.push({ x1: x0 + k * PASO, y1: 0, x2: x0 + k * PASO, y2: ALTO });
    else out.push({ x1: x0 - 2, y1: ALTO - 2, x2: x0 + 3 * PASO + 2, y2: 2 });
  }
  return out;
}

/** Ancho total del dibujo en unidades del SVG. */
export function rayasAncho(n: number): number {
  const g = Math.ceil(n / 5);
  return g === 0 ? 0 : (g - 1) * (4 * PASO + ENTRE) + 3 * PASO + 4;
}

/** Vacía `host` y dibuja n rayas; con 0 no dibuja nada. */
export function dibujarRayas(host: HTMLElement, n: number): void {
  host.textContent = '';
  host.dataset.rayas = String(n);
  if (n <= 0) { host.removeAttribute('aria-label'); return; }
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const w = rayasAncho(n);
  svg.setAttribute('viewBox', `-2 -1 ${w} ${ALTO + 2}`);
  svg.setAttribute('width', String(w * 2));
  svg.setAttribute('height', String((ALTO + 2) * 2));
  svg.setAttribute('aria-hidden', 'true');
  for (const r of rayasSegmentos(n)) {
    const l = document.createElementNS(ns, 'line');
    l.setAttribute('x1', String(r.x1)); l.setAttribute('y1', String(r.y1));
    l.setAttribute('x2', String(r.x2)); l.setAttribute('y2', String(r.y2));
    svg.appendChild(l);
  }
  host.appendChild(svg);
  host.setAttribute('role', 'img');
  host.setAttribute('aria-label', `${n} rayas de conteo`);
}
