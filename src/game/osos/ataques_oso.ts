// Los ataques de los osos y sus dobles (osos-v3 §6; el salto de R8e vive en salto_oso.ts). La forma que se va a golpear
// sale en `oso_aviso`: el dibujo la pinta desde ahí. Las formas parten del centro del oso (la del salto, del punto de
// caída); ningún golpe sin aviso previo.
import type { Vec } from '../combate/tipos';
import { puntoEnCono } from '../combate/geometria';
import { cambiar, danarJugador, dist, emitir, haciaVec, girarHacia, moverOso, tipoDe, type Ctx } from './ctx';
import { formaSalto, pasoVuelo, prepararSalto } from './salto_oso';
import type { AtaqueOso, FormaAviso, Oso } from './tipos';

function pos(o: Oso): Vec {
  return { x: o.x, y: o.y };
}

function jug(c: Ctx): Vec {
  return { x: c.j.x, y: c.j.y };
}

/** Duración del aviso de este golpe (el segundo golpe de un ataque doble es más corto). */
export function avisoMs(c: Ctx, ataque: AtaqueOso, idx: number): number {
  const A = c.data.osos.ataques;
  if (ataque === 'zarpazo') return idx > 0 ? A.zarpazo.doble.aviso_ms : A.zarpazo.aviso_ms;
  if (ataque === 'embestida') return idx > 0 ? A.embestida.doble.aviso_ms : A.embestida.aviso_ms;
  return ataque === 'salto' ? A.salto.aviso_ms : A.aplastar.aviso_ms;
}

function fijaEnMs(c: Ctx, idx: number): number {
  const E = c.data.osos.ataques.embestida;
  return idx > 0 ? E.doble.fija_en_ms : E.fija_en_ms;
}

/** La forma que dibuja el aviso. El cono incluye el paso de 12 px del zarpazo: es lo más lejos que llega. */
export function formaDe(c: Ctx, o: Oso, ataque: AtaqueOso): FormaAviso {
  const A = c.data.osos.ataques;
  if (ataque === 'zarpazo') {
    return { tipo: 'cono', x: o.x, y: o.y, dir: { ...o.dirAtaque }, radio: A.zarpazo.radio_px + A.zarpazo.paso_px, grados: A.zarpazo.cono_grados };
  }
  if (ataque === 'embestida') {
    return { tipo: 'franja', x: o.x, y: o.y, dir: { ...o.dirAtaque }, largo: A.embestida.largo_px, ancho: A.embestida.ancho_px };
  }
  if (ataque === 'salto') return formaSalto(c, o);
  return { tipo: 'circulo', x: o.x, y: o.y, radio: A.aplastar.radio_px[o.tipo] };
}

/** Empieza el aviso de un golpe (`idx` 0 = primero, 1 = el segundo de un ataque doble). Toma la ficha de ataque. */
export function empezarAviso(c: Ctx, o: Oso, ataque: AtaqueOso, idx: number): void {
  const A = c.data.osos.ataques;
  const aPos = haciaVec(pos(o), jug(c), o.mira);
  o.ataque = ataque;
  o.golpeIdx = idx;
  o.golpeo = false;
  o.recorrido = 0;
  o.dobleEnCurso = false;
  if (idx === 0) {
    o.hist.push(ataque);
    if (o.hist.length > A.max_repeticiones + 1) o.hist.shift();
  }
  if (ataque === 'zarpazo') {
    o.dirAtaque = idx > 0 ? girarHacia(o.dirAtaque, aPos, A.zarpazo.doble.giro_max_grados) : aPos;
    o.fijado = true;
  } else if (ataque === 'embestida') {
    o.dirAtaque = aPos;
    o.fijado = false;
  } else if (ataque === 'salto') {
    prepararSalto(c, o);
  } else {
    o.dirAtaque = aPos;
    o.fijado = true;
    o.forzarAplastar = false;
    o.pegadoMs = 0;
    o.disparosPegados = 0;
  }
  o.mira = { ...o.dirAtaque };
  c.m.ficha = o.id;
  const ms = avisoMs(c, ataque, idx);
  cambiar(o, 'AVISO', ms);
  emitir(c, { t: 'oso_aviso', oso: o.id, ataque, forma: formaDe(c, o, ataque), ms });
}

/** Un paso del aviso: la embestida sigue al jugador hasta fijarse; al terminar el tiempo pasa a ACTIVO. */
export function pasoAviso(c: Ctx, o: Oso): void {
  const ataque = o.ataque as AtaqueOso;
  if (ataque === 'embestida' && !o.fijado) {
    const t = tipoDe(c, o);
    o.dirAtaque = girarHacia(o.dirAtaque, haciaVec(pos(o), jug(c), o.dirAtaque), (t.giro_grados_s * c.dtMs) / 1000);
    o.mira = { ...o.dirAtaque };
    if (o.tEstado >= fijaEnMs(c, o.golpeIdx)) {
      o.fijado = true;
      emitir(c, { t: 'oso_fijado', oso: o.id, ataque, dir: { ...o.dirAtaque } });
    }
  }
  if (o.tEstado < o.durMs) return;
  const A = c.data.osos.ataques;
  const dur = ataque === 'zarpazo' ? A.zarpazo.activo_ms : ataque === 'aplastar' ? A.aplastar.activo_ms : ataque === 'salto' ? A.salto.vuelo_ms : 1e9;
  cambiar(o, 'ACTIVO', dur);
  emitir(c, { t: 'oso_activo', oso: o.id, ataque, x: o.x, y: o.y, dir: { ...o.dirAtaque }, golpe: o.golpeIdx });
}

function dobleOk(cuando: string, o: Oso): boolean {
  return cuando === 'siempre' || (cuando === 'furia' && o.furiaUsada);
}

/** Termina el ataque: libera la ficha y deja al oso recuperándose (la ventana donde recibe el daño completo). */
function recuperar(c: Ctx, o: Oso, ms: number): void {
  const ataque = o.ataque as AtaqueOso;
  cambiar(o, 'RECUPERACION', ms);
  if (!o.dobleEnCurso) c.m.ficha = null;
  emitir(c, { t: 'oso_recuperacion', oso: o.id, ataque });
}

/** Tras la recuperación de un ataque, o empieza el segundo golpe encadenado o vuelve al acecho (lo decide oso.ts). */
export function segundoGolpePendiente(o: Oso): boolean {
  return o.dobleEnCurso;
}

function ind(c: Ctx, o: Oso) {
  return c.data.osos.individuos.find(i => i.id === o.id)!;
}

/** Un paso del golpe en curso: se mueve, hiere una sola vez y termina. */
export function pasoActivo(c: Ctx, o: Oso): void {
  const A = c.data.osos.ataques;
  const ataque = o.ataque as AtaqueOso;
  const dt = c.dtMs / 1000;
  const P = jug(c);
  if (ataque === 'zarpazo') {
    const Z = A.zarpazo;
    const px = (Z.paso_px * c.dtMs) / Z.activo_ms;
    moverOso(c, o, o.dirAtaque.x * px, o.dirAtaque.y * px);
    if (!o.golpeo && puntoEnCono(pos(o), o.dirAtaque, Z.radio_px, Z.cono_grados, P)) {
      o.golpeo = true;
      danarJugador(c, o, 'zarpazo', Z.dano, { x: o.dirAtaque.x * Z.empuje_px, y: o.dirAtaque.y * Z.empuje_px });
    }
    if (o.tEstado >= Z.activo_ms) {
      if (o.golpeIdx === 0 && dobleOk(ind(c, o).zarpazo_doble, o)) empezarAviso(c, o, 'zarpazo', 1);
      else recuperar(c, o, o.golpeIdx > 0 ? Z.doble.recuperacion_ms : Z.recuperacion_ms);
    }
    return;
  }
  if (ataque === 'salto') {
    if (pasoVuelo(c, o)) recuperar(c, o, A.salto.recuperacion_ms);
    return;
  }
  if (ataque === 'aplastar') {
    const R = A.aplastar;
    const r = R.radio_px[o.tipo];
    if (!o.golpeo && dist(pos(o), P) <= r) {
      o.golpeo = true;
      const u = haciaVec(pos(o), P, o.dirAtaque);
      danarJugador(c, o, 'aplastar', R.dano[o.tipo], { x: u.x * R.empuje_px, y: u.y * R.empuje_px });
    }
    if (o.tEstado >= R.activo_ms) recuperar(c, o, R.recuperacion_ms);
    return;
  }
  // embestida
  const E = A.embestida;
  const px = Math.min(E.vel_px_s * dt, E.largo_px - o.recorrido);
  const antes = pos(o);
  const r = moverOso(c, o, o.dirAtaque.x * px, o.dirAtaque.y * px, true);
  o.recorrido += Math.max(px, 0);
  if (!o.golpeo && dist(pos(o), P) <= E.ancho_px / 2) {
    o.golpeo = true;
    danarJugador(c, o, 'embestida', E.dano, { x: o.dirAtaque.x * E.empuje_px, y: o.dirAtaque.y * E.empuje_px });
  }
  if (r === 'tronco' || r === 'lateral') {
    o.dobleEnCurso = false;
    c.m.ficha = null;
    cambiar(o, 'ATURDIDO', E.aturdido_por_choque_ms);
    emitir(c, { t: 'oso_choque', oso: o.id, x: o.x, y: o.y, contraArbol: r === 'tronco' });
    return;
  }
  // La correa es un tope duro: al llegar a ella frena en seco, sin aturdirse (osos-v3 §5.4 regla 7).
  const g = ind(c, o).guarida;
  const correa = tipoDe(c, o).correa_px;
  const dg = Math.hypot(o.x - g[0], o.y - g[1]);
  let tope = false;
  if (dg > correa && Math.hypot(antes.x - g[0], antes.y - g[1]) <= correa) {
    o.x = g[0] + ((o.x - g[0]) / dg) * correa;
    o.y = g[1] + ((o.y - g[1]) / dg) * correa;
    tope = true;
  }
  const frena = tope || r === 'franja' || (Math.abs(o.x - antes.x) + Math.abs(o.y - antes.y) < 1e-9 && px > 0);
  if (frena || o.recorrido >= E.largo_px - 1e-9) {
    if (!frena && o.golpeIdx === 0 && dobleOk(ind(c, o).embestida_doble, o)) {
      o.dobleEnCurso = true;
      recuperar(c, o, E.doble.derrape_ms);
    } else {
      recuperar(c, o, o.golpeIdx > 0 ? E.doble.recuperacion_ms : E.recuperacion_ms);
    }
  }
}
