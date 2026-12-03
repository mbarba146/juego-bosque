// E2E de la arena (demo suelta). Primero: DEMO=arena npx --no-install vite build --config vite.demo.config.ts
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
      else if (n === 'arena.html') return p;
    }
    return null;
  };
  const p = buscar(resolve('dist-demo/arena'));
  if (!p) throw new Error('Falta el build: DEMO=arena npx --no-install vite build --config vite.demo.config.ts');
  return pathToFileURL(p).href;
}

test.use({ viewport: { width: 414, height: 896 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

const POSES = [
  'sentado', 'f1_abrazo', 'f1_cobija', 'f1_raices', 'f1_silla', 'f1_aturdido', 'f1_transicion',
  'f2_pinos', 'f2_conejos', 'f2_venados', 'f2_jabali', 'f2_zarpazo_oso', 'f2_aturdido', 'f2_transicion',
  'f3_hachazo', 'f3_conteo', 'f3_espejo_rodada', 'f3_contra_espejo', 'f3_rendido', 'f3_rendido_camino', 'f3_final', 'f1_neutral', 'f2_neutral', 'f2_ventisca', 'f3_neutral',
  'vaso_aviso', 'vaso_golpe', 'vaso_resto', 'rojo_venados', 'rojo_jabali_1', 'rojo_jabali_2', 'rojo_aviso_medio', 'caido', 'rodada', 'disparo', 'beber', 'invuln',
];

async function abrir(page: Page, query: string): Promise<string[]> {
  const errores: string[] = [];
  page.on('pageerror', e => errores.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto(`${paginaDemo()}?${query}`);
  await page.waitForFunction(() => 'arena' in window);
  await page.waitForTimeout(500);
  return errores;
}

test('arranca sin errores de consola', async ({ page }) => {
  const errores = await abrir(page, 'manual=1&seed=3');
  await page.waitForTimeout(600);
  expect(errores).toEqual([]);
});

test('con la misma semilla y las mismas entradas dos corridas dan el mismo estado', async ({ page }) => {
  const correr = async (): Promise<string> => {
    await abrir(page, 'manual=1&seed=11');
    return page.evaluate(() => {
      const a = (window as unknown as { arena: { paso(n: number, e?: object): void; estado(): unknown } }).arena;
      a.paso(60, { dx: 1, dy: 0 });
      a.paso(30, { dx: 0, dy: -1, disparar: true });
      a.paso(20, { rodar: true, dx: -1 });
      a.paso(120);
      return JSON.stringify(a.estado());
    });
  };
  const uno = await correr();
  const dos = await correr();
  expect(dos).toBe(uno);
});

mkdirSync(CAPTURAS, { recursive: true });
for (const pose of POSES) {
  test(`captura de la pose ${pose}`, async ({ page }) => {
    const errores = await abrir(page, `pose=${pose}&seed=5`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(CAPTURAS, `arena-${pose}.png`) });
    expect(errores).toEqual([]);
  });
}

test('captura de la arena a 414x715', async ({ page }) => {
  await page.setViewportSize({ width: 414, height: 715 });
  await abrir(page, 'pose=f1_abrazo&seed=5');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(CAPTURAS, 'arena-f1_abrazo-414x715.png') });
  await page.goto(`${paginaDemo()}?pose=f2_venados&seed=5`);
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(CAPTURAS, 'arena-f2_venados-414x715.png') });
});

// Capturas del encargo B2 (jefe y arena dibujados). Nombres pedidos por el encargo; el final espera a que se deshaga el jefe.
const B2: Array<[string, string, number]> = [
  ['arena-f1', 'f1_neutral', 300], ['arena-f2-ventisca', 'f2_ventisca', 300], ['arena-f3', 'f3_neutral', 300],
  ['aviso-abrazo', 'f1_abrazo', 300], ['aviso-venados', 'f2_venados', 300], ['aviso-conteo', 'f3_conteo', 300],
  ['rendido', 'f3_rendido', 300], ['final-carta', 'f3_final', 2200],
];
for (const [nombre, pose, espera] of B2) {
  test(`B2 captura ${nombre}`, async ({ page }) => {
    const errores = await abrir(page, `pose=${pose}&seed=5`);
    await page.waitForTimeout(espera);
    await page.screenshot({ path: join(CAPTURAS, `${nombre}.png`) });
    expect(errores).toEqual([]);
  });
}
