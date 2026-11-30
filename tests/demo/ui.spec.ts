// E2E de la interfaz del combate (demo suelta). Primero: DEMO=ui npx --no-install vite build --config vite.demo.config.ts
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CAPTURAS = process.env.CAPTURAS_DIR ?? 'test-results/capturas';

function paginaDemo(): string {
  const raiz = resolve('dist-demo/ui');
  const buscar = (d: string): string | null => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) { const r = buscar(p); if (r) return r; }
      else if (n === 'ui.html') return p;
    }
    return null;
  };
  const p = buscar(raiz);
  if (!p) throw new Error('Falta el build de la demo: DEMO=ui npx --no-install vite build --config vite.demo.config.ts');
  return pathToFileURL(p).href;
}

test.use({ viewport: { width: 414, height: 896 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

interface Total { rodar: number; frasco: number; disparar: number; joy: { dx: number; dy: number } }
const leer = (page: Page): Promise<Total> => page.evaluate(() => (window as unknown as { demoUi: { total: Total } }).demoUi.total);

/** Toques reales por CDP: mantiene el conjunto de dedos y manda siempre todos los puntos. */
class Dedos {
  private pts = new Map<number, { x: number; y: number }>();
  constructor(private readonly cdp: CDPSession) {}
  private lista() { return [...this.pts].map(([id, p]) => ({ x: p.x, y: p.y, id })); }
  async baja(id: number, x: number, y: number): Promise<void> {
    this.pts.set(id, { x, y });
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: this.lista() });
  }
  async mueve(id: number, x: number, y: number): Promise<void> {
    this.pts.set(id, { x, y });
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: this.lista() });
  }
  async sube(id: number): Promise<void> {
    this.pts.delete(id);
    await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: this.lista() });
  }
}

async function abrir(page: Page): Promise<Dedos> {
  await page.goto(paginaDemo());
  await page.waitForFunction(() => 'demoUi' in window);
  return new Dedos(await page.context().newCDPSession(page));
}
const centro = async (page: Page, sel: string) => {
  const b = (await page.locator(sel).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('multitouch real: un dedo en el joystick y otro que pulsa Rodar', async ({ page }) => {
  const dedos = await abrir(page);
  await dedos.baja(1, 100, 780);
  await dedos.mueve(1, 150, 780);
  await page.waitForTimeout(100);
  const rod = await centro(page, '.cb-rodar');
  await dedos.baja(2, rod.x, rod.y);
  await page.waitForTimeout(100);
  await dedos.sube(2);
  await page.waitForTimeout(100);
  const t = await leer(page);
  expect(t.rodar).toBe(1);
  expect(t.joy.dx).toBeGreaterThan(0.3); // el dedo del joystick sigue mantenido
  await dedos.sube(1);
});

test('mantener Disparar da disparo continuo y soltar lo corta', async ({ page }) => {
  const dedos = await abrir(page);
  const d = await centro(page, '.cb-disparar');
  await dedos.baja(1, d.x, d.y);
  await page.waitForTimeout(400);
  const a = (await leer(page)).disparar;
  expect(a).toBeGreaterThan(10);
  await dedos.sube(1);
  await page.waitForTimeout(100);
  const b = (await leer(page)).disparar;
  await page.waitForTimeout(300);
  expect((await leer(page)).disparar).toBe(b);
});

test('un toque cerca del botón (a 50 pt del borde) también cuenta', async ({ page }) => {
  const dedos = await abrir(page);
  const f = await centro(page, '.cb-frasco');
  await dedos.baja(1, f.x - 28 - 40, f.y); // 40 pt fuera del borde izquierdo, dentro de la zona derecha
  await dedos.sube(1);
  await page.waitForTimeout(100);
  expect((await leer(page)).frasco).toBe(1);
});

test('la pantalla de caída no se salta antes de 1,0 s y sí después', async ({ page }) => {
  const dedos = await abrir(page);
  await page.evaluate(() => (window as unknown as { demoUi: { caida(): void } }).demoUi.caida());
  await dedos.baja(1, 200, 400); await dedos.sube(1);
  await page.waitForTimeout(100);
  await expect(page.locator('.cb-caida')).toHaveCount(1);
  await page.waitForTimeout(1000);
  await dedos.baja(1, 200, 400); await dedos.sube(1);
  await expect(page.locator('.cb-caida')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { demoUi: { caidaFin: number } }).demoUi.caidaFin)).toBeGreaterThan(0);
});

test('ningún botón mide menos de 44 pt', async ({ page }) => {
  await abrir(page);
  for (const sel of ['.cb-disparar', '.cb-rodar', '.cb-frasco']) {
    const b = (await page.locator(sel).boundingBox())!;
    expect(b.width, sel).toBeGreaterThanOrEqual(44);
    expect(b.height, sel).toBeGreaterThanOrEqual(44);
  }
});

test('capturas a 414×896 y a 414×715', async ({ page }) => {
  mkdirSync(CAPTURAS, { recursive: true });
  await abrir(page);
  await page.evaluate(() => (window as unknown as { demoUi: { ajustar(p: object): void } }).demoUi.ajustar({ faltaStamina: { rodar: 0.4, disparar: 0 }, vida: 2 }));
  await page.screenshot({ path: join(CAPTURAS, 'ui-combate-414x896.png') });
  await page.setViewportSize({ width: 414, height: 715 });
  await page.waitForTimeout(200);
  await page.screenshot({ path: join(CAPTURAS, 'ui-combate-414x715.png') });
  expect(existsSync(join(CAPTURAS, 'ui-combate-414x715.png'))).toBe(true);
});
