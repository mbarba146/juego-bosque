// Corrida guiada (?manual=1&seed=7): con el joystick del hook, tala, caza, vende y compra la mochila.
// También prueba el joystick táctil de verdad, la carta y el guardado.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, balance, layout, open, snap, start, wait, type Snap } from './ayuda';

test.use(IPHONE_11);

interface Resultado {
  pasos: number;
  coins: number;
  bought: string[];
  carry: string[];
  stats: { trees: number; animals: number; sales: number };
  found: number[];
  x: number;
  y: number;
}

/**
 * Un jugador automático que usa solo el joystick: tala hasta juntar la madera de la mochila, caza, vende
 * y se para en el círculo de la mochila. Corre dentro de la página para no pagar un viaje por paso.
 */
async function jugarHastaLaMochila(page: Page): Promise<Resultado> {
  return page.evaluate(({ stand, circle, maxSteps, need, cap }) => {
    const g = window.game!;
    type S = { coins: number; carry: string[]; player: { x: number; y: number }; upgrades: { bought: string[] };
      trees: { x: number; y: number; alive: boolean; zone: number }[];
      animals: { kind: string; x: number; y: number; alive: boolean; zone: number }[];
      stats: { trees: number; animals: number; sales: number }; cards: { found: number[]; open: number | null }; mode: string; tick: number };
    const st = (): S => g.state as S;
    const nearest = <T extends { x: number; y: number }>(list: T[]): T | undefined => {
      const p = st().player;
      return list.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    };
    let n = 0;
    for (; n < maxSteps; n++) {
      const s = st();
      if (s.mode === 'card') { g.step(1, true); break; } // una carta pausa el juego: se devuelve el control para leerla
      if (s.upgrades.bought.includes('mochila')) break;
      const wood = s.carry.filter(i => i === 'wood').length;
      const meat = s.carry.length - wood;
      const room = cap - s.carry.length;
      let target: { x: number; y: number } | undefined;
      if (s.coins >= need.coins && wood >= need.wood) target = { x: circle[0], y: circle[1] };
      else if (meat > 0 && (meat >= 3 || wood >= need.wood || room <= 1)) target = { x: stand[0], y: stand[1] };
      else if (wood < need.wood && room >= 3) target = nearest(s.trees.filter(t => t.alive && t.zone === 1));
      else if (room >= 1) target = nearest(s.animals.filter(a => a.alive && a.zone === 1 && a.kind === 'rabbit')) ?? { x: stand[0], y: stand[1] };
      else target = { x: stand[0], y: stand[1] };
      const p = s.player;
      const d = target ? Math.hypot(target.x - p.x, target.y - p.y) : 0;
      if (target && d > 12) g.joystick((target.x - p.x) / d, (target.y - p.y) / d);
      else g.joystick(0, 0);
      g.step(1, false);
    }
    g.joystick(0, 0);
    g.step(1, true);
    const s = st();
    return { pasos: n, coins: s.coins, bought: s.upgrades.bought, carry: s.carry, stats: s.stats, found: s.cards.found, x: s.player.x, y: s.player.y };
  }, { stand: [layout.counter.stand_x, layout.counter.stand_y], circle: layout.upgrade_circles.mochila, maxSteps: 60 * 60 * 6, need: { coins: balance.upgrades[0].coins, wood: balance.upgrades[0].wood }, cap: balance.player.carry_capacity });
}

/** Juega, y cada vez que cae una carta la lee con toques de verdad, hasta comprar la mochila. */
async function corrida(page: Page): Promise<Resultado> {
  let r = await jugarHastaLaMochila(page);
  for (let ronda = 0; ronda < 12 && !r.bought.includes('mochila'); ronda++) {
    const veil = page.locator('.card-veil');
    await expect(veil).toBeVisible();
    await page.waitForTimeout(500);
    await veil.click(); // completa el texto
    await page.waitForTimeout(500);
    await veil.click(); // cierra
    await expect(veil).toBeHidden();
    r = await jugarHastaLaMochila(page);
  }
  return r;
}

test('una corrida guiada tala, caza, vende y compra la mochila', async ({ page }) => {
  const errors = await open(page, 'manual=1&seed=7');
  await start(page);

  const r = await corrida(page);

  expect(r.bought).toContain('mochila');
  expect(r.stats.trees).toBeGreaterThanOrEqual(2);
  expect(r.stats.animals).toBeGreaterThanOrEqual(1);
  expect(r.stats.sales).toBeGreaterThanOrEqual(1);
  expect(r.found.length).toBeGreaterThanOrEqual(1); // la primera carta cae en la 4.ª acción
  expect(errors).toEqual([]);
});

test('la misma semilla repite exactamente la misma corrida', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  const primera = await corrida(page);

  await open(page, 'manual=1&seed=7');
  await start(page);
  const segunda = await corrida(page);

  expect(segunda).toEqual(primera);
});

test('el joystick táctil mueve al jugador y se suelta al levantar el dedo', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  const antes = await snap(page);

  await page.mouse.move(207, 700);
  await page.mouse.down();
  await page.mouse.move(207 + 50, 700, { steps: 4 });
  await wait(page, 30);
  const durante = await snap(page);
  await page.mouse.up();
  await wait(page, 30);
  const despues = await snap(page);

  expect(durante.player.x).toBeGreaterThan(antes.player.x + 10);
  expect(despues.player.x).toBeCloseTo(durante.player.x, 3); // soltó: ya no avanza
});

test('al recoger una carta se pausa el juego: un toque completa el texto y otro la cierra', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { cards: { loot: { id: number; x: number; y: number } | null }; player: { x: number; y: number } };
    st.cards.loot = { id: 1, x: st.player.x, y: st.player.y };
  });
  await wait(page, 2);
  expect(await page.evaluate(() => window.game!.scene)).toBe('card');
  const t0 = (await snap(page)).t;
  await wait(page, 120);
  expect((await snap(page)).t).toBe(t0); // pausado

  const veil = page.locator('.card-veil');
  await expect(veil).toHaveAttribute('data-complete', 'false'); // todavía escribiéndose
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toHaveAttribute('data-complete', 'true');
  await page.waitForTimeout(500);
  await veil.click();

  await expect(veil).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect((await snap(page)).cards.found).toEqual([1]);
});

test('el diario abre con el botón de cartas, pausa el juego y vuelve', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => { (window.game!.state as { cards: { found: number[] } }).cards.found = [1, 2]; });
  await wait(page, 1);

  await page.getByRole('button', { name: /Diario/ }).click();
  await expect(page.locator('.diary')).toBeVisible();
  expect(await page.evaluate(() => window.game!.scene)).toBe('diary');
  await expect(page.locator('.diary .slot.found')).toHaveCount(2);
  await expect(page.locator('.diary .slot.locked')).toHaveCount(13);

  await page.getByRole('button', { name: 'Volver' }).click();
  await expect(page.locator('.diary')).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
});

test('guarda al salir de la página y ofrece seguir al volver', async ({ page }) => {
  await open(page, 'seed=7');
  await page.locator('.title:not([hidden])').click();
  await page.evaluate(() => { (window.game!.state as { coins: number }).coins = 42; });
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));

  // El modo manual no guarda (determinismo); este es el modo normal, con el bucle en marcha.
  const crudo = await page.evaluate(() => localStorage.getItem('bosque.save.v1'));
  expect(crudo).not.toBeNull();
  expect(JSON.parse(crudo as string).version).toBe(1);

  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  await expect(page.locator('.title:not([hidden]) .title-tap')).toHaveText('Toca para seguir');
  expect(((await snap(page)) as Snap).coins).toBe(42);
});
