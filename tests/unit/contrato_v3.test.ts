// Contrato de la vuelta 3: configuración de los osos, estado inicial y compras de la escopeta y del paso a la zona 5.
import { describe, expect, it } from 'vitest';
import ososJson from '../../data/osos.json';
import { cargarConfigOsos } from '../../src/game/osos/config';
import { crearMonte, enMonte } from '../../src/game/osos/monte';
import { isAvailable } from '../../src/game/mejoras';
import { newState } from '../../src/game/estado';
import { data, emptyState } from './ayuda';

const clon = (): Record<string, any> => JSON.parse(JSON.stringify(ososJson));
const quitar = (ruta: string): Record<string, any> => {
  const j = clon();
  const partes = ruta.split('.');
  let o = j;
  for (const p of partes.slice(0, -1)) o = o[p];
  delete o[partes[partes.length - 1]];
  return j;
};

describe('cargarConfigOsos', () => {
  it('acepta data/osos.json tal cual', () => {
    expect(cargarConfigOsos(ososJson).individuos.map(i => i.id)).toEqual(['pardo_a', 'pardo_b', 'cano']);
  });

  it.each([
    ['monte.histeresis_px'],
    ['monte.franja_osos.y_max'],
    ['caida.tope_monedas'],
    ['ventisca.calma_s'],
    ['tipos.pardo.piel_mult'],
    ['tipos.cano.vida'],
    ['tipos.cano.pausa_deambular_ms'],
    ['ataques.embestida.doble.derrape_ms'],
    ['ataques.aplastar.dano.cano'],
    ['sonido.silencio_px'],
    ['monte.margen_lateral_px'],
    ['monte.aviso_entrada_ms'],
    ['ataques.aplastar.forzado_px'],
    ['acecho.reintento_ms'],
    ['acecho.orbita_mult'],
  ])('si falta %s, el error nombra el campo', ruta => {
    const campo = ruta.split('.').slice(-1)[0];
    expect(() => cargarConfigOsos(quitar(ruta))).toThrowError(new RegExp(campo));
  });

  it('rechaza un número que no es finito y un bloque que falta', () => {
    const j = clon();
    j.ataques.zarpazo.dano = null;
    expect(() => cargarConfigOsos(j)).toThrowError(/zarpazo\.dano/);
    j.ataques.zarpazo.dano = Infinity;
    expect(() => cargarConfigOsos(j)).toThrowError(/zarpazo\.dano/);
    expect(() => cargarConfigOsos(quitar('ataques'))).toThrowError(/ataques/);
    expect(() => cargarConfigOsos(null)).toThrowError(/raíz/);
  });

  it.each([
    ['ataques.zarpazo.activo_ms', 0],
    ['ataques.embestida.vel_px_s', -3],
    ['tipos.pardo.vida', 0],
    ['tipos.cano.correa_px', 0],
    ['monte.tronco_radio_px', 0],
    ['acecho.reintento_ms', 0],
    ['ventisca.racha_s', 0],
    ['ataques.aplastar.empuje_px', -1],
  ])('no acepta %s con el valor %s (dividiría entre 0 o iría al revés)', (ruta, valor) => {
    const j = clon();
    const partes = ruta.split('.');
    let o = j;
    for (const p of partes.slice(0, -1)) o = o[p];
    o[partes[partes.length - 1]] = valor;
    expect(() => cargarConfigOsos(j)).toThrowError(new RegExp(partes[partes.length - 1]));
  });

  it('acepta los campos que sí pueden valer 0 o ser negativos', () => {
    const j = clon();
    j.ataques.aplastar.derribo_ms = 0;
    j.ventisca.empuje_px_s = 0;
    j.monte.tronco_dy = -4;
    expect(() => cargarConfigOsos(j)).not.toThrow();
  });

  it('rechaza ids repetidos', () => {
    const j = clon();
    j.individuos[1].id = j.individuos[0].id;
    expect(() => cargarConfigOsos(j)).toThrowError(/ids repetidos/);
  });

  it('comprueba que la zona exista en el balance cuando se le dan las zonas', () => {
    const zonas = Object.keys(data.balance.zones);
    expect(() => cargarConfigOsos(ososJson, zonas)).not.toThrow();
    const j = clon();
    j.zona = 9;
    expect(() => cargarConfigOsos(j, zonas)).toThrowError(/zona 9/);
    expect(() => cargarConfigOsos(j)).not.toThrow();
  });

  it('rechaza un individuo con un valor fuera de lo permitido', () => {
    const j = clon();
    j.individuos[1].zarpazo_doble = 'a veces';
    expect(() => cargarConfigOsos(j)).toThrowError(/zarpazo_doble/);
  });
});

describe('newState en la vuelta 3', () => {
  const s = newState(data, 11);

  it('coloca los 4 árboles antiguos en landmarks.antiguos y ninguno más en la zona 5', () => {
    const z5 = s.trees.filter(t => t.zone === 5);
    expect(z5).toHaveLength(4);
    expect(z5.every(t => t.kind === 'ancient')).toBe(true);
    expect(z5.map(t => [t.x, t.y])).toEqual(data.layout.landmarks.antiguos);
  });

  it('no crea osos: la zona 5 no tiene animales y ninguno es un oso', () => {
    expect(s.animals.filter(a => a.zone === 5)).toHaveLength(0);
    expect(s.animals.some(a => a.kind === 'bear')).toBe(false);
  });

  it('pone 5 jabalíes en la zona 4', () => {
    expect(s.animals.filter(a => a.zone === 4 && a.kind === 'boar')).toHaveLength(5);
  });

  it('arma el monte inicial: jugador lleno, 3 osos en su guarida sin pelear, ventisca en calma, contadores en 0', () => {
    const m = s.monte;
    expect(m).toEqual(crearMonte(data));
    expect(m.dentro).toBe(false);
    expect(m.jugador.vida).toBe(data.combate.jugador.vida);
    expect(m.jugador.vidaMax).toBe(data.combate.jugador.vida);
    expect(m.jugador.frascos).toBe(data.combate.jugador.frascos);
    expect(m.jugador.cartuchos).toBe(data.combate.escopeta.capacidad);
    expect(m.ficha).toBeNull();
    expect(m.ventisca.fase).toBe('calma');
    expect([m.caidas, m.monedasPerdidas, m.botin.length, m.caidoMs]).toEqual([0, 0, 0, 0]);
    expect(m.entradaVista).toBe(false);
    expect(m.osos.map(o => [o.id, o.estado, o.x, o.y, o.vida])).toEqual(
      data.osos.individuos.map(i => [i.id, 'DEAMBULAR', i.guarida[0], i.guarida[1], data.osos.tipos[i.tipo].vida]),
    );
  });

});

describe('enMonte (histéresis)', () => {
  const con = (y: number, dentro: boolean, escopeta = true) => {
    const s = emptyState();
    if (escopeta) s.upgrades.bought.push('escopeta');
    s.player.y = y;
    s.monte.dentro = dentro;
    return enMonte(s, data);
  };
  const ymax = data.balance.zones.zone_5.y_max;
  const h = data.osos.monte.histeresis_px;

  it('entra al cruzar el borde sur de la zona 5 y sale 24 px más abajo', () => {
    expect(con(ymax + 1, false)).toBe(false);
    expect(con(ymax - 1, false)).toBe(true);
    expect(con(ymax + h - 1, true)).toBe(true);
    expect(con(ymax + h + 1, true)).toBe(false);
  });

  it('sin escopeta nunca está en el monte', () => {
    expect(con(ymax - 100, false, false)).toBe(false);
    expect(con(ymax - 100, true, false)).toBe(false);
  });
});

describe('compras de la escopeta y del paso a la zona 5', () => {
  const up = (id: string) => data.balance.upgrades.find(u => u.id === id)!;
  const lee = (s: ReturnType<typeof emptyState>, hasta: number): void => {
    s.cards.found = Array.from({ length: hasta }, (_, i) => i + 1);
    s.cards.open = null;
  };

  it('la escopeta es de la zona 4, cuesta 1500 monedas y pide hacha de acero, carretero y la carta 12', () => {
    const e = up('escopeta');
    expect([e.zone, e.coins, e.requires, e.requires_card]).toEqual([4, 1500, ['hacha_acero', 'carretero'], 12]);
    expect(up('camino_z5').requires).toContain('escopeta');
  });

  it('no se puede comprar sin sus requisitos', () => {
    const s = emptyState();
    expect(isAvailable(s, up('escopeta'))).toBe(false);
    s.upgrades.bought.push('hacha_acero');
    expect(isAvailable(s, up('escopeta'))).toBe(false);
    s.upgrades.bought.push('carretero');
    expect(isAvailable(s, up('escopeta'))).toBe(false); // falta leer la carta 12
    lee(s, 11);
    expect(isAvailable(s, up('escopeta'))).toBe(false);
    lee(s, 12);
    expect(isAvailable(s, up('escopeta'))).toBe(true);
  });

  it('el paso a la zona 5 no se puede comprar sin escopeta', () => {
    const s = emptyState();
    s.upgrades.bought.push('hacha_acero', 'carretero');
    lee(s, 12);
    expect(isAvailable(s, up('camino_z5'))).toBe(false);
    s.upgrades.bought.push('escopeta');
    expect(isAvailable(s, up('camino_z5'))).toBe(true);
  });
});
