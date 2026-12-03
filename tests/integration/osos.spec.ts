// Los osos en el juego real (plan-v3 §8 punto 2): daño de un oso, rodar a través de ataques sin daño, matar un oso
// y recoger su carne, caer y despertar en la base. Solo mecánica.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, carpetaCapturas, open, wait } from './ayuda';
import { cargarGuardado, conPocaVida, datos, frenteAlOso } from './preparados';
import { pelear } from './osos_ayuda';

test.use(IPHONE_11);

const SALIDA = carpetaCapturas('integra');

/** Deja vivo solo a `id`. */
const soloOso = (page: Page, id: string) => page.evaluate(id => {
  for (const o of (window.game!.state as any).monte.osos) if (o.id !== id) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; o.y = -500; }
}, id);

test('un oso hace daño a quien se queda quieto', async ({ page }) => {
  await cargarGuardado(page, frenteAlOso('pardo_a', 60));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await soloOso(page, 'pardo_a');
  const vida0 = await page.evaluate(() => (window.game!.state as any).monte.jugador.vida as number);
  for (let i = 0; i < 40 && (await page.evaluate(() => (window.game!.state as any).monte.jugador.vida)) >= vida0; i++) await wait(page, 30);
  const vida = await page.evaluate(() => (window.game!.state as any).monte.jugador.vida as number);
  expect(vida).toBeLessThan(vida0);
  expect(errores).toEqual([]);
});

test('rodando en la ventana de i-frames no entra ni un golpe durante los primeros ataques', async ({ page }) => {
  await cargarGuardado(page, frenteAlOso('pardo_a', 70));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  const r = await pelear(page, 'pardo_a', 600);
  // Sin ataques y rodadas la prueba no probaría nada: el oso tuvo que atacar al menos dos veces y el jugador rodarlas.
  expect(r.ataques, 'el oso ataca durante la prueba').toBeGreaterThanOrEqual(2);
  expect(r.rodadas, 'el jugador rueda los ataques').toBeGreaterThanOrEqual(2);
  expect(r.golpes).toBe(0);
  expect(r.modo).toBe('play');
  expect(errores).toEqual([]);
});

test('matar un oso y recoger su carne', async ({ page }) => {
  await cargarGuardado(page, frenteAlOso('pardo_a', 70));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  const r = await pelear(page, 'pardo_a', 20000);
  await page.screenshot({ path: `${SALIDA}/oso_muerto_y_carne.png` });
  expect(r.muertos).toEqual(['pardo_a']);
  expect(r.carne).toBe(datos.osos.tipos.pardo.carne);
  expect(errores).toEqual([]);
});

test('caer: sin carga, con menos monedas, despierta en la base y se guarda al instante', async ({ page }) => {
  const s = conPocaVida('pardo_a');
  s.carry = ['wood', 'wood', 'meat_deer'];
  s.coins = 1000;
  await cargarGuardado(page, s);
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await soloOso(page, 'pardo_a');
  // Se avanza sin dibujar hasta el paso en que el jugador cae: los eventos quedan pendientes y nada se ha guardado todavía.
  // Entonces se espía localStorage.setItem y se dibuja UN cuadro: la escritura que se mide es la del guardado inmediato de
  // `oso_caida`, no la periódica (que además no puede colarse: todo ocurre en un solo evaluate síncrono).
  const e = await page.evaluate(() => {
    const g = window.game!, st = g.state as any;
    let n = 0;
    while (st.mode !== 'caido' && n++ < 2400) g.step(1, false);
    const antes = JSON.parse(localStorage.getItem('bosque.save.v2') ?? 'null')?.state?.monte?.caidas ?? 0;
    const escrituras: { clave: string; caidas: number }[] = [];
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      try { escrituras.push({ clave: k, caidas: JSON.parse(v).state?.monte?.caidas }); } catch { /* no era el guardado */ }
      return original.call(this, k, v);
    };
    try { g.step(1, true); } finally { Storage.prototype.setItem = original; }
    return {
      modo: st.mode, carga: st.carry.length, monedas: st.coins, x: st.player.x, y: st.player.y, caidas: st.monte.caidas, antes, escrituras,
    };
  });
  expect(e.modo).toBe('caido');
  expect(e.carga).toBe(0);
  expect(e.monedas).toBe(1000 - 150); // 15 % de la cartera
  expect(e.caidas).toBe(1);
  expect([e.x, e.y]).toEqual(datos.layout.player.start);
  expect(e.antes, 'antes del cuadro del evento aún no se había guardado la caída').toBe(0);
  expect(e.escrituras.some(w => w.clave === 'bosque.save.v2' && w.caidas === 1), 'el guardado de la caída ocurre en el mismo cuadro del evento').toBe(true);
  await expect(page.locator('.cb-caida')).toBeVisible();
  await page.screenshot({ path: `${SALIDA}/caida.png` });
  // La pantalla dura 3,2 s: pasados, el mundo vuelve a play y sale el texto de despertar.
  await wait(page, 60 * 4);
  expect(await page.evaluate(() => (window.game!.state as any).mode)).toBe('play');
  await expect(page.locator('.mt-ui')).toBeHidden();
  await expect(page.locator('.despertar.on')).toHaveCount(1);
  expect(errores).toEqual([]);
});
