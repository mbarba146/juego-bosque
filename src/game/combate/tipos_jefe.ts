// Estado del jefe, zonas e invocaciones. DUEÑO: agente B (puede ampliarlo).
import type { AtaqueConfig, ConfigCombate, EstadoCombate, Vec } from './tipos';
import { normalizar } from './geometria';

export type EstadoJefeId =
  | 'SENTADO'
  | 'NEUTRAL'
  | 'TELEGRAPH'
  | 'ACTIVO'
  | 'RECUPERACION'
  | 'ATURDIDO'
  | 'TRANSICION'
  | 'RENDIDO';

export interface EstadoJefe {
  x: number;
  y: number;
  vida: number;
  fase: 1 | 2 | 3;
  estado: EstadoJefeId;
  /** Ms en el estado actual. */
  tEstado: number;
  /** Id del ataque en curso. */
  ataque: string | null;
  golpeIdx: number;
  /** Ataque forzado por una regla de combo. */
  forzado: string | null;
  /** Los dos últimos ataques usados. */
  hist: string[];
  cadena: number;
  postura: number;
  /** Aturdimiento marcado mientras el ataque estaba activo. */
  aturdidoPendiente: boolean;
  tSinDano: number;
  enfriamientoContra: number;
  /** Dirección unitaria hacia donde apunta el ataque (fijada al inicio del aviso). */
  apunta: Vec;
  /** Ms de viento restantes o hasta el próximo (fase 2). */
  vientoMs: number;
  /** Estado propio del jefe (B). Opcional: se crea sola en el primer paso. */
  ext?: ExtJefe;
}

export interface ExtJefe {
  seq: number;
  /** Origen del área del aviso (la posición del jefe, o donde acaba su rodada). */
  ox: number;
  oy: number;
  rumboMs: number;
  rumbo: Vec;
  vientoFase: 'espera' | 'aviso' | 'racha';
  vientoDir: Vec;
  rayas: number;
  /** El ataque en curso ya golpeó al jugador. */
  golpeo: boolean;
  cast: number;
  /** Ms seguidos del jugador dentro de una cobija. */
  enCobijaMs: number;
  /** Ya se avisó el bostezo de esta racha dentro de la cobija. */
  bostezado: boolean;
  /** Ms restantes de la siguiente invocación pequeña. */
  invocaMs: number;
  invocadas: number;
  /** Destino de la rodada del espejo. */
  destino: Vec | null;
  /** Líneas de la confesión ya dichas en la rendición. */
  lineasDichas: number;
}

export type FormaZona =
  | { tipo: 'circulo'; r: number }
  | { tipo: 'cono'; r: number; anguloGrados: number; dir: Vec }
  | { tipo: 'franja'; ax: number; ay: number; bx: number; by: number; ancho: number }
  | { tipo: 'rect'; ancho: number; alto: number };

/** Zona de peligro o de efecto en el suelo. */
export interface Zona {
  id: number;
  /** Id del ataque dueño. */
  dueno: string;
  x: number;
  y: number;
  forma: FormaZona;
  /** Ms hasta que se vuelve dañina (aviso). */
  avisoMs: number;
  /** Ms que dura activa. */
  activaMs: number;
  /** Ms transcurridos desde su creación. */
  tMs: number;
  dano: number;
  /** Tipo de zona: 'aviso' (dibujo, no daña), 'dano', 'frena' (cobija), 'muro' (sólida). */
  tipo?: 'aviso' | 'dano' | 'frena' | 'muro';
  /** Velocidad de la zona (franjas que avanzan). */
  vx?: number;
  vy?: number;
  /** Ya golpeó una vez (cada zona daña una sola vez). */
  golpeada?: boolean;
  solida?: boolean;
  bloqueaPerdigones?: boolean;
  /** Número del lanzamiento (para contar cobijas activas). */
  cast?: number;
}

/** Cosa invocada por el jefe (obstáculo, proyectil, animal). */
export interface Invocacion {
  id: number;
  /** Id del ataque dueño. */
  dueno: string;
  tipo: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radio: number;
  /** Ms restantes de vida. */
  vidaMs: number;
  dano: number;
  solida: boolean;
  bloqueaPerdigones?: boolean;
  /** Perdigones que la matan (conejos: 1). */
  vidaPerdigones?: number;
  /** Ms desde que nació y fase del zigzag. */
  t?: number;
  fase?: number;
}

// ---- Ayudas compartidas por jefe.ts y los ataques ----

export function extJefe(j: EstadoJefe): ExtJefe {
  if (!j.ext) {
    j.ext = {
      seq: 0,
      ox: j.x,
      oy: j.y,
      rumboMs: 0,
      rumbo: { x: 0, y: 0 },
      vientoFase: 'espera',
      vientoDir: { x: 1, y: 0 },
      rayas: 0,
      golpeo: false,
      cast: 0,
      enCobijaMs: 0,
      bostezado: false,
      invocaMs: 0,
      invocadas: 0,
      destino: null,
      lineasDichas: 0,
    };
  }
  return j.ext;
}

type Base = Pick<Zona, 'dueno' | 'x' | 'y' | 'forma' | 'activaMs'> & Partial<Zona>;

/** Crea una zona con id nuevo y la guarda en la lista. */
export function nuevaZona(zonas: Zona[], j: EstadoJefe, d: Base): Zona {
  const e = extJefe(j);
  const z: Zona = { id: ++e.seq, avisoMs: 0, tMs: 0, dano: 0, tipo: 'dano', ...d };
  // Los avisos los retira `iniciarActivo` o la cancelación; el margen evita que caduquen un paso antes.
  if (z.tipo === 'aviso') z.activaMs += 1000;
  zonas.push(z);
  return z;
}

/** Definición de un ataque: crea los avisos y los golpes. */
export interface DefAtaque {
  /** Al INICIO del aviso: fija dirección y posición, y crea las zonas de aviso. */
  aviso(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig, golpe: number): void;
  /** Al pasar a ACTIVO: crea las zonas que dañan o las invocaciones. */
  activo(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig, golpe: number): void;
  /** Cada paso mientras dura el ACTIVO (invocaciones de una en una). */
  tick?(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig, dtMs: number): void;
  /** Ms que el jefe permanece en ACTIVO (por defecto, `activo_ms`). */
  duracionActivo?(a: AtaqueConfig): number;
  /** Ms que dura el aviso del golpe `golpe` (por defecto, `telegraph_ms`). */
  duracionAviso?(a: AtaqueConfig, golpe: number): number;
  /** Empuje que acompaña al golpe sobre el jugador. */
  empuje?(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig): Vec | undefined;
  /** Al terminar el ACTIVO: reglas de combo. */
  alTerminar?(c: EstadoCombate, cfg: ConfigCombate, a: AtaqueConfig): void;
}

/** Vector unitario del jefe al jugador (hacia abajo si coinciden). */
export function haciaJugador(c: EstadoCombate): Vec {
  const d = normalizar({ x: c.jugador.x - c.jefe.x, y: c.jugador.y - c.jefe.y });
  return d.x === 0 && d.y === 0 ? { x: 0, y: 1 } : d;
}

/** Zonas de aviso vivas de un ataque. */
export function avisosDe(c: EstadoCombate, id: string): Zona[] {
  return c.zonas.filter((z) => z.dueno === id && z.tipo === 'aviso');
}
