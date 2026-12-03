// El salto corto (R8e). Con el jugador justo fuera del zarpazo, el oso se recoge (aviso) y salta en línea recta al punto
// donde estaba el jugador AL EMPEZAR el aviso; cae y golpea una vez en un círculo. La zona se fija al avisar y es la misma
// forma que usa el daño: lo que se ve es lo que pega. Todos los números salen de `ataques.salto` y del individuo.
import type { Vec } from '../combate/tipos';
import { danarJugador, dist, haciaVec, indDe, moverOso, tipoDe, type Ctx } from './ctx';
import type { FormaAviso, Oso } from './tipos';

/** ¿Puede saltar ya? Su peso no es 0, pasó el enfriamiento y el jugador está entre `usar_desde_px` y `usar_hasta_px`. */
export function puedeSaltar(c: Ctx, o: Oso, d: number): boolean {
  const S = c.data.osos.ataques.salto;
  return indDe(c, o).peso_salto > 0 && o.saltoEnfMs <= 0 && d >= S.usar_desde_px && d <= S.usar_hasta_px;
}

/** Punto de caída: el del jugador, sin salir del mundo, de la franja (J8) ni de la correa (regla 7). Todo es convexo. */
export function puntoDeCaida(c: Ctx, o: Oso, p: Vec): Vec {
  const { franja_osos: f, margen_lateral_px: ml } = c.data.osos.monte;
  const w = c.data.balance.world.width;
  let x = Math.max(ml, Math.min(w - ml, p.x));
  let y = Math.max(f.y_min, Math.min(f.y_max, p.y));
  const [gx, gy] = indDe(c, o).guarida;
  const correa = tipoDe(c, o).correa_px;
  const dg = Math.hypot(x - gx, y - gy);
  if (dg > correa) { x = gx + ((x - gx) / dg) * correa; y = gy + ((y - gy) / dg) * correa; }
  return { x, y };
}

/** Fija el salto al empezar el aviso: de dónde sale, dónde cae, hacia dónde mira y el enfriamiento hasta el próximo. */
export function prepararSalto(c: Ctx, o: Oso): void {
  o.saltoDe = { x: o.x, y: o.y };
  o.saltoA = puntoDeCaida(c, o, { x: c.j.x, y: c.j.y });
  o.dirAtaque = haciaVec(o.saltoDe, o.saltoA, o.mira);
  o.fijado = true;
  o.saltoEnfMs = indDe(c, o).salto_enfriamiento_ms;
}

/** El círculo de la caída a su tamaño real, centrado donde cae (no en el oso). */
export function formaSalto(c: Ctx, o: Oso): FormaAviso {
  return { tipo: 'circulo', x: o.saltoA.x, y: o.saltoA.y, radio: c.data.osos.ataques.salto.radio_px[o.tipo] };
}

/** ¿El centro del jugador en `p` está dentro del círculo de caída? Es la regla del daño y la del dibujo. */
export function dentroDeCaida(f: Extract<FormaAviso, { tipo: 'circulo' }>, p: Vec): boolean {
  return dist({ x: f.x, y: f.y }, p) <= f.radio;
}

/**
 * Un paso del vuelo: en el aire el oso va en línea recta (pasa por encima de todo); al cumplir `vuelo_ms` cae en el punto
 * fijado, los troncos lo apartan si cae encima y golpea una sola vez si el jugador está dentro del círculo.
 * Devuelve true en el paso en que cae.
 */
export function pasoVuelo(c: Ctx, o: Oso): boolean {
  const S = c.data.osos.ataques.salto;
  const k = Math.min(1, o.tEstado / S.vuelo_ms);
  o.x = o.saltoDe.x + (o.saltoA.x - o.saltoDe.x) * k;
  o.y = o.saltoDe.y + (o.saltoA.y - o.saltoDe.y) * k;
  if (k < 1) return false;
  moverOso(c, o, 0, 0);
  const f = formaSalto(c, o) as Extract<FormaAviso, { tipo: 'circulo' }>;
  const P = { x: c.j.x, y: c.j.y };
  if (!o.golpeo && dentroDeCaida(f, P)) {
    o.golpeo = true;
    const u = haciaVec(o.saltoA, P, o.dirAtaque);
    danarJugador(c, o, 'salto', S.dano[o.tipo], { x: u.x * S.empuje_px, y: u.y * S.empuje_px });
  }
  return true;
}
