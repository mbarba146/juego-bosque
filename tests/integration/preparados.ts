// Guardados preparados por código para las pruebas de la arena (y para QA): se arman con la lógica real del juego
// (newState y serialize), se validan con deserialize y se meten en el localStorage antes de que arranque la página.
// Úsense con `?persist=1&scene=play` (con ?manual=1 el juego no carga ni guarda a menos que se pida persist).
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { deserialize, serialize } from '../../src/game/guardado';
import { newState } from '../../src/game/estado';
import type { Balance, Carta, GameData, Layout, State } from '../../src/game/tipos';

const leer = (f: string) => JSON.parse(readFileSync(`data/${f}`, 'utf8'));

/** Datos reales del juego, leídos del disco (Playwright no importa JSON sin atributos). */
export const datos: GameData = {
  balance: leer('balance.json') as Balance,
  cartas: leer('cartas.json').cartas as Carta[],
  layout: leer('mundo_layout.json') as Layout,
};

const COMBATE = (id: string): boolean => typeof datos.balance.upgrades.find(u => u.id === id)?.effect.combat_upgrade === 'string';

/** Recién llegado a Z5 con todo lo de la economía comprado, la carta de la puerta leída y la entrada lista para pagar. */
export function recienLlegadoZ5(semilla = 7): State {
  const s = newState(datos, semilla);
  s.trees = [];
  s.animals = [];
  s.customers = [];
  s.spawnT = 1e9;
  s.rush.nextAt = 1e9;
  s.upgrades.bought = datos.balance.upgrades
    .filter(u => u.id !== 'cabana' && !COMBATE(u.id) && (u.requires_arena_deaths ?? 0) === 0)
    .map(u => u.id);
  s.world.deepest = 5;
  s.cards.found = Array.from({ length: 14 }, (_, i) => i + 1);
  s.coins = 5000;
  const e = datos.balance.arena.entry.items;
  s.stock = { wood: e.firewood_any + 10, wood_ancient: e.wood_ancient, meat_bear: e.meat_bear };
  const [x, y] = datos.layout.landmarks.arena_circle;
  s.player.x = x;
  s.player.y = y + 20;
  return s;
}

/** Igual, con la entrada ya pagada (la puerta abierta). */
export function conEntradaPagada(semilla = 7): State {
  const s = recienLlegadoZ5(semilla);
  s.stock = {};
  s.arena.paid = true;
  return s;
}

/** Con `n` caídas hechas y la entrada sin pagar (la que sigue al despertar). */
export function conCaidas(n = 3, semilla = 7): State {
  const s = recienLlegadoZ5(semilla);
  s.arena.deaths = n;
  return s;
}

/** El texto que se guarda; falla si el juego no lo aceptaría (así un guardado mal armado no pasa por "partida nueva"). */
export function texto(s: State): string {
  const t = serialize(s);
  if (!deserialize(t, datos)) throw new Error('el guardado preparado no pasa la validación del juego');
  return t;
}

/** Deja el guardado en el localStorage antes de que cargue la página. */
export async function cargarGuardado(page: Page, s: State): Promise<void> {
  const t = texto(s);
  await page.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, ['bosque.save.v2', t] as const);
}
