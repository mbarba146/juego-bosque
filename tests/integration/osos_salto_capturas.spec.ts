// R8e: capturas a 414x896 del salto del oso (aviso en calma y en racha, vuelo, caída) y de la doble embestida del cano.
// Cada paso se dibuja (la vista pinta el aviso desde el evento `oso_aviso` de ese paso). Salida: $CAPTURAS_R8E (por
// omisión docs/capturas/v3b/juego, relativa a donde se corre). Comando: ver docs/informes-v3b/R8e.md.
import { expect, test, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { IPHONE_11, open } from './ayuda';
import { cargarGuardado, frenteAlOso } from './preparados';

test.use(IPHONE_11);
const SALIDA = process.env.CAPTURAS_R8E ?? 'docs/capturas/v3b/juego';
mkdirSync(SALIDA, { recursive: true });

type Quiere = { estado: string; ataque: string; idx?: number; tMin: number };

/** Deja vivo solo a `id`, a `d` px al norte del jugador, acechando y listo para lanzar `ataque` en el primer paso. */
const preparar = (page: Page, id: string, d: number, ataque: 'salto' | 'embestida') => page.evaluate(({ id, d, ataque }) => {
  const s = window.game!.state as any;
  for (const o of s.monte.osos) if (o.id !== id) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; o.y = -500; }
  const o = s.monte.osos.find((x: any) => x.id === id);
  // `monte.jugador` no se guarda: tras cargar, la verdad es `state.player` (pasoMonte la copia al empezar cada paso).
  const j = s.player; s.monte.jugador.x = j.x; s.monte.jugador.y = j.y;
  o.x = j.x; o.y = j.y - d; o.destino = { x: o.x, y: o.y }; o.mira = { x: 0, y: 1 };
  o.estado = 'ACECHO'; o.tEstado = 0; o.acechoMs = 0; o.proximo = ataque; o.saltoEnfMs = 0; o.hist = [];
  s.monte.ficha = null; // un oso que se mata a mano en pleno aviso se quedaría con la ficha
}, { id, d, ataque });

/** Avanza dibujando cada paso hasta que el oso esté en el estado pedido: '' si llega; si no, dónde se quedó. */
const hasta = (page: Page, id: string, q: Quiere, max = 400) => page.evaluate(({ id, q, max }) => {
  const g = window.game!;
  const o = (g.state as any).monte.osos.find((x: any) => x.id === id);
  for (let i = 0; i < max; i++) {
    if (o.estado === q.estado && o.ataque === q.ataque && (q.idx === undefined || o.golpeIdx === q.idx) && o.tEstado >= q.tMin) return '';
    g.step(1, true);
  }
  return `${o.estado}/${o.ataque}/${o.golpeIdx}/${Math.round(o.tEstado)}`;
}, { id, q, max });

test('el salto: aviso con el oso recogido, vuelo y caída; el aviso también en racha', async ({ page }) => {
  await cargarGuardado(page, frenteAlOso('pardo_b', 70));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await page.evaluate(() => window.game!.__racha!('calma'));
  await preparar(page, 'pardo_b', 50, 'salto');
  expect(await hasta(page, 'pardo_b', { estado: 'AVISO', ataque: 'salto', tMin: 380 })).toBe('');
  await page.screenshot({ path: `${SALIDA}/oso-salto-aviso.png` });
  expect(await hasta(page, 'pardo_b', { estado: 'ACTIVO', ataque: 'salto', tMin: 45 })).toBe('');
  await page.screenshot({ path: `${SALIDA}/oso-salto-vuelo.png` });
  expect(await hasta(page, 'pardo_b', { estado: 'RECUPERACION', ataque: 'salto', tMin: 30 })).toBe('');
  await page.screenshot({ path: `${SALIDA}/oso-salto-caida.png` });
  // Con ventisca: la racha a pleno (t = 1,5 s, sin fundido) y otro salto.
  await page.evaluate(() => { const g = window.game!; g.__racha!('racha'); (g.state as any).monte.ventisca.t = 1.5; (g.state as any).monte.jugador.vida = 100; });
  await preparar(page, 'pardo_b', 50, 'salto');
  expect(await hasta(page, 'pardo_b', { estado: 'AVISO', ataque: 'salto', tMin: 380 })).toBe('');
  await page.screenshot({ path: `${SALIDA}/oso-salto-ventisca.png` });
  expect(errores).toEqual([]);
});

test('el cano dobla la embestida: aviso de la segunda carrera tras el derrape', async ({ page }) => {
  await cargarGuardado(page, frenteAlOso('cano', 70));
  const errores = await open(page, 'manual=1&persist=1&scene=play&seed=7');
  await page.evaluate(() => window.game!.__racha!('calma'));
  await preparar(page, 'cano', 90, 'embestida');
  // El jugador da un paso al lado durante la primera carrera (no la recibe) y vuelve a quedar a tiro para la segunda.
  await page.evaluate(() => window.game!.joystick(1, 0));
  expect(await hasta(page, 'cano', { estado: 'ACTIVO', ataque: 'embestida', idx: 0, tMin: 0 })).toBe('');
  await page.evaluate(() => window.game!.joystick(0, 0));
  expect(await hasta(page, 'cano', { estado: 'AVISO', ataque: 'embestida', idx: 1, tMin: 250 })).toBe('');
  await page.screenshot({ path: `${SALIDA}/oso-cano-doble.png` });
  expect(errores).toEqual([]);
});
