// V17: la película final dentro del juego (build de un solo archivo; modo manual: el juego solo avanza con step(), la
// película corre sola con su requestAnimationFrame). Vencer al jefe → la película a pantalla completa, sin texto encima,
// con Phaser en pausa y las entradas del juego inertes → saltarla (mantener 1,2 s) o dejarla acabar → el mundo terminado,
// directo, con la carta 15 en el diario sin abrirse y sin créditos. Recargar a media película la empieza otra vez. Con el
// juego en silencio no se crea ningún nodo de audio; con sonido, las marcas suenan por el sintetizador del juego.
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { TIEMPOS } from '../../src/cinematica/planos/tiempos';
import { IPHONE_11, build } from './ayuda';
import { QUERY, abrir, entrar, vencer } from './camino_arena';
import { conEntradaPagada } from './preparados';
import { contarNodosDeAudio, escena, info, mundoTerminado, nodosDeAudio, saltar, textoEncima } from './pelicula_ayuda';

test.use(IPHONE_11);
test.setTimeout(120_000);

// La película no se importa aquí (arrastra JSON, que el cargador de Playwright no lee sin atributos): su tabla de
// tiempos sí, y los golpes de P2.7 (G27.toques, sus marcas `golpe`) se leen del código del plano.
const P27 = TIEMPOS.find(t => t.id === 'P2.7')!;
const INICIO_P27 = TIEMPOS.slice(0, TIEMPOS.indexOf(P27)).reduce((n, t) => n + t.ms, 0);
const GOLPES = /G27 = \{ toques: \[([^\]]*)\]/.exec(readFileSync('src/cinematica/planos/acto2_e.ts', 'utf8'))![1].split(',').length;

test('al vencer entra la película a pantalla completa, sin texto encima y con Phaser en pausa; saltarla deja el mundo terminado @v17', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await vencer(page);
  const a = await info(page);
  await page.waitForTimeout(700);
  const b = await info(page);
  expect(b.t, 'la película corre sola').toBeGreaterThan(a.t + 300);
  expect(b).toMatchObject({ activa: true, fase: 'pelicula', duracion: 280000, phaserPausado: true, phaserDormido: true });
  expect(await page.locator('.pelicula-capa canvas').boundingBox()).toEqual({ x: 0, y: 0, width: 414, height: 896 });
  const colores = await page.evaluate(() => {
    const c = document.querySelector('.pelicula-capa canvas') as HTMLCanvasElement, d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const s = new Set<number>();
    for (let i = 0; i < d.length; i += 4) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return s.size;
  });
  expect(colores, 'el lienzo tiene dibujo').toBeGreaterThan(4);
  // Cero texto encima: nada legible ni etiquetas accesibles visibles (ni HUD, ni botones, ni carta).
  expect(await textoEncima(page)).toEqual({ texto: '', etiquetas: [] });
  await expect(page.locator('.card-veil')).toBeHidden();
  // Las entradas del juego no hacen nada: joystick, disparo y pausa por el gancho; y un toque corto no la salta.
  const jugador = (): Promise<string> => page.evaluate(() => JSON.stringify((window.game!.state as { player: unknown }).player));
  const antes = await jugador();
  await page.evaluate(() => { const g = window.game!; g.joystick(1, 0); g.press('Space'); g.press('Escape'); g.step(120, true); g.joystick(0, 0); });
  await page.mouse.click(207, 448);
  await page.waitForTimeout(300);
  expect(await escena(page)).toBe('final');
  expect(await jugador()).toBe(antes);
  expect((await info(page)).activa).toBe(true);
  await saltar(page);
  await mundoTerminado(page);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('dejada correr (acelerada) hasta el final termina sola y deja el mismo mundo terminado @v17', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await vencer(page);
  await page.evaluate(() => { const p = window.game!.__pelicula!; p.ir(window.game!.cinematica!.duracion - 6000); p.velocidad(4); });
  await expect.poll(() => escena(page), { timeout: 15000 }).toBe('play');
  await mundoTerminado(page);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('recargar a media película la empieza otra vez desde el principio @v17', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await vencer(page);
  await page.evaluate(() => window.game!.__pelicula!.ir(120000));
  await expect.poll(async () => (await info(page)).t).toBeGreaterThan(120000);
  await page.evaluate(() => dispatchEvent(new Event('pagehide'))); // se guarda como al cerrar la app
  const g = JSON.parse((await page.evaluate(() => localStorage.getItem('bosque.save.v2')))!).state;
  expect(g.mode).toBe('play');
  expect(g.arena).toMatchObject({ won: true, terminado: false });
  await page.goto(build(QUERY.slice(1)));
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  await expect.poll(async () => (await info(page)).fase, { timeout: 15000 }).toBe('pelicula');
  const i = await info(page);
  expect(i.t, 'empieza desde P0.1').toBeLessThan(3000);
  expect(i.phaserPausado).toBe(true);
  expect(await escena(page)).toBe('final');
  expect(await textoEncima(page)).toEqual({ texto: '', etiquetas: [] });
  await saltar(page);
  await mundoTerminado(page);
  expect(errores, errores.join('\n')).toEqual([]);
});

for (const muted of [true, false]) {
  const nombre = muted
    ? 'con el juego en silencio la película no crea ningún nodo de audio'
    : 'con sonido, los golpes de P2.7 suenan por el sintetizador del juego';
  test(`${nombre} @v17`, async ({ page }) => {
    await contarNodosDeAudio(page);
    const s = conEntradaPagada();
    s.settings.muted = muted;
    const errores = await abrir(page, s);
    await page.keyboard.press('KeyZ'); // un gesto: arranca el sonido del juego, como el primer toque
    await entrar(page);
    await page.evaluate(() => window.game!.__vencerJefe!());
    const n0 = await nodosDeAudio(page);
    await expect.poll(async () => (await info(page)).fase, { timeout: 15000 }).toBe('pelicula');
    await page.evaluate(ms => { const p = window.game!.__pelicula!; p.ir(ms); p.velocidad(3); }, INICIO_P27 - 300);
    await expect.poll(async () => (await info(page)).t, { timeout: 15000 }).toBeGreaterThan(INICIO_P27 + P27.ms);
    const oidas = await page.evaluate(() => window.game!.__pelicula!.oidas());
    if (muted) {
      expect(await nodosDeAudio(page)).toBe(n0);
      expect(oidas).toEqual([]);
    } else {
      expect(oidas.filter(x => x === 'golpe')).toHaveLength(GOLPES);
      expect(await nodosDeAudio(page) - n0).toBeGreaterThan(GOLPES * 2);
    }
    await saltar(page);
    if (muted) expect(await nodosDeAudio(page)).toBe(n0);
    expect(errores, errores.join('\n')).toEqual([]);
  });
}
