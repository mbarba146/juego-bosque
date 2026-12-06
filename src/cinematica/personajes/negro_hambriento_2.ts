// El hambriento, segunda parte (encargo V06): lo que hace a escondidas (P6.4, P6.7) y el remate (P6.8–P6.11).
// `HAMBRIENTO_B` son poses del bulto chico; `TIRITA` son del cuerpo alto (el disfraz), porque en P6.4 comparte
// pies y asiento con `sentado_vaso` del caballero: de tiritar a compuesto no salta ni un píxel de apoyo.
import { trazaCaballero, type Cab } from './negro_caballero';
import { RODILLAS, type Ham } from './negro_hambriento';
import type { Pose } from './negro_trazo';

const AGARRA = { mano: 'garra', manoA: 'garra' } satisfies Partial<Ham>;
/** Piernas del presente: de rodillas sobre los talones. Las comparten todas las poses del remate. */
const HINCADO = { pf: RODILLAS.pf, pa: RODILLAS.pa } satisfies Partial<Ham>;
/** Piernas de pie y a medio caer. */
const PIE = { pf: [[34, 40], [40, 49], [33, 56]], pa: [[36, 40], [43, 48], [38, 56]] } satisfies Partial<Ham>;
/** A cuatro patas frente a la lumbre del puesto. */
const SOPLA = { pf: [[30, 47], [41, 55], [27, 56.5]], pa: [[31, 46], [43, 54], [29, 56]], bf: [[46, 45], [49, 51], [52, 56]], ba: [[47, 45], [52, 50], [56, 56]] } satisfies Partial<Ham>;

/** De bruces: rodillas en el suelo, las espinillas hacia atrás. */
const BRUCES = { pf: [[29, 49], [38, 56], [24, 56.5]], pa: [[30, 48], [40, 55], [26, 56]] } satisfies Partial<Ham>;

export const HAMBRIENTO_B: Record<string, Ham> = {
  /** Soplar la lumbre (3): toma aire, sopla, se vacía. La boca queda en `cabeza` + 6 px. */
  sopla_1: { ...SOPLA, cab: [54, 34], cara: [1, -0.5], esp: [[30, 44, 6.2], [37, 40, 6.6], [44, 39, 7]] },
  sopla_2: { ...SOPLA, cab: [58, 44], cara: [1, 0.5], esp: [[30, 44, 6.2], [37, 41, 6.6], [45, 42, 6.8]] },
  sopla_3: { ...SOPLA, cab: [59, 48], cara: [1, 1], esp: [[30, 44, 6.2], [37, 40, 6.8], [46, 44, 6.6]] },
  /** Jalar de los hilos grises (3): alcanza, tira echándose atrás, cambia de mano. Los hilos salen de `mano`. */
  jala_1: { ...AGARRA, cab: [50, 18], esp: [[34, 38, 6.2], [38, 29, 6.8], [43, 21, 7.2]], bf: [[44, 23], [52, 24], [60, 23]], ba: [[45, 23], [54, 22], [62, 20]], pf: [[34, 41], [42, 49], [40, 56]], pa: [[35, 41], [30, 49], [26, 56]] },
  jala_2: { ...AGARRA, cab: [40, 16], esp: [[37, 39, 6.2], [35, 30, 6.8], [34, 21, 7.2]], bf: [[36, 23], [44, 29], [49, 24]], ba: [[37, 23], [46, 27], [53, 22]], pf: [[37, 42], [45, 48], [48, 56]], pa: [[37, 42], [33, 50], [29, 56]] },
  jala_3: { ...AGARRA, cab: [46, 17], esp: [[35, 39, 6.2], [36, 30, 6.8], [39, 21, 7.2]], bf: [[40, 23], [46, 30], [44, 36]], ba: [[41, 23], [50, 23], [59, 21]], pf: [[35, 42], [43, 49], [44, 56]], pa: [[36, 42], [31, 50], [27, 56]] },
  /** Apretarse el pecho con las dos manos (2): echa la cabeza atrás, se dobla sobre el hueco. Las luces se le van entre los dedos. */
  aprieta_a: { ...HINCADO, ...AGARRA, cab: [42, 22], esp: [[31, 46, 6.4], [34, 37, 6.8], [37, 28, 7.4]], bf: [[37, 30], [39, 40], [44, 36]], ba: [[39, 30], [43, 41], [46, 38]], pecho: [44, 37] },
  aprieta_b: { ...HINCADO, ...AGARRA, cab: [49, 32], esp: [[31, 46, 6.4], [36, 38, 7], [42, 31, 7.6]], bf: [[42, 33], [41, 42], [46, 39]], ba: [[43, 33], [45, 43], [48, 40]], pecho: [46, 40] },
  /** Retorcerse las manos (2), de pie tras el tronco, mirando al leñador. */
  retuerce_a: { ...PIE, ...AGARRA, cab: [50, 15], esp: [[35, 37, 6.4], [38, 28, 7], [42, 19, 7.6]], bf: [[42, 22], [45, 31], [51, 27]], ba: [[44, 21], [49, 30], [52, 25]] },
  retuerce_b: { ...PIE, ...AGARRA, cab: [50, 16], esp: [[35, 37, 6.4], [38, 28, 7], [42.6, 19.6, 7.6]], bf: [[42, 22], [46, 31], [52, 29]], ba: [[44, 21], [48, 29], [51, 24]] },
  /** Desplomarse (3): se le doblan las rodillas, cae de sentón, queda vencido con la cabeza en el pecho. */
  desploma_1: { cab: [49, 22], esp: [[34, 41, 6.4], [37, 32, 7], [41, 24, 7.6]], pf: [[34, 44], [43, 50], [35, 56]], pa: [[35, 44], [45, 49], [39, 56]], bf: [[42, 26], [45, 36], [46, 46]], ba: [[43, 26], [48, 35], [50, 44]] },
  desploma_2: { cab: [43, 31], esp: [[31, 49, 6.4], [32, 40, 6.8], [36, 32, 7.4]], pf: [[32, 51], [44, 47], [48, 56]], pa: [[33, 51], [46, 46], [52, 55]], bf: [[37, 34], [45, 37], [52, 34]], ba: [[38, 34], [47, 35], [54, 31]] },
  desploma_3: { cab: [45, 40], esp: [[30, 51, 6.4], [33, 43, 6.8], [38, 36, 7.4]], pf: [[31, 53], [44, 54], [56, 56]], pa: [[32, 53], [45, 53], [58, 55]], bf: [[38, 38], [41, 47], [44, 55]], ba: [[40, 38], [46, 46], [50, 55]] },
  /** Tirar del hilo (4): lo agarra, tira, tira con todo el cuerpo, y el hilo lo devuelve: está enraizado. El hilo pasa por `mano`. */
  tira_1: { ...HINCADO, ...AGARRA, cab: [48, 28], esp: RODILLAS.esp, bf: [[40, 31], [46, 38], [52, 42]], ba: [[42, 30], [49, 37], [54, 41]], pecho: [43, 37] },
  tira_2: { ...HINCADO, ...AGARRA, cab: [41, 23], esp: [[31, 46, 6.4], [33, 37, 6.8], [35, 28, 7.6]], bf: [[36, 30], [44, 35], [51, 39]], ba: [[37, 30], [46, 34], [53, 38]], pecho: [39, 36] },
  tira_3: { ...HINCADO, ...AGARRA, cab: [34, 22], esp: [[31, 46, 6.4], [31, 37, 6.8], [31, 28, 7.6]], bf: [[33, 30], [42, 34], [50, 38]], ba: [[34, 29], [44, 33], [52, 37]], pecho: [36, 36] },
  tira_4: { ...HINCADO, ...AGARRA, cab: [50, 32], esp: [[31, 46, 6.4], [36, 38, 7], [42, 31, 7.6]], bf: [[42, 33], [47, 42], [52, 48]], ba: [[43, 33], [50, 41], [55, 47]], pecho: [45, 39] },
  /** Cabeza caída: el momento de darse cuenta. Brazos muertos, la cabeza colgando por delante del pecho. */
  cabeza_caida: { ...HINCADO, cab: [47, 36], esp: [[31, 46, 6.4], [36, 38, 7], [41, 31, 7.8]], bf: [[41, 33], [42, 43], [41, 52]], ba: [[43, 33], [46, 43], [46, 52]] },
  /** La mano que suplica (3): se endereza como puede y sube el brazo hasta la pose de `ofrece` (codo abajo, antebrazo horizontal, palma arriba). */
  suplica_1: { ...HINCADO, cab: [44, 24], esp: [[31, 46, 6.4], [34, 37, 6.8], [38, 29, 7.4]], bf: [[39, 32], [42, 41], [49, 45]], ba: [[40, 31], [41, 42], [40, 52]], pecho: [42, 37] },
  suplica_2: { ...HINCADO, cab: [43, 22], esp: [[31, 46, 6.4], [33, 37, 6.8], [37, 28, 7.4]], bf: [[38, 31], [41, 41], [51, 42]], ba: [[39, 30], [40, 41], [39, 52]], mano: 'plana', pecho: [41, 36] },
  suplica_3: { ...HINCADO, cab: [43, 21], esp: [[31, 46, 6.4], [33, 37, 6.8], [37, 28, 7.4]], bf: [[38, 31], [40, 41], [53, 40]], ba: [[39, 30], [40, 41], [39, 52]], mano: 'plana', pecho: [41, 36] },
  // ── V15 R10 (P6.8–P6.9 en cerrado) ──
  /** Mira el aro vacío en la nieve, delante de él; y la cabeza que baja 3 px al comprender. */
  mira_abajo: { ...RODILLAS, cab: [49.5, 28.5], cara: [0.5, 1.6] },
  cabeza_baja: { ...RODILLAS, cab: [49.5, 29.2], cara: [0, 2], esp: [[31, 46, 6.4], [35.5, 37.5, 6.8], [40.5, 30, 7.6]] },
  /** Tirar del hilo a dos manos (2): lo agarra delante del pecho; estira los brazos, el pecho se le va detrás y la espalda se arquea. El hilo pasa por `manos`. */
  tirar_hilo_1: { ...HINCADO, cab: [48, 27], cara: [0, 1], esp: RODILLAS.esp, bf: [[40, 31], [45, 40], [52, 38]], ba: [[42, 30], [48, 39], [53, 37]], mano: 'puno', manoA: 'puno', pecho: [43, 37], mas: { manos: [54, 38] } },
  tirar_hilo_2: { ...HINCADO, cab: [53, 24], cara: [0, -1], esp: [[31, 46, 6.4], [39, 40, 6.2], [46, 32, 7.4]], bf: [[46, 34], [55, 37], [64, 36]], ba: [[48, 33], [57, 36], [65, 35]], mano: 'puno', manoA: 'puno', pecho: [50, 39], mas: { manos: [66, 36] } },
  /** Caer de bruces por su propio tirón (3): se vence, da con las manos, queda apoyado en un antebrazo. */
  cae_bruces_1: { ...BRUCES, ...AGARRA, cab: [56, 37], cara: [0, 1.5], esp: [[30, 46, 6.4], [39, 42, 6.8], [47, 39, 7.2]], bf: [[47, 41], [54, 45], [60, 52]], ba: [[48, 40], [56, 44], [63, 50]], pecho: [49, 45] },
  cae_bruces_2: { ...BRUCES, ...AGARRA, cab: [58, 48], cara: [0, 1.5], esp: [[29, 47, 6.2], [39, 46, 6.6], [48, 47, 7]], bf: [[49, 49], [55, 54], [63, 56]], ba: [[50, 48], [58, 53], [66, 55]], pecho: [49, 51] },
  cae_bruces_3: { ...BRUCES, ...AGARRA, cab: [56, 41], cara: [0, 1], esp: [[29, 47, 6.2], [38, 46, 6.6], [47, 44, 7]], bf: [[48, 47], [52, 55], [62, 56]], ba: [[49, 46], [56, 54], [65, 55]], pecho: [48, 49] },
  // ── V15 corta A: el arrastre (P6.8). Él da un paso y el hilo, tenso, la arrastra por el pecho hacia él (+x). ──
  /** El tirón: el pecho se le va hacia él y la cabeza se queda atrás; los brazos, sueltos, quedan atrás. */
  arrastra_1: { ...HINCADO, ...AGARRA, cab: [47, 22], cara: [0, -1.5], esp: [[31, 46, 6.4], [40, 39, 6.8], [49, 32, 7.4]], bf: [[46, 33], [37, 36], [27, 37]], ba: [[47, 32], [38, 33], [28, 32]], pecho: [51, 38] },
  /** Clava las garras y se echa atrás contra el tirón: la cadera baja y atrás, los brazos tiesos hasta la nieve por delante. */
  arrastra_2: { ...HINCADO, ...AGARRA, cab: [46, 27], cara: [0.5, 1.5], esp: [[28, 49, 6.4], [33, 41, 6.8], [39, 34, 7.2]], bf: [[41, 36], [50, 46], [58, 56]], ba: [[42, 35], [52, 45], [61, 55]], pecho: [42, 40] },
  /** B12: la mano tendida desde el suelo. Apoyado en un antebrazo, el brazo largo sube hacia el hombre con la palma abierta: la repisa de `ofrece`. */
  tiende_suelo: { ...BRUCES, cab: [49, 28], cara: [1, -1], esp: [[29, 48, 6.2], [36, 43, 6.6], [43, 37, 7]], bf: [[45, 39], [52, 46], [67, 41]], ba: [[45, 40], [50, 54], [60, 56]], mano: 'plana', manoA: 'garra', pecho: [45, 46] },
  /** Pecho abierto: ya no retiene nada. Brazos abiertos y caídos, la cabeza echada atrás, el hueco al frente. */
  pecho_abierto: { ...HINCADO, ...AGARRA, cab: [41, 21], esp: [[31, 46, 6.4], [35, 38, 6.8], [40, 30, 7.2]], bf: [[41, 32], [48, 40], [52, 49]], ba: [[39, 31], [31, 39], [27, 48]], pecho: [44, 36] },
};

/** P6.4, con el cuerpo alto: bebe a dos manos de un trago y tirita abrazándose (2 cuadros a 12 por segundo). */
const ENCOGIDO: Cab = { sent: 1, mira: 1, enc: 4 };
export const TIRITA: Record<string, Pose> = {
  bebe: trazaCaballero({ ...ENCOGIDO, inc: 10, cab: -22, enc: 2, bd: [8, 37, 'nada', 'ik'], bi: [6, 35, 'nada', 'ik'] }),
  tirita_a: trazaCaballero({ ...ENCOGIDO, inc: 24, cab: 14, bd: [-5, 21, 'nada', 'ik'], bi: [6, 17, 'nada', 'ik'] }),
  tirita_b: trazaCaballero({ ...ENCOGIDO, inc: 26, cab: 16, rod: 1, bd: [-6, 20, 'nada', 'ik'], bi: [7, 18, 'nada', 'ik'] }),
};
