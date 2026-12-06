// scripts/cine-lamina.mjs (encargo V01): PNG sin navegador, hoja de contacto y carga de TS desde cualquier carpeta.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { afterAll, describe, expect, it } from 'vitest';
// @ts-expect-error: el script es .mjs sin tipos
import { codificarPNG, componer } from '../../../scripts/cine-lamina.mjs';

const SCRIPT = fileURLToPath(new URL('../../../scripts/cine-lamina.mjs', import.meta.url));
const MUESTRA = fileURLToPath(new URL('../../../src/cinematica/nucleo/muestra.ts', import.meta.url));
const ANCHO = 207, ALTO = 448;
const carpeta = mkdtempSync(join(tmpdir(), 'cine-lamina-prueba-'));
afterAll(() => rmSync(carpeta, { recursive: true, force: true }));

/** Lee un PNG RGB de 8 bits sin filtro (los que escribe el script) → { w, h, rgb }. */
function leerPNG(b: Buffer): { w: number; h: number; rgb: Buffer } {
  expect([...b.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20);
  expect([b[24], b[25]]).toEqual([8, 2]);
  const idat: Buffer[] = [];
  for (let o = 8; o < b.length;) {
    const n = b.readUInt32BE(o), tipo = b.toString('latin1', o + 4, o + 8);
    if (tipo === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + n));
    o += n + 12;
  }
  const crudo = inflateSync(Buffer.concat(idat));
  expect(crudo.length).toBe((w * 3 + 1) * h);
  const rgb = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    expect(crudo[y * (w * 3 + 1)]).toBe(0);
    crudo.copy(rgb, y * w * 3, y * (w * 3 + 1) + 1, (y + 1) * (w * 3 + 1));
  }
  return { w, h, rgb };
}

/** ¿Cada píxel lógico es un cuadro limpio de e × e? Devuelve cuántos colores distintos hay, o −1 si no. */
function cuadrosLimpios(p: { w: number; h: number; rgb: Buffer }, e: number): number {
  const colores = new Set<number>();
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const i = (y * p.w + x) * 3, j = ((y - (y % e)) * p.w + (x - (x % e))) * 3;
    if (p.rgb[i] !== p.rgb[j] || p.rgb[i + 1] !== p.rgb[j + 1] || p.rgb[i + 2] !== p.rgb[j + 2]) return -1;
    colores.add((p.rgb[i] << 16) | (p.rgb[i + 1] << 8) | p.rgb[i + 2]);
  }
  return colores.size;
}

function lamina(args: string[], cwd?: string): { salida: string; ms: number } {
  const t0 = performance.now();
  const salida = execFileSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8', timeout: 30000 });
  return { salida, ms: performance.now() - t0 };
}

describe('codificador PNG y hoja de contacto', () => {
  it('codificarPNG escribe un PNG que se lee de vuelta con los mismos colores', () => {
    const rgba = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 26, 18, 32, 255, 1, 2, 3, 255, 250, 251, 252, 255]);

    const png = leerPNG(codificarPNG(rgba, 3, 2));

    expect([png.w, png.h]).toEqual([3, 2]);
    expect([...png.rgb]).toEqual([255, 0, 0, 0, 255, 0, 0, 0, 255, 26, 18, 32, 1, 2, 3, 250, 251, 252]);
  });

  it('componer a ×4 da 828 × 1792 y repite cada píxel lógico en un cuadro de 4 × 4', () => {
    const cuadro = new Uint8ClampedArray(ANCHO * ALTO * 4);
    for (let i = 0; i < ANCHO * ALTO; i++) cuadro.set([i % 251, (i >> 8) % 256, (i * 7) % 256, 255], i * 4);

    const { rgba, w, h } = componer([cuadro], 4, 6);

    expect([w, h]).toEqual([828, 1792]);
    for (const [x, y] of [[0, 0], [206, 447], [100, 200], [1, 0]]) {
      const i = (y * ANCHO + x) * 4;
      for (const [dx, dy] of [[0, 0], [3, 0], [0, 3], [3, 3]]) {
        const o = ((y * 4 + dy) * w + x * 4 + dx) * 4;
        expect([rgba[o], rgba[o + 1], rgba[o + 2]]).toEqual([cuadro[i], cuadro[i + 1], cuadro[i + 2]]);
      }
    }
  });

  it('componer con varios cuadros hace una rejilla con separación', () => {
    const c = new Uint8ClampedArray(ANCHO * ALTO * 4).fill(255);

    const fila = componer([c, c, c, c], 2, 6), rejilla = componer([c, c, c, c, c], 1, 4);

    expect([fila.w, fila.h]).toEqual([(4 * ANCHO + 3 * 3) * 2, ALTO * 2]);
    expect([rejilla.w, rejilla.h]).toEqual([4 * ANCHO + 3 * 3, 2 * ALTO + 3]);
    expect(rejilla.rgba[(ANCHO + 1) * 4]).not.toBe(255); // la separación no es blanca
  });
});

describe('cine-lamina desde la línea de comandos', () => {
  it('la lámina de la ficha lumbre a ×4 mide 828 × 1792, con cuadros limpios de 4 × 4, en menos de 5 s', () => {
    const png = join(carpeta, 'lumbre.png');

    const { salida, ms } = lamina(['--modulo', MUESTRA, '--ficha', 'lumbre', '--t', '0', '--ambiente', 'lumbre', '--salida', png]);

    const p = leerPNG(readFileSync(png));
    console.log(`[lámina] ficha lumbre ×4 en ${Math.round(ms)} ms (proceso completo)`);
    expect(salida).toContain('828×1792');
    expect([p.w, p.h]).toEqual([828, 1792]);
    expect(cuadrosLimpios(p, 4)).toBeGreaterThan(8);
    expect(ms).toBeLessThan(5000);
  });

  it('funciona parado en otra carpeta y hace una hoja de contacto con varios instantes', () => {
    const png = join(carpeta, 'sub', 'hoja.png');

    const { salida } = lamina(['--modulo', MUESTRA, '--ficha', 'lumbre', '--t', '0,250,500,750', '--salida', png], tmpdir());

    const p = leerPNG(readFileSync(png));
    expect(salida).toContain('4 cuadros');
    expect([p.w, p.h]).toEqual([(4 * ANCHO + 9) * 2, ALTO * 2]);
    expect(cuadrosLimpios(p, 2)).toBeGreaterThan(8);
  });

  it('con --ambiente todos escribe un PNG distinto por ambiente', () => {
    const { salida } = lamina(['--modulo', MUESTRA, '--ficha', 'paleta', '--ambiente', 'todos', '--escala', '1', '--salida', join(carpeta, 'pal-{ambiente}.png')]);

    const claro = readFileSync(join(carpeta, 'pal-claro.png')), ascua = readFileSync(join(carpeta, 'pal-ascua.png'));
    expect(salida.match(/lámina:/g)).toHaveLength(9);
    expect(leerPNG(claro).w).toBe(ANCHO);
    expect(Buffer.compare(leerPNG(claro).rgb, leerPNG(ascua).rgb)).not.toBe(0);
  });

  it('una ficha o un ambiente que no existen dan un error que dice cuáles hay', () => {
    const falla = (args: string[]): string => {
      try { lamina(['--modulo', MUESTRA, '--salida', join(carpeta, 'x.png'), ...args]); return ''; } catch (e) { return String((e as { stderr?: string }).stderr); }
    };

    expect(falla(['--ficha', 'nohay'])).toMatch(/Hay: paleta, lumbre, figura, transiciones/);
    expect(falla(['--ficha', 'lumbre', '--ambiente', 'nohay'])).toMatch(/Hay: neutro, claro, lumbre/);
  });
});
