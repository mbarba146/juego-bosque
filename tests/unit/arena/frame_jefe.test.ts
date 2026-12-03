// Qué cuadro del jefe se dibuja en cada estado: el reposo, el aviso de cada ataque, la rodada del espejo y la rendición.
import { describe, expect, it } from 'vitest';
import cfgJson from '../../../data/combate.json';
import { crearCombate } from '../../../src/game/combate/combate';
import { cargarConfig } from '../../../src/game/combate/config';
import { frameDeJefe, RODADA_AVISO_MS } from '../../../src/render/arena/frame_jefe';
import { POSE_DE_ATAQUE, claveJefe, type IdAtaqueJefe } from '../../../src/render/arena/poses_jefe';

const cfg = cargarConfig(cfgJson);
const nuevo = () => crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 7);

describe('frameDeJefe', () => {
  it('sentado dibuja el idle de pie de F1', () => {
    const c = nuevo();
    c.jefe.estado = 'SENTADO';
    expect(frameDeJefe(c, cfg, false, 0).textura).toBe('jefe_f1_idle_a');
  });

  it('cada ataque en aviso dibuja la pose de la tabla POSE_DE_ATAQUE', () => {
    for (const [id, pose] of Object.entries(POSE_DE_ATAQUE)) {
      const c = nuevo();
      c.jefe.fase = Number(pose[1]) as 1 | 2 | 3;
      c.jefe.estado = 'TELEGRAPH';
      c.jefe.ataque = id as IdAtaqueJefe;
      c.jefe.tEstado = 1000;
      expect(frameDeJefe(c, cfg, false, 0).textura, id).toBe(id === 'espejo_rodada' ? 'jefe_f3_hacha_alzada' : claveJefe(pose));
    }
  });

  it('el espejo gira primero (rodada) y luego sostiene el hacha alzada', () => {
    const c = nuevo();
    Object.assign(c.jefe, { fase: 3, estado: 'TELEGRAPH', ataque: 'espejo_rodada' });
    c.jefe.tEstado = 0;
    expect(frameDeJefe(c, cfg, false, 0).textura).toMatch(/^jefe_f3_rodada_[0-3]$/);
    expect(frameDeJefe(c, cfg, false, 70).textura).not.toBe(frameDeJefe(c, cfg, false, 0).textura);
    c.jefe.tEstado = RODADA_AVISO_MS + 1;
    expect(frameDeJefe(c, cfg, false, 0).textura).toBe('jefe_f3_hacha_alzada');
  });

  it('rendido camina con el idle de F3 y la pose rendido entra solo al llegar a la mancha', () => {
    const c = nuevo();
    Object.assign(c.jefe, { fase: 3, estado: 'RENDIDO' });
    c.jefe.x = -30; c.jefe.y = 20; // lejos de la mancha: sigue caminando
    expect(frameDeJefe(c, cfg, true, 0).textura).toMatch(/^jefe_f3_idle_[ab]$/);
    c.jefe.x = cfg.arena.jefe_inicio.x; c.jefe.y = cfg.arena.jefe_inicio.y;
    expect(frameDeJefe(c, cfg, false, 0).textura).toBe('jefe_f3_rendido');
    expect(frameDeJefe(c, cfg, false, 400).textura).toBe('jefe_f3_rendido_b'); // el sobre parpadea
  });

  it('F2 recorre sus tres cuadros de reposo cada 180 ms', () => {
    const c = nuevo();
    c.jefe.fase = 2;
    const t = [0, 180, 360].map(ms => frameDeJefe(c, cfg, false, ms).textura);
    expect(t).toEqual(['jefe_f2_idle_a', 'jefe_f2_idle_b', 'jefe_f2_idle_c']);
  });
});
