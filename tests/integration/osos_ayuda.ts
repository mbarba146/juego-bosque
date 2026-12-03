// Ayudas de las pruebas de los osos: un jugador que corre DENTRO de la página con el hook (como `jugarPlan`) y rueda los
// ataques del oso en la ventana de i-frames, dispara en sus ventanas, bebe frasco y recoge el botín.
import type { Page } from '@playwright/test';
import { datos } from './preparados';

export type Ayuda = 'rodar' | 'no_rodar';

export interface ResultadoPelea {
  pasos: number; modo: string; vida: number; vidaMinima: number; muertos: string[]; caidas: number; carne: number; golpes: number;
  /** Ataques que empezaron (el oso pasó a AVISO) y rodadas que dio el jugador. */
  ataques: number; rodadas: number;
}

/**
 * Pelea contra `rival` (deja solo a ese oso vivo) hasta que muera y se recoja su carne, hasta que el jugador caiga o hasta
 * `maxPasos`. Con `ayuda: 'no_rodar'` el jugador nunca rueda (para comprobar que el oso sí hace daño).
 */
export function pelear(page: Page, rival: string, maxPasos = 12000, ayuda: Ayuda = 'rodar'): Promise<ResultadoPelea> {
  return page.evaluate(({ A, costo, rival, maxPasos, ayuda, yMax }) => {
    const g = window.game!;
    const s = g.state as any;
    for (const o of s.monte.osos) if (o.id !== rival) { o.estado = 'MUERTO'; o.respawnT = 1e9; o.x = -500; o.y = -500; }
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
    const msParaGolpe = (o: any, j: any): number => {
      if (o.estado !== 'AVISO' && o.estado !== 'ACTIVO') return Infinity;
      const doble = o.golpeIdx === 1;
      const aviso = (b: number): number => (o.estado === 'AVISO' ? b - o.tEstado : 0);
      if (o.ataque === 'embestida') return aviso(doble ? A.embestida.doble.aviso_ms : A.embestida.aviso_ms) + (Math.max(0, dist(o, j) - 16) / A.embestida.vel_px_s) * 1000;
      if (o.ataque === 'zarpazo') return aviso(doble ? A.zarpazo.doble.aviso_ms : A.zarpazo.aviso_ms);
      // El salto cae al terminar el aviso más el vuelo; se rueda de lado (la rama de abajo usa dirAtaque, la del salto).
      if (o.ataque === 'salto') return o.estado === 'AVISO' ? A.salto.aviso_ms - o.tEstado + A.salto.vuelo_ms : A.salto.vuelo_ms - o.tEstado;
      return aviso(A.aplastar.aviso_ms);
    };
    const retro = (A.aplastar.pegado_px + A.zarpazo.usar_hasta_px) / 2;
    let vidaMinima = Infinity, golpes = 0, vidaPrev = s.monte.jugador.vida, n = 0, ataques = 0, rodadas = 0, estadoPrev = '';
    for (; n < maxPasos; n++) {
      if (s.mode !== 'play') break;
      const m = s.monte, j = m.jugador, o = m.osos.find((v: any) => v.id === rival);
      if (j.vida < vidaPrev - 0.5) golpes++;
      vidaPrev = j.vida;
      if (o.estado === 'AVISO' && estadoPrev !== 'AVISO') ataques++;
      estadoPrev = o.estado;
      vidaMinima = Math.min(vidaMinima, j.vida);
      if (o.estado === 'MUERTO' && m.botin.length === 0) break;
      let dx = 0, dy = 0, rodar = false, frasco = false, disparar = false;
      const ms = msParaGolpe(o, j);
      if (ayuda === 'rodar' && ms <= 210 && !j.rodando && j.rodadaRecMs <= 0 && j.stamina >= costo) {
        if (o.ataque === 'aplastar') { dx = j.x - o.x; dy = j.y - o.y; }
        else { const lado = o.dirAtaque.x * (j.y - o.y) - o.dirAtaque.y * (j.x - o.x) >= 0 ? 1 : -1; dx = -o.dirAtaque.y * lado; dy = o.dirAtaque.x * lado; }
        rodar = true;
      } else if (j.rodando || j.curaMs > 0) { /* quieto mientras rueda o bebe */ }
      else if (o.estado === 'MUERTO') {
        const b = m.botin[0], d = dist(b, j);
        if (d > 2) { dx = (b.x - j.x) / d; dy = (b.y - j.y) / d; }
      } else if (j.vida < 50 && j.frascos > 0 && j.rodadaRecMs <= 0 && !['AVISO', 'ACTIVO', 'ACECHO', 'ALERTA'].includes(o.estado)) frasco = true;
      else {
        const d = dist(o, j) || 1, hx = (o.x - j.x) / d, hy = (o.y - j.y) / d;
        if (['RECUPERACION', 'ATURDIDO', 'FURIA', 'RETIRADA'].includes(o.estado)) {
          disparar = j.cartuchos > 0;
          if (d > 22 || s.tick % 3 === 0) { dx = hx; dy = hy; }
        } else if (o.estado === 'AVISO' || o.estado === 'ACTIVO') { /* quieto hasta rodar */ }
        else if (d > 70) { dx = hx; dy = hy; }
        // Retrocede solo por debajo de `retro`: más cerca del pegado y aplasta; más lejos del alcance del zarpazo y el oso lo
        // persigue sin poder atacar hasta pasarse de su correa y volver a la guarida a curarse (el fallo que vio B0).
        else if (d < retro) { dx = -hx; dy = -hy; }
        else if (s.tick % 20 === 0) { dx = hx; dy = hy; }
      }
      // Dentro de la franja de los osos: pasado y_max el oso suelta al jugador (refugio) y la pelea no avanza.
      if (j.y > yMax - 10 && dy > 0) dy = 0;
      g.joystick(dx, dy);
      g.hold('Space', disparar);
      if (rodar) { g.press('ShiftLeft'); rodadas++; }
      if (frasco) g.press('KeyQ');
      g.step(1, false);
    }
    g.joystick(0, 0);
    g.hold('Space', false);
    g.step(1, true);
    const m = s.monte;
    return {
      pasos: n, modo: s.mode, vida: m.jugador.vida, vidaMinima, golpes, ataques, rodadas, caidas: m.caidas,
      muertos: m.osos.filter((v: any) => v.estado === 'MUERTO' && v.id === rival).map((v: any) => v.id),
      carne: s.carry.filter((i: string) => i === 'meat_bear').length,
    };
  }, { A: datos.osos.ataques, costo: datos.combate.jugador.rodada_costo, rival, maxPasos, ayuda, yMax: datos.osos.monte.franja_osos.y_max });
}
