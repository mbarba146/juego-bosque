// Poses de "rojo es lo que pega" con el código real del juego: venados en marcha, las dos embestidas del jabalí y un aviso a media opacidad.
import { actualizarZonas, ataquePorId, iniciarActivo, iniciarAviso } from '../../src/game/combate/ataques';
import type { ConfigCombate, EstadoCombate } from '../../src/game/combate/tipos';

export const POSES_ROJO = ['rojo_venados', 'rojo_jabali_1', 'rojo_jabali_2', 'rojo_aviso_medio'];

function preparar(c: EstadoCombate, cfg: ConfigCombate, id: string, fase: 1 | 2 | 3, golpe: number): void {
  const a = ataquePorId(cfg, id);
  const j = c.jefe;
  j.fase = fase; j.estado = 'TELEGRAPH'; j.ataque = id; j.tEstado = 0;
  iniciarAviso(c, cfg, a, golpe, a.telegraph_ms);
}

/** Pone el aviso a la fracción `f` de su tiempo (los avisos llevan 1000 ms de margen en activaMs). */
function llenar(c: EstadoCombate, ms: number, f: number): void {
  for (const z of c.zonas) z.tMs = ms * f;
}

export function colocarRojo(c: EstadoCombate, cfg: ConfigCombate, pose: string): void {
  const j = c.jefe, p = c.jugador;
  p.mira = { x: 0, y: -1 };
  if (pose === 'rojo_venados') {
    const a = ataquePorId(cfg, 'venados');
    j.x = 0; j.y = -80; p.x = 0; p.y = 60;
    preparar(c, cfg, 'venados', 2, 0);
    j.estado = 'ACTIVO';
    iniciarActivo(c, cfg, a, 0);
    p.x = 400; // fuera de la arena mientras corren, para que no pegue en la captura
    for (let t = 0; t < a.activo_ms * 0.5; t += 20) actualizarZonas(c, cfg, 20);
    p.x = 0; p.y = 60;
  } else if (pose === 'rojo_jabali_1' || pose === 'rojo_jabali_2') {
    const a = ataquePorId(cfg, 'jabali');
    const segunda = pose === 'rojo_jabali_2';
    // Tras el giro, el jabalí queda al final de su carrera y mira de vuelta al jugador.
    j.x = segunda ? 70 : -90; j.y = segunda ? 50 : -20; p.x = segunda ? -50 : 40; p.y = segunda ? 30 : 10;
    preparar(c, cfg, 'jabali', 2, segunda ? 1 : 0);
    llenar(c, a.telegraph_ms, 0.9);
  } else {
    j.x = 0; j.y = -40; p.x = 0; p.y = 40;
    preparar(c, cfg, 'abrazo', 1, 0);
    llenar(c, ataquePorId(cfg, 'abrazo').telegraph_ms, 0.5);
  }
}
