// Pantalla de caída, texto flotante y cuenta de reanudación del combate.
// Los textos llegan siempre por parámetro (vienen de data/*.json en el módulo que monta esto).

export interface OpcionesCaida {
  palabra: string;
  /** Línea que entra después del icono, dentro de los mismos 3,2 s (la disculpa del demonio tras caer por un oso). */
  linea?: string;
  /** Rejilla de 16×16: una cadena por fila; '.' es vacío y cualquier otro carácter es relleno. */
  icono: readonly string[];
  onFin: () => void;
  /** Dónde se monta la pantalla (por defecto document.body). */
  host?: HTMLElement;
}

export const CAIDA_TOTAL_MS = 3200;
export const CAIDA_SALTO_MS = 1000;
const ESCALON_MS = 150;       // velo blanco en 4 escalones
const PALABRA_MS = 600;       // la palabra entra cuando el velo ya es opaco
const ICONO_MS = 1400;
const LINEA_MS = 2000;        // la línea entra con el icono ya a la vista; la pantalla no se alarga

function pintarIcono(c: HTMLCanvasElement, filas: readonly string[]): void {
  const h = filas.length, w = filas[0]?.length ?? 0;
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#3b2433';
  filas.forEach((fila, y) => [...fila].forEach((ch, x) => { if (ch !== '.') ctx.fillRect(x, y, 1, 1); }));
}

/** Velo blanco, la palabra y el icono del ataque. Dura 3,2 s; un toque la salta desde 1,0 s. Devuelve la función que la cancela. */
export function pantallaCaida(o: OpcionesCaida): () => void {
  const el = document.createElement('div');
  el.className = 'cb-caida';
  el.setAttribute('role', 'status');
  const palabra = document.createElement('div');
  palabra.className = 'cb-caida-palabra';
  palabra.textContent = o.palabra;
  const icono = document.createElement('canvas');
  icono.className = 'cb-caida-icono';
  icono.setAttribute('aria-hidden', 'true');
  pintarIcono(icono, o.icono);
  el.append(palabra, icono);
  if (o.linea) {
    const linea = document.createElement('div');
    linea.className = 'cb-caida-linea';
    linea.textContent = o.linea;
    el.append(linea);
  }
  (o.host ?? document.body).appendChild(el);

  const t0 = performance.now();
  const timers: number[] = [];
  let hecho = false;
  const fin = (): void => {
    if (hecho) return;
    hecho = true;
    timers.forEach(clearTimeout);
    el.remove();
    o.onFin();
  };
  for (let i = 1; i <= 4; i++) timers.push(window.setTimeout(() => { el.dataset.escalon = String(i); }, (i - 1) * ESCALON_MS));
  timers.push(window.setTimeout(() => { el.dataset.palabra = '1'; }, PALABRA_MS));
  timers.push(window.setTimeout(() => { el.dataset.icono = '1'; }, ICONO_MS));
  if (o.linea) timers.push(window.setTimeout(() => { el.dataset.linea = '1'; }, LINEA_MS));
  timers.push(window.setTimeout(fin, CAIDA_TOTAL_MS));
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (performance.now() - t0 >= CAIDA_SALTO_MS) fin();
  });
  return () => { if (!hecho) { hecho = true; timers.forEach(clearTimeout); el.remove(); } };
}

/** Línea de la pelea sobre el campo; se quita sola al terminar su animación. */
export function textoFlotante(host: HTMLElement, texto: string, estiloLetra: 'normal' | 'letra-perfecta' | 'susurro' = 'normal'): HTMLElement {
  const el = document.createElement('div');
  el.className = 'cb-flotante';
  if (estiloLetra !== 'normal') el.classList.add(estiloLetra);
  el.setAttribute('role', 'status');
  el.textContent = texto;
  host.querySelectorAll(':scope > .cb-flotante').forEach(v => v.remove()); // la línea nueva reemplaza a la anterior: no se encienden una sobre otra
  host.appendChild(el);
  const quitar = (): void => el.remove();
  el.addEventListener('animationend', quitar);
  window.setTimeout(quitar, 3000); // por si no hay animación (movimiento reducido)
  return el;
}

/**
 * Cartel de pausa pedida por el jugador: un botón que cubre el campo y, al tocarlo, se quita y llama a `onSeguir`
 * (quien lo llama arranca entonces la cuenta 3·2·1). Devuelve la función que lo quita sin llamar a `onSeguir`.
 */
export function cartelPausa(host: HTMLElement, textos: { titulo: string; seguir: string }, onSeguir: () => void): () => void {
  // Usa la clase `title` de la página (velo a pantalla completa por encima de la interfaz): así se ve y se toca
  // sin hoja de estilos propia. `host` debe ser el contenedor de la página, no la caja de la interfaz (esa no recibe toques).
  const el = document.createElement('div');
  el.setAttribute('role', 'button');
  el.tabIndex = 0;
  el.className = 'title cb-pausa-velo';
  const titulo = document.createElement('h1');
  titulo.className = 'cb-pausa-titulo';
  titulo.textContent = textos.titulo;
  const seguir = document.createElement('p');
  seguir.className = 'title-tap cb-pausa-seguir';
  seguir.textContent = textos.seguir;
  el.append(titulo, seguir);
  host.appendChild(el);
  let hecho = false;
  el.addEventListener('click', e => { e.preventDefault(); if (hecho) return; hecho = true; el.remove(); onSeguir(); });
  return () => { hecho = true; el.remove(); };
}

export const CUENTA_MS = 900;
export const CUENTA_GRACIA_MS = 300;

/** 3 · 2 · 1 en 900 ms; onFin llega 300 ms después (gracia antes de que el jefe ataque). */
export function cuentaReanudar(host: HTMLElement, onFin: () => void): () => void {
  const el = document.createElement('div');
  el.className = 'cb-cuenta';
  el.setAttribute('role', 'timer');
  host.appendChild(el);
  const timers: number[] = [];
  [3, 2, 1].forEach((n, i) => timers.push(window.setTimeout(() => { el.textContent = String(n); }, i * (CUENTA_MS / 3))));
  timers.push(window.setTimeout(() => { el.remove(); }, CUENTA_MS));
  timers.push(window.setTimeout(onFin, CUENTA_MS + CUENTA_GRACIA_MS));
  return () => { timers.forEach(clearTimeout); el.remove(); };
}
