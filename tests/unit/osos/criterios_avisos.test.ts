// Criterios J2, J3 y J4 de osos-v3 §15: cada golpe con su aviso, la distancia al avisar y la ficha de ataque, con los
// tres osos en pelea (con el salto de R8e). Recorren las semillas 1 a 20: una regla de justicia no puede depender del azar
// de una partida.
import { describe, expect, it } from 'vitest';
import { acechar, avanzar, inmortal, monteListo, type Registro } from './ayuda_osos';

const MS = 1000 / 60;
const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);

function peleaDeTres(semilla: number, pasos: number): { log: Registro[]; maxEnAtaque: number } {
  const s = monteListo(160, 790, semilla);
  inmortal(s);
  for (const o of s.monte.osos) acechar(o, 'zarpazo', 300);
  const log: Registro[] = [];
  let maxEnAtaque = 0;
  for (let i = 0; i < pasos; i++) {
    avanzar(s, 1, { dx: Math.sin(i / 53) * 0.4, dy: 0 }, log);
    const n = s.monte.osos.filter(o => o.estado === 'AVISO' || o.estado === 'ACTIVO').length;
    maxEnAtaque = Math.max(maxEnAtaque, n);
  }
  return { log, maxEnAtaque };
}

describe.each(SEMILLAS)('J2, J3 y J4 con los tres osos en pelea, semilla %i', semilla => {
  const { log, maxEnAtaque } = peleaDeTres(semilla, 10000);

  it('J2: ningún golpe sin su aviso, del mismo oso, al menos aviso_ms antes', () => {
    const golpes = log.filter(r => r.e.t === 'golpe_jugador');
    // Sin golpes de más de un oso la prueba no probaría la pelea de tres.
    expect(golpes.length).toBeGreaterThan(3);
    expect(new Set(golpes.map(g => (g.e as { deOso?: string }).deOso)).size).toBeGreaterThan(1);
    for (const g of golpes) {
      const { ataque, deOso } = g.e as { ataque: string; deOso?: string };
      expect(deOso, 'el golpe dice qué oso lo dio').toBeDefined();
      // Su aviso es el último que salió ANTES del golpe en el registro, no el último de su paso: el primer zarpazo del cano
      // puede pegar en el mismo paso en que avisa el segundo (semilla 4, paso 3016), y ese aviso es posterior al golpe.
      const aviso = log.slice(0, log.indexOf(g)).reverse().find(r => r.e.t === 'oso_aviso'
        && (r.e as { ataque: string }).ataque === ataque && (r.e as { oso: string }).oso === deOso);
      expect(aviso, `aviso previo de ${ataque} de ${deOso}`).toBeDefined();
      const ms = (aviso!.e as { ms: number }).ms;
      expect((g.paso - aviso!.paso) * MS, `${deOso} ${ataque} en el paso ${g.paso}`).toBeGreaterThanOrEqual(ms - MS);
    }
  });
  it('J3: al empezar un aviso el oso está a 140 px del jugador o menos', () => {
    const avisos = log.filter(r => r.e.t === 'oso_aviso');
    expect(avisos.length).toBeGreaterThan(10);
    for (const a of avisos) expect(a.dist).toBeLessThanOrEqual(140);
  });
  it('el salto (R8e) entra en la pelea, avisado y con golpes: J2–J4 lo cubren', () => {
    const saltos = log.filter(r => r.e.t === 'oso_aviso' && (r.e as { ataque: string }).ataque === 'salto');
    expect(saltos.length).toBeGreaterThan(0);
    expect(log.some(r => r.e.t === 'golpe_jugador' && (r.e as { ataque: string }).ataque === 'salto')).toBe(true);
  });
  it('J4: nunca dos osos en AVISO o ACTIVO a la vez (10 000 pasos)', () => {
    expect(maxEnAtaque).toBe(1);
  });
});
