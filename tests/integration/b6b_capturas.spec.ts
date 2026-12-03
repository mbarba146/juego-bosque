// B6b: "Fue alguien." sobre el árbol blanco con cara, con el mundo real de la zona 5 (árboles antiguos incluidos).
// Salida: $CAPTURAS_B6B (por omisión docs/capturas/v3b/juego).
import { test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, layout, open, wait } from './ayuda';
import { QUERY } from './camino_arena';
import { newState } from '../../src/game/estado';
import { cargarGuardado, datos, recienLlegadoZ5 } from './preparados';

test.use(IPHONE_11);
const SALIDA = process.env.CAPTURAS_B6B ?? 'docs/capturas/v3b/juego';
mkdirSync(SALIDA, { recursive: true });
const enc = layout.landmarks.encino as number[];

test('"Fue alguien." sobre el árbol blanco con cara y la savia', async ({ page }) => {
  const s = recienLlegadoZ5();
  s.cards.found = Array.from({ length: 14 }, (_, i) => i + 1);
  s.player.x = enc[0]; s.player.y = enc[1] + 14;
  s.trees = newState(datos, 7).trees; // `recienLlegadoZ5` los vacía y aquí hace falta el árbol antiguo del encino
  s.monte.entradaVista = true;
  await cargarGuardado(page, s);
  await open(page, QUERY);
  await page.evaluate(() => window.game!.step(3, true));
  await wait(page, 2);
  await page.screenshot({ path: `${SALIDA}/arbol-cara-es-ines.png` });
});
