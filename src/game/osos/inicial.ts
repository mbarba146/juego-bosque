// Estado inicial del monte. Módulo hoja (solo importa guarida.ts) para que estado.ts y guardado.ts lo usen sin ciclos.
import type { GameData } from '../tipos';
import type { EstadoMonte } from './tipos';
import { jugadorInicial, osoEnGuarida } from './guarida';

/** Estado inicial del monte: jugador de combate lleno, osos en su guarida sin pelear, ventisca en calma y contadores en 0. */
export function crearMonte(data: GameData): EstadoMonte {
  return {
    dentro: false,
    jugador: jugadorInicial(data),
    frascosMax: data.combate.jugador.frascos,
    osos: data.osos.individuos.map((_, i) => osoEnGuarida(data, i)),
    ficha: null,
    botin: [],
    nextBotinId: 1,
    ventisca: { fase: 'calma', t: 0, calmaS: data.osos.ventisca.calma_s[0] },
    sinDanoMs: 0,
    talaBloqueadaMs: 0,
    caidoMs: 0,
    ultimoAtaque: null,
    ultimaCaida: null,
    caidas: 0,
    monedasPerdidas: 0,
    entradaVista: false,
    entradaMs: 0,
  };
}
