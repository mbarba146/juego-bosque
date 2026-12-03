// Qué cuadro del jefe se dibuja ahora. Puro (sin Phaser): se prueba sin navegador.
import type { ConfigCombate, EstadoCombate } from '../../game/combate/tipos';
import { FRAMES_JEFE, RODADA_JEFE, RODADA_JEFE_MS, type Anim, type EstadoJefe, type FrameRef } from './poses_jefe';

/** Ms de la rodada del jefe al principio del aviso de `espejo_rodada` (después sostiene `hacha_alzada`). */
export const RODADA_AVISO_MS = 220;
/** Hasta qué distancia de su sitio de rendición (px) el jefe rendido sigue "caminando". */
const LLEGO_PX = 1.5;

function cuadro(a: Anim | undefined, relojMs: number): FrameRef | undefined {
  return a && a.frames.length ? a.frames[Math.floor(relojMs / a.ms) % a.frames.length] : undefined;
}

/**
 * Cuadro del jefe según fase, estado y ataque. `caminando` es si se mueve ahora.
 * Rendido: camina al centro con el idle de F3 (encorvado, sin atacar) y la pose `rendido` entra solo al llegar a la mancha.
 */
export function frameDeJefe(c: EstadoCombate, cfg: ConfigCombate, caminando: boolean, relojMs: number): FrameRef {
  const j = c.jefe, t = FRAMES_JEFE[j.fase];
  const est = (p: EstadoJefe): FrameRef | undefined => cuadro(t.estados[p], relojMs);
  const ataque = j.ataque ? (t.ataques as Record<string, { aviso: FrameRef; activo: FrameRef } | undefined>)[j.ataque] : undefined;
  let r: FrameRef | undefined;
  switch (j.estado) {
    case 'SENTADO': r = est('sentado'); break;
    case 'TELEGRAPH':
      if (j.ataque === 'espejo_rodada' && j.tEstado < RODADA_AVISO_MS) r = RODADA_JEFE[Math.floor(relojMs / RODADA_JEFE_MS) % 4];
      else r = ataque?.aviso;
      break;
    case 'ACTIVO': r = ataque?.activo; break;
    case 'RECUPERACION': r = est('recuperacion'); break;
    case 'ATURDIDO': r = est('aturdido'); break;
    case 'TRANSICION': r = est('transicion') ?? est('aturdido'); break;
    case 'RENDIDO': {
      const ini = cfg.arena.jefe_inicio;
      r = Math.hypot(j.x - ini.x, j.y - ini.y) > LLEGO_PX ? est('neutral') : est('rendido');
      break;
    }
    default: r = caminando ? est('caminar') : est('neutral');
  }
  return r ?? est('neutral') ?? { textura: `jefe_f${j.fase}_idle_a`, frame: 0 };
}
