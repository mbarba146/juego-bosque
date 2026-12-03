// La máquina de estados de cada oso (osos-v3 §5.3) y las reglas de la pelea (§5.4). Lógica pura y determinista:
// el azar sale de `rand(state)`.
import type { Vec } from '../combate/tipos';
import { rand } from '../rules';
import { empezarAviso, pasoActivo, pasoAviso } from './ataques_oso';
import { distanciaObjetivo, elegirProximo, lanzarAtaque, segundaCarrera } from './eleccion_oso';
import { cambiar, dist, emitir, esAbierto, girarHacia, haciaVec, indDe, moverOso, tipoDe, type Ctx } from './ctx';
import { osoEnGuarida } from './guarida';
export { reiniciarOsos } from './guarida';
import type { Oso } from './tipos';

function pos(o: Oso): Vec {
  return { x: o.x, y: o.y };
}

function jug(c: Ctx): Vec {
  return { x: c.j.x, y: c.j.y };
}

function entre(c: Ctx, r: [number, number]): number {
  return r[0] + rand(c.state) * (r[1] - r[0]);
}

function guarida(c: Ctx, o: Oso): Vec {
  const [x, y] = indDe(c, o).guarida;
  return { x, y };
}

/** Camina hacia un punto a `vel` px/s. Devuelve la distancia que le quedaba. */
function irA(c: Ctx, o: Oso, a: Vec, vel: number): number {
  const d = dist(pos(o), a);
  if (d < 1e-6) return 0;
  const px = Math.min(d, (vel * c.dtMs) / 1000);
  const u = haciaVec(pos(o), a);
  moverOso(c, o, u.x * px, u.y * px);
  o.mira = u;
  return d - px;
}

function empezarAcecho(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  cambiar(o, 'ACECHO');
  o.acechoMs = entre(c, indDe(c, o).acecho_ms) * (o.furiaUsada ? t.furia_acecho_mult : 1);
  o.orbita = rand(c.state) < 0.5 ? 1 : -1;
  if (o.proximo === null) o.proximo = elegirProximo(c, o);
}

function pasarA(c: Ctx, o: Oso, e: 'ALERTA' | 'FURIA' | 'RETIRADA' | 'VOLVER', ms: number): void {
  cambiar(o, e, ms);
  if (c.m.ficha === o.id) c.m.ficha = null;
  o.dobleEnCurso = false;
}

function alertar(c: Ctx, o: Oso, ms: number): void {
  pasarA(c, o, 'ALERTA', ms);
  o.proximo = null;
  emitir(c, { t: 'oso_alerta', oso: o.id, x: o.x, y: o.y, porDisparo: false });
}

function entrarFuria(c: Ctx, o: Oso): void {
  o.furiaUsada = true;
  pasarA(c, o, 'FURIA', tipoDe(c, o).furia_ms);
  emitir(c, { t: 'oso_furia', oso: o.id });
}

/** Tras una ventana (recuperación o aturdido): furia si toca, o a acechar. */
function despuesDeVentana(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  if (!o.furiaUsada && o.vida <= t.furia_bajo * o.vidaMax + 1e-9) { entrarFuria(c, o); return; }
  o.proximo = null;
  empezarAcecho(c, o);
}

/** ¿Debe soltar al jugador? Muy lejos, fuera de su correa, mucho tiempo en el refugio o sin escopeta. */
function debeSoltar(c: Ctx, o: Oso): boolean {
  const t = tipoDe(c, o);
  return !c.escopeta || dist(pos(o), jug(c)) > t.soltar_px || dist(pos(o), guarida(c, o)) > t.correa_px
    || o.fueraMs >= c.data.osos.monte.fuera_de_franja_suelta_ms;
}

function girarAlJugador(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  o.mira = girarHacia(o.mira, haciaVec(pos(o), jug(c), o.mira), (t.giro_grados_s * c.dtMs) / 1000);
}

/** Acecho: se coloca a la distancia del ataque que piensa usar, rodea de lado y, con la ficha libre, ataca. */
function pasoAcecho(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  const A = c.data.osos.ataques;
  if (!o.furiaUsada && o.vida <= t.furia_bajo * o.vidaMax + 1e-9) { entrarFuria(c, o); return; }
  if (!o.retiradaUsada && t.retirada_bajo > 0 && o.vida <= t.retirada_bajo * o.vidaMax + 1e-9) {
    o.retiradaUsada = true;
    pasarA(c, o, 'RETIRADA', t.retirada_ms);
    emitir(c, { t: 'oso_retirada', oso: o.id });
    return;
  }
  girarAlJugador(c, o);
  const P = jug(c);
  const d = dist(pos(o), P);
  const prox = o.proximo ?? 'zarpazo';
  const K = c.data.osos.acecho;
  const objetivo = distanciaObjetivo(c, o, prox);
  const u = haciaVec(pos(o), P, o.mira);
  const v = (t.vel_acecho * c.dtMs) / 1000;
  if (d > objetivo + K.tolerancia_px) moverOso(c, o, u.x * v, u.y * v);
  else if (d < objetivo - K.tolerancia_px) moverOso(c, o, -u.x * v * K.retroceso_mult, -u.y * v * K.retroceso_mult);
  else moverOso(c, o, -u.y * o.orbita * v * K.orbita_mult, u.x * o.orbita * v * K.orbita_mult);
  if (o.tEstado < o.acechoMs || c.m.ficha !== null) return;
  // Hora de atacar y la ficha está libre. La regla 3 manda aplastar si el jugador sigue pegado.
  if (o.forzarAplastar) {
    if (d <= A.aplastar.forzado_px) { empezarAviso(c, o, 'aplastar', 0); return; }
    o.forzarAplastar = false;
  }
  lanzarAtaque(c, o, d, prox);
}

function pasoDeambular(c: Ctx, o: Oso, d: number): void {
  const t = tipoDe(c, o);
  const rad = c.racha ? t.deteccion_ventisca_px : t.deteccion_px;
  // Con el jugador fuera de la franja de los osos (refugio o umbral) no alertan: si no, rugirían en bucle.
  if (c.escopeta && d <= rad && o.fueraMs === 0) { alertar(c, o, t.alerta_ms); return; }
  if (o.pausaMs > 0) { o.pausaMs -= c.dtMs; return; }
  if (irA(c, o, o.destino, t.vel_deambular) > 1.5) return;
  const ind = indDe(c, o);
  o.pausaMs = entre(c, t.pausa_deambular_ms);
  const ang = rand(c.state) * Math.PI * 2;
  const r = Math.sqrt(rand(c.state)) * ind.radio_px;
  o.destino = { x: ind.guarida[0] + Math.cos(ang) * r, y: ind.guarida[1] + Math.sin(ang) * r };
}

function pasoVolver(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  o.tSinDano += c.dtMs;
  if (o.tSinDano >= t.volver_regen_tras_ms) o.vida = Math.min(o.vidaMax, o.vida + (t.volver_regen_por_s * c.dtMs) / 1000);
  if (irA(c, o, guarida(c, o), t.vel_volver) > 3) return;
  cambiar(o, 'DEAMBULAR');
  o.destino = guarida(c, o);
  o.pausaMs = 0;
  o.tSinDano = 0;
  if (o.vida >= o.vidaMax - 1e-9) { o.furiaUsada = false; o.retiradaUsada = false; }
}

/** Un paso de un oso. */
export function pasoOso(c: Ctx, o: Oso): void {
  const t = tipoDe(c, o);
  const dtMs = c.dtMs;
  const P = jug(c);
  o.tEstado += dtMs;
  if (o.saltoEnfMs > 0) o.saltoEnfMs -= dtMs;
  if (o.estado === 'MUERTO') {
    o.respawnT -= dtMs / 1000;
    if (o.respawnT <= 0) Object.assign(o, osoEnGuarida(c.data, c.m.osos.indexOf(o)));
    return;
  }
  const f = c.data.osos.monte.franja_osos;
  o.fueraMs = P.y < f.y_min || P.y > f.y_max ? o.fueraMs + dtMs : 0;
  const d = dist(pos(o), P);
  // Regla 3: pegarse al oso fuera de sus ventanas lo hace aplastar.
  if (!esAbierto(o.estado)) {
    const A = c.data.osos.ataques.aplastar;
    if (d <= A.pegado_px) {
      o.pegadoMs += dtMs;
      if (o.pegadoMs >= A.pegado_ms) o.forzarAplastar = true;
    } else o.pegadoMs = 0;
  }
  switch (o.estado) {
    case 'DEAMBULAR': pasoDeambular(c, o, d); break;
    case 'ALERTA':
    case 'FURIA':
      girarAlJugador(c, o);
      if (debeSoltar(c, o)) pasarA(c, o, 'VOLVER', 0);
      else if (o.tEstado >= o.durMs) { o.proximo = null; empezarAcecho(c, o); }
      break;
    case 'ACECHO':
      if (debeSoltar(c, o)) pasarA(c, o, 'VOLVER', 0);
      else pasoAcecho(c, o);
      break;
    case 'AVISO': pasoAviso(c, o); break;
    case 'ACTIVO': pasoActivo(c, o); break;
    case 'RECUPERACION':
    case 'ATURDIDO':
      if (!o.dobleEnCurso && debeSoltar(c, o)) pasarA(c, o, 'VOLVER', 0);
      else if (o.tEstado < o.durMs) break;
      else if (o.dobleEnCurso) segundaCarrera(c, o, d);
      else despuesDeVentana(c, o);
      break;
    case 'RETIRADA':
      irA(c, o, guarida(c, o), t.vel_retirada);
      if (o.tEstado >= o.durMs) { o.proximo = 'embestida'; empezarAcecho(c, o); o.acechoMs = 0; }
      break;
    case 'VOLVER': pasoVolver(c, o); break;
  }
  // La ficha solo la tiene quien está en aviso o golpe (o en el derrape entre dos carreras encadenadas).
  if (c.m.ficha === o.id && o.estado !== 'AVISO' && o.estado !== 'ACTIVO' && !o.dobleEnCurso) c.m.ficha = null;
}

/** Los osos del monte, en orden. */
export function pasoOsos(c: Ctx): void {
  for (const o of c.m.osos) pasoOso(c, o);
}
