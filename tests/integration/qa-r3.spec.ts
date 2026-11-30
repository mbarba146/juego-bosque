// QA R3 (puerta de la vuelta 2): regresión de punta a punta con el hook window.game y guardados preparados.
// Tipo: Integración (BLOQUEANTE). Capturas en $CAPTURAS_DIR/qa (por omisión test-results/capturas/qa).
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11, balance, corridaLeyendo, layout, open, snap, start, wait, walkTo, build, type Corrida } from './ayuda';
import { QUERY, abrir, arena, caer, entrar, vencer } from './camino_arena';
import { cargarGuardado, conCaidas, recienLlegadoZ5, texto } from './preparados';

test.use(IPHONE_11);
test.setTimeout(240_000);

const QA = `${process.env.CAPTURAS_DIR ?? 'test-results/capturas'}/qa`;

test('1. partida nueva, vende leña y abre la zona 2 @qa', async ({ page }) => {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  const s0 = await snap(page);
  expect(s0.coins).toBe(0);
  const r: Corrida = await corridaLeyendo(page, ['mochila', 'hacha_hierro', 'camino_z2'], c => c.deepest >= 2);
  expect(r.stats.sales).toBeGreaterThanOrEqual(1);
  expect(r.deepest).toBe(2);
  expect(r.mode).toBe('zone');
  await page.screenshot({ path: `${QA}/q1-zona2.png` });
  await wait(page, 30);
  await page.locator('.cine').click();
  await wait(page, 60);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect(errores, errores.join('\n')).toEqual([]);
});

test('2. pausa al leer una carta: se nota y el reloj no corre @qa', async ({ page }) => {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  await page.evaluate(() => {
    const st = window.game!.state as { cards: { loot: { id: number; x: number; y: number } | null }; player: { x: number; y: number } };
    st.cards.loot = { id: 1, x: st.player.x, y: st.player.y };
  });
  await wait(page, 2);
  expect(await page.evaluate(() => window.game!.scene)).toBe('card');
  const a = await snap(page);
  // Empujar el joystick durante la carta no mueve nada ni corre el reloj.
  await page.evaluate(() => { const g = window.game!; g.joystick(1, 0); g.step(180, false); g.joystick(0, 0); g.step(1, true); });
  const b = await snap(page);
  expect(b.t).toBe(a.t);
  expect(b.player).toEqual(a.player);
  expect(b.customers.length).toBe(a.customers.length);
  await expect(page.locator('.card-veil')).toBeVisible();
  await page.screenshot({ path: `${QA}/q2-carta-pausa.png` });
  await page.waitForTimeout(500);
  await page.locator('.card-veil').click();
  await page.waitForTimeout(500);
  await page.locator('.card-veil').click();
  expect(await page.evaluate(() => window.game!.scene)).toBe('resume');
  await wait(page, 120);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect((await snap(page)).t).toBeGreaterThan(b.t);
  // Pausa por botón: cartel y reloj parado.
  await page.getByRole('button', { name: 'Pausa' }).click();
  await wait(page, 1);
  await expect(page.locator('.pause-pill')).toBeVisible();
  const t0 = (await snap(page)).t;
  await wait(page, 120);
  expect((await snap(page)).t).toBe(t0);
  await page.screenshot({ path: `${QA}/q2-pausa-boton.png` });
  expect(errores, errores.join('\n')).toEqual([]);
});

test('3. hora pico: aviso, activa, resumen y reposo; llegan más clientes @qa', async ({ page }) => {
  const errores = await open(page, 'manual=1&seed=7');
  await start(page);
  const cfg = balance.rush as { warning_s: number; duration_s: number; summary_s: number; first_needs_sales: number };
  type R = { rush: { phase: string; nextAt: number }; stats: { sales: number }; customers: { id: number }[] };
  const fase = (): Promise<string> => page.evaluate(() => (window.game!.state as R).rush.phase);
  // Clientes distintos vistos en 12 s con el jugador quieto.
  const llegadas = (seg: number): Promise<number> => page.evaluate(s => {
    const g = window.game!; const seen = new Set<number>();
    for (let i = 0; i < 60 * s; i++) { g.step(1, false); for (const c of (g.state as R).customers) seen.add(c.id); }
    return seen.size;
  }, seg);
  // Sin ventas suficientes no se anuncia, aunque ya sea la hora.
  await page.evaluate(() => { (window.game!.state as R).rush.nextAt = 0; });
  await wait(page, 5);
  expect(await fase()).toBe('idle');
  const reposo = await llegadas(12);
  await page.evaluate(n => { (window.game!.state as R).stats.sales = n; }, cfg.first_needs_sales);
  await wait(page, 2);
  expect(await fase()).toBe('warning');
  await expect(page.locator('.rush')).toBeVisible();
  await page.screenshot({ path: `${QA}/q3-hora-pico-aviso.png` });
  await page.evaluate(s => window.game!.step(Math.ceil(60 * s) + 2, false), cfg.warning_s);
  await wait(page, 1);
  expect(await fase()).toBe('active');
  await page.screenshot({ path: `${QA}/q3-hora-pico-activa.png` });
  const pico = await llegadas(12);
  expect(pico, `reposo ${reposo} vs pico ${pico}`).toBeGreaterThan(reposo);
  await page.evaluate(s => { const g = window.game!; for (let i = 0; i < 60 * s && (g.state as R).rush.phase === 'active'; i++) g.step(1, false); g.step(1, true); }, cfg.duration_s);
  expect(await fase()).toBe('summary');
  await page.screenshot({ path: `${QA}/q3-hora-pico-resumen.png` });
  await page.evaluate(s => window.game!.step(Math.ceil(60 * s) + 5, false), cfg.summary_s);
  await wait(page, 1);
  expect(await fase()).toBe('idle');
  expect(errores, errores.join('\n')).toEqual([]);
});

const entradaItems = (mult: number): Record<string, number> => {
  const it = (balance.arena as { entry: { items: Record<string, number> } }).entry.items;
  return Object.fromEntries(Object.entries(it).map(([k, n]) => [k === 'firewood_any' ? 'wood' : k, Math.ceil(n * mult)]));
};
/** El estado del letrero del portón: rayas y línea. Se acerca al portón sin cruzarlo (la entrada no está pagada). */
async function letrero(page: Page): Promise<{ total: string; linea: string; visible: boolean }> {
  await page.evaluate(([x, y]) => { const g = window.game!; const p = (g.state as { player: { x: number; y: number } }).player; p.x = x; p.y = y; g.step(2, true); }, [180, 640]);
  const l = page.locator('.letrero-puerta');
  return {
    visible: await l.isVisible(),
    total: (await page.locator('.letrero-rayas').getAttribute('data-total')) ?? '',
    linea: ((await page.locator('.letrero-linea').textContent()) ?? '').trim(),
  };
}

test('4. cuatro caídas seguidas: arena cerrada, entrada a 0, caídas suben y el letrero cambia @qa', async ({ page }) => {
  test.setTimeout(480_000);
  const errores = await abrir(page);
  const lineas: string[] = [];
  for (let n = 1; n <= 4; n++) {
    await entrar(page);
    expect((await arena(page)).inside).toBe(true);
    if (n === 2) await page.screenshot({ path: `${QA}/q4-reentrada-2.png` });
    await caer(page);
    const a = await arena(page);
    expect(a, `caída ${n}`).toMatchObject({ inside: false, paid: false, deaths: n });
    expect(a.progress.coins + Object.values(a.progress.items).reduce((x, y) => x + y, 0), `caída ${n}: entrada a 0`).toBe(0);
    expect(await page.evaluate(() => window.game!.combate)).toBeNull();
    await page.screenshot({ path: `${QA}/q4-despertar-${n}.png` });
    const l = await letrero(page);
    expect(l.visible, `caída ${n}: letrero visible`).toBe(true);
    expect(l.total, `caída ${n}: rayas`).toBe(String(n));
    lineas.push(l.linea);
    await page.screenshot({ path: `${QA}/q4-letrero-${n}.png` });
    // El portón no deja pasar sin pagar.
    await page.evaluate(() => { const g = window.game!; g.joystick(0, -1); g.step(200, false); g.joystick(0, 0); g.step(1, true); });
    expect(await page.evaluate(() => window.game!.scene), `caída ${n}: portón cerrado`).toBe('play');
    // Para la siguiente vuelta: se vuelve a juntar la entrada (guardado preparado de la lógica real) y se paga en el círculo.
    await page.evaluate(([items, c]) => {
      const g = window.game!; const s = g.state as { stock: Record<string, number> };
      for (const [k, v] of Object.entries(items)) s.stock[k] = (s.stock[k] ?? 0) + v;
      g.step(1, false);
    }, [entradaItems(1), 0] as const);
    const [cx, cy] = layout.landmarks.arena_circle as number[];
    await walkTo(page, cx, cy, 3);
    await page.evaluate(() => { const g = window.game!; for (let i = 0; i < 60 * 40 && !(g.state as { arena: { paid: boolean } }).arena.paid; i++) g.step(1, false); g.step(1, true); });
    expect((await arena(page)).paid, `caída ${n}: se vuelve a pagar`).toBe(true);
  }
  // Cada letrero distinto del anterior (las líneas cambian con las caídas).
  for (let i = 1; i < lineas.length; i++) expect(lineas[i], `línea ${i + 1} igual a la anterior: ${JSON.stringify(lineas)}`).not.toBe(lineas[i - 1]);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('5. la cabaña tras la 3.ª caída baja la entrada @qa', async ({ page }) => {
  const errores = await abrir(page, conCaidas(3));
  // Antes de la 3.ª caída no aparece; con 3 sí se puede pagar. Va a su círculo con lo necesario.
  const cab = balance.upgrades.find((u: { id: string }) => u.id === 'cabana') as { items: Record<string, number> };
  const itemsCab = Object.fromEntries(Object.entries(cab.items).map(([k, n]) => [k === 'firewood_any' ? 'wood' : k, n]));
  await page.evaluate(items => { const s = window.game!.state as { stock: Record<string, number> }; s.stock = { ...items }; }, itemsCab);
  const [cx, cy] = layout.upgrade_circles.cabana as number[];
  await walkTo(page, cx, cy, 3);
  await page.evaluate(() => { const g = window.game!; for (let i = 0; i < 60 * 60 && !(g.state as { upgrades: { bought: string[] } }).upgrades.bought.includes('cabana'); i++) g.step(1, false); g.step(1, true); });
  expect((await snap(page)).upgrades.bought).toContain('cabana');
  await page.screenshot({ path: `${QA}/q5-cabana.png` });
  // La entrada baja: con el 75 % exacto se paga; con el 100 % de antes sobra y vuelve al almacén.
  const bajo = entradaItems(0.75), pleno = entradaItems(1);
  expect(bajo.wood).toBeLessThan(pleno.wood);
  await page.evaluate(items => { const s = window.game!.state as { stock: Record<string, number> }; s.stock = { ...items }; }, bajo);
  const [ax, ay] = layout.landmarks.arena_circle as number[];
  await walkTo(page, ax, ay, 3);
  await page.evaluate(() => { const g = window.game!; for (let i = 0; i < 60 * 60 && !(g.state as { arena: { paid: boolean } }).arena.paid; i++) g.step(1, false); g.step(1, true); });
  expect((await arena(page)).paid, 'con el 75 % de la entrada ya abre').toBe(true);
  expect(await arena(page)).toMatchObject({ cabinAt: 3 });
  // La caída siguiente reaparece junto a la cabaña.
  await entrar(page);
  await caer(page);
  const p = (await snap(page)).player;
  const [rx, ry] = layout.landmarks.cabin_respawn as number[];
  expect(Math.hypot(p.x - rx, p.y - ry), 'reaparece en la cabaña').toBeLessThan(40);
  expect((await arena(page)).deaths).toBe(4);
  const l = await letrero(page);
  await page.screenshot({ path: `${QA}/q5-letrero-cabana.png` });
  expect(l.total).toBe('4');
  expect(errores, errores.join('\n')).toEqual([]);
});

test('6. recargar a media pelea conserva la entrada y no suma caída @qa', async ({ page }) => {
  const errores = await abrir(page, conCaidas(2));
  await page.evaluate(() => { const s = window.game!.state as { stock: Record<string, number> }; s.stock = {}; (window.game!.state as { arena: { paid: boolean } }).arena.paid = true; });
  await entrar(page);
  await page.evaluate(() => { const g = window.game!; g.hold('Space', true); g.step(90, false); g.hold('Space', false); g.step(1, true); });
  expect((await arena(page)).inside).toBe(true);
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  expect(await arena(page)).toMatchObject({ inside: false, paid: true, deaths: 2 });
  expect(await page.evaluate(() => window.game!.combate)).toBeNull();
  expect((await snap(page)).mode).toBe('play');
  await page.screenshot({ path: `${QA}/q6-recarga.png` });
  await entrar(page); // la pelea vuelve a empezar de cero
  const c = await page.evaluate(() => window.game!.combate as { jefe: { fase: number }; jugador: { vida: number } });
  expect(c.jefe.fase).toBe(1);
  expect(c.jugador.vida).toBe(100);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('7. vence con la ayuda de pruebas, carta 15, final, título y vuelve a entrar @qa', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await vencer(page);
  expect((await snap(page)).cards.open).toBe(15);
  await page.screenshot({ path: `${QA}/q7-carta15.png` });
  const veil = page.locator('.card-veil');
  await page.waitForTimeout(500);
  await veil.click();
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toBeHidden();
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  await page.evaluate(() => { const g = window.game!; for (let n = 0; n < 6000 && g.scene === 'final'; n++) g.step(1, false); g.step(1, true); });
  expect(await page.evaluate(() => window.game!.scene)).toBe('title');
  await page.screenshot({ path: `${QA}/q7-titulo.png` });
  expect(await arena(page)).toMatchObject({ won: true, inside: false });
  await page.goto(build('manual=1&seed=7&persist=1'));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  await page.evaluate(() => { const g = window.game!; g.press('Enter'); g.step(1); });
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect((await snap(page)).cards.found).toContain(15);
  // La puerta queda cerrada para siempre: caminar hacia ella no mete a la arena.
  await page.evaluate(([x, y]) => { const g = window.game!; const p = (g.state as { player: { x: number; y: number } }).player; p.x = x; p.y = y; g.joystick(0, -1); g.step(240, false); g.joystick(0, 0); g.step(1, true); }, [180, 640]);
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  await page.screenshot({ path: `${QA}/q7-mundo-final.png` });
  expect(errores, errores.join('\n')).toEqual([]);
});

const manipulados: [string, (s: string) => string][] = [
  ['JSON truncado', s => s.slice(0, s.length >> 1)],
  ['arena con caída de cabaña imposible', s => { const o = JSON.parse(s); o.state.arena.cabinAt = o.state.arena.deaths + 5; return JSON.stringify(o); }],
  ['caídas negativas', s => { const o = JSON.parse(s); o.state.arena.deaths = -3; return JSON.stringify(o); }],
  ['caídas infinitas', s => s.replace(/"deaths":\d+/, '"deaths":1e999')],
  ['versión futura', s => { const o = JSON.parse(s); o.version = 99; return JSON.stringify(o); }],
  ['jugador dentro de la arena sin combate', s => { const o = JSON.parse(s); o.state.mode = 'arena'; o.state.arena.inside = true; return JSON.stringify(o); }],
];
for (const [nombre, alterar] of manipulados) {
  test(`8. guardado manipulado (${nombre}) no rompe el juego @qa`, async ({ page }) => {
    const malo = alterar(texto(conCaidas(2)));
    await page.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }, ['bosque.save.v2', malo] as const);
    const errores = await open(page, QUERY);
    const s = await snap(page);
    expect(['play', 'arena']).toContain(s.mode);
    await page.evaluate(() => { const g = window.game!; g.joystick(1, 0); g.step(120, false); g.joystick(0, 0); g.step(1, true); });
    const a = await arena(page);
    // O se descartó (partida nueva) o se aceptó ya saneado: en los dos casos el estado es coherente y el juego avanza.
    expect(Number.isFinite(a.deaths) && a.deaths >= 0).toBe(true);
    expect(a.cabinAt === null || a.cabinAt <= a.deaths).toBe(true);
    expect(await page.evaluate(() => window.game!.scene)).not.toBe('arena');
    expect(Number.isFinite((await snap(page)).t)).toBe(true);
    await page.screenshot({ path: `${QA}/q8-${nombre.replace(/[^a-z]/gi, '')}.png` });
    expect(errores, errores.join('\n')).toEqual([]);
  });
}

for (const [ancho, alto] of [[414, 896], [414, 715]] as const) {
  test(`9. arranca sin errores de consola a ${ancho}x${alto} @qa`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto });
    const errores = await open(page, 'seed=7');
    await expect(page.locator('.title:not([hidden])')).toBeVisible();
    await page.screenshot({ path: `${QA}/q9-titulo-${ancho}x${alto}.png` });
    await page.locator('.title:not([hidden])').click();
    await expect.poll(async () => (await snap(page)).t).toBeGreaterThan(1);
    // Los botones de la parte baja quedan dentro de la pantalla.
    for (const nombre of [/Pausa/, /Diario/]) {
      const b = await page.getByRole('button', { name: nombre }).first().boundingBox();
      expect(b, String(nombre)).not.toBeNull();
      expect(b!.y + b!.height).toBeLessThanOrEqual(alto);
      expect(b!.x + b!.width).toBeLessThanOrEqual(ancho);
    }
    await page.screenshot({ path: `${QA}/q9-juego-${ancho}x${alto}.png` });
    expect(errores, errores.join('\n')).toEqual([]);
  });
}
