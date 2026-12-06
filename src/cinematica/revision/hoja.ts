// Rejilla de cuadros quietos para capturar (encargo V03b), sin texto:
//   ?hoja=P3.8&n=6            hoja de contacto: n instantes del plano, de p = 0 al último ms, con `pintar`
//   ?ficha=lenador.caminar&t=0,300&ambiente=lumbre   fichas reales del motor (sin ambiente: paleta neutra)
//   &cols=N                   columnas (por defecto, las que quepan a tamaño real en el ancho de la ventana)
import { crearLienzo, limpiar } from '../nucleo/bufer';
import { AMBIENTE_IDS, aRGBA, crearTabla } from '../nucleo/paleta_cine';
import { ALTO, ANCHO, type AmbienteId, type Lienzo } from '../nucleo/tipos';
import { tiempoDe } from '../planos/tiempos';
import { cuadro, inicioDe, pintar } from '../tiempo/linea_tiempo';
import { fichaDe } from './fichas';

const MAX_CELDAS = 48;

function celda(caja: HTMLElement, llenar: (datos: Uint8ClampedArray) => void): void {
  const c = document.createElement('canvas');
  c.width = ANCHO; c.height = ALTO;
  c.style.width = `${ANCHO}px`; c.style.height = `${ALTO}px`;
  const ctx = c.getContext('2d')!, imagen = ctx.createImageData(ANCHO, ALTO);
  llenar(imagen.data);
  ctx.putImageData(imagen, 0, 0);
  caja.appendChild(c);
}

/** Los instantes (ms de película) de una hoja de contacto de n cuadros: p = 0 … 1, sin salirse del plano. */
export function instantesDeHoja(id: string, n: number): number[] {
  const ti = tiempoDe(id), ini = inicioDe(id), lista: number[] = [];
  for (let i = 0; i < n; i++) lista.push(ini + Math.min(ti.ms - 1, Math.round((n === 1 ? 0.5 : i / (n - 1)) * ti.ms)));
  return lista;
}

function hojaDePlano(caja: HTMLElement, l: Lienzo, id: string, n: number): number {
  for (const t of instantesDeHoja(id, n)) celda(caja, datos => pintar(l, cuadro(t, l), datos));
  return n;
}

function hojaDeFichas(caja: HTMLElement, l: Lienzo, q: URLSearchParams): number {
  const amb = q.get('ambiente') ?? 'neutro';
  if (amb !== 'neutro' && !AMBIENTE_IDS.includes(amb as AmbienteId)) {
    throw new Error(`Ambiente desconocido: "${amb}". Hay: neutro, ${AMBIENTE_IDS.join(', ')}`);
  }
  const tabla = amb === 'neutro' ? crearTabla({ sombra: '#1a1220', tinte: '#ffffff', fuerza: 0, luzBase: 4 }) : amb as AmbienteId;
  const fichas = (q.get('ficha') ?? '').split(',').filter(Boolean).map(n => fichaDe(n));
  const ts = (q.get('t') ?? '0').split(',').map(Number).filter(Number.isFinite);
  let n = 0;
  for (const f of fichas) {
    for (const t of ts) {
      if (n >= MAX_CELDAS) return n;
      l.cam.x = 0; l.cam.y = 0;
      limpiar(l, 0, 4);
      f(l, t);
      celda(caja, datos => aRGBA(l, tabla, datos));
      n++;
    }
  }
  return n;
}

/** Monta la rejilla en `#hoja` y esconde lo demás. */
export function montarHoja(q: URLSearchParams): void {
  const caja = document.getElementById('hoja')!, l = crearLienzo();
  document.body.classList.add('hoja');
  const pedidas = Math.max(1, Math.min(MAX_CELDAS, Math.round(Number(q.get('n') ?? 6)) || 6));
  const n = q.has('hoja') ? hojaDePlano(caja, l, q.get('hoja')!, pedidas) : hojaDeFichas(caja, l, q);
  const caben = Math.max(1, Math.floor(document.documentElement.clientWidth / ANCHO));
  const cols = Math.max(1, Math.min(n, Math.round(Number(q.get('cols'))) || caben));
  caja.style.gridTemplateColumns = `repeat(${cols}, ${ANCHO}px)`;
}
