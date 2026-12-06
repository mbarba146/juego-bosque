// La Content-Security-Policy del build publicado (dist/, la pone vite.config.ts): el juego tiene que
// arrancar y jugarse con ella sin una sola violación. Sirve dist/ con `vite preview` dentro de la
// prueba (se cierra al terminar) porque la política 'self' no aplica igual a una página file://.
import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';
import { preview, type PreviewServer } from 'vite';
import { TIEMPOS } from '../../src/cinematica/planos/tiempos';
import { IPHONE_11 } from './ayuda';
import { info, saltar } from './pelicula_ayuda';
import { cargarGuardado, conEntradaPagada } from './preparados';

test.use(IPHONE_11);

let server: PreviewServer;
let url = '';

test.beforeAll(async () => {
  server = await preview({ preview: { port: 4319, host: '127.0.0.1' }, logLevel: 'silent' });
  url = server.resolvedUrls!.local[0];
});

test.afterAll(async () => {
  await server?.close();
});

interface Violation { directive: string; blocked: string }

/** Abre la página juntando violaciones de CSP (evento y consola) y errores. */
async function abrir(page: Page, query = ''): Promise<{ violations: () => Promise<Violation[]>; errors: string[] }> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' || /Content Security Policy|Content-Security-Policy/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: { directive: string; blocked: string }[] };
    w.__csp = [];
    document.addEventListener('securitypolicyviolation', e => w.__csp.push({ directive: e.effectiveDirective, blocked: e.blockedURI }));
  });
  await page.goto(url + query);
  await expect.poll(() => page.evaluate(() => typeof window.game?.step), { timeout: 20000 }).toBe('function');
  return { violations: () => page.evaluate(() => (window as unknown as { __csp: Violation[] }).__csp), errors };
}

test('dist/ lleva una CSP estricta y el build de pruebas no', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const csp = /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(html)?.[1] ?? '';

  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'none'");
  expect(csp).not.toContain('unsafe-eval');
  expect(csp).not.toContain('unsafe-inline');
  expect(csp).not.toMatch(/https?:|\*/); // ningún origen externo
  // La política va antes del primer estilo y del primer script: solo aplica a lo que viene después.
  expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<style'));
  expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<script'));

  expect(readFileSync('dist-single/index.html', 'utf8')).not.toContain('Content-Security-Policy');
});

test('con la CSP el juego arranca y se juega 5 segundos sin violaciones', async ({ page }) => {
  const { violations, errors } = await abrir(page, '?seed=7');

  // Los estilos en línea pasaron el hash: el HUD está en su sitio y el canvas dibuja.
  await expect(page.locator('.hud')).toBeVisible();
  expect(await page.evaluate(() => getComputedStyle(document.body).position)).toBe('fixed');
  const box = await page.locator('#world canvas').boundingBox();
  expect(box && box.width > 0 && box.height > 0).toBe(true);

  await page.locator('.title:not([hidden])').click();
  const before = await page.evaluate(() => { const s = window.game!.state as { t: number; player: { y: number } }; return { t: s.t, y: s.player.y }; });
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(5000);
  await page.keyboard.up('ArrowUp');
  const after = await page.evaluate(() => { const s = window.game!.state as { t: number; player: { y: number } }; return { t: s.t, y: s.player.y }; });

  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
  expect(after.t - before.t).toBeGreaterThan(3); // el bucle real corrió (con GL por software va algo lento)
  expect(after.y).toBeLessThan(before.y - 20); // y el jugador caminó
  // El guardado también funciona bajo la política.
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await page.evaluate(() => localStorage.getItem('bosque.save.v2'))).not.toBeNull();

  expect(await violations()).toEqual([]);
  expect(errors).toEqual([]);
});

test('la CSP bloquea de verdad eval y los scripts en línea (y el detector de violaciones funciona)', async ({ page }) => {
  const { violations } = await abrir(page);
  expect(await violations()).toEqual([]);

  // Dentro de un setTimeout: el código que Playwright evalúa directamente está exento de la CSP,
  // así que el intento tiene que salir de una tarea de la propia página.
  const result = await page.evaluate(() => new Promise<{ evalBlocked: boolean; inlineRan: boolean }>(resolve => {
    setTimeout(() => {
      const out = { evalBlocked: false, inlineRan: false };
      try { new Function('return 1')(); } catch { out.evalBlocked = true; }
      const s = document.createElement('script');
      s.textContent = 'window.__inline = true';
      document.head.appendChild(s);
      out.inlineRan = (window as unknown as { __inline?: boolean }).__inline === true;
      resolve(out);
    }, 0);
  }));

  expect(result).toEqual({ evalBlocked: true, inlineRan: false });
  await expect.poll(async () => (await violations()).length).toBeGreaterThanOrEqual(2);
  expect((await violations()).every(v => v.directive.startsWith('script-src'))).toBe(true);
});

test('las ayudas de pruebas (jefe, colocar, vida del oso, racha, película, texturas) no están en el build publicado y sí en el de un solo archivo', () => {
  // Las de window.game (src/hook.ts). El CI vigila todas, también las del panel, con scripts/guardia-ayudas.mjs.
  const nombres = ['__vencerJefe', '__colocar', '__vidaOso', '__racha', '__pelicula', '__texturas'];
  const js = readdirSync('dist/assets').filter(f => f.endsWith('.js'));
  expect(js.length).toBeGreaterThan(0);
  const unico = readFileSync('dist-single/index.html', 'utf8');
  for (const nombre of nombres) {
    for (const f of js) expect(readFileSync(`dist/assets/${f}`, 'utf8'), `${nombre} en ${f}`).not.toContain(nombre);
    expect(unico, `${nombre} en dist-single`).toContain(nombre);
  }
});

test('en el build publicado ?manual=1 no detiene el juego (un enlace no puede congelarlo)', async ({ page }) => {
  await abrir(page, '?seed=7&scene=play&manual=1');
  const t0 = await page.evaluate(() => (window.game!.state as { t: number }).t);
  await page.waitForTimeout(3000);
  const t1 = await page.evaluate(() => (window.game!.state as { t: number }).t);
  expect(t1 - t0).toBeGreaterThan(1); // el bucle real corre solo, sin step()
});

test('con la CSP se entra a la arena, se pelea y se sale sin violaciones', async ({ page }) => {
  await cargarGuardado(page, conEntradaPagada());
  const { violations, errors } = await abrir(page, '?seed=7&scene=play');
  // El portón se cruza caminando (el guardado ya trae la entrada pagada): se coloca al jugador al pie de la puerta.
  await page.evaluate(() => { const s = window.game!.state as { player: { x: number; y: number } }; s.player.x = 180; s.player.y = 640; });
  await page.keyboard.down('ArrowUp');
  await expect.poll(() => page.evaluate(() => window.game!.scene), { timeout: 15000 }).toBe('arena');
  await page.keyboard.up('ArrowUp');
  await expect(page.locator('.cb-ui:not(.mt-ui)')).toBeVisible();
  await page.keyboard.down('Space'); // dispara un rato con el teclado
  await page.waitForTimeout(1500);
  await page.keyboard.up('Space');
  expect(await page.evaluate(() => (window.game!.combate as { jefe: { estado: string } }).jefe.estado)).not.toBe('SENTADO');
  // Un guardado a media pelea se lee de vuelta con la entrada pagada.
  await page.evaluate(() => dispatchEvent(new Event('pagehide')));
  const guardado = await page.evaluate(() => localStorage.getItem('bosque.save.v2'));
  expect(guardado).not.toBeNull();
  expect(await violations()).toEqual([]);
  expect(errors).toEqual([]);
});

test('dist/ lleva la película en un chunk aparte, sin el panel de revisión ni los nombres de los planos', () => {
  const js = readdirSync('dist/assets').filter(f => f.endsWith('.js'));
  const entrada = /<script[^>]*src="\.\/assets\/([^"]+\.js)"/.exec(readFileSync('dist/index.html', 'utf8'))![1];
  const aparte = js.filter(f => f !== entrada);
  expect(aparte, 'la película va en su propio chunk').toHaveLength(1);
  expect(readFileSync(`dist/assets/${entrada}`, 'utf8')).toContain(aparte[0]); // y la entrada lo pide con import()
  const textos = [...js.map(f => readFileSync(`dist/assets/${f}`, 'utf8')), readFileSync('dist-single/index.html', 'utf8')];
  // Cadenas propias del panel (src/cinematica/revision/) y los nombres de los planos, como literales del código.
  const delPanel = ['Acto 0 · el presente', 'No hay una ficha', 'segura-arriba', '__planos', ' · recortable'];
  const nombres = TIEMPOS.map(t => t.nombre).flatMap(n => [`"${n}"`, `'${n}'`, `\`${n}\``]);
  for (const t of textos) for (const c of [...delPanel, ...nombres]) expect(t.includes(c), c).toBe(false);
});

test('con la CSP la película corre en dist/ sin violaciones, con Phaser en pausa, y al saltarla vuelve el juego', async ({ page }) => {
  const g = conEntradaPagada();
  g.arena.won = true; // se cerró la app a media película: al entrar a jugar empieza otra vez
  await cargarGuardado(page, g);
  const pedidos: string[] = [];
  page.on('request', r => pedidos.push(r.url()));
  const { violations, errors } = await abrir(page, '?seed=7&scene=play');
  await expect.poll(async () => (await info(page)).fase, { timeout: 20000 }).toBe('pelicula');
  expect(pedidos.some(u => /\/assets\/indice-[^/]+\.js$/.test(u)), 'el chunk de la película se pidió aparte').toBe(true);
  const a = await info(page);
  await page.waitForTimeout(1000);
  const b = await info(page);
  expect(b.t).toBeGreaterThan(a.t + 300);
  expect(b).toMatchObject({ phaserPausado: true, phaserDormido: true });
  const t = await page.evaluate(() => (window.game!.state as { t: number }).t);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window.game!.state as { t: number }).t), 'el juego no simula').toBe(t);
  await saltar(page);
  expect(await page.evaluate(() => (window.game!.state as { arena: { terminado: boolean } }).arena.terminado)).toBe(true);
  expect(await info(page)).toMatchObject({ activa: false, phaserPausado: false, phaserDormido: false });
  expect(await violations()).toEqual([]);
  expect(errors).toEqual([]);
});
