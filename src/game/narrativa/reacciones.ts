// Reacciones del mundo: dependen de cartas LEÍDAS (se pasan como parámetro). Lógica pura.
import { rand, type RngHolder } from '../rules';
import { textos } from './textos';

export type TramoClientes = 'I' | 'II' | 'III' | 'bucle';

const unicas = (leidas: readonly number[]) => new Set(leidas);

/** Texto al tocar un objeto del mundo; null si el id no existe. */
export function textoObjeto(id: string, cartasLeidas: readonly number[]): string | null {
  const o = textos().objetos[id];
  if (!o) return null;
  const set = unicas(cartasLeidas);
  let out = o.etapas[0].texto;
  for (const e of o.etapas) if (e.carta === 0 || set.has(e.carta)) out = e.texto;
  return out;
}

/** Texto al tocar a un empleado (antes o después de leer su carta). */
export function textoEmpleado(cartasLeidas: readonly number[]): string {
  const t = textos().empleados;
  return unicas(cartasLeidas).has(t.carta) ? t.despues : t.antes;
}

/** Bolsa de frases: la del bucle desde la primera caída; si no, por cantidad de cartas leídas. */
export function tramoClientes(cartasLeidas: readonly number[], caidas: number): TramoClientes {
  const c = textos().clientes;
  if (caidas >= c.bucle.caidas_desde) return 'bucle';
  const n = unicas(cartasLeidas).size;
  if (n >= c.tramos.III.cartas_desde) return 'III';
  if (n >= c.tramos.II.cartas_desde) return 'II';
  return 'I';
}

/** Frase de la bolsa del tramo; el azar sale de rand() de rules.ts. */
export function fraseCliente(tramo: TramoClientes, rng: RngHolder): string {
  const c = textos().clientes;
  const frases = tramo === 'bucle' ? c.bucle.frases : c.tramos[tramo].frases;
  return frases[Math.min(frases.length - 1, Math.floor(rand(rng) * frases.length))];
}

/** Etapa visual de la clienta recurrente: 0 a 3 (3 solo al terminar). */
export function etapaClienta(cartasLeidas: readonly number[], terminado: boolean): number {
  const c = textos().clientes.clienta;
  if (terminado) return c.etapa_final;
  const n = unicas(cartasLeidas).size;
  let etapa = 0;
  c.etapas_cartas_desde.forEach((desde, i) => {
    if (n >= desde) etapa = i;
  });
  return etapa;
}
