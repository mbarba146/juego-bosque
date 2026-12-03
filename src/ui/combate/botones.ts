// Botones del combate (ux-v2 §4.2, decisión 5): Disparar, Rodar y Frasco, con pointerId propio y asignación magnética.
// La zona derecha recibe todos los toques; los botones son solo dibujo (pointer-events: none).
import { asignarBoton, IMAN_PT, type BotonGeom, type Disposicion, type IdBoton } from './asignar';
import type { VistaCombate } from './vista';

export interface EntradaCombateUi { rodar: boolean; disparar: boolean; frasco: boolean }

export interface Botones {
  leer(): EntradaCombateUi;
  pintar(v: VistaCombate): void;
  soltar(): void;
  destruir(): void;
}

const NS = 'http://www.w3.org/2000/svg';
const ETIQUETAS_HASTA = 3; // combates tras los cuales se quitan las etiquetas

function svg(d: string, viewBox = '0 0 24 24'): SVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', viewBox);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  s.appendChild(p);
  return s;
}

function boton(clase: string, etiqueta: string, nombre: string, icono: Node | null, sinEtiqueta: boolean): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.tabIndex = -1;
  b.className = `cb-btn ${clase}${sinEtiqueta ? ' sin-etiqueta' : ''}`;
  b.setAttribute('aria-label', nombre);
  if (icono) b.appendChild(icono);
  const e = document.createElement('span');
  e.className = 'cb-etiqueta';
  e.textContent = etiqueta;
  e.setAttribute('aria-hidden', 'true');
  b.appendChild(e);
  return b;
}

export function crearBotones(root: HTMLElement, opciones: { combatesJugados: number; etiquetas: Record<IdBoton, string> }): Botones {
  const sinEt = opciones.combatesJugados >= ETIQUETAS_HASTA;
  const zona = document.createElement('div');
  zona.className = 'cb-zona-der';
  // Escopeta (silueta) y flecha curva, dibujadas como trazados.
  const bDisp = boton('cb-disparar', opciones.etiquetas.disparar, opciones.etiquetas.disparar,
    svg('M2 9h14l2-2h4v3h-3l-1 2h-3l-1 5h-3l1-5H2z'), sinEt);
  const bRod = boton('cb-rodar', opciones.etiquetas.rodar, opciones.etiquetas.rodar,
    svg('M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l5-4.5L12 1z'), sinEt);
  const num = document.createElement('span');
  num.className = 'cb-num';
  const bFra = boton('cb-frasco', '', opciones.etiquetas.frasco, num, true);
  const pipsBorde = document.createElement('div');
  pipsBorde.className = 'cb-pips-borde';
  pipsBorde.setAttribute('aria-hidden', 'true');
  bDisp.appendChild(pipsBorde);
  root.append(zona, bDisp, bRod, bFra);

  const btns: Record<IdBoton, HTMLButtonElement> = { disparar: bDisp, rodar: bRod, frasco: bFra };
  const punteros = new Map<number, IdBoton>();
  let pendRodar = false, pendFrasco = false;
  let tecDisparo = false;
  let falta = { rodar: 0, disparar: 0 };

  const geom = (id: IdBoton): BotonGeom => {
    const r = btns[id].getBoundingClientRect();
    return { id, cx: r.left + r.width / 2, cy: r.top + r.height / 2, r: r.width / 2 };
  };
  const disposicion = (): Disposicion => {
    const z = zona.getBoundingClientRect();
    return { xMin: z.left - 1, yMin: z.top - 1, imanPt: IMAN_PT, botones: [geom('disparar'), geom('rodar'), geom('frasco')] };
  };
  const marcar = (id: IdBoton): void => {
    btns[id].classList.toggle('pulsado', tecDisparo && id === 'disparar' || [...punteros.values()].includes(id));
  };
  const tiembla = (b: HTMLElement): void => {
    b.classList.remove('tiembla');
    void b.offsetWidth; // reinicia la animación
    b.classList.add('tiembla');
  };
  const accion = (id: IdBoton): void => {
    if (id === 'rodar') { pendRodar = true; if (falta.rodar > 0) tiembla(bRod); }
    else if (id === 'frasco') pendFrasco = true;
    else if (falta.disparar > 0) tiembla(bDisp);
  };

  zona.addEventListener('pointerdown', e => {
    const id = asignarBoton(e.clientX, e.clientY, disposicion());
    if (!id) return;
    e.preventDefault();
    punteros.set(e.pointerId, id);
    try { zona.setPointerCapture(e.pointerId); } catch { /* el puntero ya no existe */ }
    accion(id);
    marcar(id);
  });
  const fin = (e: PointerEvent): void => {
    const id = punteros.get(e.pointerId);
    if (!id) return;
    punteros.delete(e.pointerId);
    marcar(id);
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) zona.addEventListener(t, fin);

  const soltar = (): void => {
    punteros.clear();
    tecDisparo = false;
    pendRodar = false; // una tecla pulsada con la capa oculta no debe rodar ni beber al volver a mostrarla
    pendFrasco = false;
    (Object.keys(btns) as IdBoton[]).forEach(marcar);
  };
  const alTeclaAbajo = (e: KeyboardEvent): void => {
    if (root.hidden) return; // fuera del monte o de la arena, Shift, Q y Espacio no son de esta capa
    if (e.code === 'Space') { e.preventDefault(); if (!tecDisparo) { tecDisparo = true; accion('disparar'); marcar('disparar'); } }
    else if (e.repeat) return;
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { accion('rodar'); }
    else if (e.code === 'KeyQ') { accion('frasco'); }
  };
  const alTeclaArriba = (e: KeyboardEvent): void => {
    if (e.code === 'Space') { tecDisparo = false; marcar('disparar'); }
  };
  const alVisibilidad = (): void => { if (document.hidden) soltar(); };
  addEventListener('keydown', alTeclaAbajo);
  addEventListener('keyup', alTeclaArriba);
  addEventListener('blur', soltar);
  document.addEventListener('visibilitychange', alVisibilidad);

  return {
    leer() {
      const r = { rodar: pendRodar, frasco: pendFrasco, disparar: tecDisparo || [...punteros.values()].includes('disparar') };
      pendRodar = false;
      pendFrasco = false;
      return r;
    },
    pintar(v) {
      falta = v.faltaStamina;
      for (const id of ['rodar', 'disparar'] as const) {
        const f = Math.min(1, Math.max(0, falta[id]));
        btns[id].classList.toggle('sin-stamina', f > 0);
        btns[id].style.setProperty('--falta', f.toFixed(2));
      }
      num.textContent = String(v.frascos);
      bFra.classList.toggle('agotado', v.frascos <= 0);
      if (pipsBorde.childElementCount !== v.cartuchosMax) {
        pipsBorde.textContent = '';
        for (let i = 0; i < v.cartuchosMax; i++) {
          const p = document.createElement('span');
          p.className = 'cb-pip';
          pipsBorde.appendChild(p);
        }
      }
      [...pipsBorde.children].forEach((p, i) => p.classList.toggle('vacio', i >= v.cartuchos));
    },
    soltar,
    destruir() {
      removeEventListener('keydown', alTeclaAbajo);
      removeEventListener('keyup', alTeclaArriba);
      removeEventListener('blur', soltar);
      document.removeEventListener('visibilitychange', alVisibilidad);
      zona.remove(); bDisp.remove(); bRod.remove(); bFra.remove();
    },
  };
}
