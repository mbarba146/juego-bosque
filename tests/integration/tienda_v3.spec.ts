// Tira de la tienda (plan-v3 §1b): visible, sin pisar la fila 1, con sus estados y oculta en la celebración y la arena.
import { expect, test, type Page } from '@playwright/test';
import { carpetaCapturas, open, start, wait } from './ayuda';

const CAPTURAS = carpetaCapturas('tienda');
const TAMANOS = [{ width: 414, height: 896 }, { width: 414, height: 715 }];

/** Pone `n` clientes en la fila: la mitad pide leña y la otra carne, con la paciencia indicada y el almacén vacío. */
async function llenarFila(page: Page, n: number, paciencia: number): Promise<void> {
  await page.evaluate(({ n, paciencia }) => {
    const s = window.game!.state as any;
    const base = s.customers[0] ?? null;
    s.customers.length = 0;
    for (let i = 0; i < n; i++) {
      s.customers.push({ ...(base ?? { id: 900, variant: 0, face: 1, x: 0, y: 0, served: 0, scarf: false }), id: 900 + i, phase: 'waiting', scarf: false, served: 0, wants: 3, cat: i % 2 ? 'meat' : 'firewood', patience: paciencia * 30, patienceMax: 30, x: 200, y: 300 });
    }
    for (const k of Object.keys(s.stock)) s.stock[k] = 0;
    s.carry.length = 0;
    s.rush.phase = 'active'; s.rush.t = 1;
  }, { n, paciencia });
  await wait(page, 1);
}

const cajas = (page: Page) => page.evaluate(() => {
  const r = (q: string) => { const e = document.querySelector(q) as HTMLElement | null; if (!e) return null; const b = e.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, vis: getComputedStyle(e).visibility, op: getComputedStyle(e).opacity }; };
  return { hud: r('.hud'), hud2: r('.hud2'), tira: r('.tira'), jugador: null };
});

for (const tam of TAMANOS) {
  test(`la tira con hora pico y 10 en fila a ${tam.width}x${tam.height}`, async ({ page }) => {
    await page.setViewportSize(tam);
    const errors = await open(page, 'manual=1&seed=7');
    await start(page);
    await wait(page, 30);
    await llenarFila(page, 10, 0.9);
    const tira = page.locator('.tira');
    await expect(tira).toBeVisible();
    await expect(tira).toHaveAttribute('role', 'status');
    await expect(tira).toHaveAttribute('data-nivel', 'falta');
    expect(await tira.getAttribute('aria-label')).toMatch(/^Tienda: 10 en fila\. Falta .+ \d+, .+ \d+$/);
    const c = await cajas(page);
    expect(c.tira!.bottom).toBeLessThan(100);
    expect(c.tira!.top).toBeGreaterThanOrEqual(c.hud!.bottom - 1); // no pisa la fila 1
    expect(c.tira!.right - c.tira!.left).toBeLessThanOrEqual(200);
    expect(await page.locator('.hud2 .pill:visible').first().getAttribute('class')).toContain('tira');
    await page.screenshot({ path: `${CAPTURAS}/falta_${tam.width}x${tam.height}.png` });

    await llenarFila(page, 10, 0.4);
    await expect(tira).toHaveAttribute('data-nivel', 'urge');
    await page.screenshot({ path: `${CAPTURAS}/urge_${tam.width}x${tam.height}.png` });
    await llenarFila(page, 10, 0.1);
    await expect(tira).toHaveAttribute('data-nivel', 'critico');
    await page.screenshot({ path: `${CAPTURAS}/critico_${tam.width}x${tam.height}.png` });
    // G1: con 12 de cada categoría y nivel crítico el contenido cabe en la píldora y no invade a la vecina.
    await page.evaluate(() => { const e = document.querySelector('.tira') as HTMLElement; e.querySelectorAll('.falta .num').forEach(n => { n.textContent = '×12'; }); });
    const cab = await page.evaluate(() => {
      const t = document.querySelector('.tira') as HTMLElement;
      const sig = t.nextElementSibling && !(t.nextElementSibling as HTMLElement).hidden ? (t.nextElementSibling as HTMLElement).getBoundingClientRect().left : Infinity;
      return { sw: t.scrollWidth, cw: t.clientWidth, right: t.getBoundingClientRect().right, sig };
    });
    expect(cab.sw).toBeLessThanOrEqual(cab.cw);
    expect(cab.right).toBeLessThan(cab.sig - 4 + 0.5);

    await page.evaluate(() => { const s = window.game!.state as any; s.customers.length = 0; });
    await wait(page, 1);
    await expect(tira).toHaveAttribute('data-nivel', 'ok');
    await expect(tira.locator('.ok')).toBeVisible();
    await page.screenshot({ path: `${CAPTURAS}/ok_${tam.width}x${tam.height}.png` });
    expect(errors).toEqual([]);
  });
}

test('la tira existe en las zonas 1 a 5 y en pausa, y se oculta en la celebración y en la arena', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  await start(page);
  await wait(page, 30);
  const tira = page.locator('.tira');
  // Se lleva al jugador por el mapa (de la base a la zona 5); la tira no depende de la zona.
  for (const y of [1500, 2300, 3200, 4200, 5200]) {
    await page.evaluate(yy => { const s = window.game!.state as any; s.player.y = yy; }, y);
    await wait(page, 1);
    await expect(tira).toBeVisible();
  }
  await page.getByRole('button', { name: 'Pausa' }).click();
  await wait(page, 1);
  await expect(tira).toBeVisible();
  await page.getByRole('button', { name: 'Seguir' }).click();
  await wait(page, 90);
  await page.evaluate(() => { const s = window.game!.state as any; s.mode = 'zone'; s.celebration = { zone: 3, t: 0 }; });
  await wait(page, 2);
  await expect(tira).toBeHidden();
  await page.evaluate(() => { const s = window.game!.state as any; s.mode = 'play'; s.celebration = null; });
  await wait(page, 2);
  await expect(tira).toBeVisible();
  await page.evaluate(() => document.getElementById('app')!.classList.add('en-arena'));
  await expect(tira).toBeHidden();
});
