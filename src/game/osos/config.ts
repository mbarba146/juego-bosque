// Carga y validación de data/osos.json. Si falta un campo o no es un número finito, lanza un Error que nombra el campo.
import type { ConfigOsos } from './tipos';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = Record<string, any>;

const TIPOS = ['pardo', 'cano'] as const;
const IDS = ['pardo_a', 'pardo_b', 'cano'] as const;
const ASPECTOS = ['claro', 'oscuro', 'cano'] as const;
const DOBLES = ['nunca', 'furia', 'siempre'] as const;

const NUMEROS: Record<string, string[]> = {
  monte: ['histeresis_px', 'vida_regen_por_s', 'vida_regen_tras_ms', 'vida_regen_fuera_por_s', 'tala_bloqueada_ms', 'tronco_radio_px', 'tronco_dy', 'fuera_de_franja_suelta_ms', 'margen_lateral_px', 'aviso_entrada_ms'],
  'monte.franja_osos': ['y_min', 'y_max'],
  caida: ['porcentaje_monedas', 'tope_monedas', 'pantalla_s', 'saltable_desde_s'],
  botin: ['radio_px', 'cada_ms', 'dura_s', 'parpadea_s'],
  ventisca: ['aviso_s', 'racha_s', 'velo_alfa', 'claro_px', 'copos_calma', 'copos_racha', 'vel_copos_calma', 'vel_copos_racha', 'empuje_px_s'],
  'ataques.zarpazo': ['usar_hasta_px', 'aviso_ms', 'activo_ms', 'recuperacion_ms', 'cono_grados', 'radio_px', 'paso_px', 'dano', 'empuje_px'],
  'ataques.zarpazo.doble': ['aviso_ms', 'giro_max_grados', 'recuperacion_ms'],
  'ataques.embestida': ['usar_desde_px', 'usar_hasta_px', 'aviso_ms', 'fija_en_ms', 'vel_px_s', 'largo_px', 'ancho_px', 'dano', 'empuje_px', 'recuperacion_ms', 'aturdido_por_choque_ms'],
  'ataques.embestida.doble': ['derrape_ms', 'aviso_ms', 'fija_en_ms', 'recuperacion_ms'],
  'ataques.aplastar': ['pegado_px', 'forzado_px', 'pegado_ms', 'disparos_pegados', 'disparo_pegado_px', 'aviso_ms', 'activo_ms', 'recuperacion_ms', 'empuje_px', 'derribo_ms'],
  'ataques.aplastar.radio_px': [...TIPOS],
  'ataques.aplastar.dano': [...TIPOS],
  'ataques.salto': ['usar_desde_px', 'usar_hasta_px', 'aviso_ms', 'vuelo_ms', 'alto_px', 'recuperacion_ms', 'empuje_px'],
  'ataques.salto.radio_px': [...TIPOS],
  'ataques.salto.dano': [...TIPOS],
  ataques: ['max_repeticiones'],
  acecho: ['reintento_ms', 'margen_zarpazo_px', 'margen_embestida_px', 'tolerancia_px', 'retroceso_mult', 'orbita_mult'],
  sonido: ['lleno_px', 'silencio_px'],
};

/** Campos que sí pueden ser 0 (o negativos, en `tronco_dy`); todos los demás números de osos.json deben ser mayores que 0. */
const SIN_SIGNO = new Set(['version', 'tronco_dy', 'empuje_px_s', 'derribo_ms', 'retirada_bajo', 'retirada_ms', 'vida_regen_tras_ms', 'volver_regen_tras_ms', 'y_min', 'y_max', 'guarida',
  'peso_salto', 'salto_enfriamiento_ms']);

const NUMEROS_TIPO = [
  'vida', 'hitbox_radio_px', 'cuerpo_radio_px', 'vel_deambular', 'vel_acecho', 'vel_retirada', 'vel_volver', 'giro_grados_s',
  'deteccion_px', 'deteccion_ventisca_px', 'soltar_px', 'correa_px', 'alerta_ms', 'alerta_por_disparo_ms', 'furia_ms', 'retirada_ms',
  'piel_mult', 'furia_bajo', 'furia_acecho_mult', 'retirada_bajo', 'volver_regen_tras_ms', 'volver_regen_por_s',
  'carne', 'respawn_s', 'escala_dibujo',
];
const NUMEROS_INDIVIDUO = ['radio_px', 'peso_embestida', 'peso_zarpazo', 'distancia_preferida_px', 'peso_salto', 'salto_enfriamiento_ms'];

function bloque(v: unknown, ruta: string): Rec {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new Error(`osos.json: falta el bloque "${ruta}"`);
  return v as Rec;
}

function num(o: Rec, k: string, ruta: string): void {
  const v = o[k];
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`osos.json: "${ruta}.${k}" falta o no es un número finito`);
  if (v <= 0 && !SIN_SIGNO.has(k)) throw new Error(`osos.json: "${ruta}.${k}" debe ser mayor que 0 (vale ${v})`);
  if (v < 0 && k !== 'tronco_dy') throw new Error(`osos.json: "${ruta}.${k}" no puede ser negativo (vale ${v})`);
}

function par(o: Rec, k: string, ruta: string): void {
  const v = o[k];
  if (!Array.isArray(v) || v.length !== 2 || v.some(n => typeof n !== 'number' || !Number.isFinite(n)) || v[0] > v[1]) {
    throw new Error(`osos.json: "${ruta}.${k}" debe ser [mínimo, máximo] de números finitos`);
  }
}

function uno<T extends string>(o: Rec, k: string, ruta: string, opciones: readonly T[]): void {
  if (!opciones.includes(o[k])) throw new Error(`osos.json: "${ruta}.${k}" debe ser uno de ${opciones.join(', ')}`);
}

/**
 * Valida que existan y sean números finitos (y mayores que 0 salvo los que pueden ser 0) todos los campos que usa la lógica,
 * que los ids no se repitan y, si se pasa `zonas` (las claves de balance.zones), que la zona exista; si no, lanza un Error claro.
 */
export function cargarConfigOsos(json: unknown, zonas?: readonly string[]): ConfigOsos {
  const raiz = bloque(json, 'raíz');
  num(raiz, 'version', 'raíz');
  num(raiz, 'zona', 'raíz');
  if (!Number.isInteger(raiz.zona)) throw new Error('osos.json: "zona" debe ser un entero');
  if (zonas && !zonas.includes(`zone_${raiz.zona}`)) throw new Error(`osos.json: la zona ${raiz.zona} no existe en el balance`);
  for (const [ruta, campos] of Object.entries(NUMEROS)) {
    let o: unknown = raiz;
    let camino = '';
    for (const parte of ruta.split('.')) {
      camino = camino ? `${camino}.${parte}` : parte;
      o = bloque(o, camino)[parte];
    }
    for (const k of campos) num(bloque(o, ruta), k, ruta);
  }
  if (typeof bloque(raiz.monte, 'monte').golpe_cancela_recarga !== 'boolean') throw new Error('osos.json: "monte.golpe_cancela_recarga" debe ser verdadero o falso');
  if (typeof bloque(raiz.caida, 'caida').pierde_carga !== 'boolean') throw new Error('osos.json: "caida.pierde_carga" debe ser verdadero o falso');
  const v = bloque(raiz.ventisca, 'ventisca');
  par(v, 'calma_s', 'ventisca');
  if (typeof v.afecta_deteccion !== 'boolean') throw new Error('osos.json: "ventisca.afecta_deteccion" debe ser verdadero o falso');
  const tipos = bloque(raiz.tipos, 'tipos');
  for (const t of TIPOS) {
    const o = bloque(tipos[t], `tipos.${t}`);
    for (const k of NUMEROS_TIPO) num(o, k, `tipos.${t}`);
    par(o, 'pausa_deambular_ms', `tipos.${t}`);
  }
  if (!Array.isArray(raiz.individuos) || raiz.individuos.length === 0) throw new Error('osos.json: falta la lista "individuos"');
  raiz.individuos.forEach((x: unknown, i: number) => {
    const ruta = `individuos[${i}]`;
    const o = bloque(x, ruta);
    uno(o, 'id', ruta, IDS);
    uno(o, 'tipo', ruta, TIPOS);
    uno(o, 'aspecto', ruta, ASPECTOS);
    uno(o, 'zarpazo_doble', ruta, DOBLES);
    uno(o, 'embestida_doble', ruta, DOBLES);
    for (const k of NUMEROS_INDIVIDUO) num(o, k, ruta);
    par(o, 'acecho_ms', ruta);
    if (!Array.isArray(o.guarida) || o.guarida.length !== 2 || o.guarida.some((n: unknown) => typeof n !== 'number' || !Number.isFinite(n))) {
      throw new Error(`osos.json: "${ruta}.guarida" debe ser [x, y] de números finitos`);
    }
  });
  const ids = raiz.individuos.map((x: Rec) => x.id);
  if (new Set(ids).size !== ids.length) throw new Error('osos.json: hay ids repetidos en "individuos"');
  if (raiz.monte.franja_osos.y_min >= raiz.monte.franja_osos.y_max) throw new Error('osos.json: "monte.franja_osos.y_min" debe ser menor que "y_max"');
  const S = raiz.ataques.salto;
  if (S.usar_desde_px >= S.usar_hasta_px) throw new Error('osos.json: "ataques.salto.usar_desde_px" debe ser menor que "usar_hasta_px"');
  return json as ConfigOsos;
}
