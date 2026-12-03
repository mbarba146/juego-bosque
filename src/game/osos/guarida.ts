// Un oso en su guarida. Aparte de monte.ts para que oso.ts y caida.ts no formen ciclos con él.
import type { GameData } from '../tipos';
import type { EstadoJugador } from '../combate/tipos';
import type { Ctx } from './ctx';
import type { Oso } from './tipos';

/** Un oso en su guarida, vivo, con la vida completa y deambulando. */
export function osoEnGuarida(data: GameData, i: number): Oso {
  const ind = data.osos.individuos[i];
  const tipo = data.osos.tipos[ind.tipo];
  const [x, y] = ind.guarida;
  return {
    id: ind.id, tipo: ind.tipo, x, y, mira: { x: 0, y: 1 },
    vida: tipo.vida, vidaMax: tipo.vida, estado: 'DEAMBULAR', tEstado: 0,
    ataque: null, golpeIdx: 0, dirAtaque: { x: 0, y: 1 }, fijado: false, golpeo: false, hist: [],
    furiaUsada: false, retiradaUsada: false, pegadoMs: 0, disparosPegados: 0, fueraMs: 0, tSinDano: 0,
    destino: { x, y }, pausaMs: 0, acechoMs: 0, respawnT: 0,
    durMs: 0, proximo: null, orbita: 1, forzarAplastar: false, dobleEnCurso: false, recorrido: 0,
    saltoDe: { x, y }, saltoA: { x, y }, saltoEnfMs: 0,
  };
}

/** Todos los osos (o solo los vivos) vuelven a su guarida con la vida completa. */
export function reiniciarOsos(c: Ctx, soloVivos: boolean): void {
  c.m.osos.forEach((o, i) => {
    if (soloVivos && o.estado === 'MUERTO') return;
    Object.assign(o, osoEnGuarida(c.data, i));
  });
  c.m.ficha = null;
}

/** El jugador de combate con todo lleno: la vida y los frascos base de data/combate.json (las mejoras se aplican al entrar). */
export function jugadorInicial(data: GameData): EstadoJugador {
  const cfg = data.combate;
  const [x, y] = data.layout.player.start;
  return {
    x, y, mira: { x: 0, y: -1 },
    vida: cfg.jugador.vida, vidaMax: cfg.jugador.vida,
    stamina: cfg.jugador.stamina_max, tSinGastar: 0,
    cartuchos: cfg.escopeta.capacidad, recargaMs: 0,
    rodando: false, tRodada: 0, dirRodada: { x: 0, y: -1 }, tInvuln: 0,
    frascos: cfg.jugador.frascos, curaMs: 0, bloqueoMs: 0,
    bufer: { accion: null, ms: 0 }, dormidoMs: 0,
    sinRegenMs: 0, drenajeMs: 0, drenajePorS: 0, lentoMs: 0, lentoMult: 1,
    rodadaMultMs: 0, rodadaMult: 1, desvioRodadaMs: 0, desvioRodadaGrados: 0,
    recargando: false, curaAplicada: false, cadMs: 1e9, sinDisparoMs: 0, rodadaRecMs: 0, perfectaUsada: false,
    retrocesoMs: 0, retrocesoDir: { x: 0, y: 1 }, dispPrev: false,
    iframesDesdeMs: cfg.jugador.rodada_iframes_desde_ms, iframesHastaMs: cfg.jugador.rodada_iframes_hasta_ms,
  };
}
