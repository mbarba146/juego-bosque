// Estado del jugador en el combate. DUEÑO: agente A (puede ampliarlo).
import type { ConfigCombate, EventoCombate, Vec } from './tipos';

export interface EstadoJugador {
  x: number;
  y: number;
  /** Vector unitario hacia donde mira. */
  mira: Vec;
  vida: number;
  vidaMax: number;
  stamina: number;
  /** Ms desde que se gastó stamina por última vez. */
  tSinGastar: number;
  cartuchos: number;
  /** Avance de la recarga en ms (0 si no recarga). */
  recargaMs: number;
  rodando: boolean;
  /** Ms transcurridos de la rodada. */
  tRodada: number;
  dirRodada: Vec;
  /** Ms restantes de invulnerabilidad tras un golpe. */
  tInvuln: number;
  frascos: number;
  /** Ms transcurridos de la curación (0 si no cura). */
  curaMs: number;
  /** Ms restantes sin poder disparar (retroceso). */
  bloqueoMs: number;
  /** Acción guardada en el búfer de entrada. */
  bufer: { accion: 'rodar' | 'disparar' | 'frasco' | null; ms: number };
  /**
   * Ms restantes sin poder hacer nada: la entrada se ignora (no camina, rueda, dispara ni cura).
   * El jefe lo pone con `j.dormidoMs = Math.max(j.dormidoMs, ms)`; el jugador lo descuenta solo.
   */
  dormidoMs: number;

  // --- Modificadores que pone el jefe (B). Los pone en su paso y el jugador los descuenta; no hay que limpiarlos. ---
  /** Ms restantes sin regenerar stamina. Uso: `j.sinRegenMs = Math.max(j.sinRegenMs, 100)` cada paso que la zona lo toque. */
  sinRegenMs: number;
  /** Ms restantes de drenaje de stamina. Uso: `j.drenajeMs = Math.max(j.drenajeMs, 100); j.drenajePorS = 20`. */
  drenajeMs: number;
  /** Stamina por segundo que se drena mientras `drenajeMs > 0`. */
  drenajePorS: number;
  /** Multiplicador de velocidad al caminar que pone una zona lenta. Uso: `j.lentoMs = ms; j.lentoMult = 0.5`. */
  lentoMs: number;
  lentoMult: number;
  /** Ms restantes del multiplicador de la distancia de rodada (cobija) y su valor. Uso: `j.rodadaMultMs = Math.max(j.rodadaMultMs, 100); j.rodadaMult = 0.6`. */
  rodadaMultMs: number;
  rodadaMult: number;
  /** Ms restantes del desvío de la rodada (racha de viento) y los grados que gira su dirección. */
  desvioRodadaMs: number;
  desvioRodadaGrados: number;

  // --- Estado interno del jugador (A) ---
  /** Hay una recarga en curso (`recargaMs` es su avance). */
  recargando: boolean;
  /** La cura de este frasco ya entró. */
  curaAplicada: boolean;
  /** Ms desde el último disparo (cadencia). */
  cadMs: number;
  /** Ms desde el último disparo o cancelación (recarga automática con 1 cartucho). */
  sinDisparoMs: number;
  /** Ms restantes de recuperación tras rodar. */
  rodadaRecMs: number;
  /** Esta rodada ya dio su esquiva perfecta. */
  perfectaUsada: boolean;
  /** Ms restantes del retroceso del disparo y su dirección (unitaria). */
  retrocesoMs: number;
  retrocesoDir: Vec;
  /** Si `disparar` estaba pulsado en el paso anterior (para avisar `sin_stamina` una vez por pulsación). */
  dispPrev: boolean;
  /** Ventana de i-frames de la rodada, copiada de la config al crear el combate. */
  iframesDesdeMs: number;
  iframesHastaMs: number;
}

// --- Contrato del núcleo del jugador (nucleo_jugador.ts, nucleo_escopeta.ts) ---
// El núcleo no conoce al jefe ni a la arena: todo lo que el mundo aporta entra por el Entorno.

/** Lo único que el núcleo lee de la configuración (la arena y el jefe quedan fuera a propósito). */
export type ConfigNucleo = Pick<ConfigCombate, 'jugador' | 'escopeta'>;

/** Eventos que el núcleo del jugador puede emitir. */
export type EventoJugador = Extract<
  EventoCombate,
  { t: 'disparo' | 'impacto_obstaculo' | 'golpe_jugador' | 'rodada' | 'esquiva_perfecta' | 'sin_stamina' | 'recarga_inicio' | 'recarga_fin' | 'frasco_inicio' | 'frasco_cura' | 'frasco_interrumpido' }
>;

/** Quien aloja al jugador: el combate de la arena o el monte. Un `EstadoCombate` ya cumple esta forma. */
export interface Anfitrion {
  jugador: EstadoJugador;
  eventos: { push(e: EventoJugador): unknown };
  /** Estado del generador de azar (se usa con `rand(anfitrion)`). */
  rng: number;
  multDano: number;
  multRecarga: number;
}

/** Un cuerpo alcanzado por un disparo, con lo que le tocó ya sumado. */
export interface GolpeDisparo {
  blanco: string | number;
  /** Cuerpo que bloquea y a veces se rompe (cobertura, invocación): no recibe daño del jugador. */
  bloquea: boolean;
  perdigones: number;
  /** Daño sumado de todos sus perdigones, con el multiplicador de daño. */
  dano: number;
  /** Menor recorrido entre sus perdigones. */
  recorridoMin: number;
  /** Primer punto de impacto. */
  punto: Vec;
}

/** Lo que el mundo aporta al jugador. */
export interface Entorno {
  /** Corrige una posición: límites y sólidos. `conCuerpos` es false al rodar o al ser empujado. */
  resolver(p: Vec, conCuerpos: boolean): Vec;
  /** Terreno bajo el jugador: multiplicador de velocidad y empuje en px/s (la niebla de la arena; nada en el monte). */
  terreno(j: EstadoJugador): { velMult: number; empujePxS: Vec };
  /** Blanco para la ayuda de puntería, o null. */
  blancoAyuda(origen: Vec, mira: Vec): { x: number; y: number; radio: number } | null;
  /** Primer cuerpo que toca un perdigón dentro de `tMax`, o null. */
  rayo(origen: Vec, dir: Vec, tMax: number): { t: number; blanco: string | number; bloquea: boolean } | null;
  /** Hasta dónde llega un rayo (borde de la arena; borde de la zona en el monte). */
  alcance(origen: Vec, dir: Vec): number;
  /** Recibe el disparo ya sumado por blanco, en orden del primer perdigón que tocó a cada uno. */
  aplicarDisparo(golpes: GolpeDisparo[]): void;
}

/** Resultado de `golpear` en el núcleo. */
export type ResultadoGolpe = 'entro' | 'esquivado' | 'invulnerable';
