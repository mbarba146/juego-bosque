// Pruebas permanentes del validador: la pelea real (pasoCombate) se puede ganar y no se gana sin esquivar.
// Son rápidas a propósito (20 semillas); las mediciones largas no viven aquí (ver el informe del validador).
import { describe, expect, it } from 'vitest';
import { Bot, PERFILES, Rutina, jugarPelea, mejorasPorNiveles, type ResultadoPelea } from './bot';

const SEMILLAS = Array.from({ length: 20 }, (_, i) => i + 1);
const SIN = mejorasPorNiveles(0);

function mediana(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

// Con la suite entera en un equipo de 8 GB cada prueba de 20 peleas pasa de los 5 s por defecto.
describe('validador de la pelea', { timeout: 60000 }, () => {
  const perfecto: ResultadoPelea[] = SEMILLAS.map((s) => jugarPelea(new Bot(PERFILES.perfecto, s), SIN, s));

  it('el jugador perfecto sin mejoras gana al menos el 90 % de 20 semillas', () => {
    const victorias = perfecto.filter((r) => r.resultado === 'victoria').length;
    expect(victorias).toBeGreaterThanOrEqual(18);
  });

  it('el jugador bueno sin mejoras gana al menos 16 de 20 semillas', () => {
    const victorias = SEMILLAS.filter((s) => jugarPelea(new Bot(PERFILES.bueno, s), SIN, s).resultado === 'victoria').length;
    expect(victorias).toBeGreaterThanOrEqual(16);
  });

  it('el novato sin mejoras gana como mucho 9 de 20 semillas (tiene que costar)', () => {
    const victorias = SEMILLAS.filter((s) => jugarPelea(new Bot(PERFILES.novato, s), SIN, s).resultado === 'victoria').length;
    expect(victorias).toBeLessThanOrEqual(9);
  });

  const gana = (mk: (s: number) => Rutina | Bot, n: number): number =>
    SEMILLAS.filter((s) => jugarPelea(mk(s), mejorasPorNiveles(n), s).resultado === 'victoria').length;

  it('tanque (pegado, sin esquivar, curándose) sin mejoras no gana nunca', () => {
    expect(gana(() => new Rutina('tanque'), 0)).toBe(0);
  });

  it('tanque con 2 mejoras gana como mucho 2 de 20', () => {
    expect(gana(() => new Rutina('tanque'), 2)).toBeLessThanOrEqual(2);
  });

  it('quemarropa con 8 mejoras gana como mucho 2 de 20', () => {
    expect(gana(() => new Rutina('quemarropa'), 8)).toBeLessThanOrEqual(2);
  });

  it('tanque con 8 mejoras gana como mucho 14 de 20 (red contra regresiones)', () => {
    expect(gana(() => new Rutina('tanque'), 8)).toBeLessThanOrEqual(14);
  });

  it('el bueno con 8 mejoras gana al menos 18 de 20', () => {
    expect(gana((s) => new Bot(PERFILES.bueno, s), 8)).toBeGreaterThanOrEqual(18);
  });

  it('un bot que no esquiva nunca gana como mucho 1 de 20 semillas', () => {
    const victorias = SEMILLAS.filter((s) => jugarPelea(new Bot({ ...PERFILES.novato, error: 1 }, s), SIN, s).resultado === 'victoria').length;
    expect(victorias).toBeLessThanOrEqual(1);
  });

  it('la pelea ganada dura entre 45 y 150 s en la mediana (perfecto y bueno)', () => {
    const bueno = SEMILLAS.map((s) => jugarPelea(new Bot(PERFILES.bueno, s), SIN, s));
    for (const rs of [perfecto, bueno]) {
      const ganadas = rs.filter((r) => r.resultado === 'victoria').map((r) => r.tMs / 1000);
      expect(ganadas.length).toBeGreaterThan(0);
      expect(mediana(ganadas)).toBeGreaterThanOrEqual(45);
      expect(mediana(ganadas)).toBeLessThanOrEqual(150);
    }
  });

  it('un bot que no esquiva y solo dispara a quemarropa cae siempre', () => {
    for (const s of SEMILLAS) {
      const r = jugarPelea(new Rutina('quemarropa'), SIN, s);
      expect(r.resultado).toBe('caida');
    }
  });

  it('un bot quieto en la entrada que solo dispara nunca gana sin mejoras', () => {
    for (const s of SEMILLAS) {
      const r = jugarPelea(new Rutina('punto', { x: 0, y: 96 }), SIN, s);
      expect(r.resultado).not.toBe('victoria');
    }
  });

  it('el bot no lee el azar del juego: la misma semilla da la misma pelea', () => {
    const a = jugarPelea(new Bot(PERFILES.bueno, 5), SIN, 5);
    const b = jugarPelea(new Bot(PERFILES.bueno, 5), SIN, 5);
    expect(b).toEqual(a);
  });
});
