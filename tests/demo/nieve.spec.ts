// E2E de la demo de la nieve. Primero: DEMO=nieve npx --no-install vite build --config vite.demo.config.ts
// Después (con el turno de Playwright): CAPTURAS_DIR=<carpeta> npx --no-install playwright test -c playwright.demo.config.ts tests/demo/nieve.spec.ts --workers=1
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
      else if (n === 'nieve.html') return p;
    }
    return null;
  };
  const p = buscar(resolve('dist-demo/nieve'));
  if (!p) throw new Error('Falta el build: DEMO=nieve npx --no-install vite build --config vite.demo.config.ts');
  return pathToFileURL(p).href;
}

test.use({ viewport: { width: 414, height: 896 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
mkdirSync(CAPTURAS, { recursive: true });

type Api = { fijar(o: { t?: number; fase?: string; avance?: number; golpe?: boolean }): void; huellas(): { jugador: number; oso: number } };

async function abrir(page: Page, query: string): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto(`${paginaDemo()}?manual=1&${query}`);
  await page.waitForFunction(() => 'nieve' in window);
  await page.waitForTimeout(400);
  return errores;
}
const fijar = (page: Page, o: Parameters<Api['fijar']>[0]) => page.evaluate(x => (window as unknown as { nieve: Api }).nieve.fijar(x), o);

test('arranca sin errores y las huellas respetan la reserva de 24 + 24', async ({ page }) => {
  const errores = await abrir(page, 'vista=huellas');
  const n = await page.evaluate(() => (window as unknown as { nieve: Api }).nieve.huellas());
  expect(n.jugador).toBeGreaterThan(0);
  expect(n.jugador).toBeLessThanOrEqual(24);
  expect(n.oso).toBeLessThanOrEqual(24);
  expect(errores).toEqual([]);
});

for (const [nombre, query, t] of [
  ['caras', 'vista=caras', 700],
  ['caras-x3', 'vista=caras&zoom=3', 700],
  ['caras-gota-baja', 'vista=caras&zoom=3', 1500],
  ['tocon', 'vista=tocon&zoom=3', 0],
  ['frontera', 'vista=frontera', 0],
  ['huellas', 'vista=huellas', 300],
  ['huellas-x3', 'vista=huellas&zoom=3', 300],
  ['suelo-completo', 'vista=todo', 900],
] as const) {
  test(`captura ${nombre}`, async ({ page }) => {
    const errores = await abrir(page, query);
    await fijar(page, { t });
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(CAPTURAS, `${nombre}.png`) });
    expect(errores).toEqual([]);
  });
}

for (const reducido of [false, true]) {
  const sufijo = reducido ? '-reducido' : '';
  for (const [fase, avance] of [['calma', 0.5], ['aviso', 0.7], ['racha', 0.5]] as const) {
    test(`captura de la ventisca en ${fase}${sufijo}`, async ({ page }) => {
      const errores = await abrir(page, `vista=${fase === 'calma' ? 'huellas' : 'racha'}${reducido ? '&reducido=1' : ''}`);
      for (let t = 0; t < 1200; t += 100) await fijar(page, { t, fase, avance });
      await page.waitForTimeout(200);
      await page.screenshot({ path: join(CAPTURAS, `ventisca-${fase}${sufijo}.png`) });
      expect(errores).toEqual([]);
    });
  }
}

test('la nieve de las ramas cae al golpear el árbol', async ({ page }) => {
  const errores = await abrir(page, 'vista=caras&zoom=2');
  await fijar(page, { t: 100, golpe: true });
  await fijar(page, { t: 400 });
  await page.screenshot({ path: join(CAPTURAS, 'ramas-golpe.png') });
  expect(errores).toEqual([]);
});
