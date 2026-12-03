// Guardados preparados por código para las pruebas de la arena (y para QA): se arman con la lógica real del juego
// (newState y serialize), se validan con deserialize y se meten en el localStorage antes de que arranque la página.
// Úsense con `?persist=1&scene=play` (con ?manual=1 el juego no carga ni guarda a menos que se pida persist).
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { deserialize, serialize } from '../../src/game/guardado';
import { newState } from '../../src/game/estado';
import { cargarConfig } from '../../src/game/combate/config';
import { cargarConfigOsos } from '../../src/game/osos/config';
import type { Balance, Carta, GameData, Layout, State } from '../../src/game/tipos';

const leer = (f: string) => JSON.parse(readFileSync(`data/${f}`, 'utf8'));

/** Datos reales del juego, leídos del disco (Playwright no importa JSON sin atributos). */
export const datos: GameData = {
  balance: leer('balance.json') as Balance,
  cartas: leer('cartas.json').cartas as Carta[],
  layout: leer('mundo_layout.json') as Layout,
  osos: cargarConfigOsos(leer('osos.json')),
  combate: cargarConfig(leer('combate.json')),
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

/** Con la escopeta y el paso a la zona 5 comprados (y lo anterior de la escalera), sin carga ni clientes, parado en `(x, y)` del mundo. */
export function conEscopeta(x: number, y: number, semilla = 7): State {
  const s = recienLlegadoZ5(semilla);
  s.stock = {};
  s.coins = 2000;
  s.player.x = x;
  s.player.y = y;
  s.monte.jugador.x = x;
  s.monte.jugador.y = y;
  return s;
}

/** En el refugio de la zona 5 (y = 940), con los osos en sus guaridas: la primera entrada al monte. */
export function enElRefugio(semilla = 7): State {
  return conEscopeta(172, 940, semilla);
}

/**
 * Dentro del monte, a `dist` px de la guarida del oso `id`. El guardado no lleva los osos ni su vida: para fijarla, la prueba
 * usa `window.game.__vidaOso(id, vida)` después de cargar. La vida del jugador y la entrada ya vista sí se guardan.
 */
export function frenteAlOso(id: 'pardo_a' | 'pardo_b' | 'cano' = 'pardo_a', dist = 80, semilla = 7): State {
  const s = conEscopeta(172, 940, semilla);
  const [gx, gy] = datos.osos.individuos.find(o => o.id === id)!.guarida;
  // Dentro de la franja de los osos: fuera de ella (y > y_max) no alertan y no atacan (`fueraMs`, oso.ts).
  const y = Math.min(gy + dist, datos.osos.monte.franja_osos.y_max - 8);
  s.player.x = gx;
  s.player.y = y;
  s.monte.jugador.x = gx;
  s.monte.jugador.y = y;
  s.monte.entradaVista = true;
  return s;
}

/** Igual que `frenteAlOso`, con 12 de vida (el corazón agrietado y la caída al primer golpe). */
export function conPocaVida(id: 'pardo_a' | 'pardo_b' | 'cano' = 'pardo_a', semilla = 7): State {
  const s = frenteAlOso(id, 60, semilla);
  s.monte.jugador.vida = 12;
  return s;
}

/**
 * El mismo guardado, escrito como lo hacía la v2: sin `monte` ni `seg`, con osos y jabalíes como animales y los árboles
 * antiguos y robles viejos de la zona 5 (igual que `hacerV2` de tests/unit/guardado_v3.test.ts).
 */
export function textoV2(s: State): string {
  const o = JSON.parse(serialize(s)) as { version: number; state: Record<string, any> };
  o.version = 2;
  const st = o.state;
  delete st.monte;
  for (const e of st.employees) delete e.seg;
  st.trees = st.trees.filter((t: { zone: number }) => t.zone !== 5);
  st.animals = st.animals.filter((a: { zone: number; kind: string }) => a.zone !== 5 && !(a.zone === 4 && a.kind === 'boar'));
  let id = 100;
  const arbol = (kind: string, x: number, y: number) => ({ id: id++, kind, x, y, hp: 28, alive: true, respawnT: 0, zone: 5, variant: 0 });
  st.trees.push(arbol('ancient', 310, 890), arbol('ancient', 120, 700), arbol('ancient', 200, 800), arbol('oak', 60, 760));
  const bicho = (kind: string, zone: number, x: number, y: number) => ({
    id: id++, kind, x, y, homeX: x, homeY: y, hp: 12, alive: true, respawnT: 0, fleeT: 0, fx: 0, fy: 0, face: 1, zone, stunCd: 0,
  });
  st.animals.push(bicho('bear', 5, 100, 650), bicho('bear', 5, 220, 820), bicho('boar', 5, 40, 600), bicho('boar', 4, 90, 1100));
  return JSON.stringify(o);
}

/** Deja un texto de guardado (v2 o v3) en el localStorage antes de que cargue la página. */
export async function cargarTexto(page: Page, t: string): Promise<void> {
  await page.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, ['bosque.save.v2', t] as const);
}
