// Qué pose del jefe se dibuja en cada estado y en cada ataque. Sin Phaser: se prueba en Vitest.
// Las matrices están en matrices_umbral_*.ts (generadas de design/v3b/arte). Los ids de ataque son los de data/combate.json.

export interface FrameRef { textura: string; frame: number }
export type EstadoJefe = 'neutral' | 'sentado' | 'caminar' | 'recuperacion' | 'aturdido' | 'transicion' | 'rendido';
export type IdAtaqueJefe =
  | 'abrazo' | 'cobija' | 'raices' | 'silla'
  | 'pinos' | 'conejos' | 'venados' | 'jabali' | 'zarpazo_oso'
  | 'hachazo' | 'conteo' | 'espejo_rodada' | 'contra_espejo';

/** Una animación: los cuadros en orden (se repite alguno para dar ritmo) y los ms de cada uno. */
export interface Anim { frames: FrameRef[]; ms: number }
export interface FramesFase {
  estados: Partial<Record<EstadoJefe, Anim>>;
  ataques: Partial<Record<IdAtaqueJefe, { aviso: FrameRef; activo: FrameRef }>>;
}

/** Textura de una pose: 'f1.idle_a' -> 'jefe_f1_idle_a'. */
export const claveJefe = (pose: string): string => `jefe_${pose.replace('.', '_')}`;
const p = (pose: string): FrameRef => ({ textura: claveJefe(pose), frame: 0 });
const anim = (ms: number, ...poses: string[]): Anim => ({ frames: poses.map(p), ms });

/**
 * Pose de aviso de cada ataque (combate-avisos.md). Un solo lugar: el cambio de una pose se hace aquí.
 * Los ataques que comparten pose se distinguen por la zona del suelo (círculo contra franja).
 * No hay pose de golpe propia: el ataque activo sostiene la del aviso. `rodada` es la de `espejo_rodada` (luego, `hacha_alzada`).
 */
export const POSE_DE_ATAQUE: Record<IdAtaqueJefe, string> = {
  abrazo: 'f1.mano_tendida', cobija: 'f1.manta', raices: 'f1.vaso', silla: 'f1.pase_usted',
  pinos: 'f2.senalar', conejos: 'f2.invocar', venados: 'f2.senalar', jabali: 'f2.invocar', zarpazo_oso: 'f2.alzar',
  hachazo: 'f3.hacha_alzada', conteo: 'f3.hacha_alzada', espejo_rodada: 'f3.hacha_alzada', contra_espejo: 'f3.hacha_alzada',
};

const FASE_DE: Record<IdAtaqueJefe, 1 | 2 | 3> = {
  abrazo: 1, cobija: 1, raices: 1, silla: 1,
  pinos: 2, conejos: 2, venados: 2, jabali: 2, zarpazo_oso: 2,
  hachazo: 3, conteo: 3, espejo_rodada: 3, contra_espejo: 3,
};

function ataquesDe(fase: 1 | 2 | 3): FramesFase['ataques'] {
  const out: FramesFase['ataques'] = {};
  for (const id of Object.keys(POSE_DE_ATAQUE) as IdAtaqueJefe[]) {
    if (FASE_DE[id] === fase) out[id] = { aviso: p(POSE_DE_ATAQUE[id]), activo: p(POSE_DE_ATAQUE[id]) };
  }
  return out;
}

/**
 * Animaciones por fase (guia.md, tabla "Animación"). Sentado se dibuja como el idle de pie.
 * F1 respira (900 ms). F2 es el bucle del faldón (180 ms), también al deslizarse. F3 tiembla: idle_a x3 y idle_b x1 (120 ms).
 */
export const FRAMES_JEFE: Record<1 | 2 | 3, FramesFase> = {
  1: {
    estados: {
      neutral: anim(900, 'f1.idle_a', 'f1.idle_b'), sentado: anim(900, 'f1.idle_a'), caminar: anim(900, 'f1.idle_a', 'f1.idle_b'),
      recuperacion: anim(900, 'f1.idle_a', 'f1.idle_b'), aturdido: anim(900, 'f1.idle_a'), transicion: anim(900, 'f1.idle_a'),
    },
    ataques: ataquesDe(1),
  },
  2: {
    estados: {
      neutral: anim(180, 'f2.idle_a', 'f2.idle_b', 'f2.idle_c'), caminar: anim(180, 'f2.idle_a', 'f2.idle_b', 'f2.idle_c'),
      recuperacion: anim(180, 'f2.idle_a', 'f2.idle_b', 'f2.idle_c'), aturdido: anim(180, 'f2.idle_a'),
      transicion: anim(180, 'f2.idle_a', 'f2.idle_b', 'f2.idle_c'),
    },
    ataques: ataquesDe(2),
  },
  3: {
    estados: {
      neutral: anim(120, 'f3.idle_a', 'f3.idle_a', 'f3.idle_a', 'f3.idle_b'), caminar: anim(140, 'f3.idle_a'),
      recuperacion: anim(120, 'f3.idle_a', 'f3.idle_a', 'f3.idle_a', 'f3.idle_b'), aturdido: anim(120, 'f3.idle_a'),
      rendido: anim(400, 'f3.rendido', 'f3.rendido_b'), // el sobre parpadea: `w` y `x` cada 400 ms
    },
    ataques: ataquesDe(3),
  },
};

/** Los 4 cuadros de la rodada del jefe en F3: la pose `rodada` girada un cuarto de vuelta por cuadro (70 ms cada uno). */
export const RODADA_JEFE_MS = 70;
export const RODADA_JEFE: FrameRef[] = [0, 1, 2, 3].map(n => ({ textura: `jefe_f3_rodada_${n}`, frame: 0 }));

/** Nombre legible de cada ataque con pose, para depurar. */
export const POSES_DE_FASE: Record<1 | 2 | 3, string[]> = {
  1: ['idle_a', 'idle_b', 'mano_tendida', 'manta', 'vaso', 'pase_usted'],
  2: ['idle_a', 'idle_b', 'idle_c', 'invocar', 'senalar', 'alzar'],
  3: ['idle_a', 'idle_b', 'hacha_alzada', 'rodada', 'rendido'],
};
