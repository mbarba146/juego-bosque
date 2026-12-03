// Tipos de la lógica del juego y de los datos (data/*.json). Sin Phaser ni DOM.
// Esquemas: balance.json (design/economia-v2.md), mundo_layout.json (geometría y ritmos de interfaz), cartas.json,
// osos.json (design/osos-v3.md) y combate.json (design/jefe-combate.md).
import type { ConfigCombate } from './combate/tipos';
import type { ConfigOsos, EstadoMonte, EventoMonte } from './osos/tipos';

/** Id de un recurso de balance.resources (leña de pino, carne de venado...). */
export type Item = string;
export type TreeKind = string;
export type AnimalKind = string;
export type Category = 'firewood' | 'meat';
export type EmployeeKind = 'lenador' | 'cazador' | 'carretero';

/** Costo de una puerta o de la entrada: monedas más recursos. La clave `firewood_any` es "leña cualquiera". */
export interface Cost {
  coins: number;
  items: Record<string, number>;
}

/** Una pieza de estructura (mundo_layout.json → structures.piezas): con matriz propia o con un sprite que ya existe. */
export interface PiezaEstructura {
  matriz?: string; sprite?: string; frame?: number; /** Ancho y alto del dibujo, en px. */ tam: [number, number];
  lugar: 'base' | 'campamento'; x: number; y: number; capa: 'suelo' | 'orden-y' | 'pegada';
  rep?: { n: number; dx: number; dy: number };
  sustituye?: string; pegada_a?: string; humo?: Pos[];
}

export interface EstructurasLayout {
  toldo_filas: number; margen: number; carbonera_tacto: Pos; lenera_etiqueta_dy: number;
  capas: { suelo: number; pegada_delta: number };
  aparicion: {
    ms: number; subida: number; golpes_ms: number[]; golpe_ms: number; golpe_escala: number; polvo_ms: number;
    humo_cada_ms: number; humo_sube: number; humo_ms: number;
  };
  piezas: Record<string, PiezaEstructura>;
}

export interface EstructurasBalance {
  apagar: boolean; toldo_desde: string | null; niveles: number[]; ahumadero_mejora: string;
  piezas: Record<string, string[]>;
}

export interface Balance {
  structures: EstructurasBalance;
  world: { width: number; height: number; base_y: number };
  player: {
    speed: number; carry_capacity: number; action_range: number; hit_interval_s: number; damage: number;
    drop_item_s: number; serve_item_s: number; serve_customer_s: number; counter_range: number; coin_pickup_range: number;
    shotgun_hunt_mult: number;
  };
  resources: Record<string, { label: string; price: number; category: Category }>;
  trees: Record<string, { hp: number; wood: number; respawn_s: number; item: string }>;
  animals: Record<string, {
    hp: number; meat_type: string; meat: number; respawn_s: number;
    flee_radius: number; flee_speed: number; flee_time_s: number;
    charge_radius?: number; charge_stun_s?: number; swipe_radius?: number; swipe_stun_s?: number; stun_cooldown_s?: number;
  }>;
  zones: Record<string, {
    name: string; y_min: number; y_max: number;
    trees: Record<string, number>; animals: Record<string, number>; unlocked: boolean;
    work_distance_px: number; customer_spawn_s: number; buy_min: number; buy_max: number; firewood_share: number;
    path_upgrade: string | null;
    unlock: { upgrade?: string; arena?: boolean; coins?: number; wood?: number; wood_item?: string; requires_card: number | null; requires_upgrade?: string; entry?: string } | null;
  }>;
  shop: {
    queue_max: number; queue_start: number; seller_serve_item_s: number;
    seller_serve_customer_s: number; registers_max: number; sell_order: string; auto_collect_with_seller: boolean;
  };
  customers: {
    patience_s: number; scarf_coin: number; patience_pauses_while_served: boolean; angry_leave_walk_mult: number;
  };
  rush: {
    first_at_s: number; first_needs_sales: number; period_s: number; duration_s: number; warning_s: number;
    spawn_mult: number; queue_overflow_max: number; patience_s: number; tip_coins: number; summary_s: number;
    combo: { fast_threshold: number; max: number; tip_per_level: number; decay_s: number };
    angry_leave: { loses_sale: boolean; resets_combo: boolean; coin_penalty: number };
  };
  firewood: {
    counter_accepts_all: boolean;
    storage: { player_drop_unlimited: boolean; employee_cap_firewood: number; employee_cap_meat: number };
    counter_display: { firewood: number; meat: number };
    mix_rule: string; mix_stock_cap: number; substitute_when_patience_below: number;
    first_customers_want: Category;
  };
  employees: {
    shared: { recheck_s: number; spawn_dx: number; arrive_px: number };
    vendedor: { levels: { cost: number; serve_customer_s: number; serve_item_s: number }[] };
    lenador: WorkerCfg;
    cazador: WorkerCfg;
    cajera: { levels: { cost: number; registers: number; serve_customer_s: number; serve_item_s: number }[] };
    carretero: {
      walk_speed: number; carry: number; load_wait_s: number; box_cap: number; trip_px: number; drop_box_y: number;
      /** Segundos parado en el muelle al descargar y separación mínima entre dos salidas (plan-v3 §1c). */
      unload_s: number; min_gap_s: number;
      levels: { cost: number; workers: number }[];
    };
  };
  upgrades: Upgrade[];
  combat_economy: {
    levels: { id: string; track: string; coins: number; unlock_after_deaths: number }[];
    max_levels_before_first_attempt: number;
  };
  arena: {
    requires_card: number; requires_upgrade: string;
    entry: { items: Record<string, number> };
    optional_mercy: { after_deaths: number; entry_mult: number; enabled: boolean };
  };
  card_drops: {
    min_gap_s: number; chance_when_eligible: number; pity_actions: number; earned_jitter: number;
    cards: CardDrop[];
  };
  catch_up: { after_s: number; discount_per_min: number; max_discount: number };
}

export interface WorkerCfg {
  work_zone: string; target: string; walk_speed: number; hit_interval_s: number; approach_px: number; chase_s?: number;
  levels: { cost: number; workers: number; damage: number; carry: number; work_zone?: string; target?: string }[];
}

/** Una entrada de card_drops.cards (economia-v2 §9). */
export interface CardDrop {
  id: number; min_zone: number; trigger: string; value?: number | string;
  earned_in_zone?: number; fallback_earned?: number; door_for?: string;
}

export interface Upgrade {
  id: string;
  name: string;
  zone: number;
  kind: string;
  effect: Record<string, number | boolean | string>;
  coins: number;
  wood: number;
  wood_item?: string;
  items?: Record<string, number>;
  requires: string[];
  optional: boolean;
  requires_card?: number;
  requires_arena_deaths?: number;
}

/** Esquema de data/cartas.json. */
export interface Carta {
  id: number;
  zona_minima: number;
  voz: string;
  titulo: string;
  texto: string;
  firma: string;
  /** Rayas de conteo que se dibujan en el encabezado (0 = ninguna). */
  rayas: number;
  /** Carta con la voz imitada: la interfaz la dibuja con la letra del jugador (narrativa-v3, pendiente 3). */
  falsa?: boolean;
}

export type Pos = [number, number];

/** Números de la escena final y de las reacciones (src/game/final.ts, src/render/final.ts). */
export interface FinalLayout {
  /** Segundos de los créditos y líneas que muestran. */
  creditos_s: number; creditos: string[];
  /** Cuánto camina el grupo hacia el sur en el paso del camino (px). */
  camina_px: number;
  /** Separación del niño y de la clienta respecto del jugador al caminar (px). */
  grupo_dx: number;
  /** Alfa de la niebla del sur por zona abierta (índice 0 = zona 1). */
  niebla_sur: number[];
  /** Copos de nieve y su alfa; tinte frío de la pantalla. */
  copos: number; tinte_alfa: number;
  /** Segundos mínimos entre dos frases de clientes y cuánto dura cada una. */
  frase_cada_s: number; frase_dura_s: number;
}

/** Poste con marcas contables (data/mundo_layout.json, clave `pole`). Medidas en píxeles de arte. */
export interface Pole {
  x: number; y: number;
  groups: number[];
  mark_w: number; mark_h: number; mark_gap: number; group_gap: number;
  pad_x: number; pad_top: number; pad_bottom: number;
  range: number;
  text: string; text_after: string; after_card: number;
}

export interface Layout {
  structures: EstructurasLayout;
  player: { start: Pos };
  counter: {
    x: number; y: number; coin_x: number; coin_y: number; meat_x: number; meat_y: number;
    seller_x: number; seller_y: number; stand_x: number; stand_y: number;
    lenera_x: number; lenera_y: number; deposit_x: number; deposit_y: number; cashiers: Pos[];
  };
  queue: { x0: number; y: number; spacing: number; spawn_x: number; exit_x: number; walk_speed: number };
  customers: { variants: number; scarf_every: number; scarf_first_index: number; scarf_pause_s: number };
  pole: Pole;
  upgrade_circles: Record<string, Pos>;
  buy: { fill_s: number; radius: number };
  placement: { margin_x: number; min_spacing: number; base_clear_y: number; zone_top_margin: number; top_extra: number; tree_variants: number; max_tries: number; reserva_px: number; copa_ancho: number; copa_alto: number };
  landmarks: {
    encino: Pos; drop_box: Pos; drop_range: number; arena_door: Pos; arena_circle: Pos; cabin_respawn: Pos;
    /** Los 4 árboles antiguos de la zona 5 (el primero es el punto fijo `encino`). */
    antiguos: Pos[];
    /** Dónde cuelga la escopeta: un poste del portón, del lado de la zona 4. */
    escopeta_percha: Pos;
    /** Decoración de la zona 5, fuera de los territorios de los osos. */
    pinos_nevados: Pos[];
    /** Cuánto sube el texto de cada objeto sobre sus pies (por omisión -30): el del encino va sobre la cara, no encima de ella. */
    reaccion_dy: Record<string, number>;
    /** Sitios de espera de los carreteros (uno por carretero) y el carril de cada sentido (x) y el muelle de descarga. */
    drop_wait: Pos[];
    cart_lane_down_x: number;
    cart_lane_up_x: number;
    cart_dock: Pos;
    /** Cruzar el portón: el jugador a menos de `dy` bajo la puerta y a menos de `half_w` de su eje. */
    arena_cross: { dy: number; half_w: number };
    /** Alcance (px) desde el que se lee la inscripción de la puerta. */
    arena_sign_range: number;
    /** Objetos con texto al tocar (reacciones del mundo). */
    conejo_madera: Pos; liston: Pos; reaccion_range: number;
  };
  cards: { pickup_range: number; drop_offset_y: number };
  guide: { idle_s: number };
  path: { x: number; half_w: number; plaza_y: number };
  ui: {
    total_cards: number; reset_hold_s: number; card_close_guard_s: number; type_cps: number; type_pause_s: number; save_interval_s: number;
    pause_resume_s: number; victory_hold_ms: number;
    zone_total_s: number; zone_skip_guard_s: number; zone_pan_start_s: number; zone_pan_end_s: number;
    zone_hold_end_s: number; zone_return_end_s: number; zone_express_s: number; zone_post_s: number; zone_resume_s: number;
    banner_s: number; summary_banner_s: number; feature_toast_s: number;
    patience_warn: number; patience_critical: number; combo_coin_cap: number;
    zone_features: Record<string, string[]>;
    /** Palabra del puesto de acopio cuando está lleno. */
    box_full: string;
    /** Rótulos de los botones del combate (las etiquetas se quitan tras unos combates). */
    arena_labels: { disparar: string; rodar: string; frasco: string };
    /** Segundos que se ve el texto de despertar tras caer. */
    wake_text_s: number;
    final: FinalLayout;
  };
  zone_look: { fog: number[]; vignette: number[]; veil: number[]; blend_px: number };
}

/** Todo lo que lee la lógica. */
export interface GameData {
  balance: Balance;
  cartas: Carta[];
  layout: Layout;
  /** data/osos.json, ya validado con cargarConfigOsos. */
  osos: ConfigOsos;
  /** data/combate.json, ya validado con cargarConfig. Antes solo lo cargaba la arena. */
  combate: ConfigCombate;
}

export interface Tree {
  id: number; kind: TreeKind; x: number; y: number; hp: number; alive: boolean;
  respawnT: number; zone: number; variant: number;
}

export interface Animal {
  id: number; kind: AnimalKind; x: number; y: number; homeX: number; homeY: number;
  hp: number; alive: boolean; respawnT: number; fleeT: number; fx: number; fy: number; face: 1 | -1; zone: number;
  /** Aturdimiento que causó al jugador: solo tiempo, nunca daño (economia-v2 §2). */
  stunCd: number;
}

export interface Customer {
  id: number; x: number; y: number; cat: Category; wants: number; served: number;
  phase: 'arriving' | 'waiting' | 'leaving'; variant: number; scarf: boolean; face: 1 | -1;
  /** Segundos de paciencia que le quedan y los que tenía al llegar (40 normal, 20 en hora pico). */
  patience: number; patienceMax: number;
  /** Ya saludó en la caja (pasó serve_customer_s). */
  opened: boolean;
  /** Lo están atendiendo ahora: la paciencia se congela. */
  serving: boolean;
  /** Se va enojado (sin comprar). */
  angry: boolean;
  /** Monedas de la venta, para calcular la propina. */
  spent: number;
}

/** Progreso de un pago parcial (mejora o entrada de la arena): se guarda hasta completarlo o perderlo. */
export interface Progress {
  coins: number;
  items: Record<string, number>;
  accC: number;
  acc: Record<string, number>;
}

export type Mode = 'play' | 'card' | 'diary' | 'pause' | 'resume' | 'zone' | 'arena' | 'final' | 'caido';

export type Phase = 'idle' | 'warning' | 'active' | 'summary';

export interface Rush {
  phase: Phase;
  /** Segundos dentro de la fase actual. */
  t: number;
  /** Tiempo de partida en que empieza el siguiente aviso. */
  nextAt: number;
  /** Horas pico terminadas. */
  count: number;
  served: number;
  tips: number;
  lost: number;
  best: number;
  /** Último resumen, para el cartel de cierre. */
  last: { served: number; tips: number; best: number; lost: number } | null;
}

export interface Employee {
  id: number;
  kind: EmployeeKind;
  idx: number;
  x: number; y: number; face: 1 | -1;
  phase: 'seek' | 'walk' | 'work' | 'return' | 'rest' | 'wait' | 'down' | 'unload' | 'up';
  /** Tramo de la ruta del carretero (0 = recto de salida, etc.; lo define empleados.ts). 0 en los demás. */
  seg: number;
  target: number;
  hitT: number;
  chaseT: number;
  t: number;
  carry: Item[];
}

export interface ArenaState {
  /** La entrada está pagada: se puede entrar. Se pierde al caer. */
  paid: boolean;
  progress: Progress;
  /** Caídas totales (persistente: alimenta la cabaña, las mejoras y las líneas de la puerta). */
  deaths: number;
  inside: boolean;
  won: boolean;
  /** Caídas que llevaba el jugador al comprar la cabaña (null si no la tiene): la puerta dice una línea distinta en la siguiente. */
  cabinAt: number | null;
  /** La partida terminó (créditos vistos): el mundo queda en su estado final. */
  terminado: boolean;
}

/** Cosas que pasaron en un paso: el dibujo y el sonido las leen y las vacían. */
export type GameEvent =
  | { t: 'hit'; kind: 'tree' | 'animal'; id: number; x: number; y: number; face: 1 | -1; by?: 'emp' }
  | { t: 'felled'; id: number; x: number; y: number; wood: number; by?: 'emp' }
  | { t: 'caught'; id: number; x: number; y: number; item: Item; n: number; by?: 'emp' }
  /** `to`: dónde cayó la pieza, el almacén de la tienda o el puesto de acopio. */
  | { t: 'drop'; item: Item; to: 'stock' | 'box' }
  | { t: 'cart_load'; id: number; n: number; x: number; y: number }
  | { t: 'cart_unload'; id: number; n: number; x: number; y: number }
  | { t: 'sale'; customerId: number; coins: number; item: Item }
  | { t: 'tip'; customerId: number; coins: number; combo: number }
  | { t: 'coins'; amount: number }
  | { t: 'buy'; id: string }
  | { t: 'card_drop'; id: number; x: number; y: number }
  | { t: 'card_open'; id: number }
  | { t: 'customer'; id: number }
  | { t: 'scarf_coin'; customerId: number; coins: number }
  | { t: 'respawn'; kind: 'tree' | 'animal'; id: number }
  | { t: 'angry'; customerId: number }
  | { t: 'patience_critical'; customerId: number }
  | { t: 'rush_warning' }
  | { t: 'rush_start' }
  | { t: 'rush_end'; served: number; tips: number; best: number; lost: number }
  | { t: 'combo'; n: number }
  | { t: 'combo_break' }
  | { t: 'zone_open'; zone: number }
  | { t: 'hire'; id: string; kind: string }
  | { t: 'stun'; by: string; seconds: number }
  | { t: 'arena_open' }
  | { t: 'arena_enter' }
  | { t: 'arena_fall'; deaths: number }
  | { t: 'arena_win' }
  | { t: 'final_inicio' }
  | { t: 'final_paso'; id: string }
  | { t: 'final_fin' }
  | EventoMonte;

export interface State {
  mode: Mode;
  t: number;
  tick: number;
  seed: number;
  rng: number;
  /** Segundos que faltan para que termine la cuenta de reanudar (mode 'resume'). */
  resumeT: number;
  player: { x: number; y: number; face: 1 | -1; moving: boolean; hitT: number; dropT: number; stunT: number };
  carry: Item[];
  coins: number;
  groundCoins: number;
  /** Monedas ganadas en total (ventas y propinas): mide el ritmo de las cartas. */
  earned: number;
  /** Almacén de la base: lo que el jugador y los empleados dejaron, por recurso. Nunca bloquea. */
  stock: Record<string, number>;
  /** Reloj de atención de cada caja. */
  regT: number[];
  customers: Customer[];
  nextCustomerId: number;
  spawnT: number;
  spawned: number;
  scarfPending: boolean;
  trees: Tree[];
  animals: Animal[];
  upgrades: { bought: string[]; progress: Record<string, Progress> };
  cards: {
    found: number[]; sinceDropT: number; actions: number; loot: { id: number; x: number; y: number } | null; open: number | null;
    /** Acciones del jugador que van desde que la carta siguiente es elegible (la garantía cuenta aquí). */
    eligActions: number;
    /** Variación fija por partida (±earned_jitter) de cada carta de card_drops, en el orden de la lista. */
    jitter: number[];
  };
  stats: {
    trees: number; animals: number; sales: number; angry: number;
    kills: Record<string, number>;
    /** Acciones del jugador (tala o caza) por zona, índices 0 a 6. */
    zoneActions: number[];
    zoneKills: number[];
  };
  world: {
    /** Zona más honda abierta. */
    deepest: number;
    /** `earned` en el momento de abrir cada zona (índices 0 a 6). */
    earnedAt: number[];
  };
  rush: Rush;
  combo: { n: number; t: number; best: number };
  /** Segundos desde la última compra (ayuda para el jugador torpe). */
  sinceBuyT: number;
  employees: Employee[];
  nextEmployeeId: number;
  /** Puesto de acopio de la zona 4: lo que el jugador deja para el carretero. */
  dropBox: Item[];
  arena: ArenaState;
  /** La zona 5: jugador de combate, osos, botín y ventisca (design/osos-v3.md §14.2). */
  monte: EstadoMonte;
  celebration: { zone: number; t: number } | null;
  /** Escena final en curso (mode 'final'): paso de pasosFinal() y ms dentro del paso. No se guarda. */
  final: { paso: number; ms: number } | null;
  idleT: number;
  settings: { muted: boolean };
  events: GameEvent[];
}

/** Lo que el jugador empuja: joystick o teclado, cada eje entre -1 y 1 (la magnitud es la velocidad). */
export interface Input {
  dx: number;
  dy: number;
  /** Solo en el monte: `rodar` y `frasco` valen el paso en que se pulsan; `disparar` es "mantenido". */
  rodar?: boolean;
  disparar?: boolean;
  frasco?: boolean;
}

/** Valores derivados de las mejoras compradas. */
export interface Stats {
  capacity: number;
  damage: number;
  speed: number;
  /** Nivel de la vendedora (0 = sin contratar, 1 o 2). */
  seller: number;
  registers: number;
  queueMax: number;
  spawnMult: number;
  meatMult: number;
  shotgun: boolean;
  zones: string[];
  /** Nivel de cada empleado contratado. */
  hires: Record<string, number>;
  /** Niveles de combate comprados por línea (dano, vida, recarga, frascos). */
  combat: Record<string, number>;
  respawnAt: string | null;
  arenaEntryMult: number;
}
