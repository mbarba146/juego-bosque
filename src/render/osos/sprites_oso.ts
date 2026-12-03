// Registro de texturas de los osos y `frameDeOso` (estado -> textura y frame). Sin Phaser: se prueba en Vitest.
import type { Oso } from '../../game/osos/tipos';
import type { AtaqueOso, AspectoOso } from '../../game/osos/tipos';
import { remap } from '../pixel';
import { PAL_ARENA } from '../arena/paleta_arena';
import { espejoV, transponer } from '../arena/sprites_arena';
import type { SpriteDef } from '../sprites';
import { ESTRELLAS, GARRA, GOTA, MECHON, MONTON_CARNE, ONDA_NIEVE, ONDAS_RUGIDO, SALPICADURA, VAHO } from './matrices_efectos_oso';
import { posesOso, TAMANO_POSE, type PoseOso } from './matrices_oso';

/** Aspecto de cada individuo (data/osos.json, `aspecto`). */
export const ASPECTO_DE_ID: Record<Oso['id'], AspectoOso> = { pardo_a: 'claro', pardo_b: 'oscuro', cano: 'cano' };

/** Recolor de cada aspecto sobre las claves de la pose base (pardo con lomo `m` y hocico `r`). */
const RECOLOR: Record<AspectoOso, Record<string, string>> = {
  claro: { c: 'm', m: 'r', r: 't' },
  oscuro: { m: 'c', c: 'p', p: 'k' },
  cano: { c: 'i', m: 'q', r: 'j' },
};

export const POSES: PoseOso[] = Object.keys(TAMANO_POSE) as PoseOso[];
export const ASPECTOS: AspectoOso[] = ['claro', 'oscuro', 'cano'];

export const claveOso = (a: AspectoOso, p: PoseOso): string => `oso_${a}_${p}`;

/** Pivote de los pies, centro (0,5; 25/26) como el oso de siempre: abajo al centro de la pose. */
function pivote(p: PoseOso): [number, number] {
  const { h } = TAMANO_POSE[p];
  return [0.5, (h - 1) / h];
}

export interface FrameOso { textura: string; frame: number }

/** Duración de cada frame de las animaciones en ms. */
const MS = { caminar: 260, acecho: 240, rugir: 170, embestida: 200, carrera: 110, resoplar: 450, aturdido: 320, cojear: 340 };

const alternar = (reloj: number, ms: number, n: number): number => Math.floor(reloj / ms) % n;

/** Pose y frame de un oso según su estado, su ataque y el reloj. Función pura. */
export function poseDeOso(o: Pick<Oso, 'estado' | 'ataque' | 'pausaMs' | 'tEstado' | 'golpeIdx'>, reloj: number): { pose: PoseOso; frame: number } {
  const A: AtaqueOso | null = o.ataque;
  switch (o.estado) {
    case 'DEAMBULAR': return o.pausaMs > 0 ? { pose: 'olfatear', frame: 0 } : { pose: 'caminar', frame: alternar(reloj, MS.caminar, 2) };
    case 'VOLVER': return { pose: 'caminar', frame: alternar(reloj, MS.caminar, 2) };
    case 'ALERTA': case 'FURIA': return { pose: 'rugir', frame: alternar(reloj, MS.rugir, 2) };
    case 'ACECHO': return { pose: 'acecho', frame: alternar(reloj, MS.acecho, 2) };
    case 'AVISO':
      if (A === 'zarpazo') return { pose: 'aviso_zarpazo', frame: 0 };
      if (A === 'aplastar') return { pose: 'aviso_aplastar', frame: 0 };
      if (A === 'salto') return { pose: 'aviso_salto', frame: 0 };
      return { pose: 'aviso_embestida', frame: alternar(reloj, MS.embestida, 2) };
    case 'ACTIVO':
      if (A === 'zarpazo') return { pose: 'zarpazo', frame: 0 };
      if (A === 'aplastar') return { pose: 'aplastar', frame: 0 };
      if (A === 'salto') return { pose: 'salto', frame: 0 };
      return { pose: 'carrera', frame: alternar(reloj, MS.carrera, 2) };
    case 'RECUPERACION':
      return A === 'embestida' ? { pose: 'derrape', frame: 0 } : { pose: 'resoplar', frame: alternar(reloj, MS.resoplar, 2) };
    case 'ATURDIDO': return { pose: 'aturdido', frame: alternar(reloj, MS.aturdido, 2) };
    case 'RETIRADA': return { pose: 'cojear', frame: alternar(reloj, MS.cojear, 2) };
    case 'MUERTO': return { pose: 'muerto', frame: 0 };
  }
}

/** Textura y frame de un oso. */
export function frameDeOso(o: Pick<Oso, 'id' | 'estado' | 'ataque' | 'pausaMs' | 'tEstado' | 'golpeIdx'>, reloj: number): FrameOso {
  const { pose, frame } = poseDeOso(o, reloj);
  return { textura: claveOso(ASPECTO_DE_ID[o.id], pose), frame };
}

const conBase = (key: string, frames: string[][], origin: [number, number]): SpriteDef => ({ key, frames, pal: PAL_ARENA, origin });

/** Todos los sprites de los osos: 17 poses × 3 aspectos y los efectos. */
export function spritesOso(): SpriteDef[] {
  const out: SpriteDef[] = [];
  const base: Record<AspectoOso, Record<PoseOso, string[][]>> = {
    claro: posesOso({}), oscuro: posesOso({ mella: true }), cano: posesOso({ cicatriz: true }),
  };
  for (const a of ASPECTOS) {
    for (const p of POSES) out.push(conBase(claveOso(a, p), base[a][p].map(f => remap(f, RECOLOR[a])), pivote(p)));
  }
  out.push(conBase('osofx_garra_e', GARRA, [0, 0.5]));
  out.push(conBase('osofx_garra_s', GARRA.map(transponer), [0.5, 0]));
  out.push(conBase('osofx_garra_n', GARRA.map(f => espejoV(transponer(f))), [0.5, 1]));
  out.push(conBase('osofx_onda_nieve', ONDA_NIEVE, [0.5, 0.5]));
  out.push(conBase('osofx_salpicadura', SALPICADURA, [0.5, 0.5]));
  out.push(conBase('osofx_mechon', MECHON, [0.5, 0.5]));
  out.push(conBase('osofx_vaho', VAHO, [0, 1]));
  out.push(conBase('osofx_vaho_furia', VAHO.map(f => remap(f, { x: 'e', a: 'd' })), [0, 1]));
  out.push(conBase('osofx_estrellas', ESTRELLAS, [0.5, 1]));
  out.push(conBase('osofx_rugido', ONDAS_RUGIDO, [0, 0.5]));
  out.push(conBase('osofx_gota', GOTA, [0.5, 0.5]));
  out.push(conBase('osofx_botin', MONTON_CARNE, [0.5, 0.9]));
  return out;
}
