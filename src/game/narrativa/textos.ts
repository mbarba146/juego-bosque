// Carga y validación de data/textos.json. Lógica pura: sin DOM ni estado del juego.
import raw from '../../../data/textos.json';

export interface Etapa {
  /** Id de la carta que debe estar leída (0 = ninguna). */
  carta: number;
  texto: string;
}
export interface Tramo {
  cartas_desde: number;
  frases: string[];
}
export interface Textos {
  caida: { palabra: string; despertar: string };
  puerta: {
    inscripcion: string;
    lineas: string[];
    desde_vacia: number;
    linea_vacia: string;
    veinte: { caidas: number; linea: string };
    cabana: { linea_siguiente_caida: string; linea_al_comprar: string };
    torcido: { desde_caida: number; casi_tuya_desde_caida: number };
  };
  pelea: { lineas: { momento: string; texto: string; letra: string }[] };
  clientes: {
    tramos: Record<'I' | 'II' | 'III', Tramo>;
    bucle: { caidas_desde: number; frases: string[] };
    clienta: { etapas_cartas_desde: number[]; etapa_final: number };
  };
  objetos: Record<string, { etapas: Etapa[] }>;
  empleados: { carta: number; antes: string; despues: string };
  final: {
    ultima_linea: string;
    burbujas: { texto: string; intencion: string }[];
    pasos: { id: string; ms: number }[];
  };
  mundo: { escopeta: { circulo: string } };
  /** Pista por clave de costo de la ofrenda: de dónde sale el recurso (≤ 7 palabras). */
  ofrenda: { pistas: Record<string, string> };
  oso: {
    caida: { palabra: string; despertar: string; disculpa: string; perdida: string; perdida_sin_monedas: string };
  };
}

const lleno = (s: unknown): s is string => typeof s === 'string' && s.trim().length > 0;

/** Devuelve la lista de problemas encontrados (vacía si el JSON es válido). */
export function validarTextos(t: Textos): string[] {
  const e: string[] = [];
  const need = (ruta: string, v: unknown) => {
    if (!lleno(v)) e.push(`${ruta}: cadena vacía o ausente`);
  };
  need('caida.palabra', t.caida?.palabra);
  need('caida.despertar', t.caida?.despertar);
  need('puerta.inscripcion', t.puerta?.inscripcion);
  if (!Array.isArray(t.puerta?.lineas) || t.puerta.lineas.length !== 8) e.push('puerta.lineas: deben ser 8');
  else t.puerta.lineas.forEach((l, i) => need(`puerta.lineas[${i}]`, l));
  need('puerta.veinte.linea', t.puerta?.veinte?.linea);
  need('puerta.cabana.linea_siguiente_caida', t.puerta?.cabana?.linea_siguiente_caida);
  need('puerta.cabana.linea_al_comprar', t.puerta?.cabana?.linea_al_comprar);
  // Seis líneas: entrada, fase2, fase3 y las tres de la confesión (rendicion1..3; las lee src/arena/bucle.ts por su momento).
  if (t.pelea?.lineas?.length !== 6) e.push('pelea.lineas: deben ser 6');
  else t.pelea.lineas.forEach((l, i) => need(`pelea.lineas[${i}].texto`, l.texto));
  for (const m of ['entrada', 'fase2', 'fase3', 'rendicion1', 'rendicion2', 'rendicion3'])
    if (!t.pelea?.lineas?.some(l => l.momento === m)) e.push(`pelea.lineas: falta el momento ${m}`);
  for (const k of ['I', 'II', 'III'] as const) {
    const fr = t.clientes?.tramos?.[k]?.frases;
    if (!Array.isArray(fr) || fr.length === 0) e.push(`clientes.tramos.${k}: sin frases`);
    else fr.forEach((f, i) => need(`clientes.tramos.${k}[${i}]`, f));
  }
  const bu = t.clientes?.bucle?.frases;
  if (!Array.isArray(bu) || bu.length === 0) e.push('clientes.bucle: sin frases');
  else bu.forEach((f, i) => need(`clientes.bucle[${i}]`, f));
  for (const [id, o] of Object.entries(t.objetos ?? {})) {
    if (!o.etapas?.length || o.etapas[0].carta !== 0) e.push(`objetos.${id}: la primera etapa debe ser de carta 0`);
    o.etapas?.forEach((s, i) => need(`objetos.${id}[${i}]`, s.texto));
  }
  need('empleados.antes', t.empleados?.antes);
  need('empleados.despues', t.empleados?.despues);
  need('final.ultima_linea', t.final?.ultima_linea);
  if (t.final?.burbujas?.length !== 3) e.push('final.burbujas: deben ser 3');
  else t.final.burbujas.forEach((b, i) => need(`final.burbujas[${i}].intencion`, b.intencion));
  if (!t.final?.pasos?.length) e.push('final.pasos: vacío');
  need('mundo.escopeta.circulo', t.mundo?.escopeta?.circulo);
  for (const [k, v] of Object.entries(t.ofrenda?.pistas ?? {})) need(`ofrenda.pistas.${k}`, v);
  if (!Object.keys(t.ofrenda?.pistas ?? {}).length) e.push('ofrenda.pistas: vacío');
  for (const k of ['palabra', 'despertar', 'disculpa', 'perdida', 'perdida_sin_monedas'] as const) need(`oso.caida.${k}`, t.oso?.caida?.[k]);
  return e;
}

let cache: Textos | null = null;

/** Textos validados. Lanza si el JSON está roto. */
export function textos(): Textos {
  if (!cache) {
    const t = raw as unknown as Textos;
    const errores = validarTextos(t);
    if (errores.length) throw new Error('textos.json inválido: ' + errores.join('; '));
    cache = t;
  }
  return cache;
}
