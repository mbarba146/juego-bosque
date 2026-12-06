// Tabla de tiempos de la cinemática: copia de design/v4/guion-visual-5.md tras V15 (54 planos, 280 000 ms; P6.5
// se retiró en V15 y su fila se borró en V15 corta A, para V16) y de la línea "Transición" de cada plano en
// guion-visual-1..5.md. El nombre corto es SOLO para el panel de revisión.
// Fundidos entre planos de ambiente distinto: 600 ms como mucho (decisiones-V15.md §F6.7), para que el
// tramado de dos tablas de color no se quede en pantalla.
import type { AmbienteId, Lienzo, Plano, Salida } from '../nucleo/tipos';

/** Salida de un plano. Lo que va después de `ms` son extras que entiende `tiempo/transiciones.ts`. */
export interface SalidaCine {
  tipo: Salida;
  ms: number;
  /** Centro (pantalla) del iris o del blanco radial. Sin centro, el blanco es parejo. */
  cx?: number;
  cy?: number;
  /** Clave del aro del iris que abre, del color que tapa en el iris que cierra (por defecto `k`) o del blanco (por defecto `w`). */
  clave?: string;
  /** Iris que ABRE: el plano siguiente aparece dentro de un círculo que crece. Sin esto, el iris cierra. */
  abre?: boolean;
}

export interface Tiempo {
  id: string;
  acto: number;
  nombre: string;
  ms: number;
  recortable: boolean;
  salida: SalidaCine;
}

const CORTE: SalidaCine = { tipo: 'corte', ms: 0 };
const fundido = (ms: number): SalidaCine => ({ tipo: 'fundido', ms });
type Fila = [id: string, nombre: string, segundos: number, salida?: SalidaCine, recortable?: boolean];

const FILAS: Fila[] = [
  ['P0.1', 'El claro detenido', 4],
  ['P0.2', 'El hueco del pecho', 4, { tipo: 'iris', ms: 600, cx: 69, cy: 329, clave: 'y', abre: true }],
  ['P1.1', 'La cabaña', 5, fundido(800)],
  ['P1.2', 'La familia', 5],
  ['P1.3', 'El conejo', 5],
  ['P1.4', 'La bufanda', 5],
  ['P1.5', 'La cena', 4, { tipo: 'escarcha', ms: 800 }],
  ['P2.1', 'El invierno', 4],
  ['P2.2', 'La madre enferma', 5, fundido(800)],
  ['P2.3', 'La madre muere', 4],
  ['P2.4', 'El entierro', 4],
  ['P2.5', 'La olla vacía', 5],
  ['P2.6', 'La pierna', 7],
  ['P2.7', 'Tres golpes', 4],
  ['P3.1', 'La puerta', 5],
  ['P3.2', 'La comida espera', 4, CORTE, true],
  ['P3.3', 'El agua', 4],
  ['P3.4', 'La manta', 4],
  ['P3.5', 'La sombra', 5],
  ['P3.6', 'La oferta', 6],
  ['P3.7', 'El vaho de la niña', 4],
  ['P3.8', 'El apretón', 6],
  ['P3.9', 'Se va', 4, fundido(800)],
  ['P3.10', 'El verde tapa la nieve', 5, { tipo: 'blanco', ms: 600, cx: 130, cy: 185 }],
  ['P4.1', 'El bosque copiado', 5],
  ['P4.2', 'Olvida a la madre', 5, fundido(1000)],
  ['P4.3', 'Olvida a la hija', 5],
  ['P4.4', 'La niña se va', 5, fundido(1000)],
  ['P4.5', 'El primer cliente', 5, fundido(1000)],
  ['P4.6', 'Veinte inviernos', 8, fundido(600)],
  ['P4.7', 'Árboles con cara', 5],
  ['P4.8', 'La niebla', 5],
  ['P5.1', 'Las cartas', 5],
  ['P5.2', 'Reconoce el conejo', 5],
  ['P5.3', 'Bosque adentro', 6],
  ['P5.4', 'Lumbre y cena', 4],
  ['P5.5', 'Dice que no', 5],
  ['P5.6', 'La pelea', 4, { tipo: 'blanco', ms: 400, clave: 'j' }], // `j`: blanco de nieve (con `w` salía crema),
  ['P6.1', 'Vuelta al claro', 4, { tipo: 'iris', ms: 600, cx: 69, cy: 329 }],
  ['P6.2', 'Dos moribundos', 6],
  ['P6.3', 'El disfraz', 5],
  ['P6.4', 'Sed y frío', 5],
  ['P6.6', 'Se come los recuerdos', 7],
  ['P6.7', 'Los hilos grises', 6],
  ['P6.8', 'El hilo', 8],
  ['P6.9', 'Otro trato', 7],
  ['P6.10', 'Las luces vuelven', 7],
  ['P6.11', 'La mancha', 5, fundido(600)],
  ['P7.1', 'Se va del puesto', 6],
  ['P7.2', 'Cruza la niebla', 5, { tipo: 'blanco', ms: 800 }],
  ['P7.3', 'Ella espera', 6, fundido(1000)],
  ['P7.4', 'El reflejo', 5, fundido(1000)],
  ['P7.5', 'El abrazo', 6, fundido(1000)],
  ['P7.6', 'El sur', 8, { tipo: 'crema', ms: 2000 }],
];

/** Las 54 filas, en orden (P6.5 ya no existe: de P6.4 se pasa a P6.6). */
export const TIEMPOS: Tiempo[] = FILAS.map(([id, nombre, s, salida, recortable]) => ({
  id, acto: Number(id[1]), nombre, ms: s * 1000, recortable: recortable === true, salida: salida ?? CORTE,
}));
/** Duración de toda la cinemática: 280 000 ms (4:40). */
export const DURACION_MS = TIEMPOS.reduce((n, t) => n + t.ms, 0);

const POR_ID = new Map(TIEMPOS.map(t => [t.id, t]));
export function tiempoDe(id: string): Tiempo {
  const t = POR_ID.get(id);
  if (!t) throw new Error(`tiempos.ts: no existe el plano "${id}"`);
  return t;
}

/**
 * Arma un `Plano` con el id, el acto, la duración y la salida de la tabla. Es lo único que escribe un
 * ensamblador: `plano('P3.8', 'trato', (l, t, p) => { … })`. `extra.salida` cambia la transición (p. ej. el
 * centro del iris), `extra.sonidos` añade marcas y `extra.claves` da los instantes clave para las capturas.
 */
export function plano(
  id: string, ambiente: AmbienteId, dibujar: (l: Lienzo, t: number, p: number) => void,
  extra?: { salida?: SalidaCine; sonidos?: Plano['sonidos']; claves?: number[] },
): Plano {
  const t = tiempoDe(id);
  return { id, acto: t.acto, ms: t.ms, ambiente, dibujar, salida: extra?.salida ?? t.salida, sonidos: extra?.sonidos, claves: extra?.claves };
}
