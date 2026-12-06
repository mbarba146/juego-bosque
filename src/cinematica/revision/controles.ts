// Los controles del panel de revisión (encargo V03b): reproducir y pausa, barra con marcas de acto, reloj,
// velocidad, cuadro a cuadro, lista de los 54 planos, repetir plano, zona segura y sin recortables.
// Aquí SÍ hay texto: es el panel, fuera del lienzo. Todo pasa por la API del reproductor.
import { TIEMPOS } from '../planos/tiempos';
import { inicioDe, planoEn, type Estado } from '../tiempo/linea_tiempo';
import type { Cinematica, OpcionesCine } from '../tiempo/reproductor';

const CUADRO_MS = 1000 / 30;
const ROMANOS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ACTOS = ['Acto 0 · el presente', 'Acto I', 'Acto II', 'Acto III', 'Acto IV', 'Acto V', 'Acto VI', 'Acto VII'];

const el = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
function crear<K extends keyof HTMLElementTagNameMap>(etiqueta: K, texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(etiqueta);
  if (texto) e.textContent = texto;
  return e;
}
/** 93 400 ms → "1:33.4" */
export function reloj(ms: number): string {
  const d = Math.floor(Math.max(0, ms) / 100), s = Math.floor(d / 10);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}.${d % 10}`;
}

/** Conecta el panel con el reproductor. Devuelve lo que hay que llamar después de pintar cada cuadro. */
export function montarControles(
  cine: Cinematica, o: OpcionesCine, verSegura: (ver: boolean) => void,
): (ms: number, e: Estado) => void {
  const bPlay = el<HTMLButtonElement>('b-play'), barra = el<HTMLInputElement>('barra'), salida = el('reloj');
  const actual = el('actual'), actos = el('actos'), lista = el('lista');
  const cRepetir = el<HTMLInputElement>('c-repetir'), cSegura = el<HTMLInputElement>('c-segura');
  const cRecortables = el<HTMLInputElement>('c-recortables');
  const botonesActo: HTMLButtonElement[] = [], botonesPlano: HTMLButtonElement[] = [];
  let marcado = -1, textoReloj = '', textoActual = '';

  const fijarRepeticion = (): void => {
    if (!cRepetir.checked) { cine.ajustar({ repetir: null }); return; }
    const e = planoEn(cine.tiempo(), o);
    cine.ajustar({ repetir: [e.inicio, e.inicio + e.plano.ms] });
  };
  const ir = (ms: number): void => { cine.ir(ms); if (cRepetir.checked) fijarRepeticion(); };
  const pintaPlay = (): void => {
    const t = cine.pausada() ? 'Reproducir' : 'Pausa';
    if (bPlay.textContent !== t) bPlay.textContent = t;
  };
  /** Anchos de las marcas de acto y planos apagados, según haya o no recortables. */
  const medirTiempos = (): void => {
    barra.max = String(cine.duracion);
    botonesActo.forEach((b, acto) => {
      const ms = TIEMPOS.filter(t => t.acto === acto && !(o.sinRecortables && t.recortable)).reduce((n, t) => n + t.ms, 0);
      b.style.flex = `${ms} 0 0`;
    });
    TIEMPOS.forEach((t, i) => { botonesPlano[i].disabled = Boolean(o.sinRecortables) && t.recortable; });
  };

  for (let acto = 0; acto < ACTOS.length; acto++) {
    const suyos = TIEMPOS.filter(t => t.acto === acto);
    const b = crear('button', ROMANOS[acto]);
    b.type = 'button'; b.tabIndex = -1; b.title = ACTOS[acto];
    b.addEventListener('click', () => ir(inicioDe(suyos[0].id, o)));
    actos.appendChild(b); botonesActo.push(b);
    lista.appendChild(crear('h2', ACTOS[acto]));
    for (const t of suyos) {
      const p = crear('button');
      p.type = 'button'; p.title = `${t.id} · ${t.nombre} · ${t.ms / 1000} s${t.recortable ? ' · recortable' : ''}`;
      p.append(crear('b', t.id), ` ${t.nombre}`);
      p.addEventListener('click', () => ir(inicioDe(t.id, o)));
      lista.appendChild(p); botonesPlano.push(p);
    }
  }

  bPlay.addEventListener('click', () => { if (cine.pausada()) cine.reproducir(); else cine.pausar(); pintaPlay(); });
  el('b-inicio').addEventListener('click', () => ir(0));
  const paso = (n: number): void => { cine.pausar(); pintaPlay(); ir(cine.tiempo() + n * CUADRO_MS); };
  el('b-atras').addEventListener('click', () => paso(-1));
  el('b-adelante').addEventListener('click', () => paso(1));
  barra.addEventListener('input', () => ir(Number(barra.value)));
  const velocidades = [...el('velocidad').querySelectorAll('button')];
  for (const b of velocidades) {
    b.addEventListener('click', () => {
      cine.ajustar({ velocidad: Number(b.dataset.v) });
      for (const otro of velocidades) otro.classList.toggle('activo', otro === b);
      verSegura(cSegura.checked);          // `ajustar` vuelve a medir el lienzo
    });
  }
  cRepetir.addEventListener('change', fijarRepeticion);
  cSegura.addEventListener('change', () => verSegura(cSegura.checked));
  cRecortables.addEventListener('change', () => {
    const id = planoEn(cine.tiempo(), o).plano.id, dentro = cine.tiempo() - inicioDe(id, o);
    o.sinRecortables = cRecortables.checked;   // el reproductor guarda su propia copia de las opciones: van las dos
    cine.ajustar({ sinRecortables: cRecortables.checked, repetir: null });
    medirTiempos();
    ir(inicioDe(id, o) + dentro);          // se queda en el mismo plano (o en el siguiente, si era recortable)
    fijarRepeticion();
  });
  cSegura.checked = false; cRecortables.checked = Boolean(o.sinRecortables); cRepetir.checked = false;
  medirTiempos();

  return (ms, e) => {
    const r = `${reloj(ms)} / ${reloj(cine.duracion)}`;
    if (r !== textoReloj) { textoReloj = r; salida.textContent = r; }
    barra.value = String(Math.round(ms));
    const t = TIEMPOS[e.indice];
    const a = `${t.id} · ${t.nombre} · ${Math.round(e.p * 100)} %${e.otro ? ' · transición' : ''}`;
    if (a !== textoActual) { textoActual = a; actual.textContent = a; }
    if (e.indice !== marcado) {
      botonesPlano[marcado]?.classList.remove('activo');
      botonesPlano[e.indice].classList.add('activo');
      botonesActo[TIEMPOS[marcado]?.acto]?.classList.remove('activo');
      botonesActo[t.acto].classList.add('activo');
      marcado = e.indice;
    }
    pintaPlay();
  };
}
