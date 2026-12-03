import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate } from '../../../src/game/combate/combate';
import { empujarHist } from '../../../src/game/combate/seleccion';

type Rec = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Copia profunda del JSON real con una rotura aplicada. */
function roto(mod: (d: Rec) => void): unknown {
  const d = JSON.parse(JSON.stringify(datos));
  mod(d);
  return d;
}
const ataque = (d: Rec, id: string): Rec => d.jefe.fases.flatMap((f: Rec) => f.ataques).find((a: Rec) => a.id === id);

describe('cargarConfig con un JSON roto', () => {
  it('acepta el JSON real', () => {
    expect(() => cargarConfig(datos)).not.toThrow();
  });

  it('un id de ataque que no existe en el código', () => {
    expect(() => cargarConfig(roto((d) => { d.jefe.fases[0].ataques[0].id = 'abrazo_fantasma'; }))).toThrow(/abrazo_fantasma/);
  });

  it('un id repetido entre fases', () => {
    expect(() => cargarConfig(roto((d) => { d.jefe.fases[1].ataques[0].id = 'abrazo'; }))).toThrow(/abrazo/);
  });

  for (const [id, campo] of [
    ['abrazo', 'radio_px'],
    ['abrazo', 'angulo_grados'],
    ['cobija', 'separacion_px'],
    ['raices', 'detras_del_jugador_px'],
    ['pinos', 'cantidad'],
    ['conejos', 'zigzag_px'],
    ['venados', 'hueco_px'],
    ['jabali', 'velocidad_px_s'],
  ] as const) {
    it(`falta area.${campo} de ${id}`, () => {
      expect(() => cargarConfig(roto((d) => { delete ataque(d, id).area[campo]; }))).toThrow(new RegExp(`${id}.*area\.${campo}`));
    });
  }

  it('falta un campo de efecto de la cobija', () => {
    expect(() => cargarConfig(roto((d) => { delete ataque(d, 'cobija').efecto.adormece_tras_ms; }))).toThrow(/cobija.*efecto\.adormece_tras_ms/);
  });

  it('falta un campo propio del ataque (golpes del conteo, rodada del espejo, dano)', () => {
    expect(() => cargarConfig(roto((d) => { delete ataque(d, 'conteo').compas_ms; }))).toThrow(/conteo.*compas_ms/);
    expect(() => cargarConfig(roto((d) => { delete ataque(d, 'espejo_rodada').rodada_px; }))).toThrow(/espejo_rodada.*rodada_px/);
    expect(() => cargarConfig(roto((d) => { delete ataque(d, 'zarpazo_oso').dano; }))).toThrow(/ataques\[\d+\]\.dano/);
  });

  it('un campo de area con texto en vez de número', () => {
    expect(() => cargarConfig(roto((d) => { ataque(d, 'silla').area.radio_px = 'grande'; }))).toThrow(/silla.*area\.radio_px/);
  });

  it('aviso menor de 500 ms', () => {
    expect(() => cargarConfig(roto((d) => { ataque(d, 'pinos').telegraph_ms = 499; }))).toThrow(/pinos.*telegraph_ms/);
  });

  it('hasta_vida que no decrece entre fases', () => {
    expect(() => cargarConfig(roto((d) => { d.jefe.fases[1].hasta_vida = d.jefe.fases[0].hasta_vida; }))).toThrow(/hasta_vida/);
    expect(() => cargarConfig(roto((d) => { d.jefe.fases[2].hasta_vida = d.jefe.fases[1].hasta_vida + 5; }))).toThrow(/hasta_vida/);
  });

  it('postura: mult_al_golpear_jugador fuera de 0..1 o ausente, y solo_en_recuperacion que no es booleano', () => {
    expect(() => cargarConfig(roto((d) => { delete d.jefe.postura.mult_al_golpear_jugador; }))).toThrow(/mult_al_golpear_jugador/);
    expect(() => cargarConfig(roto((d) => { d.jefe.postura.mult_al_golpear_jugador = 1.5; }))).toThrow(/mult_al_golpear_jugador/);
    expect(() => cargarConfig(roto((d) => { d.jefe.postura.mult_al_golpear_jugador = -0.1; }))).toThrow(/mult_al_golpear_jugador/);
    expect(() => cargarConfig(roto((d) => { delete d.jefe.postura.solo_en_recuperacion; }))).toThrow(/solo_en_recuperacion/);
    expect(() => cargarConfig(roto((d) => { d.jefe.postura.solo_en_recuperacion = 1; }))).toThrow(/solo_en_recuperacion/);
  });

  it('i-frames con desde mayor que hasta, o fuera de la rodada', () => {
    expect(() => cargarConfig(roto((d) => { d.jugador.rodada_iframes_desde_ms = 380; }))).toThrow(/iframes/);
    expect(() => cargarConfig(roto((d) => { d.jugador.rodada_iframes_hasta_ms = 900; }))).toThrow(/iframes/);
  });

  it('la fase 3 debe tener exactamente un ataque reactivo', () => {
    expect(() => cargarConfig(roto((d) => { delete ataque(d, 'contra_espejo').reactivo; }))).toThrow(/reactivo/);
    expect(() => cargarConfig(roto((d) => { ataque(d, 'hachazo').reactivo = true; }))).toThrow(/reactivo/);
    expect(() => cargarConfig(roto((d) => { ataque(d, 'abrazo').reactivo = true; }))).toThrow(/reactivo/);
  });

  it('recarga, retroceso y rodada deben ser mayores que 0', () => {
    expect(() => cargarConfig(roto((d) => { d.escopeta.recarga_ms = 0; }))).toThrow(/recarga_ms/);
    expect(() => cargarConfig(roto((d) => { d.escopeta.retroceso_ms = 0; }))).toThrow(/retroceso_ms/);
    expect(() => cargarConfig(roto((d) => { d.jugador.rodada_duracion_ms = 0; }))).toThrow(/rodada_duracion_ms/);
  });

  it('caída de daño invertida', () => {
    expect(() => cargarConfig(roto((d) => { d.escopeta.dano_pleno_hasta_px = 200; }))).toThrow(/dano_/);
  });

  it('antispam menor que 1 y fase sin ataques elegibles', () => {
    expect(() => cargarConfig(roto((d) => { d.jefe.antispam.max_repeticiones_seguidas = 0; }))).toThrow(/max_repeticiones_seguidas/);
    expect(() => cargarConfig(roto((d) => { for (const a of d.jefe.fases[0].ataques) a.peso = 0; }))).toThrow(/peso/);
  });
});

describe('historial y mejoras', () => {
  it('el historial se acota a max_repeticiones_seguidas', () => {
    const h: string[] = [];
    for (const id of ['a', 'b', 'c', 'd', 'e']) empujarHist(h, id, 3);
    expect(h).toEqual(['c', 'd', 'e']);
    const g: string[] = [];
    for (const id of ['a', 'b', 'c']) empujarHist(g, id, 1);
    expect(g).toEqual(['c']);
  });

  const cfg = cargarConfig(datos);
  it('las mejoras se acotan a 0..niveles y a enteros', () => {
    const tope = crearCombate(cfg, { vida: 2, dano: 2, recarga: 2, frascos: 2 }, 1);
    const alto = crearCombate(cfg, { vida: 99, dano: 99, recarga: 99, frascos: 99 }, 1);
    expect(alto.jugador.vidaMax).toBe(tope.jugador.vidaMax);
    expect(alto.jugador.frascos).toBe(tope.jugador.frascos);
    expect(alto.multDano).toBe(tope.multDano);
    expect(alto.multRecarga).toBe(tope.multRecarga);
    const base = crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 1);
    const neg = crearCombate(cfg, { vida: -3, dano: Number.NaN, recarga: -1, frascos: -9 }, 1);
    expect(neg.jugador.vidaMax).toBe(base.jugador.vidaMax);
    expect(neg.jugador.frascos).toBe(base.jugador.frascos);
    expect(neg.multDano).toBe(base.multDano);
    expect(neg.multRecarga).toBe(base.multRecarga);
    const frac = crearCombate(cfg, { vida: 1.9, dano: 0, recarga: 0, frascos: 0 }, 1);
    expect(frac.jugador.vidaMax).toBe(base.jugador.vidaMax + cfg.mejoras.vida.por_nivel);
  });

  it('crearCombate inicializa ext', () => {
    expect(crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 1).jefe.ext).toBeDefined();
  });
  it('ningún aviso de ataque queda bajo 500 ms (telegraph, giro del jabalí, compás del conteo, viento)', () => {
    const MIN = 500;
    for (const f of datos.jefe.fases) for (const a of f.ataques as Rec[]) {
      expect(a.telegraph_ms, `${a.id}.telegraph_ms`).toBeGreaterThanOrEqual(MIN);
      if ('giro_aviso_ms' in a) expect(a.giro_aviso_ms, `${a.id}.giro_aviso_ms`).toBeGreaterThanOrEqual(MIN);
      if ('compas_ms' in a) expect(a.compas_ms - a.activo_ms, `${a.id}.compas`).toBeGreaterThanOrEqual(MIN);
    }
    expect(datos.jefe.viento.aviso_ms).toBeGreaterThanOrEqual(MIN);
    expect(() => cargarConfig(roto((d) => { ataque(d, 'jabali').giro_aviso_ms = 499; }))).toThrow(/jabali.*giro_aviso_ms/);
    expect(() => cargarConfig(roto((d) => { const c = ataque(d, 'conteo'); c.compas_ms = c.activo_ms + 499; }))).toThrow(/conteo.*compas_ms/);
    expect(() => cargarConfig(roto((d) => { d.jefe.viento.aviso_ms = 499; }))).toThrow(/viento\.aviso_ms/);
  });

  it('arena sin sólidos: acepta tocones vacíos y exige el bloque de rendición bien formado', () => {
    expect(() => cargarConfig(roto((d) => { d.arena.tocones = []; }))).not.toThrow();
    expect(() => cargarConfig(roto((d) => { delete d.arena.tocones; }))).toThrow(/tocones/);
    expect(() => cargarConfig(roto((d) => { delete d.jefe.rendicion; }))).toThrow(/rendicion/);
    expect(() => cargarConfig(roto((d) => { d.jefe.rendicion.lineas = 0; }))).toThrow(/lineas/);
    expect(() => cargarConfig(roto((d) => { d.jefe.rendicion.lineas = 2.5; }))).toThrow(/lineas/);
    expect(() => cargarConfig(roto((d) => { d.jefe.rendicion.linea_cada_ms = 0; }))).toThrow(/linea_cada_ms/);
    expect(() => cargarConfig(roto((d) => { d.jefe.rendicion.vel_mult = -1; }))).toThrow(/vel_mult/);
  });

  it('combos.silla_fuerza debe ser un ataque de la fase 1', () => {
    expect(() => cargarConfig(roto((d) => { d.jefe.combos.silla_fuerza = 'pinos'; }))).toThrow(/silla_fuerza/);
    expect(() => cargarConfig(roto((d) => { delete d.jefe.combos.silla_a_abrazo_si_cerca_cerco_px; }))).toThrow(/cerco_px/);
  });
});
