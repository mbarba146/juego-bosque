// R8d: la placa de la ofrenda muestra cada recurso con su ícono, «tengo/pide» y la pista (capturas a 414×896, escala 2).
import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, balance, layout, open, wait } from './ayuda';
import { cargarGuardado, recienLlegadoZ5 } from './preparados';

test.use(IPHONE_11);

const DIR = process.env.CAPTURAS_DIR ?? 'test-results/capturas';
const QUERY = '?manual=1&seed=7&persist=1&scene=play';
const ENTRY = balance.arena.entry.items as Record<string, number>;
const [cx, cy] = layout.landmarks.arena_circle as [number, number];

async function caso(page: import('@playwright/test').Page, nombre: string, pagado: Record<string, number>, dy: number): Promise<void> {
  const s = recienLlegadoZ5();
  s.stock = {};
  s.arena.progress.items = pagado;
  s.player.x = cx;
  s.player.y = cy + dy;
  await cargarGuardado(page, s);
  const errores = await open(page, QUERY);
  await wait(page, 30);
  mkdirSync(DIR, { recursive: true });
  await page.screenshot({ path: `${DIR}/${nombre}.png` });
  expect(errores, errores.join('\n')).toEqual([]);
}

const [a, b, c] = Object.keys(ENTRY);

test('ofrenda vacía: tres recursos y tres pistas @ofrenda', async ({ page }) => {
  await caso(page, 'ofrenda-vacia', {}, 0);
});

test('ofrenda a medias: uno completo y dos a medias @ofrenda', async ({ page }) => {
  await caso(page, 'ofrenda-a-medias', { [a]: ENTRY[a], [b]: Math.floor(ENTRY[b] / 2), [c]: Math.floor(ENTRY[c] / 3) }, 0);
});

test('ofrenda completa: los tres con su marca, sin pistas @ofrenda', async ({ page }) => {
  // Fuera del radio de pago (pero junto al círculo) la ofrenda completa se queda a la vista sin cobrarse de golpe.
  await caso(page, 'ofrenda-lista', { ...ENTRY }, layout.buy.radius + 12);
});
