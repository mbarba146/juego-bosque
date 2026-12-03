// Barra del monte (osos-v3 §3.4): vida, 4 segmentos de stamina y las marcas de cartucho en una sola fila baja (≤ 22 pt).
// Va en la tercera fila del HUD, a la izquierda. Nunca solo color: el corazón se agrieta y la barra se raya con poca vida.
import './monte.css';
import { vidaCritica, type VistaCombate } from '../combate/vista';

export interface BarraMonte {
  pintar(v: VistaCombate): void;
  mostrar(): void;
  ocultar(): void;
  readonly el: HTMLElement;
  destruir(): void;
}

const NS = 'http://www.w3.org/2000/svg';

function icono(clase: string, d: string, viewBox: string): SVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', clase);
  s.setAttribute('viewBox', viewBox);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  s.appendChild(p);
  return s;
}

export function crearBarraMonte(host: HTMLElement, etiquetaDe?: (v: VistaCombate) => string): BarraMonte {
  const el = document.createElement('div');
  el.className = 'mt-barra';
  el.setAttribute('role', 'status');
  el.hidden = true;
  const vida = document.createElement('div');
  vida.className = 'mt-vida';
  const relleno = document.createElement('div');
  relleno.className = 'mt-relleno';
  const marco = document.createElement('div');
  marco.className = 'mt-marco';
  marco.appendChild(relleno);
  vida.append(icono('mt-corazon', 'M12 21 3 12a5.5 5.5 0 0 1 9-6 5.5 5.5 0 0 1 9 6z', '0 0 24 24'), marco);
  const stamina = document.createElement('div');
  stamina.className = 'mt-stamina';
  const segs: HTMLElement[] = [];
  const pips = document.createElement('div');
  pips.className = 'mt-cartuchos';
  pips.setAttribute('aria-hidden', 'true');
  el.append(vida, stamina, pips);
  host.appendChild(el);
  return {
    el,
    mostrar() { el.hidden = false; },
    ocultar() { el.hidden = true; },
    pintar(v) {
      const f = v.vidaMax > 0 ? Math.min(1, Math.max(0, v.vida / v.vidaMax)) : 0;
      relleno.style.setProperty('--vida', f.toFixed(3));
      vida.classList.toggle('critica', vidaCritica(v.vida, v.vidaMax));
      while (segs.length < v.staminaMax) {
        const s = document.createElement('span');
        s.className = 'mt-seg';
        stamina.appendChild(s);
        segs.push(s);
      }
      segs.forEach((s, i) => s.style.setProperty('--llena', Math.min(1, Math.max(0, v.stamina - i)).toFixed(2)));
      if (pips.childElementCount !== v.cartuchosMax) {
        pips.textContent = '';
        for (let i = 0; i < v.cartuchosMax; i++) { const p = document.createElement('span'); p.className = 'mt-pip'; pips.appendChild(p); }
      }
      pips.classList.toggle('recargando', v.recargando);
      [...pips.children].forEach((p, i) => p.classList.toggle('vacio', i >= v.cartuchos));
      if (etiquetaDe) el.setAttribute('aria-label', etiquetaDe(v));
    },
    destruir() { el.remove(); },
  };
}
