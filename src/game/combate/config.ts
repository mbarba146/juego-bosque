// Carga y validación de data/combate.json.
import { DEFS } from './ataques';
import type { ConfigCombate } from './tipos';

const NUMEROS: Record<string, string[]> = {
  escopeta: ['capacidad', 'perdigones', 'dispersion_total_grados', 'jitter_grados', 'dano_por_perdigon', 'dano_pleno_hasta_px', 'dano_min_desde_px', 'dano_min_mult', 'alcance_max_px', 'cadencia_ms', 'recarga_ms', 'recarga_auto_tras_ms', 'costo_stamina', 'retroceso_px', 'retroceso_ms', 'bloqueo_tras_disparo_ms', 'aim_assist_deg'],
  jugador: ['vida', 'stamina_max', 'stamina_regen_por_s', 'stamina_retraso_ms', 'velocidad', 'velocidad_disparando_mult', 'rodada_distancia_px', 'rodada_duracion_ms', 'rodada_iframes_desde_ms', 'rodada_iframes_hasta_ms', 'rodada_recuperacion_ms', 'rodada_costo', 'esquiva_perfecta_ventana_ms', 'esquiva_perfecta_stamina', 'invulnerable_tras_golpe_ms', 'empuje_golpe_px', 'frascos', 'frasco_cura', 'frasco_animacion_ms', 'frasco_cura_en_ms', 'frasco_velocidad_mult', 'bufer_input_ms', 'hitbox_radio_px'],
  arena: ['radio_px', 'niebla_ancho_px', 'niebla_empuje_px_s', 'niebla_velocidad_mult'],
  jefe: ['vida', 'rayas', 'vida_por_raya', 'vida_fin_pelea'],
  'jefe.rebrota': ['sin_dano_ms', 'por_s'],
  'jefe.antispam': ['max_repeticiones_seguidas', 'mult_peso_si_fue_el_ultimo'],
  'jefe.postura': ['decae_tras_ms', 'decae_por_s', 'mult_quemarropa', 'quemarropa_px', 'aturdimiento_ms', 'mult_dano_aturdido', 'mult_al_golpear_jugador'],
  'jefe.combos': ['raices_a_abrazo_prob', 'silla_a_abrazo_si_cerca_cerco_px', 'fase2_prob_encadenar', 'fase2_max_cadena'],
  'jefe.viento': ['cada_ms', 'aviso_ms', 'duracion_ms', 'empuje_px_s', 'desvio_rodada_grados'],
  'mejoras.vida': ['niveles', 'por_nivel'],
  'mejoras.dano': ['niveles', 'por_nivel_mult'],
  'mejoras.recarga': ['niveles', 'por_nivel_mult'],
  'mejoras.frascos': ['niveles', 'por_nivel'],
};

const NUMEROS_FASE = ['id', 'hasta_vida', 'hitbox_radio_px', 'velocidad', 'distancia_preferida_px', 'hueco_neutral_ms', 'combo_hueco_ms', 'postura_max', 'transicion_ms', 'mult_dano_recibido'];
const NUMEROS_ATAQUE = ['peso', 'telegraph_ms', 'activo_ms', 'recuperacion_ms', 'dano'];

const CONO = ['radio_px', 'angulo_grados'];
/** Campos que la lógica de cada ataque lee del JSON (sin ellos saldría NaN o un 0 silencioso). */
const REQUISITOS: Record<string, { campos?: string[]; area?: string[]; efecto?: string[] }> = {
  abrazo: { area: CONO },
  cobija: {
    campos: ['max_activas'],
    area: ['radio_px', 'separacion_px'],
    efecto: ['velocidad_mult', 'rodada_mult', 'stamina_drenaje_por_s', 'adormece_tras_ms', 'adormecido_ms'],
  },
  raices: { campos: ['muro_ms'], area: ['largo_px', 'ancho_px', 'detras_del_jugador_px'] },
  silla: { campos: ['empuje_px'], area: CONO },
  pinos: { campos: ['obstaculo_ms'], area: ['cantidad', 'radio_px', 'separacion_px'] },
  conejos: { campos: ['intervalo_ms'], area: ['cantidad', 'radio_px', 'velocidad_px_s', 'zigzag_px', 'vida_perdigones'] },
  venados: { area: ['cantidad', 'ancho_px', 'hueco_px', 'velocidad_px_s'] },
  jabali: { campos: ['giro_aviso_ms', 'embestidas'], area: ['largo_px', 'ancho_px', 'velocidad_px_s'] },
  zarpazo_oso: { area: CONO },
  hachazo: { area: CONO },
  conteo: { campos: ['golpes', 'compas_ms', 'avance_por_golpe_px'], area: CONO },
  espejo_rodada: { campos: ['rodada_px'], area: CONO },
  contra_espejo: { campos: ['disparo_cerca_px', 'enfriamiento_ms'], area: CONO },
};
/** Aviso mínimo de cualquier ataque (jefe-combate §3). */
const TELEGRAPH_MIN_MS = 500;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = Record<string, any>;

function bloque(v: unknown, ruta: string): Rec {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    throw new Error(`combate.json: falta el bloque "${ruta}"`);
  }
  return v as Rec;
}

function num(o: Rec, k: string, ruta: string): void {
  const v = o[k];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new Error(`combate.json: "${ruta}.${k}" falta o no es un número finito`);
  }
}

function nums(o: Rec, ks: string[], ruta: string): void {
  for (const k of ks) num(o, k, ruta);
}

/** Valida que existan y sean números finitos todos los campos que usa la lógica; si no, lanza un Error claro. */
export function cargarConfig(json: unknown): ConfigCombate {
  const raiz = bloque(json, 'raíz');
  num(raiz, 'version', 'raíz');
  for (const [ruta, campos] of Object.entries(NUMEROS)) {
    let o: unknown = raiz;
    let camino = '';
    for (const parte of ruta.split('.')) {
      camino = camino ? `${camino}.${parte}` : parte;
      o = bloque(o, camino)[parte];
    }
    nums(bloque(o, ruta), campos, ruta);
  }
  const arena = bloque(raiz.arena, 'arena');
  for (const k of ['entrada', 'jefe_inicio', 'jugador_inicio']) nums(bloque(arena[k], `arena.${k}`), ['x', 'y'], `arena.${k}`);
  nums(bloque(arena.lumbre, 'arena.lumbre'), ['x', 'y', 'radio_px'], 'arena.lumbre');
  nums(bloque(arena.mesa, 'arena.mesa'), ['x', 'y', 'ancho_px', 'alto_px'], 'arena.mesa');
  if (!Array.isArray(arena.tocones)) throw new Error('combate.json: falta "arena.tocones" (puede ser una lista vacía)');
  arena.tocones.forEach((t, i) => nums(bloque(t, `arena.tocones[${i}]`), ['x', 'y', 'radio_px'], `arena.tocones[${i}]`));
  const jefe = bloque(raiz.jefe, 'jefe');
  nums(bloque(jefe.rendicion, 'jefe.rendicion'), ['lineas', 'linea_cada_ms', 'vel_mult'], 'jefe.rendicion');
  const fases = jefe.fases;
  if (!Array.isArray(fases) || fases.length !== 3) throw new Error('combate.json: "jefe.fases" debe tener 3 fases');
  fases.forEach((f, i) => {
    const ruta = `jefe.fases[${i}]`;
    const fo = bloque(f, ruta);
    nums(fo, NUMEROS_FASE, ruta);
    if (!Array.isArray(fo.ataques) || fo.ataques.length === 0) throw new Error(`combate.json: "${ruta}.ataques" vacío`);
    fo.ataques.forEach((a, j) => {
      const ra = `${ruta}.ataques[${j}]`;
      const ao = bloque(a, ra);
      if (typeof ao.id !== 'string') throw new Error(`combate.json: "${ra}.id" falta`);
      nums(ao, NUMEROS_ATAQUE, ra);
      validarAtaque(ao, ra);
    });
  });
  validarInvariantes(json as ConfigCombate);
  return json as ConfigCombate;
}

function fallo(msg: string): never {
  throw new Error(`combate.json: ${msg}`);
}

/** Ataque conocido por el código y con todos los campos que su lógica lee. */
function validarAtaque(a: Rec, ruta: string): void {
  const id = a.id as string;
  const req = REQUISITOS[id];
  if (!(id in DEFS) || !req) fallo(`ataque "${id}" (${ruta}) no existe en el código`);
  const donde = `ataque "${id}" (${ruta})`;
  const finito = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
  for (const k of req.campos ?? []) if (!finito(a[k])) fallo(`${donde}: "${k}" falta o no es un número finito`);
  for (const [nombre, ks] of [['area', req.area], ['efecto', req.efecto]] as const) {
    if (!ks) continue;
    if (typeof a[nombre] !== 'object' || a[nombre] === null) fallo(`${donde}: falta "${nombre}"`);
    for (const k of ks) if (!finito(a[nombre][k])) fallo(`${donde}: "${nombre}.${k}" falta o no es un número finito`);
  }
  if (a.telegraph_ms < TELEGRAPH_MIN_MS) fallo(`${donde}: telegraph_ms debe ser al menos ${TELEGRAPH_MIN_MS}`);
  // Los avisos internos también: el giro del jabalí y el compás del conteo (lo que queda entre un golpe y el siguiente).
  if ('giro_aviso_ms' in a && a.giro_aviso_ms < TELEGRAPH_MIN_MS) fallo(`${donde}: giro_aviso_ms debe ser al menos ${TELEGRAPH_MIN_MS}`);
  if ('compas_ms' in a && a.compas_ms - a.activo_ms < TELEGRAPH_MIN_MS) fallo(`${donde}: compas_ms - activo_ms debe ser al menos ${TELEGRAPH_MIN_MS}`);
  if (a.activo_ms <= 0) fallo(`${donde}: activo_ms debe ser mayor que 0`);
  if (a.dano < 0 || a.peso < 0 || a.recuperacion_ms < 0) fallo(`${donde}: dano, peso y recuperacion_ms no pueden ser negativos`);
  for (const k of ['golpes', 'embestidas']) if (k in a && !(a[k] >= 1)) fallo(`${donde}: "${k}" debe ser al menos 1`);
}

/** Desigualdades y reglas entre campos que la lógica da por ciertas. */
function validarInvariantes(c: ConfigCombate): void {
  const E = c.escopeta;
  const J = c.jugador;
  const positivos: [string, number][] = [
    ['escopeta.capacidad', E.capacidad], ['escopeta.perdigones', E.perdigones], ['escopeta.recarga_ms', E.recarga_ms],
    ['escopeta.retroceso_ms', E.retroceso_ms], ['escopeta.cadencia_ms', E.cadencia_ms], ['escopeta.alcance_max_px', E.alcance_max_px],
    ['jugador.vida', J.vida], ['jugador.rodada_duracion_ms', J.rodada_duracion_ms], ['jugador.velocidad', J.velocidad],
    ['jugador.stamina_max', J.stamina_max], ['jugador.frasco_animacion_ms', J.frasco_animacion_ms], ['arena.radio_px', c.arena.radio_px],
    ['jefe.vida', c.jefe.vida], ['jefe.vida_por_raya', c.jefe.vida_por_raya],
  ];
  for (const [n, v] of positivos) if (!(v > 0)) fallo(`"${n}" debe ser mayor que 0`);
  if (!(E.dano_pleno_hasta_px < E.dano_min_desde_px)) fallo('"escopeta.dano_pleno_hasta_px" debe ser menor que "escopeta.dano_min_desde_px"');
  if (E.dano_min_mult < 0 || E.dano_min_mult > 1) fallo('"escopeta.dano_min_mult" debe estar entre 0 y 1');
  const P = c.jefe.postura;
  if (typeof P.solo_en_recuperacion !== 'boolean') fallo('"jefe.postura.solo_en_recuperacion" falta o no es booleano');
  if (P.mult_al_golpear_jugador < 0 || P.mult_al_golpear_jugador > 1) fallo('"jefe.postura.mult_al_golpear_jugador" debe estar entre 0 y 1');
  if (!(0 <= J.rodada_iframes_desde_ms && J.rodada_iframes_desde_ms <= J.rodada_iframes_hasta_ms && J.rodada_iframes_hasta_ms <= J.rodada_duracion_ms)) {
    fallo('iframes de la rodada: se exige 0 <= desde <= hasta <= rodada_duracion_ms');
  }
  if (J.stamina_max < J.rodada_costo || J.stamina_max < E.costo_stamina) fallo('"jugador.stamina_max" no alcanza para una rodada o un disparo');
  if (J.frasco_cura_en_ms > J.frasco_animacion_ms) fallo('"jugador.frasco_cura_en_ms" no puede pasar de "frasco_animacion_ms"');
  const rep = c.jefe.antispam.max_repeticiones_seguidas;
  if (!Number.isInteger(rep) || rep < 1) fallo('"jefe.antispam.max_repeticiones_seguidas" debe ser un entero de al menos 1');
  if (!c.jefe.fases[0].ataques.some((a) => a.id === c.jefe.combos.silla_fuerza && !a.reactivo)) fallo('"jefe.combos.silla_fuerza" debe ser un ataque de la fase 1');
  if (c.jefe.viento.aviso_ms < TELEGRAPH_MIN_MS) fallo(`"jefe.viento.aviso_ms" debe ser al menos ${TELEGRAPH_MIN_MS}`);
  const R = c.jefe.rendicion;
  if (!Number.isInteger(R.lineas) || R.lineas < 1) fallo('"jefe.rendicion.lineas" debe ser un entero de al menos 1');
  if (!(R.linea_cada_ms > 0) || !(R.vel_mult > 0)) fallo('"jefe.rendicion.linea_cada_ms" y "vel_mult" deben ser mayores que 0');
  const fases = c.jefe.fases;
  if (!(fases[0].hasta_vida < c.jefe.vida)) fallo('"jefe.fases[0].hasta_vida" debe ser menor que "jefe.vida"');
  const ids = new Set<string>();
  fases.forEach((f, i) => {
    if (f.id !== i + 1) fallo(`"jefe.fases[${i}].id" debe ser ${i + 1}`);
    if (i > 0 && !(f.hasta_vida < fases[i - 1].hasta_vida)) fallo(`"jefe.fases[${i}].hasta_vida" debe ser menor que el de la fase anterior`);
    const reactivos = f.ataques.filter((a) => a.reactivo).length;
    if (reactivos !== (i === 2 ? 1 : 0)) fallo(`"jefe.fases[${i}]" debe tener ${i === 2 ? 'exactamente un' : 'ningún'} ataque reactivo`);
    if (!f.ataques.some((a) => !a.reactivo && a.peso > 0)) fallo(`"jefe.fases[${i}]" no tiene ningún ataque elegible con peso mayor que 0`);
    for (const a of f.ataques) {
      if (ids.has(a.id)) fallo(`ataque "${a.id}" repetido entre fases`);
      ids.add(a.id);
    }
  });
  if (!(fases[2].hasta_vida >= c.jefe.vida_fin_pelea)) fallo('"jefe.fases[2].hasta_vida" no puede quedar por debajo de "jefe.vida_fin_pelea"');
  for (const m of ['vida', 'dano', 'recarga', 'frascos'] as const) {
    if (!Number.isInteger(c.mejoras[m].niveles) || c.mejoras[m].niveles < 0) fallo(`"mejoras.${m}.niveles" debe ser un entero no negativo`);
  }
}
