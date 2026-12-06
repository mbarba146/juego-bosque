// Entrada del HTML de revisión de la cinemática (encargo V03b; design/v4/tecnica-cinematica.md §6).
// Parámetros de URL (para capturar con scripts/cine-capturar.mjs):
//   ?t=<ms>              instante de la película, en pausa
//   ?plano=P3.8&p=0.5    un plano y su fracción 0..1 (p = 1 es su último ms)
//   ?limpio=1            sin panel: el lienzo llena la pantalla, en pausa
//   ?hoja=P3.8&n=6       hoja de contacto (revision/hoja.ts);  ?ficha=grupo.nombre&t=0,300&ambiente=lumbre
//   &segura=1  &sinrecortables=1  &reducido=1|0  &reproducir=1
// Cuando el primer cuadro (o la hoja) ya está pintado: window.__listo === true.
import './revision.css';
import { ALTO, ANCHO, SEGURA_Y0, SEGURA_Y1 } from '../nucleo/tipos';
import { TIEMPOS, tiempoDe } from '../planos/tiempos';
import { inicioDe, type Estado } from '../tiempo/linea_tiempo';
import { crearCinematica, type Cinematica, type OpcionesCine } from '../tiempo/reproductor';
import { montarControles } from './controles';
import { montarHoja } from './hoja';

declare global {
  interface Window { __listo?: boolean; __error?: string; __cine?: Cinematica; __planos?: string[] }
}

/** Para scripts/cine-capturar.mjs (--acto y --todo): los ids, en orden. */
window.__planos = TIEMPOS.map(t => t.id);
const q = new URLSearchParams(location.search);
const si = (k: string): boolean => q.has(k) && q.get(k) !== '0';
const num = (k: string, d: number): number => (q.has(k) && Number.isFinite(Number(q.get(k))) ? Number(q.get(k)) : d);

/**
 * "Ver zona segura": dos bandas HTML encima del lienzo (fuera de y 56–392). No se dibuja en el búfer: es
 * una ayuda del panel y no debe salir en el juego.
 */
function zonaSegura(canvas: HTMLCanvasElement): (ver: boolean) => void {
  const arriba = document.getElementById('segura-arriba')!, abajo = document.getElementById('segura-abajo')!;
  let viendo = false;
  const poner = (): void => {
    arriba.hidden = abajo.hidden = !viendo;
    if (!viendo) return;
    const escala = canvas.offsetWidth / ANCHO, recorte = Math.floor((ALTO - canvas.height) / 2);
    const y0 = Math.max(0, (SEGURA_Y0 - recorte) * escala);
    const y1 = Math.min(canvas.offsetHeight, (SEGURA_Y1 - recorte) * escala);
    for (const b of [arriba, abajo]) {
      b.style.left = `${canvas.offsetLeft}px`; b.style.width = `${canvas.offsetWidth}px`; b.style.right = 'auto';
    }
    arriba.style.top = `${canvas.offsetTop}px`; arriba.style.height = `${y0}px`;
    abajo.style.top = `${canvas.offsetTop + y1}px`; abajo.style.height = `${canvas.offsetHeight - y1}px`;
  };
  window.addEventListener('resize', poner);   // después del `resize` del reproductor, que se registró antes
  return ver => { viendo = ver; poner(); };
}

function arrancar(): void {
  if (q.has('hoja') || q.has('ficha')) { montarHoja(q); window.__listo = true; return; }
  const canvas = document.getElementById('cine') as HTMLCanvasElement;
  const limpio = si('limpio');
  document.body.classList.toggle('limpio', limpio);
  const o: OpcionesCine = { sinRecortables: si('sinrecortables'), contenedor: document.getElementById('pantalla')! };
  if (q.has('reducido')) o.reducido = si('reducido');
  const cine = crearCinematica(canvas, o);
  window.__cine = cine;

  let t = num('t', 0);
  const id = q.get('plano');
  if (id) {
    const ms = tiempoDe(id).ms;
    t = inicioDe(id, o) + Math.min(ms - 1, Math.round(Math.max(0, num('p', 0)) * ms));
  }
  cine.ir(t);

  const verSegura = zonaSegura(canvas);
  let alCuadro: ((ms: number, e: Estado) => void) | null = null;
  if (!limpio) {
    alCuadro = montarControles(cine, o, verSegura);
    (document.getElementById('c-segura') as HTMLInputElement).checked = si('segura');
  }
  verSegura(si('segura'));
  cine.alCuadro((ms, e) => { alCuadro?.(ms, e); window.__listo = true; });
  if (si('reproducir')) cine.reproducir();
}

try {
  arrancar();
} catch (error) {
  // Un id de plano o de ficha mal escrito: se dice en la página en vez de dejarla en negro.
  const texto = error instanceof Error ? error.message : String(error);
  window.__error = texto;
  const aviso = document.createElement('pre');
  aviso.textContent = `No se pudo abrir la revisión:\n${texto}`;
  aviso.style.cssText = 'margin:16px;white-space:pre-wrap;color:#fbecc8;font:14px/1.4 ui-monospace,Consolas,monospace';
  document.body.replaceChildren(aviso);
  window.__listo = true;
}
