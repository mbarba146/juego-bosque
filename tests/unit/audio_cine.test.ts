// Sonido de la película final: la tabla de timbres (marca de los planos → receta) y su conexión con el sintetizador del
// juego. Se usa el Sonido de verdad (src/ui/audio.ts) sobre un AudioContext falso que cuenta nodos, conexiones y rampas.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLANOS } from '../../src/cinematica/indice';
import { cargarSonidoCine, crearSonidoCine, recetaDe, type ConfigSonidoCine } from '../../src/ui/audio_cine';

const CFG: ConfigSonidoCine = cargarSonidoCine(JSON.parse(readFileSync('data/config.json', 'utf8')).audio.cine);
const copia = (): Record<string, any> => structuredClone(CFG) as Record<string, any>;

interface Nodo {
  tipo: string; salidas: Set<unknown>; desconectado: number; paradoEn: number; onended: (() => void) | null;
  gain: Param; frequency: Param; Q: Param;
}
interface Param { value: number; llamadas: [string, ...number[]][] }

/** AudioContext falso: cada create* cuenta; los parámetros guardan sus rampas; `acabar()` dispara onended de lo parado. */
function contextoFalso() {
  const nodos: Nodo[] = [];
  let buferes = 0;
  const param = (): Param => {
    const p: Param & Record<string, unknown> = { value: 0, llamadas: [] };
    for (const m of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'cancelScheduledValues']) {
      p[m] = (...a: number[]) => { p.llamadas.push([m, ...a]); };
    }
    return p;
  };
  const nodo = (tipo: string): Nodo => {
    const n = { tipo, salidas: new Set(), desconectado: 0, paradoEn: -1, onended: null, gain: param(), frequency: param(), Q: param() } as Nodo & Record<string, unknown>;
    n.connect = (d: unknown) => { n.salidas.add(d); return d; };
    n.disconnect = () => { n.salidas.clear(); n.desconectado++; };
    n.start = () => undefined;
    n.stop = (t: number) => { n.paradoEn = t; };
    nodos.push(n);
    return n;
  };
  const destination = { tipo: 'destino' };
  const ac = {
    currentTime: 10, sampleRate: 8000, state: 'running', destination, resume: async () => undefined,
    createGain: () => nodo('ganancia'), createOscillator: () => nodo('oscilador'),
    createBufferSource: () => nodo('fuente'), createBiquadFilter: () => nodo('filtro'),
    createBuffer: (_c: number, n: number) => { buferes++; const d = new Float32Array(n); return { length: n, getChannelData: () => d }; },
  };
  const acabar = (): void => { for (const n of nodos) if (n.paradoEn >= 0 && n.onended) n.onended(); };
  return { ac, nodos, destination, acabar, buferes: () => buferes };
}

/** El Sonido del juego (con su `out`) sobre el contexto falso, en silencio o no. */
async function sonidoDelJuego(muted: boolean, arrancado = true) {
  const f = contextoFalso();
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('window', { GAME_AUDIO: f.ac });
  const { Sonido } = await import('../../src/ui/audio');
  const s = new Sonido(0.5);
  s.muted = muted;
  if (arrancado) s.start();
  const out = f.nodos[0];
  return { ...f, s, out, nuevos: () => f.nodos.slice(arrancado ? 1 : 0) };
}

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

describe('tabla de timbres de la película', () => {
  it('cada marca que aparece en los planos tiene su receta (si aparece una sin receta, esta prueba falla)', () => {
    const ids = new Set(PLANOS.flatMap(p => (p.sonidos ?? []).map(m => m.id)));
    expect(ids.size).toBeGreaterThanOrEqual(3); // golpe, trato y disparo hoy
    for (const id of ids) expect(recetaDe(CFG, id), `la marca "${id}" no tiene receta en data/config.json`).not.toBeNull();
  });

  it('una marca desconocida no tiene receta, ni hereda claves del prototipo', () => {
    expect(recetaDe(CFG, 'campana')).toBeNull();
    expect(recetaDe(CFG, 'constructor')).toBeNull();
    expect(recetaDe(CFG, 'toString')).toBeNull();
  });

  it('el archivo real vale y una receta rota se rechaza al cargar', () => {
    const rota = (f: (c: Record<string, any>) => void): (() => unknown) => () => { const c = copia(); f(c); return cargarSonidoCine(c); };
    expect(rota(() => {})).not.toThrow();
    expect(rota(c => { c.marcas.golpe = []; })).toThrow(/golpe/);
    expect(rota(c => { c.marcas.golpe[0].vol = 0; })).toThrow(/vol/);
    expect(rota(c => { c.marcas.golpe[0].vol = 3; })).toThrow(/vol/);
    expect(rota(c => { c.marcas.disparo[0].ruido = 'peine'; })).toThrow(/ruido/);
    expect(rota(c => { c.marcas.trato[0].onda = 'ruidosa'; })).toThrow(/onda/);
    expect(rota(c => { c.marcas.trato[0].ruido = 'lowpass'; })).toThrow(/uno de los dos/);
    expect(rota(c => { c.rampa_ms = 0; })).toThrow(/rampa_ms/);
    expect(rota(c => { c.fondo.viento.rafaga = c.fondo.viento.vol; })).toThrow(/rafaga/);
    expect(rota(c => { delete c.fondo.lumbre; })).toThrow(/lumbre/);
  });
});

describe('sonido de la película con el sintetizador del juego', () => {
  it('en silencio no se crea ningún nodo: ni el fondo ni las marcas', async () => {
    const j = await sonidoDelJuego(true);
    const cine = crearSonidoCine(j.s, CFG);
    cine.empezar();
    for (const id of ['golpe', 'trato', 'disparo']) cine.marca(id);
    cine.terminar();
    expect(j.nuevos()).toEqual([]);
    expect(j.buferes()).toBe(0);
    expect(cine.oidas).toEqual([]);
  });

  it('con sonido, el fondo y cada marca salen por la ganancia del juego y nunca directo a los altavoces', async () => {
    const j = await sonidoDelJuego(false);
    const cine = crearSonidoCine(j.s, CFG);
    cine.empezar();
    const fondo = j.nuevos().length;
    expect(fondo).toBeGreaterThan(0);
    cine.marca('disparo');
    expect(j.nuevos().length).toBeGreaterThan(fondo);
    expect(cine.oidas).toEqual(['disparo']);
    const alJuego = j.nuevos().filter(n => n.salidas.has(j.out));
    expect(alJuego.length).toBe(1 + CFG.marcas.disparo.length); // la ganancia del fondo y la de cada capa
    expect(j.nuevos().some(n => n.salidas.has(j.destination))).toBe(false);
    expect(j.out.salidas.has(j.destination)).toBe(true); // y la del juego es la que llega a los altavoces
  });

  it('al terminar el fondo baja a 0 con una rampa corta, sus fuentes paran y todos los nodos se desconectan', async () => {
    const j = await sonidoDelJuego(false);
    const cine = crearSonidoCine(j.s, CFG);
    cine.empezar();
    cine.marca('golpe');
    cine.terminar();
    const maestro = j.nuevos().find(n => n.salidas.has(j.out) && n.gain.llamadas.some(l => l[0] === 'linearRampToValueAtTime' && l[1] === 0))!;
    expect(maestro).toBeDefined();
    const fin = 10 + CFG.rampa_ms / 1000;
    expect(maestro.gain.llamadas.at(-1)).toEqual(['linearRampToValueAtTime', 0, fin]);
    for (const n of j.nuevos().filter(n => n.tipo === 'fuente' || n.tipo === 'oscilador')) expect(n.paradoEn).toBeGreaterThan(10);
    j.acabar();
    expect(j.nuevos().filter(n => n.desconectado === 0)).toEqual([]);
  });

  it('silenciar a media película apaga el fondo y las marcas callan; al quitar el silencio el fondo vuelve', async () => {
    const j = await sonidoDelJuego(false);
    const cine = crearSonidoCine(j.s, CFG);
    cine.empezar();
    j.s.setMuted(true);
    const enSilencio = j.nuevos().length;
    expect(j.nuevos().some(n => n.gain.llamadas.some(l => l[0] === 'linearRampToValueAtTime' && l[1] === 0))).toBe(true);
    cine.marca('golpe');
    expect(j.nuevos().length).toBe(enSilencio);
    j.s.setMuted(false);
    expect(j.nuevos().length).toBeGreaterThan(enSilencio);
    cine.terminar();
    j.s.setMuted(true);
    const despues = j.nuevos().length;
    j.s.setMuted(false); // terminada, ya no sigue el silencio del juego
    expect(j.nuevos().length).toBe(despues);
  });

  it('si el contexto aparece a media película (el primer toque), la siguiente marca arranca también el fondo', async () => {
    const j = await sonidoDelJuego(false, false);
    const cine = crearSonidoCine(j.s, CFG);
    cine.empezar();
    expect(j.nodos).toEqual([]);
    j.s.start();
    cine.marca('trato');
    expect(cine.oidas).toEqual(['trato']);
    expect(j.nodos.filter(n => n.tipo === 'fuente' && n.salidas.size > 0).length).toBeGreaterThanOrEqual(2); // viento y lumbre
  });
});
