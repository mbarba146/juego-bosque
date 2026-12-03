// Contrato del combate contra el jefe. Archivo COMPARTIDO y congelado: no se cambia sin el integrador.
//
// CONVENCIONES
// - Coordenadas en px, con el origen en el centro de la arena y el eje y hacia abajo.
// - Tiempos en milisegundos.
// - La posición del jugador y la del jefe son el CENTRO de su hitbox; el dibujo coloca el pivote.
// - `mira` y `apunta` son vectores unitarios.
// - El daño no se salta fases.
// - El combate nunca lee ni escribe el estado del resto del juego.
// - Todo el azar sale de `rand(c)` de src/game/rules.ts (el estado guarda `rng`).
import type { EstadoJugador } from './tipos_jugador';
import type { EstadoJefe, Invocacion, Zona } from './tipos_jefe';

export type { EstadoJugador, EstadoJefe, Invocacion, Zona };

export interface Vec {
  x: number;
  y: number;
}

/** Entrada de un paso. `rodar` y `frasco` valen true solo el paso en que se pulsan; `disparar` es "mantenido". */
export interface EntradaCombate {
  dx: number;
  dy: number;
  rodar: boolean;
  disparar: boolean;
  frasco: boolean;
}

/** Niveles de mejora de combate, de 0 a 2. */
export interface MejorasCombate {
  vida: number;
  dano: number;
  recarga: number;
  frascos: number;
}

export type Resultado = 'en_curso' | 'caida' | 'victoria';

/** Eventos de un paso: el dibujo y el sonido los leen; se vacían al inicio del siguiente paso. */
export type EventoCombate =
  | { t: 'disparo'; x: number; y: number; dir: Vec; cartuchos: number }
  | { t: 'impacto_jefe'; x: number; y: number; dano: number; quemarropa: boolean }
  | { t: 'impacto_obstaculo'; x: number; y: number }
  | { t: 'golpe_jugador'; x: number; y: number; dano: number; ataque: string }
  | { t: 'rodada'; x: number; y: number; dir: Vec }
  | { t: 'esquiva_perfecta'; x: number; y: number; ataque: string }
  | { t: 'sin_stamina' }
  | { t: 'recarga_inicio' }
  | { t: 'recarga_fin' }
  | { t: 'frasco_inicio' }
  | { t: 'frasco_cura'; cura: number }
  | { t: 'frasco_interrumpido' }
  | { t: 'aviso'; ataque: string; x: number; y: number; dir: Vec; golpe: number; ms: number }
  | { t: 'activo'; ataque: string; x: number; y: number; dir: Vec; golpe: number }
  | { t: 'recuperacion'; ataque: string }
  | { t: 'aturdido' }
  /** Aviso del sueño de la cobija: 500 ms antes de `adormecido`. */
  | { t: 'bostezo' }
  | { t: 'adormecido' }
  | { t: 'raya_borrada'; raya: number }
  /** Línea `linea` (desde 1) de la confesión del jefe rendido; el texto es `rendicion<linea>` en textos.json. */
  | { t: 'confesion'; linea: number }
  | { t: 'cambio_fase'; fase: number }
  | { t: 'transicion_fin'; fase: number }
  | { t: 'rendido' }
  | { t: 'caida'; ataque: string | null }
  | { t: 'victoria' };

export interface EstadoCombate {
  /** Estado del generador de azar (se usa con `rand(c)`). */
  rng: number;
  tMs: number;
  resultado: Resultado;
  /** Id del último ataque que dañó al jugador (para el icono de la pantalla de caída). */
  ultimoAtaqueRecibido: string | null;
  eventos: EventoCombate[];
  jugador: EstadoJugador;
  jefe: EstadoJefe;
  zonas: Zona[];
  invocaciones: Invocacion[];
  /** Multiplicadores de las mejoras, guardados al crear el combate. */
  multDano: number;
  multRecarga: number;
}

/** Esquema de un ataque en data/combate.json (los campos varían por ataque). */
export interface AtaqueConfig {
  id: string;
  peso: number;
  distancia_max_px?: number;
  telegraph_ms: number;
  activo_ms: number;
  recuperacion_ms: number;
  dano?: number;
  area?: Record<string, number | string | boolean>;
  esquiva_con?: string;
  efecto?: Record<string, number | string | boolean>;
  max_activas?: number;
  muro_ms?: number;
  empuje_px?: number;
  empuje_hacia?: string;
  encadena?: boolean;
  obstaculo_ms?: number;
  intervalo_ms?: number;
  giro_aviso_ms?: number;
  embestidas?: number;
  golpes?: number;
  compas_ms?: number;
  avance_por_golpe_px?: number;
  rodada_px?: number;
  reactivo?: boolean;
  disparo_cerca_px?: number;
  enfriamiento_ms?: number;
  [extra: string]: unknown;
}

export interface FaseConfig {
  id: number;
  rotulo: string;
  hasta_vida: number;
  sprite_px: [number, number];
  hitbox_radio_px: number;
  velocidad: number;
  distancia_preferida_px: number;
  hueco_neutral_ms: number;
  combo_hueco_ms: number;
  postura_max: number;
  transicion_ms: number;
  ataques: AtaqueConfig[];
  mult_dano_recibido: number;
}

/** Esquema exacto de data/combate.json. */
export interface ConfigCombate {
  version: number;
  escopeta: {
    capacidad: number;
    municion_infinita: boolean;
    perdigones: number;
    dispersion_total_grados: number;
    jitter_grados: number;
    dano_por_perdigon: number;
    dano_pleno_hasta_px: number;
    dano_min_desde_px: number;
    dano_min_mult: number;
    alcance_max_px: number;
    cadencia_ms: number;
    recarga_ms: number;
    recarga_auto_tras_ms: number;
    costo_stamina: number;
    retroceso_px: number;
    retroceso_ms: number;
    bloqueo_tras_disparo_ms: number;
    aim_assist_deg: number;
    impacto: string;
  };
  jugador: {
    vida: number;
    stamina_max: number;
    stamina_segmentos: number;
    stamina_regen_por_s: number;
    stamina_retraso_ms: number;
    velocidad: number;
    velocidad_disparando_mult: number;
    rodada_distancia_px: number;
    rodada_duracion_ms: number;
    rodada_iframes_desde_ms: number;
    rodada_iframes_hasta_ms: number;
    rodada_recuperacion_ms: number;
    rodada_costo: number;
    esquiva_perfecta_ventana_ms: number;
    esquiva_perfecta_stamina: number;
    invulnerable_tras_golpe_ms: number;
    empuje_golpe_px: number;
    frascos: number;
    frasco_cura: number;
    frasco_animacion_ms: number;
    frasco_cura_en_ms: number;
    frasco_velocidad_mult: number;
    bufer_input_ms: number;
    hitbox_radio_px: number;
  };
  arena: {
    radio_px: number;
    niebla_ancho_px: number;
    niebla_empuje_px_s: number;
    niebla_velocidad_mult: number;
    lumbre: { x: number; y: number; radio_px: number; solida: boolean; bloquea_perdigones: boolean };
    mesa: { x: number; y: number; ancho_px: number; alto_px: number; solida: boolean; bloquea_perdigones: boolean };
    tocones: { x: number; y: number; radio_px: number }[];
    entrada: Vec;
    jefe_inicio: Vec;
    jugador_inicio: Vec;
  };
  jefe: {
    vida: number;
    rayas: number;
    vida_por_raya: number;
    vida_fin_pelea: number;
    rebrota: { sin_dano_ms: number; por_s: number; solo_raya_actual: boolean };
    antispam: { max_repeticiones_seguidas: number; mult_peso_si_fue_el_ultimo: number };
    postura: {
      decae_tras_ms: number;
      decae_por_s: number;
      mult_quemarropa: number;
      quemarropa_px: number;
      aturdimiento_ms: number;
      mult_dano_aturdido: number;
      /** La postura solo sube con disparos mientras el jefe está en RECUPERACION (la ventana de castigo). */
      solo_en_recuperacion: boolean;
      /** Fracción de postura que conserva el jefe cuando su golpe entra (0 = se vacía). */
      mult_al_golpear_jugador: number;
    };
    combos: {
      raices_a_abrazo_prob: number;
      silla_a_abrazo_si_cerca_cerco_px: number;
      /** Ataque al que pasa el combo de la silla ("raices" o "abrazo"). */
      silla_fuerza: string;
      fase2_prob_encadenar: number;
      fase2_max_cadena: number;
    };
    /** Rendición con confesión: `lineas` frases, una cada `linea_cada_ms`; el jefe camina a `vel_mult` de su velocidad. */
    rendicion: { lineas: number; linea_cada_ms: number; vel_mult: number };
    viento: { cada_ms: number; aviso_ms: number; duracion_ms: number; empuje_px_s: number; desvio_rodada_grados: number };
    fases: FaseConfig[];
  };
  mejoras: {
    vida: { niveles: number; por_nivel: number };
    dano: { niveles: number; por_nivel_mult: number };
    recarga: { niveles: number; por_nivel_mult: number };
    frascos: { niveles: number; por_nivel: number };
    recomendadas_al_ganar: number;
    prioridad_sugerida: string[];
  };
}
