// Escena final: el reloj de los pasos y lo que el mundo deja de hacer. Lógica pura (sin Phaser ni DOM).
// Los pasos, sus duraciones y sus banderas salen de data/textos.json (final.pasos) vía pasosFinal().
// Punto de entrada: iniciarFinal() de arena.ts (al cerrar la carta que entrega el jefe); aquí corre el reloj.
import { pasosFinal, type PasoFinal } from './narrativa/final';
import type { GameData, State } from './tipos';

/** Paso, después del último, en el que se ven los créditos. */
export function pasoCreditos(): number {
  return pasosFinal().length;
}

/** Banderas del mundo ahora mismo: las del paso en curso, o todas encendidas si la partida ya terminó. */
export function banderasFinal(state: State): Omit<PasoFinal, 'id' | 'ms'> | null {
  if (state.arena.terminado) return { sinSaludo: true, nieve: true, sinRebrote: true, sinNiebla: true };
  if (!state.final) return null;
  const p = pasosFinal()[state.final.paso];
  return p ?? { sinSaludo: true, nieve: true, sinRebrote: true, sinNiebla: true };
}

/** Id del paso en curso ('creditos' después del último); null si no hay escena. */
export function pasoActual(state: State): string | null {
  if (!state.final) return null;
  return pasosFinal()[state.final.paso]?.id ?? 'creditos';
}

/** Índice de un paso por su id (-1 si no existe). */
export function indicePaso(id: string): number {
  return pasosFinal().findIndex(p => p.id === id);
}

/** Progreso 0 a 1 dentro del paso en curso (0 si no hay escena o el paso lo dicta el jugador). */
export function progresoPaso(state: State): number {
  if (!state.final) return 0;
  const p = pasosFinal()[state.final.paso];
  const ms = p ? p.ms : 0;
  return ms > 0 ? Math.min(1, state.final.ms / ms) : 0;
}

/** Al despertar de la escena el jugador está junto a la lumbre del puesto (la salida de la base). */
function alDespertar(state: State, data: GameData): void {
  state.player.x = data.layout.player.start[0];
  state.player.y = data.layout.player.start[1];
  state.player.face = 1;
  state.player.moving = false;
}

/** Cierra la escena: la partida queda marcada como terminada y el jugador vuelve al mundo en su estado final. */
function terminar(state: State, data: GameData): void {
  state.final = null;
  state.arena.terminado = true;
  state.mode = 'play';
  alDespertar(state, data);
  state.customers = [];
  state.events.push({ t: 'final_fin' });
}

/** Un paso de reloj de la escena (mode 'final'). Los pasos de ms 0 solo los cruza empezarFinal. */
export function avanzarFinal(state: State, data: GameData, dt: number): void {
  const f = state.final;
  if (!f || state.mode !== 'final') return;
  const pasos = pasosFinal();
  const fin = pasos.length;
  const L = data.layout.ui.final;
  f.ms += dt * 1000;
  const dur = f.paso >= fin ? L.creditos_s * 1000 : pasos[f.paso].ms;
  const id = pasoActual(state);
  if (f.paso === 0 && dur === 0) { f.paso = Math.max(1, indicePaso('blanco')); f.ms = 0; state.events.push({ t: 'final_paso', id: pasoActual(state) ?? 'blanco' }); return; }
  if (id === 'sur') {
    // El jugador camina por el camino: la cámara lo sigue y el grupo va a su lado (se dibuja en src/render/final.ts).
    const y0 = data.layout.player.start[1];
    state.player.x = data.layout.path.x;
    state.player.y = y0 + L.camina_px * Math.min(1, f.ms / dur);
    state.player.moving = true;
    state.player.face = 1;
  }
  if (f.ms < dur) return;
  f.ms -= dur;
  if (f.paso >= fin) { terminar(state, data); return; }
  f.paso++;
  state.player.moving = false;
  if (f.paso >= fin) { state.events.push({ t: 'final_paso', id: 'creditos' }); return; }
  if (pasos[f.paso].id === 'despertar_silencio') alDespertar(state, data);
  state.events.push({ t: 'final_paso', id: pasos[f.paso].id });
}

