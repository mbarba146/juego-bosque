// B5: capturas del mundo con la historia nueva (objetos, caída, portón, banner de zona, cartas 1 y 15, confesión).
// Salida: $CAPTURAS_B5 (por omisión test-results/b5). Un guardado preparado por captura; 414x896 a escala 2.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { IPHONE_11, layout, open, start, wait } from './ayuda';
import { QUERY, caer, entrar, vencer } from './camino_arena';
import { cargarGuardado, conEntradaPagada, conPocaVida, recienLlegadoZ5 } from './preparados';
import { pelear } from './osos_ayuda';

test.use(IPHONE_11);
const SALIDA = process.env.CAPTURAS_B5 ?? 'test-results/b5';
const shot = (page: Page, n: string): Promise<Buffer> => page.screenshot({ path: `${SALIDA}/${n}.png` });
const lm = layout.landmarks as { encino: number[]; arena_door: number[] };
const pole = layout.pole as { x: number; y: number };
const textos = JSON.parse(readFileSync('data/textos.json', 'utf8'));

/** Parado en (x, y) con las cartas dadas leídas, el mundo dibujado. */
async function enPunto(page: Page, x: number, y: number, cartas: number[], extra?: (s: ReturnType<typeof recienLlegadoZ5>) => void): Promise<string[]> {
  const s = recienLlegadoZ5();
  s.cards.found = cartas;
  s.player.x = x; s.player.y = y;
  s.monte.entradaVista = true; // sin el aviso de la primera entrada al monte
  extra?.(s);
  await cargarGuardado(page, s);
  const e = await open(page, QUERY);
  await page.evaluate(() => window.game!.step(3, true));
  return e;
}

test('encino con la carta 12 leída dice su etapa nueva; poste con la carta 4', async ({ page }) => {
  const errores = await enPunto(page, lm.encino[0], lm.encino[1] + 14, Array.from({ length: 14 }, (_, i) => i + 1));
  await shot(page, 'encino-es-ines');
  await page.evaluate(({ x, y }) => { const s = window.game!.state as { player: { x: number; y: number } }; s.player.x = x; s.player.y = y; window.game!.step(3, true); }, { x: pole.x, y: pole.y + 14 });
  await shot(page, 'poste-carta4');
  expect(errores).toEqual([]);
});

for (const [n, deaths] of [[0, 0], [6, 6]] as const) {
  test(`portón con ${n} caídas`, async ({ page }) => {
    await enPunto(page, lm.arena_door[0], lm.arena_door[1] + 40, Array.from({ length: 14 }, (_, i) => i + 1), s => { s.arena.deaths = deaths; });
    await page.evaluate(() => window.game!.step(3, true));
    await wait(page, 3);
    await shot(page, `porton-${n}-caidas`);
  });
}

test('caída en la arena: despertar con la frase nueva', async ({ page }) => {
  const g = conEntradaPagada();
  g.monte.entradaVista = true;
  await cargarGuardado(page, g);
  await open(page, QUERY);
  await entrar(page);
  await caer(page);
  await expect(page.locator('.despertar')).toContainText(textos.caida.despertar);
  await page.waitForTimeout(900); // termina de aparecer
  await shot(page, 'despertar');
});

test('confesión: cada línea de la rendición se ve completa', async ({ page }) => {
  const g = conEntradaPagada();
  g.monte.entradaVista = true;
  await cargarGuardado(page, g);
  await open(page, QUERY);
  await entrar(page);
  const n = await page.evaluate(() => {
    const g = window.game!;
    type J = { x: number; y: number; vida: number; fase: number; estado: string };
    const c = g.combate as unknown as { jefe: J; jugador: { x: number; y: number }; resultado: string };
    g.hold('Space', true);
    for (let i = 0; i < 60 && c.jefe.estado === 'SENTADO'; i++) g.step(1, false);
    g.hold('Space', false);
    c.jefe.fase = 3;
    c.jefe.vida = 20.01;
    c.jefe.estado = 'NEUTRAL';
    c.jugador.x = c.jefe.x - 40; c.jugador.y = c.jefe.y;
    g.joystick(1, 0); g.step(1, false); g.joystick(0, 0);
    g.hold('Space', true);
    let i = 0;
    for (; i < 600 && c.jefe.estado !== 'RENDIDO'; i++) { c.jefe.vida = Math.min(c.jefe.vida, 20.5); g.step(1, false); }
    g.hold('Space', false);
    g.step(1, true);
    return { i, estado: c.jefe.estado };
  });
  expect(n.estado).toBe('RENDIDO');
  const cada = JSON.parse(readFileSync('data/combate.json', 'utf8')).jefe.rendicion.linea_cada_ms as number;
  for (const k of [1, 2, 3]) {
    const texto = textos.pelea.lineas.find((l: { momento: string }) => l.momento === `rendicion${k}`).texto as string;
    if (k > 1) await page.evaluate(ms => { window.game!.step(Math.ceil(ms / 16.67), true); }, cada);
    const cajas = page.locator('.cb-flotante');
    await expect(cajas.filter({ hasText: texto })).toHaveCount(1);
    await expect(cajas, 'solo una línea a la vez: no se encienden una sobre otra').toHaveCount(1);
    await page.waitForTimeout(450);
    if (k === 2) await shot(page, 'confesion-linea2');
    if (k === 3) await shot(page, 'confesion-linea3');
    const r = await cajas.filter({ hasText: texto }).boundingBox();
    expect(r && r.x >= 0 && r.x + r.width <= 414, `la línea ${k} cabe en el ancho`).toBe(true);
  }
});

test('banner de la zona 5', async ({ page }) => {
  const z = recienLlegadoZ5();
  z.monte.entradaVista = true;
  await cargarGuardado(page, z);
  await open(page, QUERY);
  await page.evaluate(() => {
    const s = window.game!.state as { mode: string; celebration: unknown };
    s.mode = 'zone';
    s.celebration = { zone: 5, t: 2 };
    window.game!.step(2, true);
  });
  await expect(page.locator('.cine-name')).toHaveText('EL INVIERNO');
  await shot(page, 'banner-zona5');
});

for (const id of [1, 2, 15]) {
  test(`carta ${id} abierta`, async ({ page }) => {
    await open(page, 'manual=1&seed=7');
    await start(page);
    await page.evaluate(n => {
      const st = window.game!.state as { cards: { found: number[]; loot: unknown }; player: { x: number; y: number } };
      st.cards.found = [];
      st.cards.loot = { id: n, x: st.player.x, y: st.player.y };
    }, id);
    await wait(page, 2);
    await expect(page.locator('.card-veil')).toHaveAttribute('data-complete', 'true', { timeout: 30000 });
    await shot(page, `carta-${id}`);
    const p = page.locator('.card-veil .paper');
    const medidas = await p.evaluate(e => ({ alto: e.scrollHeight, caja: e.clientHeight, sup: e.getBoundingClientRect().top }));
    expect(medidas.alto, `la carta ${id} cabe sin desplazarse`).toBeLessThanOrEqual(medidas.caja + 1);
    expect(medidas.sup, 'no sube hasta el botón de pausa').toBeGreaterThanOrEqual(60);
  });
}

test('caída por oso: la disculpa entra dentro de la pantalla de caída', async ({ page }) => {
  await cargarGuardado(page, conPocaVida('pardo_a'));
  await open(page, QUERY);
  await page.evaluate(() => window.game!.step(2, true));
  const r = await pelear(page, 'pardo_a', 6000, 'no_rodar');
  expect(r.caidas, 'el oso tumbó al jugador').toBeGreaterThan(0);
  await page.evaluate(() => window.game!.step(1, true));
  const caida = page.locator('.cb-caida');
  await expect(caida).toBeVisible();
  const t0 = Date.now();
  await expect(caida.locator('.cb-caida-linea')).toBeVisible({ timeout: 4000 });
  await expect(caida).toHaveAttribute('data-linea', '1');
  await shot(page, 'caida-oso-linea');
  await expect(caida.locator('.cb-caida-linea')).toHaveText(textos.oso.caida.disculpa);
  const hasta = Date.now() - t0;
  await expect(caida).toHaveCount(0, { timeout: 4000 });
  console.log(`linea visible a los ${hasta} ms de ver la pantalla; pantalla cerrada a los ${Date.now() - t0} ms`);
});

test('final: las tres burbujas juntas y la última línea', async ({ page }) => {
  await cargarGuardado(page, conEntradaPagada());
  const errores = await open(page, QUERY);
  await entrar(page);
  await vencer(page);
  const veil = page.locator('.card-veil');
  await expect(veil).toBeVisible();
  await page.waitForTimeout(500);
  await veil.click();
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toBeHidden();
  const pasos = textos.final.pasos as { id: string; ms: number }[];
  for (const [id, nombre, k] of [['burbujas', 'final-burbujas', 0.97], ['ultima_linea', 'final-ultima-linea', 0.6]] as const) {
    const i = pasos.findIndex(p => p.id === id), ms = pasos[i].ms;
    await page.evaluate(({ i, ms, k }) => {
      const g = window.game!;
      const st = (): { final: { paso: number; ms: number } | null } => g.state as { final: { paso: number; ms: number } | null };
      for (let n = 0; n < 6000 && st().final && st().final!.paso < i; n++) g.step(1, false);
      for (let n = 0; n < 6000 && st().final && st().final!.paso === i && st().final!.ms < ms * k; n++) g.step(1, false);
      g.step(1, true);
    }, { i, ms, k });
    await shot(page, nombre);
  }
  expect(errores, errores.join(' | ')).toEqual([]);
});
