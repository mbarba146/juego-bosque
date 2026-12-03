// Referencia del combate: el bot juega tres perfiles x 20 semillas y el resultado debe ser idéntico
// al grabado antes de extraer el núcleo del jugador. Para regenerar (solo con permiso): GENERAR_REFERENCIA=1.
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Bot, PERFILES, cfgReal, mejorasPorNiveles } from './bot';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';

const RUTA = fileURLToPath(new URL('./referencia_bot.json', import.meta.url));
const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const PERFILES_REF = ['perfecto', 'bueno', 'novato'] as const;

interface Fila { perfil: string; semilla: number; resultado: string; tMs: number; vidaJugador: number; vidaJefe: number; faseFinal: number }

function jugar(niveles = 0): Fila[] {
  const filas: Fila[] = [];
  for (const perfil of PERFILES_REF) {
    for (const semilla of SEMILLAS) {
      const c = crearCombate(cfgReal, mejorasPorNiveles(niveles), semilla);
      const bot = new Bot(PERFILES[perfil], semilla);
      const dt = 1000 / 60;
      while (c.resultado === 'en_curso' && c.tMs < 300000) pasoCombate(c, bot.decidir(c, cfgReal), cfgReal, dt);
      filas.push({
        perfil, semilla, resultado: c.resultado, tMs: Math.round(c.tMs * 1000) / 1000,
        vidaJugador: Math.round(c.jugador.vida * 1e6) / 1e6, vidaJefe: Math.round(c.jefe.vida * 1e6) / 1e6, faseFinal: c.jefe.fase,
      });
    }
  }
  return filas;
}

describe('referencia del bot antes y después del núcleo', { timeout: 120000 }, () => {
  it('60 peleas dan exactamente lo grabado', () => {
    const ahora = jugar();
    if (process.env.GENERAR_REFERENCIA) writeFileSync(RUTA, JSON.stringify(ahora, null, 1) + '\n');
    const grabado = JSON.parse(readFileSync(RUTA, 'utf8')) as Fila[];
    expect(grabado.length).toBe(60);
    expect(ahora).toEqual(grabado);
  });
});

// Con las mejoras de combate al máximo (8 niveles): vida, frascos, daño y recarga cambian el combate entero.
// Grabado con el código de master (commit e0bf186, antes del núcleo), no con el actual.
const RUTA_MAX = fileURLToPath(new URL('./referencia_bot_max.json', import.meta.url));
describe('referencia del bot con las mejoras al máximo', { timeout: 120000 }, () => {
  it('60 peleas con 8 niveles dan exactamente lo grabado en master', () => {
    const ahora = jugar(8);
    if (process.env.GENERAR_REFERENCIA_MAX) writeFileSync(RUTA_MAX, JSON.stringify(ahora, null, 1) + '\n');
    const grabado = JSON.parse(readFileSync(RUTA_MAX, 'utf8')) as Fila[];
    expect(grabado.length).toBe(60);
    expect(ahora).toEqual(grabado);
  });
});
