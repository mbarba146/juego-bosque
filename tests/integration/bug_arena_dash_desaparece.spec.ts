// bug-arena-dash-desaparece: en la pelea del jefe, rodar muchas veces contra el borde y contra el charco de la manta
// hacía desaparecer todo y dejaba solo el suelo. La caché de texturas de los avisos (avisos_arena.ts) borraba la textura
// más vieja aunque una imagen visible la siguiera usando; Phaser lanzaba al dibujarla y el bucle de cuadros se detenía.
// Se juega con ?manual=1, dibujando cada paso como el juego de verdad, y con vida infinita para que la pelea dure.
import { expect, test, type Page } from '@playwright/test';
import { IPHONE_11 } from './ayuda';
import { abrir, entrar } from './camino_arena';

test.use(IPHONE_11);
test.setTimeout(600_000);

const CAPTURAS = process.env.CAPTURAS_DIR ?? 'test-results/capturas';
/** Segundos de pelea: con el código viejo, la textura del charco se borraba mucho antes. */
const SEGUNDOS = 150;

interface Corrida { pasos: number; error: string | null; rodadas: number; fases: number[]; noFinito: string | null }

/** La secuencia del reporte original, dentro de la página: rodar contra el borde, contra el charco y varias veces seguidas. */
function rodarMucho(page: Page, segundos: number): Promise<Corrida> {
  return page.evaluate((segundos) => {
    const g = window.game!;
    type V = { x: number; y: number };
    type C = { resultado: string; zonas: (V & { dueno: string })[]; jugador: V & { vida: number; vidaMax: number; rodando: boolean }; jefe: V & { fase: number; estado: string } };
    const c = (): C => g.combate as C;
    const out: Corrida = { pasos: 0, error: null, rodadas: 0, fases: [], noFinito: null };
    g.hold('Space', true); // despierta al jefe y le sigue disparando
    for (let n = 0; n < 60 * segundos && c().resultado === 'en_curso'; n++) {
      const k = c(), p = k.jugador;
      p.vida = p.vidaMax;
      const charco = k.zonas.find(z => z.dueno === 'cobija');
      const l = Math.hypot(p.x, p.y) || 1;
      const ciclo = Math.floor(n / 240) % 3; // 4 s contra el borde, 4 s contra el charco, 4 s rodadas seguidas al azar
      let dx = p.x / l, dy = p.y / l;
      if (ciclo === 1 && charco) { const d = Math.hypot(charco.x - p.x, charco.y - p.y) || 1; dx = (charco.x - p.x) / d; dy = (charco.y - p.y) / d; }
      if (ciclo === 2) { const a = n * 2.399; dx = Math.cos(a); dy = Math.sin(a); }
      g.joystick(dx, dy);
      if (n % (ciclo === 2 ? 3 : 7) === 0) { g.press('ShiftLeft'); out.rodadas++; }
      try { g.step(1, true); } catch (e) { out.error = `paso ${n} (${(n / 60).toFixed(1)} s): ${String(e)}`; break; }
      out.pasos = n + 1;
      if (!out.fases.includes(k.jefe.fase)) out.fases.push(k.jefe.fase);
      for (const [nom, v] of [['jugador.x', p.x], ['jugador.y', p.y], ['jefe.x', k.jefe.x], ['jefe.y', k.jefe.y]] as const) {
        if (!Number.isFinite(v)) out.noFinito ??= `paso ${n}: ${nom}=${v}`;
      }
    }
    g.hold('Space', false);
    g.joystick(0, 0);
    return out;
  }, segundos);
}

/** Píxeles oscuros (contorno `k` de los sprites) en una caja del lienzo, con jugador y jefe puestos en nieve despejada. */
function oscurosEnCajas(page: Page): Promise<{ jugador: number; jefe: number; nieve: number }> {
  return page.evaluate(() => {
    const g = window.game!;
    type V = { x: number; y: number };
    const k = g.combate as { zonas: unknown[]; invocaciones: unknown[]; jugador: V & { rodando: boolean; tInvuln: number }; jefe: V };
    k.zonas.length = 0; k.invocaciones.length = 0;
    Object.assign(k.jugador, { x: 50, y: 40, rodando: false, tInvuln: 0 });
    Object.assign(k.jefe, { x: -40, y: -50 });
    const lienzo = document.querySelector('canvas') as HTMLCanvasElement;
    const W = lienzo.width, H = lienzo.height;
    const ox = Math.round(W / 2), oy = Math.round(Math.max(43 + 128, 43 + (H * 0.6 - 43) / 2)); // centroPorOmision
    g.step(0, true);
    const copia = document.createElement('canvas');
    copia.width = W; copia.height = H;
    const ctx = copia.getContext('2d')!;
    ctx.drawImage(lienzo, 0, 0); // en el mismo cuadro: el búfer de WebGL aún no se ha presentado
    const contar = (x0: number, y0: number, w: number, h: number): number => {
      const d = ctx.getImageData(ox + x0, oy + y0, w, h).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 70) n++;
      return n;
    };
    return { jugador: contar(50 - 8, 40 - 16, 16, 24), jefe: contar(-40 - 16, -50 - 48, 32, 52), nieve: contar(20, -90, 16, 20) };
  });
}

test('bug-arena-dash-desaparece: rodar contra el borde y el charco no borra al jugador, al jefe ni la interfaz @arena', async ({ page }) => {
  const errores = await abrir(page);
  await entrar(page);
  const r = await rodarMucho(page, SEGUNDOS);
  await page.screenshot({ path: `${CAPTURAS}/bug_arena_dash_desaparece.png` });
  console.log(JSON.stringify(r));
  expect(r.error, 'el dibujo de la arena lanzó una excepción').toBeNull();
  expect(errores, errores.join('\n')).toEqual([]);
  expect(r.noFinito).toBeNull();
  expect(r.pasos).toBe(60 * SEGUNDOS);
  const ui = page.locator('.cb-ui:not(.mt-ui)'); // la interfaz de la pelea; la del monte (mt-ui) reutiliza los botones y queda oculta
  await expect(ui.locator('.cb-hud')).toBeVisible();
  await expect(ui.locator('.cb-rodar')).toBeVisible();
  await expect(ui.locator('.cb-disparar')).toBeVisible();
  const px = await oscurosEnCajas(page);
  console.log(JSON.stringify(px));
  expect(px.nieve, 'la caja de control (nieve sola) no tiene contorno').toBeLessThan(3);
  expect(px.jugador, 'el jugador se dibuja').toBeGreaterThan(15);
  expect(px.jefe, 'el jefe se dibuja').toBeGreaterThan(15);
});
