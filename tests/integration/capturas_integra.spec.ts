// Capturas de la integración a 414x896 y 414x715 (osos-v3 §15 V1): zona 5 en calma, aviso y racha de ventisca, cada oso con su
// aviso, los árboles blancos, la tira de la tienda y las carretillas. Se guardan en docs/capturas/v3/integra/ y las mira una persona.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, carpetaCapturas, layout, open, start, wait } from './ayuda';
import { newState } from '../../src/game/estado';
import { cargarGuardado, conEscopeta as conEscopetaBase, datos } from './preparados';
import type { State } from '../../src/game/tipos';

test.use(IPHONE_11);

const SALIDA = carpetaCapturas('integra');

/** `recienLlegadoZ5` vacía la lista de árboles: las capturas necesitan los de `newState` (los 4 antiguos y los robles). */
function conEscopeta(x: number, y: number): State {
  const s = conEscopetaBase(x, y);
  s.trees = newState(datos, 7).trees;
  return s;
}
const TAMANOS = [{ width: 414, height: 896 }, { width: 414, height: 715 }];

const colocar = (page: Page, x: number, y: number) => page.evaluate(([x, y]) => window.game!.__colocar!(x, y), [x, y] as const);
const fase = (page: Page, f: 'calma' | 'aviso' | 'racha') => page.evaluate(f => window.game!.__racha!(f), f);

for (const tam of TAMANOS) {
  const sufijo = `${tam.width}x${tam.height}`;

  test(`zona 5: calma, aviso y racha de ventisca a ${sufijo}`, async ({ page }) => {
    await page.setViewportSize(tam);
    await cargarGuardado(page, conEscopeta(172, 930));
    const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
    await page.evaluate(() => { for (const o of (window.game!.state as any).monte.osos) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; o.y = -500; } });
    await wait(page, 20);
    await page.screenshot({ path: `${SALIDA}/z5_calma_${sufijo}.png` });
    await fase(page, 'aviso');
    await wait(page, 100);
    await page.screenshot({ path: `${SALIDA}/z5_aviso_${sufijo}.png` });
    await fase(page, 'racha');
    await wait(page, 60);
    await page.screenshot({ path: `${SALIDA}/z5_racha_${sufijo}.png` });
    expect(errores).toEqual([]);
  });

  test(`zona 5: los tres osos con su aviso, en racha, a ${sufijo}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(tam);
    const [gx, gy] = datos.osos.individuos[0].guarida;
    const s = conEscopeta(gx, Math.min(gy + 70, datos.osos.monte.franja_osos.y_max - 8)); // dentro de la franja de los osos
    s.monte.entradaVista = true;
    await cargarGuardado(page, s);
    const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
    await fase(page, 'racha');
    // Avanza hasta que algún oso muestre su aviso y fotografía ese momento (con la racha encima).
    // La racha se mantiene a pleno (t = 1,5 s: velo ya sin fundido) mientras se espera; al ver el aviso en el suelo, 3 cuadros más y foto.
    let aviso = false;
    for (let i = 0; i < 200; i++) {
      await page.evaluate(() => { const v = (window.game!.state as any).monte.ventisca; if (v.fase !== 'racha') window.game!.__racha!('racha'); v.t = 1.5; });
      await wait(page, 4);
      aviso = await page.evaluate(() => (window.game!.state as any).monte.osos.some((o: any) => o.estado === 'AVISO'));
      if (aviso) { await wait(page, 3); break; }
    }
    expect(aviso, 'algún oso llegó a AVISO antes de la captura').toBe(true);
    await page.screenshot({ path: `${SALIDA}/osos_aviso_en_racha_${sufijo}.png` });
    // Los tres osos de cerca, uno por uno, sin ventisca.
    for (const o of datos.osos.individuos) {
      await fase(page, 'calma');
      await page.evaluate(([x, y]) => { window.game!.__colocar!(x, y); }, [o.guarida[0], o.guarida[1] + 55] as const);
      await wait(page, 30);
      await page.screenshot({ path: `${SALIDA}/oso_${o.id}_${sufijo}.png` });
    }
    expect(errores).toEqual([]);
  });
}

test('zona 5: los árboles blancos de cerca y la escopeta en su percha', async ({ page }) => {
  await cargarGuardado(page, conEscopeta(172, 930));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await page.evaluate(() => { for (const o of (window.game!.state as any).monte.osos) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; o.y = -500; } });
  const [ax, ay] = layout.landmarks.antiguos[2] as number[];
  await colocar(page, ax + 20, ay + 40);
  await wait(page, 60);
  await page.screenshot({ path: `${SALIDA}/arboles_blancos.png` });
  await colocar(page, 172, 740);
  await wait(page, 60);
  await page.screenshot({ path: `${SALIDA}/arboles_blancos_centro.png` });
  await page.evaluate(() => { const s = window.game!.state as any; s.upgrades.bought = s.upgrades.bought.filter((id: string) => id !== 'escopeta'); });
  const [px, py] = layout.landmarks.escopeta_percha as number[];
  await colocar(page, px - 30, py + 40);
  await wait(page, 10);
  await page.screenshot({ path: `${SALIDA}/escopeta_en_percha.png` });
  expect(errores).toEqual([]);
});

test('la tira de la tienda con fila y las carretillas', async ({ page }) => {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  await wait(page, 30);
  await page.evaluate(() => {
    const s = window.game!.state as any;
    const base = s.customers[0] ?? { id: 900, variant: 0, face: 1, x: 0, y: 0, served: 0, scarf: false };
    s.customers.length = 0;
    for (let i = 0; i < 8; i++) s.customers.push({ ...base, id: 900 + i, phase: 'waiting', scarf: false, served: 0, wants: 3, cat: i % 2 ? 'meat' : 'firewood', patience: 20, patienceMax: 30, x: 200, y: 300 });
    for (const k of Object.keys(s.stock)) s.stock[k] = 0;
    s.carry.length = 0;
  });
  await wait(page, 2);
  await page.screenshot({ path: `${SALIDA}/tira_tienda.png` });
  // Carretillas: puesto con tres tipos y los carreteros en el cruce.
  const BASE = ['mochila', 'hacha_hierro', 'camino_z2', 'camino_z3', 'camino_z4', 'carretero', 'carretero_2'];
  const [bx, by] = layout.landmarks.drop_box as number[];
  await page.evaluate(({ BASE, bx, by }) => {
    const s = window.game!.state as any;
    for (const id of BASE) if (!s.upgrades.bought.includes(id)) s.upgrades.bought.push(id);
    s.world.deepest = 4;
    s.dropBox.length = 0;
    for (let i = 0; i < 200; i++) s.dropBox.push(['wood_oak', 'meat_deer', 'wood_birch'][i % 3]);
    s.player.x = bx + 40; s.player.y = by + 30;
  }, { BASE, bx, by });
  await wait(page, 60 * 3);
  await page.screenshot({ path: `${SALIDA}/carretillas_puesto.png` });
  await page.evaluate(() => { const s = window.game!.state as any; s.player.x = 140; s.player.y = 1700; });
  await wait(page, 60 * 3);
  await page.screenshot({ path: `${SALIDA}/carretillas_carreta.png` });
  expect(errores).toEqual([]);
});
