// Volver a entrar a la arena tras caer: la escena es dueña de sus texturas y no deja nada que choque en la 2.ª entrada.
import { test, expect } from '@playwright/test';
import { IPHONE_11 } from './ayuda';
import { abrir, caer, entrar, pagarEntrada } from './camino_arena';

test.use(IPHONE_11);
test.setTimeout(300_000);

test('caer, pagar y volver a entrar tres veces: cero errores de consola @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  for (let n = 1; n <= 3; n++) {
    await caer(page);
    await pagarEntrada(page);
    await entrar(page);
  }
  await caer(page);
  expect(errores, errores.join('\n')).toEqual([]);
});
