// Correcciones de presentación de la lectura final (build de un solo archivo): letra por voz, firmas, hojas de la pausa,
// puerta con la partida terminada, línea al comprar la cabaña y la victoria que se disuelve antes de abrir la carta.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { deserialize } from '../../src/game/guardado';
import { IPHONE_11, layout, open } from './ayuda';
import { QUERY, abrir, entrar } from './camino_arena';
import { cargarGuardado, conCaidas, conEntradaPagada, datos, recienLlegadoZ5 } from './preparados';

test.use(IPHONE_11);

const cartas = JSON.parse(readFileSync('data/cartas.json', 'utf8')).cartas as { id: number; firma: string }[];
const textos = JSON.parse(readFileSync('data/textos.json', 'utf8')) as { puerta: { cabana: { linea_al_comprar: string } } };
const CAPTURAS = process.env.CAPTURAS_DIR ?? 'test-results/capturas';

/** Abre la carta `id` desde un guardado (con la carta abierta el juego la muestra al cargar) y completa el texto. */
async function leerCarta(page: Page, id: number): Promise<void> {
  const s = recienLlegadoZ5();
  s.cards.found = Array.from({ length: id }, (_, i) => i + 1);
  s.cards.open = id;
  s.mode = 'card';
  await cargarGuardado(page, s);
  await open(page, QUERY);
  const veil = page.locator('.card-veil');
  await expect(veil).toBeVisible();
  await veil.click();
  await expect(veil).toHaveAttribute('data-complete', 'true');
}

test('la última línea del final y los créditos usan cada uno su letra', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  const f = await page.evaluate(() => {
    const g = (s: string) => getComputedStyle(document.querySelector(s) as HTMLElement);
    return { l: g('.final-linea').fontFamily + '|' + g('.final-linea').fontStyle, c: g('.final-credito').fontFamily + '|' + g('.final-credito').fontStyle };
  });
  expect(f.l).toMatch(/Georgia.*\|italic/);
  expect(f.c).toMatch(/system-ui.*\|normal/);
});

for (const id of [1, 3, 7, 9, 10, 11, 13, 14, 15]) {
  test(`carta ${id}: hojas de la pausa y firma @cartas`, async ({ page }) => {
    await leerCarta(page, id);
    const r = await page.evaluate(() => {
      const v = document.querySelector('.card-veil') as HTMLElement;
      const hojas = v.querySelector('.leaves') as HTMLElement;
      const i = hojas.querySelector('i') as HTMLElement;
      const sg = v.querySelector('.paper-sign') as HTMLElement;
      const cv = sg.querySelector('canvas') as HTMLCanvasElement | null;
      let filasVacias = -1;
      if (cv) {
        const d = cv.getContext('2d')!.getImageData(0, 0, cv.width, cv.height).data;
        filasVacias = 0;
        for (let y = 0; y < cv.height; y++) {
          let hay = false;
          for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 0) hay = true;
          if (hay) break;
          filasVacias++;
        }
      }
      return {
        hojas: getComputedStyle(hojas).display, anim: getComputedStyle(i).animationName, texto: sg.innerText, lienzos: sg.querySelectorAll('canvas').length,
        filasVacias, cuerpo: getComputedStyle(v.querySelector('.paper-body') as HTMLElement).fontSize,
      };
    });
    const conHojas = [3, 7, 10, 13].includes(id);
    expect(r.hojas).toBe(conHojas ? 'block' : 'none');
    if (conHojas) expect(r.anim).toBe('hoja');
    const firma = cartas.find(c => c.id === id)!.firma;
    const texto = firma.replace(/\[[^\]]*\]/g, '').trim();
    expect(r.texto).not.toMatch(/[[\]]/);
    if (texto) expect(r.texto).toContain(texto);
    if (firma.includes('[')) expect(r.lienzos).toBeGreaterThan(0);
    // El conejito de la firma imitada no tiene las orejas arriba: sus dos primeras filas están vacías.
    if (id === 10) expect(r.filasVacias).toBeGreaterThanOrEqual(2);
    if (id === 9 || id === 14) expect(r.filasVacias).toBe(0);
    if (id === 15) expect(r.cuerpo).toBe('20px');
    if (id === 1) expect(r.cuerpo).not.toBe('20px');
    await page.screenshot({ path: `${CAPTURAS}/fn-carta-${id}.png` });
  });
}

test('el rótulo vacío de la fase 3 no desaparece', async ({ page }) => {
  await open(page, 'manual=1&seed=7');
  const d = await page.evaluate(() => {
    const e = document.createElement('div');
    e.className = 'cb-fase';
    document.getElementById('app')!.appendChild(e);
    const s = getComputedStyle(e);
    const r = { display: s.display, ancho: e.getBoundingClientRect().width, borde: s.borderBottomWidth };
    e.remove();
    return r;
  });
  expect(d.display).not.toBe('none');
  expect(d.ancho).toBeGreaterThan(40);
  expect(d.borde).toBe('2px');
});

test('con la partida terminada la puerta conserva la inscripción y no muestra la línea del bosque', async ({ page }) => {
  const s = conCaidas(3);
  s.arena.won = true;
  s.arena.terminado = true;
  await cargarGuardado(page, s);
  await open(page, QUERY);
  await page.evaluate(() => window.game!.step(5, true));
  const v = await page.evaluate(() => {
    const cs = (q: string) => getComputedStyle(document.querySelector(q) as HTMLElement).display;
    return { caja: cs('.letrero-puerta'), inscripcion: cs('.letrero-inscripcion'), linea: cs('.letrero-linea'), fuente: getComputedStyle(document.querySelector('.letrero-inscripcion') as HTMLElement).fontFamily };
  });
  expect(v.caja).not.toBe('none');
  expect(v.inscripcion).not.toBe('none');
  expect(v.linea).toBe('none');
  expect(v.fuente).toMatch(/Georgia/);
  await page.screenshot({ path: `${CAPTURAS}/fn-puerta-final.png` });
});

test('al comprar la cabaña sale su línea', async ({ page }) => {
  const s = conCaidas(3);
  s.coins = 99999;
  for (const k of ['wood', 'wood_ancient', 'meat_bear', 'wood_oak', 'meat_boar', 'meat_rabbit', 'meat_deer']) s.stock[k] = 400;
  await cargarGuardado(page, s);
  await open(page, QUERY);
  const [cx, cy] = layout.upgrade_circles.cabana as number[];
  const comprada = await page.evaluate(({ x, y }) => {
    const g = window.game!;
    const st = g.state as { player: { x: number; y: number }; upgrades: { bought: string[] } };
    st.player.x = x; st.player.y = y;
    for (let i = 0; i < 3600 && !st.upgrades.bought.includes('cabana'); i++) g.step(1, false);
    g.step(2, true);
    return st.upgrades.bought.includes('cabana');
  }, { x: cx, y: cy });
  expect(comprada).toBe(true);
  await expect(page.locator('.despertar:not(.aviso-monte)')).toHaveText(textos.puerta.cabana.linea_al_comprar);
  await page.screenshot({ path: `${CAPTURAS}/fn-cabana-comprada.png` });
});

test('al vencer la arena sigue montada mientras se disuelve, ya guardada, y luego se abre la carta una sola vez', async ({ page }) => {
  await abrir(page, conEntradaPagada());
  await entrar(page);
  await page.evaluate(() => window.game!.__vencerJefe!());
  await page.waitForTimeout(350);
  await expect(page.locator('#app.en-arena')).toHaveCount(1);
  await expect(page.locator('.card-veil')).toBeHidden();
  const guardado = await page.evaluate(() => localStorage.getItem('bosque.save.v2'));
  const st = deserialize(guardado!, datos)!;
  expect(st.arena.won).toBe(true);
  expect(st.cards.found.length).toBe(15);
  await page.screenshot({ path: `${CAPTURAS}/fn-victoria-350ms.png` });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${CAPTURAS}/fn-victoria-850ms.png` });
  await expect(page.locator('.card-veil')).toBeVisible();
  await expect(page.locator('#app.en-arena')).toHaveCount(0);
});
