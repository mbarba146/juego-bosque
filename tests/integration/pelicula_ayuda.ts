// Ayudas de las pruebas de la película final dentro del juego (V17): leer su estado por el gancho de pruebas, saltarla
// como en el teléfono, comprobar que no queda texto encima, el mundo terminado al volver y contar nodos de audio.
import { expect, type Page } from '@playwright/test';
import { layout } from './ayuda';

export interface InfoPelicula {
  activa: boolean; fase: string | null; t: number; duracion: number; phaserPausado: boolean; phaserDormido: boolean;
}

export const info = (page: Page): Promise<InfoPelicula> => page.evaluate(() => window.game!.cinematica as InfoPelicula);
export const escena = (page: Page): Promise<string> => page.evaluate(() => window.game!.scene);

/** Mantiene el dedo `ms` sobre la película (para saltarla hace falta 1,2 s); `aMitad` se llama a los `ms / 2`. */
export async function mantener(page: Page, ms: number, aMitad?: () => Promise<unknown>): Promise<void> {
  const c = await page.locator('.pelicula-capa canvas').boundingBox();
  expect(c, 'la película está en pantalla').not.toBeNull();
  await page.mouse.move(c!.x + c!.width / 2, c!.y + c!.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms / 2);
  await aMitad?.();
  await page.waitForTimeout(ms / 2);
  await page.mouse.up();
}

/** Salta la película manteniendo 1,4 s y espera a estar de vuelta en el juego. */
export async function saltar(page: Page): Promise<void> {
  await mantener(page, 1400);
  await expect.poll(() => escena(page), { timeout: 5000 }).toBe('play');
}

/** Lo que se puede leer encima de la película: el texto visible de la página y las etiquetas accesibles visibles. */
export function textoEncima(page: Page): Promise<{ texto: string; etiquetas: string[] }> {
  return page.evaluate(() => {
    const ve = (e: Element): boolean => (e as HTMLElement).checkVisibility({ visibilityProperty: true, opacityProperty: true });
    const etiquetas = [...document.querySelectorAll('[aria-label]')].filter(ve).map(e => e.getAttribute('aria-label') ?? '');
    return { texto: document.body.innerText.trim(), etiquetas };
  });
}

/** De vuelta, directo al mundo terminado: sin título, sin carta abierta, sin créditos; la 15 en el diario; guardado así. */
export async function mundoTerminado(page: Page): Promise<void> {
  await expect.poll(() => escena(page)).toBe('play');
  await page.evaluate(() => window.game!.step(1, true));
  const s = await page.evaluate(() => JSON.parse(JSON.stringify(window.game!.state)));
  expect(s.arena).toMatchObject({ won: true, terminado: true, inside: false });
  expect(s.final).toBeNull();
  expect(s.cards.found.filter((id: number) => id === 15)).toHaveLength(1);
  expect(s.cards.open).toBeNull();
  expect([s.player.x, s.player.y]).toEqual(layout.player.start);
  expect(await info(page)).toMatchObject({ activa: false, fase: null, phaserPausado: false });
  await expect(page.locator('.pelicula-capa')).toHaveCount(0);
  await expect(page.locator('.card-veil')).toBeHidden();
  await expect(page.locator('.title:not([hidden])')).toHaveCount(0);
  await expect(page.locator('.final-velo, .final-linea, .final-credito')).toHaveCount(0);
  await expect(page.locator('.hud')).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(/Siempre pudiste|Papá\.|Sí las leíste|Vámonos a casa/);
  const g = JSON.parse((await page.evaluate(() => localStorage.getItem('bosque.save.v2')))!).state;
  expect(g.arena).toMatchObject({ won: true, terminado: true });
  expect(g.cards.found).toContain(15);
  expect(g.cards.open).toBeNull();
  // El juego responde: se camina.
  await page.evaluate(() => { const j = window.game!; j.joystick(1, 0); j.step(30, false); j.joystick(0, 0); j.step(1, true); });
  expect(await page.evaluate(() => (window.game!.state as { player: { x: number } }).player.x)).toBeGreaterThan(s.player.x);
}

/** Antes de cargar: el AudioContext del juego (window.GAME_AUDIO) cuenta cada nodo o búfer que se le pide. */
export async function contarNodosDeAudio(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const ac = new AudioContext();
    const w = window as unknown as { __nodos: number; GAME_AUDIO: AudioContext };
    w.__nodos = 0;
    for (const m of ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createBuffer']) {
      const a = ac as unknown as Record<string, (...x: unknown[]) => unknown>, original = a[m].bind(ac);
      a[m] = (...x: unknown[]) => { w.__nodos++; return original(...x); };
    }
    w.GAME_AUDIO = ac;
  });
}

export const nodosDeAudio = (page: Page): Promise<number> => page.evaluate(() => (window as unknown as { __nodos: number }).__nodos);
