// bug-arena-dash-desaparece: rodando mucho en la pelea del jefe, la caché de texturas de los avisos borraba la textura
// del charco de la manta mientras el charco seguía en el suelo. Phaser lanza al dibujar una imagen con la textura
// borrada y el bucle de cuadros se detiene: solo queda el suelo. Aquí se usa una escena falsa que sí borra texturas.
import { describe, expect, it } from 'vitest';
import datos from '../../../data/combate.json';
import { cargarConfig } from '../../../src/game/combate/config';
import { crearCombate, pasoCombate } from '../../../src/game/combate/combate';
import type { EntradaCombate, EstadoCombate, Zona } from '../../../src/game/combate/tipos';
import { AvisosArena } from '../../../src/render/arena/avisos_arena';
import { EscenaFalsa } from '../osos-vista/escena_falsa';

const cfg = cargarConfig(datos);
const PASO_MS = 1000 / 60;

/** Escena falsa que borra de verdad las texturas que se le piden quitar. */
class EscenaQueBorra extends EscenaFalsa {
  readonly borradas: string[] = [];
  constructor() {
    super();
    Object.assign(this.textures, { remove: (k: string) => { this.claves.delete(k); this.borradas.push(k); } });
  }
  /** Texturas de avisos que una imagen visible usa y ya no existen (lo que Phaser no puede dibujar). */
  rotas(): string[] {
    return this.imagenes.filter(im => im.visible && im.texture.startsWith('aviso:') && !this.claves.has(im.texture)).map(im => im.texture);
  }
}

/** Zona tal como la crea el jefe, con lo que leen los avisos. */
function zona(id: number, dueno: string, x: number, y: number, forma: Zona['forma'], tipo: string, tMs: number): Zona {
  return { id, dueno, x, y, forma, avisoMs: 600, activaMs: 2000, tMs, dano: 0, tipo } as Zona;
}

/** Corre la pelea con vida infinita y la secuencia dada; dibuja los avisos en cada paso y devuelve el primer cuadro roto. */
function pelear(semilla: number, segundos: number, entrada: (c: EstadoCombate, n: number) => EntradaCombate): string | null {
  const c = crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, semilla);
  const esc = new EscenaQueBorra();
  const avisos = new AvisosArena(esc.comoEscena);
  for (let n = 0; n < 60 * segundos && c.resultado === 'en_curso'; n++) {
    c.jugador.vida = c.jugador.vidaMax; // que la pelea dure lo que duró la del reporte original
    pasoCombate(c, entrada(c, n), cfg, PASO_MS);
    for (const [k, v] of [['jugador.x', c.jugador.x], ['jugador.y', c.jugador.y], ['jefe.x', c.jefe.x], ['jefe.y', c.jefe.y]] as const) {
      if (!Number.isFinite(v)) return `paso ${n}: ${k}=${v}`;
    }
    avisos.actualizar(c, cfg);
    const rotas = esc.rotas();
    if (rotas.length) return `paso ${n} (${(n / 60).toFixed(1)} s, fase ${c.jefe.fase}): ${rotas.join(', ')}`;
  }
  return null;
}

/** Hacia afuera, contra el borde (desde el centro exacto, hacia el sur). */
const haciaElBorde = (c: EstadoCombate): { dx: number; dy: number } => {
  const l = Math.hypot(c.jugador.x, c.jugador.y);
  return l < 1e-9 ? { dx: 0, dy: 1 } : { dx: c.jugador.x / l, dy: c.jugador.y / l };
};

/** Hacia el charco de la manta (o el primer aviso que haya), si hay uno; si no, contra el borde. */
const haciaElCharco = (c: EstadoCombate): { dx: number; dy: number } => {
  const z = c.zonas.find(v => v.dueno === 'cobija') ?? c.zonas[0];
  if (!z) return haciaElBorde(c);
  const d = Math.hypot(z.x - c.jugador.x, z.y - c.jugador.y) || 1;
  return { dx: (z.x - c.jugador.x) / d, dy: (z.y - c.jugador.y) / d };
};

describe('bug-arena-dash-desaparece', () => {
  it('el charco que sigue en el suelo conserva su textura aunque se creen 200 avisos nuevos', () => {
    const esc = new EscenaQueBorra();
    const avisos = new AvisosArena(esc.comoEscena);
    const c = crearCombate(cfg, { vida: 0, dano: 0, recarga: 0, frascos: 0 }, 7);
    const charco = zona(1, 'cobija', 0, 60, { tipo: 'circulo', r: 24 }, 'dano', 900);
    for (let i = 0; i < 200; i++) {
      // Una franja de raíces apuntada a otro sitio en cada cuadro: una textura nueva por cuadro, como en la pelea.
      const franja = zona(2, 'raices', 0, 0, { tipo: 'franja', ax: -40 + i * 0.4, ay: 30, bx: 40, by: 30, ancho: 12 }, 'aviso', 300);
      c.zonas = [charco, franja];
      avisos.actualizar(c, cfg);
      expect(esc.rotas(), `cuadro ${i}`).toEqual([]);
    }
    expect(esc.borradas.length, 'la caché sigue teniendo tope').toBeGreaterThan(0);
  });

  it('rodar contra el borde y contra el charco, varias veces seguidas, deja todo dibujable y finito', () => {
    const rodando = (c: EstadoCombate, n: number): EntradaCombate => {
      const ciclo = Math.floor(n / 240) % 3; // 4 s contra el borde, 4 s contra el charco, 4 s rodadas seguidas
      const dir = ciclo === 0 ? haciaElBorde(c) : ciclo === 1 ? haciaElCharco(c) : { dx: Math.cos(n * 2.399), dy: Math.sin(n * 2.399) };
      return { ...dir, rodar: n % (ciclo === 2 ? 3 : 7) === 0, disparar: true, frasco: false };
    };
    for (const semilla of [2, 7, 11]) expect(pelear(semilla, 150, rodando), `semilla ${semilla}`).toBeNull();
  });
});
