// Tipos de la lógica del juego y de los datos (data/*.json). Sin Phaser ni DOM.

export type Item = 'wood' | 'meat_rabbit' | 'meat_deer';
export type TreeKind = 'pine' | 'oak';
export type AnimalKind = 'rabbit' | 'deer';

/** Esquema de data/balance.json (ver design/economia.md). */
export interface Balance {
  world: { width: number; height: number; base_y: number };
  player: {
    speed: number; carry_capacity: number; action_range: number; hit_interval_s: number;
    damage: number; drop_item_s: number; serve_item_s: number; counter_range: number; coin_pickup_range: number;
  };
  resources: Record<string, { label: string; price?: number }>;
  trees: Record<string, { hp: number; wood: number; respawn_s: number }>;
  animals: Record<string, {
    hp: number; meat_type: string; meat: number; respawn_s: number;
    flee_radius: number; flee_speed: number; flee_time_s: number;
  }>;
  zones: Record<string, {
    name: string; y_min: number; y_max: number;
    trees: Record<string, number>; animals: Record<string, number>; unlocked: boolean;
  }>;
  shop: { counter_capacity: number; queue_max: number; queue_start: number; seller_serve_item_s: number };
  customers: { spawn_interval_s: number; buy_min: number; buy_max: number; patience_s: number | null; scarf_coin: number };
  upgrades: Upgrade[];
  cards: {
    total_in_prototype: number; first_card_at_action: number; min_gap_s: number;
    drop_chance: number; pity_s: number; zone_gate: Record<string, string>;
  };
}

export interface Upgrade {
  id: string;
  name: string;
  effect: Record<string, number | boolean | string>;
  coins: number;
  wood: number;
  requires: string[];
  optional: boolean;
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
}

type Pos = [number, number];

/** Poste con marcas contables (data/mundo_layout.json, clave `pole`). Medidas en píxeles de arte. */
export interface Pole {
  x: number; y: number;
  /** Marcas por manojo: [5,5,5,5] = cuatro manojos de cinco. */
  groups: number[];
  mark_w: number; mark_h: number; mark_gap: number; group_gap: number;
  /** Margen del tronco alrededor de las marcas, arriba y abajo, y a los lados. */
  pad_x: number; pad_top: number; pad_bottom: number;
  range: number;
  text: string; text_after: string; after_card: number;
}

/** Esquema de data/mundo_layout.json: geometría y ritmos fuera de la economía. */
export interface Layout {
  player: { start: Pos };
  counter: {
    x: number; y: number; coin_x: number; coin_y: number; meat_x: number; meat_y: number;
    seller_x: number; seller_y: number; stand_x: number; stand_y: number;
  };
  queue: { x0: number; y: number; spacing: number; spawn_x: number; exit_x: number; walk_speed: number };
  customers: { variants: number; scarf_every: number; scarf_first_index: number; scarf_pause_s: number };
  pole: Pole;
  upgrade_circles: Record<string, Pos>;
  buy: { fill_s: number; radius: number };
  placement: { margin_x: number; min_spacing: number; base_clear_y: number; zone_top_margin: number; max_tries: number };
  first_rabbit: Pos;
  cards: { pickup_range: number; drop_offset_y: number };
  guide: { idle_s: number };
  fence: { y: number; top_y: number };
  ui: { total_cards: number; reset_hold_s: number; card_close_guard_s: number; type_cps: number; type_pause_s: number; save_interval_s: number };
}

/** Todo lo que lee la lógica. */
export interface GameData {
  balance: Balance;
  cartas: Carta[];
  layout: Layout;
}

export interface Tree {
  id: number; kind: TreeKind; x: number; y: number; hp: number; alive: boolean;
  respawnT: number; zone: number; variant: number;
}

export interface Animal {
  id: number; kind: AnimalKind; x: number; y: number; homeX: number; homeY: number;
  hp: number; alive: boolean; respawnT: number; fleeT: number; fx: number; fy: number; face: 1 | -1; zone: number;
}

export interface Customer {
  id: number; x: number; y: number; wants: number; served: number;
  phase: 'arriving' | 'waiting' | 'leaving'; variant: number; scarf: boolean; face: 1 | -1;
}

export interface UpgradeProgress {
  coins: number; wood: number; accC: number; accW: number;
}

export type Mode = 'play' | 'card' | 'diary';

/** Cosas que pasaron en un paso: el dibujo y el sonido las leen y las vacían. */
export type GameEvent =
  | { t: 'hit'; kind: 'tree' | 'animal'; id: number; x: number; y: number; face: 1 | -1 }
  | { t: 'felled'; id: number; x: number; y: number; wood: number }
  | { t: 'caught'; id: number; x: number; y: number; item: Item; n: number }
  | { t: 'drop'; item: Item }
  | { t: 'sale'; customerId: number; coins: number; item: Item }
  | { t: 'coins'; amount: number }
  | { t: 'buy'; id: string }
  | { t: 'card_drop'; id: number; x: number; y: number }
  | { t: 'card_open'; id: number }
  | { t: 'customer'; id: number }
  | { t: 'scarf_coin'; customerId: number; coins: number }
  | { t: 'respawn'; kind: 'tree' | 'animal'; id: number };

export interface State {
  mode: Mode;
  t: number;
  tick: number;
  seed: number;
  rng: number;
  player: { x: number; y: number; face: 1 | -1; moving: boolean; hitT: number; dropT: number };
  carry: Item[];
  coins: number;
  groundCoins: number;
  counter: { meat: Item[]; serveT: number; dropT: number };
  customers: Customer[];
  nextCustomerId: number;
  spawnT: number;
  spawned: number;
  scarfPending: boolean;
  trees: Tree[];
  animals: Animal[];
  upgrades: { bought: string[]; progress: Record<string, UpgradeProgress> };
  cards: { found: number[]; sinceDropT: number; actions: number; loot: { id: number; x: number; y: number } | null; open: number | null };
  stats: { trees: number; animals: number; sales: number };
  idleT: number;
  settings: { muted: boolean };
  events: GameEvent[];
}

/** Lo que el jugador empuja: joystick o teclado, cada eje entre -1 y 1 (la magnitud es la velocidad). */
export interface Input {
  dx: number;
  dy: number;
}

/** Valores derivados de las mejoras compradas. */
export interface Stats {
  capacity: number;
  damage: number;
  speed: number;
  seller: boolean;
  queueMax: number;
  spawnInterval: number;
  zones: string[];
}
