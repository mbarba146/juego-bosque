// Poses del vaso de agua con el código real del juego (no zonas a mano): aviso a medias, golpe con daño y resto de hielo.
import { actualizarZonas, ataquePorId, iniciarActivo, iniciarAviso } from '../../src/game/combate/ataques';
import type { ConfigCombate, EstadoCombate } from '../../src/game/combate/tipos';

export function colocarVaso(c: EstadoCombate, cfg: ConfigCombate, pose: 'aviso' | 'golpe' | 'resto'): void {
  const a = ataquePorId(cfg, 'raices');
  const j = c.jefe, p = c.jugador;
  j.fase = 1; j.x = 0; j.y = 0;
  p.x = 0; p.y = 50; p.mira = { x: 0, y: -1 };
  j.estado = 'TELEGRAPH'; j.ataque = 'raices'; j.tEstado = 0;
  iniciarAviso(c, cfg, a, 0, a.telegraph_ms);
  if (pose === 'aviso') {
    j.tEstado = a.telegraph_ms / 2;
    for (const z of c.zonas) z.tMs = a.telegraph_ms / 2;
    return;
  }
  const franja = c.zonas.find(z => z.tipo === 'aviso')!;
  p.x = franja.x; p.y = franja.y; // el jugador parado sobre la franja
  j.estado = 'ACTIVO'; j.tEstado = 0;
  iniciarActivo(c, cfg, a, 0);
  if (pose === 'golpe') {
    for (const z of c.zonas) z.tMs = 0;
    actualizarZonas(c, cfg, 10); // aquí recibe el daño: vida baja y sale el evento de golpe
    return;
  }
  j.estado = 'RECUPERACION';
  c.zonas = c.zonas.filter(z => z.tipo !== 'dano');
  for (const z of c.zonas) z.tMs = (a.muro_ms ?? 400) * 0.25;
}
