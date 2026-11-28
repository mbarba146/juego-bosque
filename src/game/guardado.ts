// Guardado: serializar y deserializar el estado completo (clave bosque.save.v1, design/ux.md §5).
import type { State } from './tipos';

export const SAVE_KEY = 'bosque.save.v1';
export const SAVE_BACKUP_KEY = 'bosque.save.backup';
export const SAVE_VERSION = 1;

/** Texto JSON de la partida. Los eventos pendientes del paso son efímeros y no se guardan. */
export function serialize(state: State): string {
  return JSON.stringify({ version: SAVE_VERSION, state: { ...state, events: [] } });
}

const NUM_KEYS = ['t', 'tick', 'seed', 'rng', 'coins', 'groundCoins', 'nextCustomerId', 'spawnT', 'spawned', 'idleT'] as const;

/** Devuelve el estado guardado, o null si el texto está dañado o es de otra versión. */
export function deserialize(text: string): State | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as { version?: unknown; state?: unknown };
  if (obj.version !== SAVE_VERSION || typeof obj.state !== 'object' || obj.state === null) return null;
  const s = obj.state as Record<string, unknown>;
  for (const k of NUM_KEYS) if (typeof s[k] !== 'number' || !Number.isFinite(s[k] as number)) return null;
  for (const k of ['player', 'counter', 'upgrades', 'cards', 'stats', 'settings']) {
    if (typeof s[k] !== 'object' || s[k] === null) return null;
  }
  for (const k of ['carry', 'customers', 'trees', 'animals']) if (!Array.isArray(s[k])) return null;
  const state = s as unknown as State;
  state.events = [];
  if (state.mode !== 'play' && state.mode !== 'card' && state.mode !== 'diary') return null;
  if (state.mode === 'diary') state.mode = 'play';
  return state;
}
