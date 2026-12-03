// La zona 5 en el juego real (plan-v3 §8 punto 2, osos-v3 §3 y §15): botones que aparecen y desaparecen al cruzar el borde,
// aviso de la primera entrada, barra en la tercera fila del HUD, guardado v2 cargado y multitouch (V4).
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, open, start, wait } from './ayuda';
import { cargarGuardado, cargarTexto, conEscopeta, textoV2 } from './preparados';

test.use(IPHONE_11);

const colocar = (page: Page, x: number, y: number) => page.evaluate(([x, y]) => window.game!.__colocar!(x, y), [x, y] as const);
const monte = (page: Page) => page.evaluate(() => {
  const m = (window.game!.state as any).monte;
  return { dentro: m.dentro as boolean, vida: m.jugador.vida as number, entradaVista: m.entradaVista as boolean };
});

test('los botones y la barra aparecen al cruzar el borde sur de la zona 5 y se van al volver', async ({ page }) => {
  await cargarGuardado(page, conEscopeta(172, 990));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await wait(page, 5);
  await expect(page.locator('.mt-ui')).toBeHidden();
  await expect(page.locator('.hud3 .mt-barra')).toBeHidden();
  expect((await monte(page)).dentro).toBe(false);

  await colocar(page, 172, 940);
  await wait(page, 5);
  expect((await monte(page)).dentro).toBe(true);
  await expect(page.locator('.mt-ui')).toBeVisible();
  await expect(page.locator('.mt-ui .cb-btn')).toHaveCount(3);
  await expect(page.locator('.hud3 .mt-barra')).toBeVisible();
  await expect(page.locator('.joy-zone')).toHaveClass(/joy-izquierda/);
  // La barra está en la tercera fila: debajo de la tira de la tienda y sin pisarla.
  const cajas = await page.evaluate(() => {
    const r = (q: string) => { const b = document.querySelector(q)!.getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; };
    return { tira: r('.tira'), barra: r('.hud3 .mt-barra') };
  });
  expect(cajas.barra.top).toBeGreaterThanOrEqual(cajas.tira.bottom - 1);
  expect(cajas.barra.bottom - cajas.barra.top).toBeLessThanOrEqual(22);

  // Cada botón mide 44 pt como mínimo.
  const medidas = await page.locator('.mt-ui .cb-btn').evaluateAll(bs => bs.map(b => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  for (const m of medidas) expect(m).toBeGreaterThanOrEqual(44);

  // Dentro del borde con la histéresis (24 px) todavía es monte; pasado el borde, se van.
  await colocar(page, 172, 970);
  await wait(page, 5);
  expect((await monte(page)).dentro).toBe(true);
  await colocar(page, 172, 990);
  await wait(page, 5);
  expect((await monte(page)).dentro).toBe(false);
  await expect(page.locator('.mt-ui')).toBeHidden();
  await expect(page.locator('.joy-zone')).not.toHaveClass(/joy-izquierda/);
  expect(errores).toEqual([]);
});

test('la primera entrada avisa y los botones llevan etiqueta hasta pasados 2,5 s', async ({ page }) => {
  await cargarGuardado(page, conEscopeta(172, 990));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await colocar(page, 172, 930);
  await wait(page, 10);
  await expect(page.locator('.despertar.on')).toHaveCount(1);
  await expect(page.locator('.mt-ui .cb-btn:not(.cb-frasco).sin-etiqueta')).toHaveCount(0);
  expect((await monte(page)).entradaVista).toBe(false);
  await wait(page, 60 * 3);
  expect((await monte(page)).entradaVista).toBe(true);
  // El frasco nunca lleva etiqueta (botones.ts); Disparar y Rodar la pierden pasados los 2,5 s.
  await expect(page.locator('.mt-ui .cb-btn:not(.cb-frasco).sin-etiqueta')).toHaveCount(2);
  await expect(page.locator('.mt-ui .cb-btn.sin-etiqueta')).toHaveCount(3);
  expect(errores).toEqual([]);
});

test('un guardado v2 real se carga: zona 5 con escopeta, osos nuevos y sin animales de la v2', async ({ page }) => {
  const s = conEscopeta(172, 990);
  s.upgrades.bought = s.upgrades.bought.filter(id => id !== 'escopeta'); // la v2 guardaba la zona 5 sin la escopeta
  await cargarTexto(page, textoV2(s));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await wait(page, 5);
  const e = await page.evaluate(() => {
    const st = window.game!.state as any;
    return {
      escopeta: st.upgrades.bought.includes('escopeta'), osos: st.monte.osos.length,
      osoAnimal: st.animals.some((a: any) => a.kind === 'bear'), antiguos: st.trees.filter((t: any) => t.zone === 5 && t.kind === 'ancient').length,
      robles: st.trees.filter((t: any) => t.zone === 5 && t.kind === 'oak').length,
    };
  });
  expect(e).toEqual({ escopeta: true, osos: 3, osoAnimal: false, antiguos: 4, robles: 0 });
  await colocar(page, 172, 930);
  await wait(page, 5);
  await expect(page.locator('.mt-ui')).toBeVisible();
  expect(errores).toEqual([]);
});

test('V4: joystick y Disparar a la vez con dos puntos de toque (CDP)', async ({ page }) => {
  await cargarGuardado(page, conEscopeta(172, 935));
  const errores = await open(page, 'persist=1&scene=play&seed=7'); // tiempo real: el bucle corre solo
  await start(page);
  await colocar(page, 172, 935);
  await expect(page.locator('.mt-ui')).toBeVisible();
  // Quita a los osos del camino: este test es del multitouch, no de la pelea.
  await page.evaluate(() => { for (const o of (window.game!.state as any).monte.osos) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; o.y = -500; } });
  const botones = await page.locator('.mt-ui .cb-btn').evaluateAll(bs => bs.map(b => ({ t: b.textContent ?? '', r: b.getBoundingClientRect().toJSON() })));
  const botonD = botones.find(b => /DISPARO/i.test(b.t))!.r;
  const cdp = await page.context().newCDPSession(page);
  const antes = await page.evaluate(() => { const s = window.game!.state as any; return { y: s.player.y as number, cart: s.monte.jugador.cartuchos as number }; });
  const yBase = 700; // mitad izquierda, bajo el HUD
  const dedoD = { x: botonD.x + botonD.width / 2, y: botonD.y + botonD.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 120, y: yBase, id: 1 }, { x: dedoD.x, y: dedoD.y, id: 2 }] });
  for (let i = 1; i <= 6; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 120, y: yBase - i * 10, id: 1 }, { x: dedoD.x, y: dedoD.y, id: 2 }] });
    await page.waitForTimeout(80);
  }
  const durante = await page.evaluate(() => {
    const s = window.game!.state as any;
    return { y: s.player.y as number, cart: s.monte.jugador.cartuchos as number, dispara: !!document.querySelector('.cb-btn.pulsado') };
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  expect(durante.y, 'el joystick movió al jugador hacia arriba').toBeLessThan(antes.y - 1);
  expect(durante.dispara || durante.cart < antes.cart, 'Disparar estaba apretado a la vez').toBe(true);
  expect(errores).toEqual([]);
});
