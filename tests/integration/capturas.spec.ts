// Genera las capturas de docs/capturas/ (414×896, iPhone 11) llevando el juego a cada situación con el hook.
// Las situaciones se preparan con el estado del hook (carne, monedas, carta) para no depender de horas de juego:
// la corrida de verdad está en partida.spec.ts.
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, layout, open, snap, start, wait, walkTo } from './ayuda';

test.use(IPHONE_11);
mkdirSync('docs/capturas', { recursive: true });
const shot = (name: string) => `docs/capturas/${name}.png`;

test('captura 1: el inicio', async ({ page }) => {
  const errors = await open(page, 'manual=1&seed=7');
  await wait(page, 1);
  await page.screenshot({ path: shot('1-inicio') });
  expect(errors).toEqual([]);
});

test('captura 2: jugando en el bosque con la pila a la espalda', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  const s = await snap(page);
  const tree = s.trees.filter(t => t.zone === 1).sort((a, b) => b.y - a.y)[0];
  await walkTo(page, tree.x - 14, tree.y + 6);
  await wait(page, 80);
  const rabbit = (await snap(page)).animals.find(a => a.kind === 'rabbit' && a.zone === 1)!;
  await walkTo(page, rabbit.x, rabbit.y + 6, 20);
  await wait(page, 6);
  await page.evaluate(() => { (window.game!.state as { carry: string[] }).carry.push('meat_rabbit', 'wood', 'meat_deer'); });
  await wait(page, 20);
  await page.screenshot({ path: shot('2-bosque-pila') });
  expect((await snap(page)).carry.length).toBeGreaterThan(2);
});

test('captura 3: el mostrador con la fila', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { carry: string[]; spawnT: number };
    st.carry.push('meat_rabbit', 'meat_rabbit', 'meat_deer', 'wood');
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

test('captura extra: carta con conejito y diario', async ({ page }) => {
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
  await page.locator('.hud button.pill').first().click();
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

test('captura 10: la clienta de la bufanda deja una moneda y no se lleva carne', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(({ x0, y }) => {
    const st = window.game!.state as { customers: unknown[]; spawnT: number; nextCustomerId: number; counter: { meat: string[] } };
    st.spawnT = 1e9;
    st.counter.meat = ['meat_rabbit', 'meat_rabbit'];
    st.customers = [{ id: 900, x: x0, y, wants: 0, served: 0, phase: 'waiting', variant: 0, scarf: true, face: -1 }];
  }, { x0: layout.queue.x0, y: layout.queue.y });
  await walkTo(page, layout.counter.stand_x, layout.counter.stand_y, 2);
  await wait(page, 20);
  await page.screenshot({ path: shot('10-bufanda') });
  await wait(page, 120);
  const s = await snap(page);
  expect(s.counter.meat.length).toBe(2); // no se llevó carne
  expect(s.stats.sales).toBe(0);
});
