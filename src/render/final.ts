// Capa DOM de la escena final: velo blanco en escalones, última línea y créditos. Solo lee el estado; no decide nada.
import './final.css';
import { pasoActual, progresoPaso } from '../game/final';
import { textos } from '../game/narrativa/textos';
import type { GameData, State } from '../game/tipos';

/** Escalón del velo (0 a 4) según el paso y su progreso p (0 a 1). Los 4 escalones son los de la pantalla de caída. */
export function escalonVelo(id: string | null, p: number): number {
  const sube = (x: number): number => Math.min(4, Math.max(1, Math.ceil(x * 4)));
  switch (id) {
    case 'blanco': return sube(p);
    case 'despertar_silencio': return Math.max(0, 4 - Math.floor(p * 5));
    case 'sur': return p < 0.6 ? 0 : sube((p - 0.6) / 0.4);
    case 'ultima_linea':
    case 'creditos': return 4;
    default: return 0;
  }
}

export interface CapaFinal {
  update(state: State): void;
}

export function crearCapaFinal(app: HTMLElement, data: GameData): CapaFinal {
  const velo = document.createElement('div');
  velo.className = 'final-velo';
  velo.hidden = true;
  const linea = document.createElement('p');
  linea.className = 'final-linea';
  linea.textContent = textos().final.ultima_linea;
  const cred = document.createElement('p');
  cred.className = 'final-credito';
  cred.textContent = data.layout.ui.final.creditos.join(' · ');
  velo.append(linea, cred);
  app.appendChild(velo);
  let ultimo = '';
  return {
    update(state) {
      const id = pasoActual(state);
      const en = state.mode === 'final';
      app.classList.toggle('en-final', en);
      const esc = en ? escalonVelo(id, progresoPaso(state)) : 0;
      const texto = id === 'ultima_linea' ? 'linea' : id === 'creditos' ? 'creditos' : '';
      const marca = `${en}|${esc}|${texto}`;
      if (marca === ultimo) return;
      ultimo = marca;
      velo.hidden = !en;
      velo.dataset.escalon = String(esc);
      velo.dataset.texto = texto;
    },
  };
}
