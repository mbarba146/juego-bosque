// Contrato de los osos de la zona 5 (design/osos-v3.md §13 y §14.2). Solo tipos: sin lógica, sin Phaser, sin DOM.
// Lo del jugador (vida, stamina, rodada, escopeta, frascos) sale de data/combate.json y de EstadoJugador; aquí no se repite.
import type { EstadoJugador, Vec } from '../combate/tipos';
import type { ConfigAtaquesOso } from './tipos_ataques';
export type { EventoJugadorMonte, EventoMonte, FormaAviso } from './tipos_eventos';
export type { ConfigAtaquesOso };

/** `data/osos.json`: el esquema exacto del JSON (osos-v3 §13.1). */
export interface ConfigOsos {
  version: number;
  zona: number;
  monte: {
    histeresis_px: number;
    franja_osos: { y_min: number; y_max: number };
    vida_regen_por_s: number;
    vida_regen_tras_ms: number;
    vida_regen_fuera_por_s: number;
    golpe_cancela_recarga: boolean;
    tala_bloqueada_ms: number;
    tronco_radio_px: number;
    tronco_dy: number;
    fuera_de_franja_suelta_ms: number;
    /** Margen del borde lateral del mundo que el oso no pisa. */
    margen_lateral_px: number;
    /** Ms en el monte tras la entrada hasta dar por vistos el aviso y las etiquetas. */
    aviso_entrada_ms: number;
  };
  caida: { porcentaje_monedas: number; tope_monedas: number; pierde_carga: boolean; pantalla_s: number; saltable_desde_s: number };
  botin: { radio_px: number; cada_ms: number; dura_s: number; parpadea_s: number };
  ventisca: {
    calma_s: [number, number]; aviso_s: number; racha_s: number;
    velo_alfa: number; claro_px: number;
    copos_calma: number; copos_racha: number; vel_copos_calma: number; vel_copos_racha: number;
    afecta_deteccion: boolean; empuje_px_s: number;
  };
  tipos: Record<TipoOso, ConfigTipoOso>;
  individuos: ConfigIndividuo[];
  ataques: ConfigAtaquesOso;
  /** Cómo se coloca un oso al acechar (distancias y velocidades relativas). */
  acecho: {
    reintento_ms: number; margen_zarpazo_px: number; margen_embestida_px: number; tolerancia_px: number;
    retroceso_mult: number; orbita_mult: number;
  };
  sonido: { lleno_px: number; silencio_px: number };
}

export type TipoOso = 'pardo' | 'cano';
export type IdOso = 'pardo_a' | 'pardo_b' | 'cano';
export type AspectoOso = 'claro' | 'oscuro' | 'cano';
/** Cuándo un oso encadena un segundo golpe. */
export type CuandoDoble = 'nunca' | 'furia' | 'siempre';

export interface ConfigTipoOso {
  vida: number; hitbox_radio_px: number; cuerpo_radio_px: number;
  vel_deambular: number; vel_acecho: number; vel_retirada: number; vel_volver: number; giro_grados_s: number;
  deteccion_px: number; deteccion_ventisca_px: number; soltar_px: number; correa_px: number;
  alerta_ms: number; alerta_por_disparo_ms: number; furia_ms: number; retirada_ms: number;
  piel_mult: number; furia_bajo: number; furia_acecho_mult: number; retirada_bajo: number;
  volver_regen_tras_ms: number; volver_regen_por_s: number;
  pausa_deambular_ms: [number, number];
  carne: number; respawn_s: number; escala_dibujo: number;
}

export interface ConfigIndividuo {
  id: IdOso; tipo: TipoOso; guarida: [number, number]; radio_px: number;
  peso_embestida: number; peso_zarpazo: number; distancia_preferida_px: number;
  acecho_ms: [number, number]; zarpazo_doble: CuandoDoble; embestida_doble: CuandoDoble; aspecto: AspectoOso;
  /** Peso del salto en la elección (0 = el salto no existe para este oso) y ms entre dos saltos. */
  peso_salto: number; salto_enfriamiento_ms: number;
}

// ---- Estado (no se guarda: al cargar los osos están en su guarida, vivos y con la vida completa) ----

/** Máquina de estados de osos-v3 §5.3. */
export type EstadoOso =
  | 'DEAMBULAR' | 'ALERTA' | 'ACECHO' | 'AVISO' | 'ACTIVO' | 'RECUPERACION'
  | 'ATURDIDO' | 'FURIA' | 'RETIRADA' | 'VOLVER' | 'MUERTO';

export type AtaqueOso = 'zarpazo' | 'embestida' | 'aplastar' | 'salto';

export interface Oso {
  id: IdOso;
  tipo: TipoOso;
  x: number; y: number;
  /** Vector unitario hacia donde mira. */
  mira: Vec;
  vida: number; vidaMax: number;
  estado: EstadoOso;
  /** Ms dentro del estado actual. */
  tEstado: number;
  /** Ataque en curso o elegido (null fuera de AVISO, ACTIVO y RECUPERACION). */
  ataque: AtaqueOso | null;
  /** 0 = primer golpe o primera carrera; 1 = el segundo (ataque doble). */
  golpeIdx: number;
  /** Dirección fijada del ataque (los ataques no giran una vez fijados). */
  dirAtaque: Vec;
  /** El ataque ya se fijó (tras `fija_en_ms` en la embestida; al empezar el aviso en el zarpazo). */
  fijado: boolean;
  /** El golpe de este ataque ya dañó (cada golpe hiere una sola vez). */
  golpeo: boolean;
  /** Últimos ataques (el más reciente al final) para limitar las repeticiones. */
  hist: AtaqueOso[];
  /** La furia y la retirada ocurren una sola vez por vida del oso. */
  furiaUsada: boolean;
  retiradaUsada: boolean;
  /** Ms que lleva el jugador pegado al oso y disparos seguidos a quemarropa (regla 3 de §5.4). */
  pegadoMs: number;
  disparosPegados: number;
  /** Ms que lleva en el refugio o el umbral (suelta al jugador a los `fuera_de_franja_suelta_ms`). */
  fueraMs: number;
  /** Ms sin recibir daño y sin pelear (para regenerar al volver). */
  tSinDano: number;
  /** Punto al que camina al deambular y pausa restante en ms. */
  destino: Vec;
  pausaMs: number;
  /** Duración elegida del acecho en ms. */
  acechoMs: number;
  /** Segundos para reaparecer cuando está MUERTO. */
  respawnT: number;
  /** Duración en ms del estado temporizado actual (ALERTA, FURIA, RECUPERACION, ATURDIDO, RETIRADA). */
  durMs: number;
  /** Ataque que piensa usar al terminar el acecho (para acercarse a la distancia que le toca). */
  proximo: AtaqueOso | null;
  /** Sentido en que rodea al jugador al acechar (1 o -1). */
  orbita: 1 | -1;
  /** Regla 3 de §5.4: el siguiente ataque es `aplastar`. */
  forzarAplastar: boolean;
  /** Hay un segundo golpe encadenado esperando (tras el derrape de la embestida doble). */
  dobleEnCurso: boolean;
  /** Px recorridos en la carrera de la embestida y en el paso del zarpazo. */
  recorrido: number;
  /** Salto: de dónde sale y dónde cae (fijado al empezar el aviso), y ms que faltan para poder saltar otra vez. */
  saltoDe: Vec; saltoA: Vec; saltoEnfMs: number;
}

export interface Botin {
  id: number;
  x: number; y: number;
  /** Piezas que quedan y segundos que lleva en el suelo. */
  n: number; t: number;
  /** Ms desde que se recogió la última pieza. */
  recogeMs: number;
}

export type FaseVentisca = 'calma' | 'aviso' | 'racha';

export interface EstadoVentisca {
  fase: FaseVentisca;
  /** Segundos dentro de la fase. */
  t: number;
  /** Segundos que dura la calma actual (sale de `rand`). */
  calmaS: number;
}

/** Última caída por oso, para la pantalla y el texto de despertar. */
export interface CaidaOso {
  ataque: AtaqueOso | null;
  monedas: number;
  carga: number;
}

/**
 * Estado del monte (zona 5). Vive en `state.monte`. `state.player.x/y/face` siguen siendo la verdad para el resto del
 * juego: `pasoMonte` los copia desde `jugador` al final de cada paso.
 * Se guarda solo: caidas, monedasPerdidas, vida (jugador.vida), frascos (jugador.frascos) y entradaVista.
 */
export interface EstadoMonte {
  /** El jugador está en modo monte (con la histéresis de `monte.histeresis_px`). */
  dentro: boolean;
  /** El mismo jugador de la arena. */
  jugador: EstadoJugador;
  /** Frascos máximos que dan las mejoras ya aplicadas al jugador (para aplicar solo la diferencia al comprar). No se guarda. */
  frascosMax: number;
  osos: Oso[];
  /** Id del oso que tiene la ficha de ataque (solo uno en AVISO o ACTIVO), o null. */
  ficha: IdOso | null;
  botin: Botin[];
  nextBotinId: number;
  ventisca: EstadoVentisca;
  /** Ms desde el último daño recibido (regeneración de vida). */
  sinDanoMs: number;
  /** Ms que el hacha espera tras rodar o disparar. */
  talaBloqueadaMs: number;
  /** Ms que quedan de la pantalla de caída (mode 'caido'). */
  caidoMs: number;
  /** Último ataque que dañó al jugador (icono de la pantalla de caída). No se guarda. */
  ultimoAtaque: AtaqueOso | null;
  /** Caída pendiente de mostrar; null si no hay. No se guarda. */
  ultimaCaida: CaidaOso | null;
  /** Caídas por oso y monedas perdidas en total (guardadas). */
  caidas: number;
  monedasPerdidas: number;
  /** Ya se mostró el aviso y las etiquetas de la primera entrada (guardado). */
  entradaVista: boolean;
  /** Ms en el monte tras la entrada, para el aviso de 2,5 s y las etiquetas. */
  entradaMs: number;
}
