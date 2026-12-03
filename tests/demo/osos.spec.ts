// E2E de la demo de los osos. Primero: DEMO=osos npx --no-install vite build --config vite.demo.config.ts
// Con CAPTURAS_DIR apuntando a docs/capturas/v3/osos guarda las imágenes para mirarlas.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CAPTURAS = process.env.CAPTURAS_DIR ?? 'test-results/capturas';

function paginaDemo(): string {
  const buscar = (d: string): string | null => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) { const r = buscar(p); if (r) return r; }
      else if (n === 'osos.html') return p;
    }
    return null;
  };
  const p = buscar(resolve('dist-demo/osos'));
  if (!p) throw new Error('Falta el build: DEMO=osos npx --no-install vite build --config vite.demo.config.ts');
  return pathToFileURL(p).href;
}

test.use({ viewport: { width: 414, height: 896 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

async function abrir(page: Page, query: string): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto(`${paginaDemo()}?${query}`);
  await page.waitForFunction(() => 'demo' in window);
  await page.waitForTimeout(700);
  return errores;
}

mkdirSync(CAPTURAS, { recursive: true });

const CAPTURAS_DEMO: Array<[string, string]> = [
  ['poses', 'm=poses'],
  ['estados-pardo_a', 'm=estados&oso=pardo_a'],
  ['estados-pardo_b', 'm=estados&oso=pardo_b'],
  ['estados-cano', 'm=estados&oso=cano'],
  ['aviso-zarpazo', 'm=aviso&ataque=zarpazo&t=0.7'],
  ['aviso-embestida-tenue', 'm=aviso&ataque=embestida&t=0.4&fijado=0'],
  ['aviso-embestida-plena', 'm=aviso&ataque=embestida&t=0.9&fijado=1'],
  ['aviso-aplastar-cano', 'm=aviso&ataque=aplastar&oso=cano&t=0.7'],
  ['efectos', 'm=efectos'],
  ['hud-primera-vez', 'm=hud&primera=1'],
  ['hud', 'm=hud'],
];

for (const [nombre, query] of CAPTURAS_DEMO) {
  test(`captura ${nombre} sin errores de consola`, async ({ page }) => {
    const errores = await abrir(page, query);
    await page.screenshot({ path: join(CAPTURAS, `osos-${nombre}.png`) });
    expect(errores).toEqual([]);
  });
}

test('captura del HUD a 414x715', async ({ page }) => {
  await page.setViewportSize({ width: 414, height: 715 });
  const errores = await abrir(page, 'm=hud&primera=1');
  await page.screenshot({ path: join(CAPTURAS, 'osos-hud-414x715.png') });
  expect(errores).toEqual([]);
});

test('la barra del monte y los botones existen y la barra mide 22 pt o menos', async ({ page }) => {
  await abrir(page, 'm=hud');
  const caja = await page.locator('.mt-barra').boundingBox();
  expect(caja).not.toBeNull();
  expect(caja!.height).toBeLessThanOrEqual(22);
  for (const c of ['.cb-disparar', '.cb-rodar', '.cb-frasco']) expect(await page.locator(c).count()).toBe(1);
  expect(await page.locator('.cb-jefe').count()).toBe(0);
});
