// Fichas reales del motor que el HTML de revisión puede enseñar con ?ficha=<grupo>.<nombre> (encargo V03b).
// Sirve para comprobar en el navegador lo mismo que `scripts/cine-lamina.mjs` enseña sin él.
import { FICHAS as EFECTOS } from '../efectos/fichas';
import { FICHAS as CABANA } from '../escenarios/cabana';
import { FICHAS as PURGATORIO } from '../escenarios/purgatorio';
import { FICHAS as NUCLEO } from '../nucleo/muestra';
import type { Ficha, Fichas } from '../nucleo/tipos';
import { FICHAS as FAMILIA } from '../personajes/familia';
import { FICHAS as LENADOR } from '../personajes/lenador';
import { FICHAS as NEGRO } from '../personajes/negro';
import { FICHAS as SALTAR } from '../tiempo/saltar';

const GRUPOS: Record<string, Fichas> = {
  efectos: EFECTOS, cabana: CABANA, purgatorio: PURGATORIO, nucleo: NUCLEO,
  familia: FAMILIA, lenador: LENADOR, negro: NEGRO, saltar: SALTAR,
};

/** Todos los nombres, como `grupo.nombre`. */
export function nombresDeFichas(): string[] {
  return Object.entries(GRUPOS).flatMap(([g, fs]) => Object.keys(fs).map(n => `${g}.${n}`));
}

/** La ficha `grupo.nombre`; lanza con la lista de las que hay si no existe. */
export function fichaDe(nombre: string): Ficha {
  const corte = nombre.indexOf('.');
  const f = GRUPOS[nombre.slice(0, corte)]?.[nombre.slice(corte + 1)];
  if (!f) throw new Error(`No hay una ficha "${nombre}". Hay: ${nombresDeFichas().join(', ')}`);
  return f;
}
