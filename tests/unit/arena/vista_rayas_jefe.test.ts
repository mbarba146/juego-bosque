// La barra del jefe: a vida llena se ven las 20 rayas (los 20 años); la que se gasta se aclara y las borradas se apagan.
import { describe, expect, it } from 'vitest';
import cfgJson from '../../../data/combate.json';
import { vistaDe } from '../../../src/arena/vista_de';
import { crearCombate } from '../../../src/game/combate/combate';
import { cargarConfig } from '../../../src/game/combate/config';
import { OPACIDAD_MIN_ACTUAL, vistaARayas } from '../../../src/ui/combate/vista';

const cfg = cargarConfig(cfgJson);
const rayasConDano = (dano: number) => {
  const c = crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 7);
  c.jefe.vida = cfg.jefe.vida - dano;
  return vistaARayas(vistaDe(c, cfg));
};
const encendidas = (r: { opacidad: number }[]) => r.filter(x => x.opacidad === 1).length;

describe('vistaDe: rayas del jefe', () => {
  it('vida llena: las rayas del config, todas al 100 %', () => {
    const r = rayasConDano(0);
    expect(r).toHaveLength(cfg.jefe.rayas);
    expect(encendidas(r)).toBe(cfg.jefe.rayas);
  });
  it('medio valor de una raya de daño: una menos al 100 % y una a media opacidad', () => {
    const r = rayasConDano(cfg.jefe.vida_por_raya / 2);
    expect(encendidas(r)).toBe(cfg.jefe.rayas - 1);
    const media = r.filter(x => x.opacidad > 0 && x.opacidad < 1);
    expect(media).toHaveLength(1);
    expect(media[0].opacidad).toBeCloseTo(OPACIDAD_MIN_ACTUAL + (1 - OPACIDAD_MIN_ACTUAL) / 2);
  });
  it('una raya completa de daño: una menos encendida y una apagada', () => {
    const r = rayasConDano(cfg.jefe.vida_por_raya);
    expect(encendidas(r)).toBe(cfg.jefe.rayas - 1);
    expect(r.filter(x => x.estado === 'vacia')).toHaveLength(1);
  });
});
