// HUD del combate (ux-v2 §4.4 con la decisión 20): rayas del jefe, vida, stamina en segmentos y cartuchos.
import { rayasAncho, rayasSegmentos } from '../rayas';
import { vidaCritica, vistaARayas, type VistaCombate } from './vista';

export interface HudCombate {
  pintar(v: VistaCombate): void;
}

const NS = 'http://www.w3.org/2000/svg';

function svgIcono(clase: string, d: string, viewBox: string, extra?: string): SVGElement {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', clase);
  s.setAttribute('viewBox', viewBox);
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', d);
  s.appendChild(p);
  if (extra) {
    const g = document.createElementNS(NS, 'path');
    g.setAttribute('d', extra);
    g.setAttribute('class', 'grieta');
    s.appendChild(g);
  }
  return s;
}

export function crearHud(root: HTMLElement, rayasTotal: number, onPausa: () => void): HudCombate {
  const hud = document.createElement('div');
  hud.className = 'cb-hud';

  const fase = document.createElement('div');
  fase.className = 'cb-fase';

  // Barra del jefe: una línea SVG por raya, en manojos de cinco (geometría de src/ui/rayas.ts).
  const barra = document.createElement('div');
  barra.className = 'cb-jefe';
  barra.setAttribute('role', 'progressbar');
  barra.setAttribute('aria-valuemin', '0');
  barra.setAttribute('aria-valuemax', String(rayasTotal));
  const sv = document.createElementNS(NS, 'svg');
  const w = rayasAncho(rayasTotal);
  sv.setAttribute('viewBox', `-2 -1 ${w} 12`);
  sv.setAttribute('preserveAspectRatio', 'none');
  sv.setAttribute('aria-hidden', 'true');
  const lineas = rayasSegmentos(rayasTotal).map(r => {
    const l = document.createElementNS(NS, 'line');
    l.setAttribute('x1', String(r.x1)); l.setAttribute('y1', String(r.y1));
    l.setAttribute('x2', String(r.x2)); l.setAttribute('y2', String(r.y2));
    sv.appendChild(l);
    return l;
  });
  barra.appendChild(sv);

  // Fila: vida, stamina, cartuchos.
  const fila = document.createElement('div');
  fila.className = 'cb-fila';
  const vida = document.createElement('div');
  vida.className = 'cb-vida';
  const corazon = svgIcono('cb-corazon', 'M12 21 3 12a5.5 5.5 0 0 1 9-6 5.5 5.5 0 0 1 9 6z', '0 0 24 24', 'M12 6l-2 5 3 2-2 6');
  const bv = document.createElement('div');
  bv.className = 'cb-barra-vida';
  const rv = document.createElement('div');
  rv.className = 'cb-relleno-vida';
  bv.appendChild(rv);
  vida.append(corazon, bv);

  const stamina = document.createElement('div');
  stamina.className = 'cb-stamina';
  stamina.appendChild(svgIcono('cb-rayo', 'M13 1 3 14h7l-2 9 11-14h-7z', '0 0 22 24'));
  const segs: HTMLElement[] = [];
  const pips = document.createElement('div');
  pips.className = 'cb-pips cb-cartuchos';
  pips.setAttribute('aria-hidden', 'true');
  fila.append(vida, stamina, pips);
  // Pausa: botón vacío de 44 pt (su ícono de dos barras lo dibuja la hoja de estilos); los cartuchos tienen el suyo.
  const pausa = document.createElement('button');
  pausa.type = 'button';
  pausa.className = 'cb-pausa';
  pausa.setAttribute('aria-label', 'Pausa');
  pausa.addEventListener('click', e => { e.preventDefault(); onPausa(); });
  hud.append(fase, barra, fila, pausa);
  root.appendChild(hud);

  let ultimas = '';
  return {
    pintar(v) {
      if (fase.textContent !== v.fase) fase.textContent = v.fase;
      barra.setAttribute('aria-valuenow', String(v.rayasJefe));
      barra.setAttribute('aria-valuetext', v.fase);
      const rayas = vistaARayas(v);
      const firma = rayas.map(r => `${r.estado[0]}${r.opacidad.toFixed(2)}`).join('');
      if (firma !== ultimas) {
        ultimas = firma;
        lineas.forEach((l, i) => {
          const r = rayas[i];
          l.setAttribute('class', r.estado === 'vacia' ? 'vacia' : '');
          l.setAttribute('stroke-opacity', r.estado === 'vacia' ? '' : String(r.opacidad));
          if (r.estado === 'vacia') l.removeAttribute('stroke-opacity');
        });
      }
      const f = v.vidaMax > 0 ? Math.min(1, Math.max(0, v.vida / v.vidaMax)) : 0;
      rv.style.setProperty('--vida', f.toFixed(3));
      vida.classList.toggle('critica', vidaCritica(v.vida, v.vidaMax));
      vida.setAttribute('role', 'meter');
      vida.setAttribute('aria-valuenow', String(v.vida));
      vida.setAttribute('aria-valuemax', String(v.vidaMax));
      while (segs.length < v.staminaMax) {
        const s = document.createElement('span');
        s.className = 'cb-seg';
        stamina.appendChild(s);
        segs.push(s);
      }
      segs.forEach((s, i) => s.style.setProperty('--llena', Math.min(1, Math.max(0, v.stamina - i)).toFixed(2)));
      if (pips.childElementCount !== v.cartuchosMax) {
        pips.textContent = '';
        for (let i = 0; i < v.cartuchosMax; i++) {
          const p = document.createElement('span');
          p.className = 'cb-pip';
          pips.appendChild(p);
        }
      }
      pips.classList.toggle('recargando', v.recargando);
      [...pips.children].forEach((p, i) => p.classList.toggle('vacio', i >= v.cartuchos));
    },
  };
}
