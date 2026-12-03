// La segunda carrera de la embestida doble (el cano: `embestida_doble`) solo sale si el jugador sigue a su alcance. Con
// "siempre" (R8e) la semilla 1 de J3 avisaba a 144 px y la 5 a 216 px tras el derrape: un aviso desde fuera de la pantalla.
import { describe, expect, it } from 'vitest';
import { crearCtx } from '../../../src/game/osos/campo';
import { empezarAviso } from '../../../src/game/osos/ataques_oso';
import type { GameEvent } from '../../../src/game/tipos';
import { colocar, data, inmortal, monteListo, paso, soloOso } from './ayuda_osos';

const MS = 1000 / 60;
const E = data.osos.ataques.embestida;

/** El cano embiste hacia la derecha; durante el derrape el jugador se pone a `dDerrape` px. Devuelve lo que pasa luego. */
function dobleCon(dDerrape: number) {
  // Dentro de su correa de punta a punta: si la carrera topa con la correa, frena y no hay segunda.
  const s = monteListo(110, 760);
  const o = soloOso(s, 'cano');
  colocar(s, o, 60, 760, 110, 760);
  o.furiaUsada = true; // la segunda carrera sale con "furia" y con "siempre"
  inmortal(s);
  empezarAviso(crearCtx(s, data, MS), o, 'embestida', 0);
  const evs: GameEvent[] = [];
  let enDerrape = false;
  for (let i = 0; i < 400 && s.mode === 'play'; i++) {
    if (o.dobleEnCurso && o.estado === 'RECUPERACION') {
      enDerrape = true;
      const x = o.x - dDerrape;
      s.player.x = x; s.monte.jugador.x = x; s.player.y = o.y; s.monte.jugador.y = o.y;
    }
    evs.push(...paso(s));
    if (enDerrape && !o.dobleEnCurso) break;
  }
  return { s, o, enDerrape, avisos: evs.filter(e => e.t === 'oso_aviso') as Array<{ ms: number }> };
}

describe('segunda carrera de la embestida doble', () => {
  it('con el jugador a su alcance tras el derrape, sale la segunda carrera con su aviso', () => {
    const r = dobleCon(E.usar_hasta_px - 20);
    expect(r.enDerrape).toBe(true);
    expect(r.o.estado).toBe('AVISO');
    expect(r.o.golpeIdx).toBe(1);
    expect(r.avisos.at(-1)?.ms).toBe(E.doble.aviso_ms);
  });
  it('con el jugador fuera de su alcance no avisa: queda como embestida sencilla y suelta la ficha', () => {
    const r = dobleCon(E.usar_hasta_px + 40);
    expect(r.enDerrape).toBe(true);
    expect(r.avisos).toHaveLength(0);
    expect(r.o.estado).toBe('RECUPERACION');
    expect(r.o.durMs + E.doble.derrape_ms).toBe(E.recuperacion_ms);
    expect(r.s.monte.ficha).toBeNull();
  });
});
