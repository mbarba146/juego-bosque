// La arena dentro de la partida (build de un solo archivo, ?manual=1&seed=7&persist=1 con guardados preparados):
// entrar por el portón, recibir daño, rodar a través de un ataque, caer, vencer con la ayuda de pruebas y recargar a media pelea.
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { IPHONE_11, open, snap } from './ayuda';
import { vencer } from './camino_arena';
import { cargarGuardado, conCaidas, conEntradaPagada, recienLlegadoZ5 } from './preparados';

test.use(IPHONE_11);

const CAPTURAS = process.env.CAPTURAS_DIR ?? 'test-results/capturas';
const combate = JSON.parse(readFileSync('data/combate.json', 'utf8')) as {
  jefe: { fases: { id: number; hasta_vida?: number; ataques: { id: string; telegraph_ms: number; dano?: number; esquiva_con?: string }[] }[] };
};
/** Ataques que dañan y se esquivan rodando: id -> ms de aviso. */
const AVISO: Record<string, number> = {};
for (const f of combate.jefe.fases) for (const a of f.ataques) if ((a.dano ?? 0) > 0 && a.esquiva_con === 'rodar') AVISO[a.id] = a.telegraph_ms;

const QUERY = '?manual=1&seed=7&persist=1&scene=play';

async function abrir(page: Page, guardado = conEntradaPagada()): Promise<string[]> {
  await cargarGuardado(page, guardado);
  return open(page, QUERY);
}

/** Camina por el joystick hasta cruzar el portón y deja la pelea montada. */
async function entrar(page: Page): Promise<void> {
  await page.evaluate(() => {
    const g = window.game!;
    g.joystick(0, -1);
    for (let i = 0; i < 900 && g.scene !== 'arena'; i++) g.step(1, false);
    g.joystick(0, 0);
    g.step(2, true);
  });
  expect(await page.evaluate(() => window.game!.scene)).toBe('arena');
}

interface Registro { danos: number[]; ataques: string[]; cayo: boolean; pasos: number }

/**
 * Juega la pelea quieto en el sitio. Despierta al jefe con un disparo y cuenta el daño de cada ataque que daña.
 * Con `rodarEn` (1, 2, ...) rueda 150 ms antes del golpe de ese ataque. Algunos ataques (los que se lanzan hacia delante)
 * no alcanzan a quien está quieto: por eso se cuenta aparte el daño de cada uno. Para al caer o al agotar los pasos.
 */
function pelear(page: Page, rodarEn: number | null, hasta: { conDano?: number; ataques?: number }): Promise<Registro> {
  return page.evaluate(({ aviso, rodarEn, hasta }) => {
    const g = window.game!;
    type J = { x: number; y: number; estado: string; ataque: string | null; tEstado: number };
    type C = { resultado: string; jugador: { x: number; y: number; vida: number }; jefe: J };
    const c = (): C => g.combate as C;
    const out: Registro = { danos: [], ataques: [], cayo: false, pasos: 0 };
    g.hold('Space', true);
    for (let i = 0; i < 60 && c().jefe.estado === 'SENTADO'; i++) g.step(1, false);
    g.hold('Space', false);
    let enAtaque = false, vidaAntes = 0, rodado = false, nAtaque = 0;
    for (let n = 0; n < 60 * 90 && out.danos.filter(x => x > 0).length < (hasta.conDano ?? 1e9) && out.danos.length < (hasta.ataques ?? 1e9); n++) {
      const j = c().jefe;
      const dania = j.ataque !== null && j.ataque in aviso;
      if (!enAtaque && j.estado === 'TELEGRAPH' && dania) {
        enAtaque = true; rodado = false; nAtaque++; vidaAntes = c().jugador.vida; out.ataques.push(j.ataque!);
      }
      if (enAtaque && !rodado && rodarEn === nAtaque && j.estado === 'TELEGRAPH' && aviso[j.ataque!] - j.tEstado <= 150) {
        g.press('ShiftLeft'); rodado = true;
      }
      // Entre ataques se acerca al jefe (a su alcance); durante el aviso y el golpe se queda quieto.
      const p = c().jugador, d = Math.hypot(j.x - p.x, j.y - p.y);
      if ((j.estado === 'NEUTRAL' || j.estado === 'RECUPERACION') && d > 48) g.joystick((j.x - p.x) / d, (j.y - p.y) / d);
      else g.joystick(0, 0);
      g.step(1, false);
      out.pasos++;
      const e = c().jefe.estado;
      if (enAtaque && e !== 'TELEGRAPH' && e !== 'ACTIVO') { out.danos.push(vidaAntes - c().jugador.vida); enAtaque = false; }
      if (c().resultado === 'caida') { out.cayo = true; break; }
    }
    g.joystick(0, 0);
    g.step(1, true);
    return out;
  }, { aviso: AVISO, rodarEn, hasta });
}

test('entra, recibe daño, rueda a través del siguiente ataque sin daño y cae: la arena queda cerrada con una caída más @arena', async ({ page }) => {
  const errores = await abrir(page);
  const antes = await snap(page);
  expect(antes.mode).toBe('play');
  await entrar(page);
  const dentro = await page.evaluate(() => window.game!.state as { mode: string; arena: { inside: boolean; paid: boolean } });
  expect(dentro).toMatchObject({ mode: 'arena', arena: { inside: true, paid: true } });
  await page.screenshot({ path: `${CAPTURAS}/g1-pelea-fase1.png` });
  // Control: el jefe lanza ataques hasta el primero que alcanza al jugador quieto (con el daño de la decisión 28, el segundo ya lo tumba).
  // Si ninguno lo alcanzara, la prueba no probaría nada.
  const control = await pelear(page, null, { conDano: 1 });
  const conDano = control.danos.map((d, i) => (d > 0 ? i + 1 : 0)).filter(i => i > 0);
  expect(conDano.length, JSON.stringify(control)).toBe(1);
  const segundo = conDano[0];

  // Misma semilla y mismas entradas, pero rodando en ese segundo ataque: no daña, y todo lo anterior es igual.
  const page2 = await page.context().newPage();
  const errores2 = await abrir(page2);
  await entrar(page2);
  const rodando = await pelear(page2, segundo, { ataques: segundo });
  expect(rodando.ataques).toEqual(control.ataques.slice(0, segundo));
  expect(rodando.danos.slice(0, segundo - 1)).toEqual(control.danos.slice(0, segundo - 1));
  expect(control.danos[segundo - 1]).toBeGreaterThan(0);
  expect(rodando.danos[segundo - 1], 'rodar 150 ms antes del golpe lo esquiva').toBe(0);
  await page2.close();

  // Sin hacer nada más, tarde o temprano cae.
  const final = await pelear(page, null, {});
  expect(final.cayo).toBe(true);
  await expect(page.locator('.cb-caida')).toBeVisible();
  await page.waitForTimeout(1700); // la palabra y el icono ya entraron (se puede saltar desde 1 s)
  await page.screenshot({ path: `${CAPTURAS}/g1-pantalla-caida.png` });
  const textoCaida = (await page.locator('.cb-caida-palabra').textContent()) ?? '';
  expect(textoCaida.length).toBeGreaterThan(0);
  expect(textoCaida).not.toMatch(/muert|mori|moriste|perdiste|game over/i);
  await page.locator('.cb-caida').click(); // se salta desde 1 s
  await expect.poll(() => page.evaluate(() => window.game!.scene)).toBe('play');

  const despues = await page.evaluate(() => window.game!.state as {
    arena: { inside: boolean; paid: boolean; deaths: number }; mode: string; customers: { scarf: boolean }[];
    player: { x: number; y: number }; stock: Record<string, number>;
  });
  expect(despues.arena).toMatchObject({ inside: false, paid: false, deaths: 1 });
  expect(despues.mode).toBe('play');
  expect(despues.customers[0]?.scarf).toBe(true);
  await expect(page.locator('.despertar')).toBeVisible();
  await page.evaluate(() => window.game!.step(2, true));
  await page.screenshot({ path: `${CAPTURAS}/g1-despertar.png` });
  expect(await page.evaluate(() => window.game!.combate)).toBeNull();
  // La interfaz del monte (`.cb-ui.mt-ui`) vive oculta siempre en el juego; la de la arena es la otra.
  await expect(page.locator('.cb-ui:not(.mt-ui)')).toHaveCount(0);
  expect(errores, errores.join('\n')).toEqual([]);
  expect(errores2, errores2.join('\n')).toEqual([]);
});

test('con la ayuda de pruebas vence, recibe la carta del final, la cierra y el juego sigue respondiendo @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  await vencer(page);
  const mid = await page.evaluate(() => window.game!.state as { cards: { open: number | null; found: number[] }; arena: { won: boolean; inside: boolean } });
  expect(mid.cards.open).toBe(15);
  expect(mid.cards.found).toContain(15);
  expect(mid.arena).toMatchObject({ won: true, inside: false });
  const veil = page.locator('.card-veil');
  await expect(veil).toBeVisible();
  await page.waitForTimeout(500);
  await veil.click();
  await page.waitForTimeout(500);
  await veil.click();
  await expect(veil).toBeHidden();
  // Al cerrar la carta empieza la escena final (sus pruebas están en final.spec.ts) y el reloj avanza.
  expect(await page.evaluate(() => window.game!.scene)).toBe('final');
  const t0 = await page.evaluate(() => (window.game!.state as { final: { paso: number; ms: number } }).final);
  await page.evaluate(() => window.game!.step(120, true));
  const t1 = await page.evaluate(() => (window.game!.state as { final: { paso: number; ms: number } }).final);
  expect(t1!.paso * 1e6 + t1!.ms).toBeGreaterThan(t0!.paso * 1e6 + t0!.ms);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('recargar a media pelea deja la entrada pagada y no suma caída @arena', async ({ page }) => {
  await abrir(page);
  await entrar(page);
  await pelear(page, null, { conDano: 1 });
  await page.evaluate(() => dispatchEvent(new Event('pagehide'))); // se guarda como al cerrar la pestaña
  await page.reload();
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  const s = await page.evaluate(() => window.game!.state as { mode: string; arena: { inside: boolean; paid: boolean; deaths: number } });
  expect(s.mode).toBe('play');
  expect(s.arena).toMatchObject({ inside: false, paid: true, deaths: 0 });
  expect(await page.evaluate(() => window.game!.combate)).toBeNull();
  // Y se puede volver a entrar: la pelea empieza de cero.
  await entrar(page);
  const c = await page.evaluate(() => window.game!.combate as { jefe: { vida: number; fase: number }; jugador: { vida: number } });
  expect(c.jefe.fase).toBe(1);
  expect(c.jugador.vida).toBe(100);
});

test('el portón: recién llegado la entrada no se puede cruzar; con 3 caídas se ven las rayas junto a la puerta @arena', async ({ page }) => {
  await abrir(page, conCaidas(3));
  await page.evaluate(() => {
    const g = window.game!;
    const s = g.state as { player: { x: number; y: number } };
    s.player.x = 180; s.player.y = 640;
    g.step(2, true);
  });
  const letrero = page.locator('.letrero-puerta');
  await expect(letrero).toBeVisible();
  await expect(letrero.locator('.raya')).toHaveCount(3);
  await page.screenshot({ path: `${CAPTURAS}/g1-porton-rayas.png` });
  // Sin la entrada pagada, el portón no deja entrar.
  await page.evaluate(() => {
    const g = window.game!;
    g.joystick(0, -1);
    for (let i = 0; i < 200; i++) g.step(1, false);
    g.joystick(0, 0);
    g.step(1, true);
  });
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
});

test('pelea en cada fase: capturas con un aviso @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  for (const fase of [2, 3]) {
    await page.evaluate(({ fase, vida }) => {
      const g = window.game!;
      const c = g.combate as { jefe: { fase: number; vida: number; estado: string; ataque: string | null } };
      c.jefe.fase = fase; c.jefe.vida = vida;
      g.hold('Space', true);
      for (let i = 0; i < 5; i++) g.step(1, false);
      g.hold('Space', false);
      for (let i = 0; i < 60 * 30 && c.jefe.estado !== 'TELEGRAPH'; i++) g.step(1, false);
      for (let i = 0; i < 20; i++) g.step(1, false);
      g.step(1, true);
    }, { fase, vida: fase === 2 ? 140 : 70 });
    await page.screenshot({ path: `${CAPTURAS}/g1-pelea-fase${fase}.png` });
  }
  expect(errores, errores.join('\n')).toEqual([]);
});

test('los guardados preparados se pueden usar para llegar a la entrada pagable @arena', async ({ page }) => {
  await abrir(page, recienLlegadoZ5());
  const s = await snap(page);
  expect(s.player.y).toBeGreaterThan(600);
  expect(await page.evaluate(() => (window.game!.state as { arena: { paid: boolean } }).arena.paid)).toBe(false);
});
