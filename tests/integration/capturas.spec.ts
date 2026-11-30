// Genera las capturas de docs/capturas/ (414×896, iPhone 11) llevando el juego a cada situación con el hook.
// Las situaciones se preparan con el estado del hook (carne, monedas, carta) para no depender de horas de juego:
// la corrida de verdad está en partida.spec.ts.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, layout, open, snap, start, wait, walkTo } from './ayuda';

test.use(IPHONE_11);
// Las capturas van a CAPTURAS_DIR (por omisión test-results/, que no se versiona).
const DIR = process.env.CAPTURAS_DIR ?? 'test-results/capturas';
mkdirSync(DIR, { recursive: true });
const shot = (name: string) => `${DIR}/${name}.png`;

test('captura 1: el inicio', async ({ page }) => {
  const errors = await open(page, 'manual=1&seed=7');
  await wait(page, 1);
  await page.screenshot({ path: shot('1-inicio') });
  expect(errors).toEqual([]);
});

test('captura 2: jugando en el bosque con la leña a la espalda', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  const s = await snap(page);
  const tree = s.trees.filter(t => t.zone === 1).sort((a, b) => b.y - a.y)[0];
  await walkTo(page, tree.x - 14, tree.y + 6);
  await wait(page, 80);
  await wait(page, 40);
  await page.evaluate(() => { (window.game!.state as { carry: string[] }).carry.push('wood', 'wood', 'wood', 'wood'); });
  await wait(page, 20);
  await page.screenshot({ path: shot('2-bosque-pila') });
  expect((await snap(page)).carry.length).toBeGreaterThanOrEqual(4);
});

test('captura 3: el mostrador con la fila', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { carry: string[]; spawnT: number };
    st.carry.push('wood', 'wood', 'wood', 'wood');
    st.spawnT = 0;
  });
  await wait(page, 60 * 9); // llegan clientes hasta llenar la fila
  await walkTo(page, layout.counter.stand_x, layout.counter.stand_y);
  await wait(page, 40);
  await page.screenshot({ path: shot('3-mostrador-fila') });
  expect((await snap(page)).customers.length).toBeGreaterThanOrEqual(3);
});

test('captura 4: un círculo de compra llenándose', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { coins: number; carry: string[] };
    st.coins = 9;
    st.carry.push('wood', 'wood');
  });
  await walkTo(page, layout.upgrade_circles.mochila[0], layout.upgrade_circles.mochila[1], 2);
  await wait(page, 30);
  await page.screenshot({ path: shot('4-circulo-compra') });
  const s = await snap(page);
  expect(s.upgrades.bought).toEqual([]);
});

test('captura 5: una carta abierta', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { cards: { found: number[]; loot: { id: number; x: number; y: number } | null }; player: { x: number; y: number } };
    st.cards.found = [1, 2];
    st.cards.loot = { id: 3, x: st.player.x, y: st.player.y };
  });
  await wait(page, 2);
  await expect(page.locator('.card-veil')).toBeVisible();
  await expect(page.locator('.card-veil')).toHaveAttribute('data-complete', 'true', { timeout: 30000 });
  await page.screenshot({ path: shot('5-carta') });
});

test('captura extra: carta con su objeto y diario', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { cards: { found: number[]; loot: { id: number; x: number; y: number } | null }; player: { x: number; y: number } };
    st.cards.found = [];
    st.cards.loot = { id: 1, x: st.player.x, y: st.player.y };
  });
  await wait(page, 2);
  await expect(page.locator('.card-veil')).toHaveAttribute('data-complete', 'true', { timeout: 30000 });
  await page.screenshot({ path: shot('6-carta-conejito') });
  await page.locator('.card-veil').click(); // el texto ya está completo: este toque cierra
  await expect(page.locator('.card-veil')).toBeHidden();
  await wait(page, 60); // la cuenta de tres puntos antes de seguir
  await page.getByRole('button', { name: /Diario/ }).click();
  await expect(page.locator('.diary')).toBeVisible();
  await page.screenshot({ path: shot('7-diario') });
});

test('captura extra: la zona 2 abierta y la cerca de "continuará"', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { upgrades: { bought: string[] }; player: { x: number; y: number } };
    st.upgrades.bought = ['mochila', 'hacha_hierro', 'vendedor', 'camino_z2'];
    st.player.x = 180; st.player.y = 560;
  });
  await walkTo(page, 180, 420, 3);
  await wait(page, 30);
  await page.screenshot({ path: shot('8-zona2-continuara') });
  expect((await snap(page)).player.y).toBeGreaterThan(400);
});

test('captura 9: el poste con sus marcas y el texto al acercarse', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await walkTo(page, layout.pole.x + 14, layout.pole.y + 6, 2);
  await wait(page, 30);
  await page.screenshot({ path: shot('9-poste') });
  expect((await snap(page)).player.x).toBeGreaterThan(layout.pole.x);
});

test('captura 10: la clienta de la bufanda deja una moneda y no se lleva leña', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(({ x0, y }) => {
    const st = window.game!.state as { customers: unknown[]; spawnT: number; stock: Record<string, number> };
    st.spawnT = 1e9;
    st.stock = { wood: 2 };
    st.customers = [{ id: 900, x: x0, y, cat: 'firewood', wants: 0, served: 0, phase: 'waiting', variant: 0, scarf: true, face: -1, patience: 40, patienceMax: 40, opened: false, serving: false, angry: false, spent: 0 }];
  }, { x0: layout.queue.x0, y: layout.queue.y });
  await walkTo(page, layout.counter.stand_x, layout.counter.stand_y, 2);
  await wait(page, 20);
  await page.screenshot({ path: shot('10-bufanda') });
  await wait(page, 120);
  const s = await snap(page);
  expect((await page.evaluate(() => (window.game!.state as { stock: Record<string, number> }).stock.wood))).toBe(2); // no se llevó leña
  expect(s.stats.sales).toBe(0);
  expect(s.coins + s.groundCoins).toBeGreaterThan(0); // dejó su moneda
});

// ---- Capturas de la v2: zonas, celebración, rush, pausa, empleados, leñera, escopeta y cabaña ----------------------------
import { balance } from './ayuda';

type Ups = { id: string; zone: number; kind: string }[];
/** Mejoras que ya tendría quien abrió la zona `z`: todo lo anterior y el camino que la abre. */
const compradas = (z: number): string[] => {
  const ups = (balance.upgrades as Ups).filter(u => u.zone < z && u.kind !== 'combat' && u.kind !== 'loop').map(u => u.id);
  if (z >= 2) ups.push(`camino_z${z}`);
  return [...new Set(ups)];
};
/** Pone el juego en la etapa de la zona `z` y al jugador junto a un árbol de esa zona. */
async function irAZona(page: import('@playwright/test').Page, z: number): Promise<void> {
  await page.evaluate(({ z, bought }) => {
    const st = window.game!.state as { world: { deepest: number }; upgrades: { bought: string[] }; coins: number; carry: string[];
      player: { x: number; y: number }; trees: { x: number; y: number; alive: boolean; zone: number }[]; cards: { found: number[] } };
    st.world.deepest = z; st.upgrades.bought = bought; st.coins = 40 * z * z; st.carry = ['wood', 'wood', 'wood'];
    st.cards.found = Array.from({ length: Math.min(14, z * 3) }, (_, i) => i + 1);
    const t = st.trees.filter(t => t.alive && t.zone === z).sort((a, b) => b.y - a.y)[Math.floor(st.trees.length / 40)] ?? st.trees.find(t => t.zone === z)!;
    st.player.x = t.x + 22; st.player.y = t.y + 18;
  }, { z, bought: compradas(z) });
  await wait(page, 120); // que pase el polvo de las cercas que caen al abrir zonas
}

for (const z of [1, 2, 3, 4, 5]) {
  test(`v2: zona ${z} con su color y su HUD`, async ({ page }) => {
    const errors = await open(page, 'manual=1&seed=7');
    await start(page);
    await irAZona(page, z);
    await page.screenshot({ path: shot(`v2-zona${z}`) });
    expect(errors).toEqual([]);
  });
}

test('v2: la celebración al abrir una zona', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await irAZona(page, 3);
  await page.evaluate(() => { const s = window.game!.state as { mode: string; celebration: unknown }; s.mode = 'zone'; s.celebration = { zone: 3, t: 0 }; });
  await wait(page, 100);
  await page.screenshot({ path: shot('v2-celebracion-a') });
  expect(await page.evaluate(() => window.game!.scene)).toBe('zone');
  await wait(page, 90);
  await page.screenshot({ path: shot('v2-celebracion-b') });
});

test('v2: la hora pico con fila, paciencia y combo', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const s = window.game!.state as { stats: { sales: number }; t: number; rush: { nextAt: number }; stock: Record<string, number>; coins: number };
    s.stats.sales = 3; s.rush.nextAt = 0; s.stock = { wood: 40 }; s.coins = 30;
  });
  await walkTo(page, layout.counter.stand_x, layout.counter.stand_y, 2);
  await wait(page, 30);
  await page.screenshot({ path: shot('v2-rush-aviso') });
  // El jugador se aleja del mostrador para que la fila crezca y se vean las barras de paciencia.
  await page.evaluate(() => { const s = window.game!.state as { player: { y: number }; combo: { n: number; t: number; best: number } }; s.player.y -= 160; s.combo = { n: 4, t: 1, best: 4 }; });
  await wait(page, 60 * 4 + 30);
  await page.screenshot({ path: shot('v2-rush-activo') });
  expect(await page.evaluate(() => (window.game!.state as { rush: { phase: string } }).rush.phase)).toBe('active');
  expect((await snap(page)).customers.length).toBeGreaterThanOrEqual(2);
});

test('v2: la pausa de verdad y la cuenta al seguir', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await irAZona(page, 2);
  await page.getByRole('button', { name: 'Pausa' }).click();
  await wait(page, 5);
  await page.screenshot({ path: shot('v2-pausa-menu') });
  await page.getByRole('button', { name: 'Seguir' }).click();
  await wait(page, 25);
  await page.screenshot({ path: shot('v2-pausa-cuenta') });
  expect(await page.evaluate(() => window.game!.scene)).toBe('resume');
});

test('v2: la leñera llena y los empleados trabajando', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await irAZona(page, 3);
  await page.evaluate(() => {
    const s = window.game!.state as { stock: Record<string, number>; upgrades: { bought: string[] } };
    s.stock = { wood: 45 }; s.upgrades.bought.push('vendedor', 'lenador', 'cazador', 'cajera');
  });
  await walkTo(page, layout.counter.lenera_x + 30, layout.counter.lenera_y + 10, 2);
  await wait(page, 30);
  await page.screenshot({ path: shot('v2-lenera') });
  await wait(page, 60 * 12);
  const e = await page.evaluate(() => (window.game!.state as { employees: { kind: string; x: number; y: number; phase: string }[] }).employees);
  expect(e.length).toBeGreaterThan(0);
  const w = e.find(x => x.phase === 'work' && x.kind === 'lenador') ?? e[0];
  await page.evaluate(({ x, y }) => { const p = (window.game!.state as { player: { x: number; y: number } }).player; p.x = x + 30; p.y = y + 24; }, w);
  await wait(page, 3);
  await page.screenshot({ path: shot('v2-empleados') });
});

test('v2: el círculo de la escopeta con su texto y la cabaña', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await irAZona(page, 5);
  const c = layout.upgrade_circles.escopeta;
  await page.evaluate(({ x, y }) => {
    const s = window.game!.state as { player: { x: number; y: number }; coins: number };
    s.coins = 900; s.player.x = x + 4; s.player.y = y + 34;
  }, { x: c[0], y: c[1] });
  await wait(page, 30);
  await page.screenshot({ path: shot('v2-escopeta-circulo') });
  const k = layout.upgrade_circles.cabana;
  await page.evaluate(({ x, y }) => {
    const s = window.game!.state as { player: { x: number; y: number }; upgrades: { bought: string[] }; arena: { deaths: number } };
    s.arena.deaths = 3; s.upgrades.bought.push('escopeta');
    s.player.x = x - 4; s.player.y = y + 40;
  }, { x: k[0], y: k[1] });
  await wait(page, 30);
  await page.screenshot({ path: shot('v2-cabana-circulo') });
  await page.evaluate(() => { (window.game!.state as { upgrades: { bought: string[] } }).upgrades.bought.push('cabana'); });
  await wait(page, 10);
  await page.screenshot({ path: shot('v2-cabana') });
});
