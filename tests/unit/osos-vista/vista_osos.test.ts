import { describe, expect, it, vi } from 'vitest';

// Phaser necesita `window`: la vista solo usa sus constantes de mezcla de color.
vi.mock('phaser', () => ({ TintModes: { FILL: 1, MULTIPLY: 0 } }));

import type { EstadoOso, EventoMonte } from '../../../src/game/osos/tipos';
import { crearMonte } from '../../../src/game/osos/monte';
import { VistaOsos } from '../../../src/render/osos/vista_osos';
import { claveSombra, LADO_AVISO } from '../../../src/render/osos/registro';
import { claveOso } from '../../../src/render/osos/sprites_oso';
import { data } from '../ayuda';
import { EscenaFalsa } from './escena_falsa';

function montar(): { escena: EscenaFalsa; vista: VistaOsos; temblores: Array<[number, number]> } {
  const escena = new EscenaFalsa();
  const temblores: Array<[number, number]> = [];
  const vista = new VistaOsos(escena.comoEscena, { cfg: data.osos, combate: data.combate, temblor: (ms, f) => temblores.push([ms, f]) });
  return { escena, vista, temblores };
}

const forma = { tipo: 'cono', x: 84, y: 842, dir: { x: 1, y: 0 }, radio: 32, grados: 110 } as const;
const BARRA = 700_000;

describe('VistaOsos: reservas fijas', () => {
  it('no crea texturas ni imágenes después del primer sync, tras 600 cuadros con todos los estados y eventos', () => {
    const { escena, vista } = montar();
    const m = crearMonte(data);
    vista.sync(m, 0);
    const antes = [...escena.textures.getTextureKeys()].sort();
    const imgsAntes = escena.imagenes.length;
    const estados: EstadoOso[] = ['DEAMBULAR', 'ALERTA', 'ACECHO', 'AVISO', 'ACTIVO', 'RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA', 'VOLVER', 'MUERTO'];
    for (let i = 0; i < 600; i++) {
      m.osos.forEach((o, k) => {
        o.estado = estados[(i + k * 3) % estados.length];
        o.ataque = (['zarpazo', 'embestida', 'aplastar', 'salto'] as const)[i % 4];
        o.tEstado = (i * 16) % 900;
        o.fijado = i % 2 === 0;
      });
      m.jugador.rodando = i % 7 === 0; m.jugador.tRodada = (i * 16) % 400; m.jugador.x = 150 + (i % 40); m.jugador.y = 880;
      const ev: EventoMonte[] = [];
      if (i % 10 === 0) ev.push({ t: 'oso_aviso', oso: 'pardo_a', ataque: 'zarpazo', forma, ms: 550 });
      if (i % 10 === 1) ev.push({ t: 'oso_activo', oso: 'pardo_a', ataque: 'zarpazo', x: 84, y: 842, dir: { x: 1, y: 0 }, golpe: 0 });
      if (i % 10 === 2) ev.push({ t: 'oso_golpeado', oso: 'pardo_b', x: 286, y: 790, abierto: i % 20 === 2, dano: 4 });
      if (i % 10 === 3) ev.push({ t: 'oso_choque', oso: 'pardo_a', x: 40, y: 880, contraArbol: true });
      if (i % 10 === 4) ev.push({ t: 'disparo', x: 150, y: 880, dir: { x: 0, y: -1 }, cartuchos: 1 });
      vista.sync(m, i * 16, ev);
    }
    expect([...escena.textures.getTextureKeys()].sort()).toEqual(antes);
    expect(escena.imagenes.length).toBe(imgsAntes);
  });

  it('el aviso aparece con oso_aviso y se quita al salir de AVISO y ACTIVO', () => {
    const { escena, vista } = montar();
    const m = crearMonte(data);
    const aviso = escena.imagenes.find(i => i.texture === 'osos_aviso')!;
    m.osos[0].estado = 'AVISO'; m.osos[0].ataque = 'zarpazo'; m.osos[0].tEstado = 200;
    vista.sync(m, 0, [{ t: 'oso_aviso', oso: 'pardo_a', ataque: 'zarpazo', forma, ms: 550 }]);
    expect(aviso.visible).toBe(true);
    m.osos[0].estado = 'RECUPERACION';
    vista.sync(m, 16);
    expect(aviso.visible).toBe(false);
  });

  it('salto: el aviso se pinta centrado en el punto de caída, no en el oso, y en el vuelo el oso sube sobre su sombra', () => {
    const { escena, vista } = montar();
    const m = crearMonte(data);
    const S = data.osos.ataques.salto;
    const o = m.osos[0];
    const caida = { tipo: 'circulo', x: o.x + 50, y: o.y - 20, radio: S.radio_px.pardo } as const;
    o.estado = 'AVISO'; o.ataque = 'salto'; o.tEstado = 100;
    vista.sync(m, 0, [{ t: 'oso_aviso', oso: 'pardo_a', ataque: 'salto', forma: caida, ms: S.aviso_ms }]);
    const aviso = escena.imagenes.find(i => i.texture === 'osos_aviso')!;
    expect([aviso.visible, aviso.x, aviso.y]).toEqual([true, Math.round(caida.x - LADO_AVISO / 2), Math.round(caida.y - LADO_AVISO / 2)]);
    expect(escena.imagenes.some(i => i.visible && i.texture === claveOso('claro', 'aviso_salto'))).toBe(true);
    o.estado = 'ACTIVO'; o.tEstado = S.vuelo_ms / 2;
    vista.sync(m, 16);
    const cuerpo = escena.imagenes.find(i => i.visible && i.texture === claveOso('claro', 'salto'))!;
    const sombra = escena.imagenes.find(i => i.visible && i.texture === claveSombra(28) && i.x === cuerpo.x)!;
    expect(sombra.y - cuerpo.y).toBe(S.alto_px);
    expect(aviso.visible).toBe(true);
  });

  it('la caída del salto pide un temblor de 140 ms; acabar otro ataque, no', () => {
    const { vista, temblores } = montar();
    const m = crearMonte(data);
    vista.sync(m, 0, [{ t: 'oso_recuperacion', oso: 'pardo_b', ataque: 'zarpazo' }]);
    expect(temblores).toEqual([]);
    vista.sync(m, 16, [{ t: 'oso_recuperacion', oso: 'pardo_b', ataque: 'salto' }]);
    expect(temblores.map(t => t[0])).toEqual([140]);
  });

  it('la barra del oso aparece al rugir y se va 3 s después de soltar la pelea', () => {
    const { escena, vista } = montar();
    const m = crearMonte(data);
    const visibles = (): number => escena.imagenes.filter(i => i.texture === 'osos_px' && i.visible && i.depth === BARRA).length;
    m.osos[0].estado = 'ALERTA';
    vista.sync(m, 0);
    expect(visibles()).toBe(1);
    m.osos[0].estado = 'VOLVER';
    vista.sync(m, 2500);
    expect(visibles()).toBe(1);
    vista.sync(m, 3100);
    expect(visibles()).toBe(0);
  });

  it('el choque contra el árbol pide temblor de 120 ms y el golpe al jugador, de 140 ms', () => {
    const { vista, temblores } = montar();
    const m = crearMonte(data);
    vista.sync(m, 0, [
      { t: 'oso_choque', oso: 'cano', x: 44, y: 700, contraArbol: true },
      { t: 'golpe_jugador', x: 1, y: 1, dano: 22, ataque: 'zarpazo' },
    ]);
    expect(temblores.map(t => t[0])).toEqual([120, 140]);
  });

  it('con movimiento reducido no hay temblor', () => {
    const escena = new EscenaFalsa();
    const temblores: number[] = [];
    const vista = new VistaOsos(escena.comoEscena, { cfg: data.osos, combate: data.combate, reducirMovimiento: true, temblor: ms => temblores.push(ms) });
    vista.sync(crearMonte(data), 0, [{ t: 'oso_choque', oso: 'cano', x: 44, y: 700, contraArbol: true }]);
    expect(temblores).toEqual([]);
  });

  it('es determinista: dos vistas con las mismas entradas dejan las mismas imágenes', () => {
    const correr = (): string => {
      const { escena, vista } = montar();
      const m = crearMonte(data);
      m.osos[2].estado = 'ACTIVO'; m.osos[2].ataque = 'aplastar';
      for (let i = 0; i < 90; i++) {
        const ev: EventoMonte[] = i === 5 ? [{ t: 'oso_activo', oso: 'cano', ataque: 'aplastar', x: 96, y: 716, dir: { x: 0, y: 1 }, golpe: 0 }] : [];
        vista.sync(m, i * 16, ev);
      }
      return JSON.stringify(escena.imagenes.map(i => [i.texture, i.frame, i.x, i.y, i.visible]));
    };
    expect(correr()).toBe(correr());
  });
});
