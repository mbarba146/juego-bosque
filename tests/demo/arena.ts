// Demo suelta de la arena. Parámetros: ?manual=1 (solo avanza con window.arena.paso(n)), ?seed=N, ?pose=<id>.
import './arena.css';
import cfgJson from '../../data/combate.json';
import { crearCombate } from '../../src/game/combate/combate';
import { cargarConfig } from '../../src/game/combate/config';
import type { EstadoCombate, Vec } from '../../src/game/combate/tipos';
import type { FormaZona } from '../../src/game/combate/tipos_jefe';
import { createJoystick } from '../../src/ui/joystick';
import { crearUiCombate } from '../../src/ui/combate';
import { montarArena } from '../../src/arena/montar';

const q = new URLSearchParams(location.search);
const cfg = cargarConfig(cfgJson);
const seed = Number(q.get('seed') ?? 7);
const pose = q.get('pose');
const manual = q.get('manual') === '1';

const app = document.getElementById('app') as HTMLElement;
const joy = createJoystick(app);
const ui = crearUiCombate(app, { combatesJugados: 0, rayasTotal: cfg.jefe.rayas, etiquetas: { disparar: 'DISPARO', rodar: 'RODAR', frasco: 'Frasco' }, onPausa: () => {} });
ui.mostrar();

const mejoras = { vida: 0, dano: 0, recarga: 0, frascos: 0 };
const base = crearCombate(cfg, mejoras, seed);
const norm = (v: Vec): Vec => { const l = Math.hypot(v.x, v.y) || 1; return { x: v.x / l, y: v.y / l }; };

/** Ataque de una fase por id. */
const ataque = (fase: number, id: string) => cfg.jefe.fases.find(f => f.id === fase)!.ataques.find(a => a.id === id)!;
let zonaId = 1;
function zona(c: EstadoCombate, dueno: string, x: number, y: number, forma: FormaZona, avance: number): void {
  const a = cfg.jefe.fases.flatMap(f => f.ataques).find(t => t.id === dueno)!;
  c.zonas.push({ id: zonaId++, dueno, x, y, forma, avisoMs: a.telegraph_ms, activaMs: a.activo_ms, tMs: a.telegraph_ms * avance, dano: a.dano ?? 0 });
}

/** Coloca un estado fijo: cada aviso de cada fase, aturdido, transición, rendido y poses del jugador. */
function colocar(c: EstadoCombate, id: string): void {
  const m = /^(f\d)_(.+)$/.exec(id);
  const tipo = m ? m[1] : '', nombre = m ? m[2] : id;
  const j = c.jefe, p = c.jugador;
  p.x = 0; p.y = 56; p.mira = { x: 0, y: -1 };
  j.x = 0; j.y = -30;
  if (id === 'sentado') { j.x = cfg.arena.jefe_inicio.x; j.y = cfg.arena.jefe_inicio.y; return; }
  if (id === 'caido') { p.vida = 0; c.resultado = 'caida'; p.x = -20; p.y = 30; return; }
  if (id === 'beber') { p.curaMs = 400; return; }
  if (id === 'rodada') { p.rodando = true; p.tRodada = 200; p.dirRodada = { x: 1, y: 0 }; p.x = 30; p.y = 40; p.mira = { x: 1, y: 0 }; return; }
  if (id === 'disparo') {
    p.mira = { x: 0, y: -1 }; p.y = 70;
    c.eventos.push({ t: 'disparo', x: p.x, y: p.y, dir: { x: 0, y: -1 }, cartuchos: 1 });
    return;
  }
  if (id === 'invuln') { p.tInvuln = 500; return; }
  const f = tipo === 'f2' ? 2 : tipo === 'f3' ? 3 : 1;
  j.fase = f as 1 | 2 | 3;
  j.apunta = norm({ x: p.x - j.x, y: p.y - j.y });
  if (nombre === 'aturdido') { j.estado = 'ATURDIDO'; return; }
  if (nombre === 'transicion') { j.estado = 'TRANSICION'; return; }
  if (nombre === 'rendido') { j.estado = 'RENDIDO'; j.x = -30; j.y = 0; return; }
  const idAtaque = nombre === 'zarpazo' ? 'zarpazo_oso' : nombre;
  const a = ataque(f, idAtaque);
  j.estado = 'TELEGRAPH'; j.ataque = idAtaque; j.tEstado = a.telegraph_ms * 0.6;
  if (idAtaque === 'conteo') j.golpeIdx = 1;
  const dir = j.apunta;
  if (idAtaque === 'cobija') for (let i = -1; i <= 1; i++) zona(c, 'cobija', p.x + i * 44, p.y - 10, { tipo: 'circulo', r: 24 }, 0.6);
  else if (idAtaque === 'raices') zona(c, 'raices', p.x, p.y, { tipo: 'franja', ax: -32, ay: 24, bx: 32, by: 24, ancho: 12 }, 0.6);
  else if (idAtaque === 'pinos') for (let i = 0; i < 4; i++) zona(c, 'pinos', j.x + dir.x * (30 + i * 22), j.y + dir.y * (30 + i * 22), { tipo: 'circulo', r: 10 }, 0.6);
  else if (idAtaque === 'venados') for (let i = -1; i <= 1; i++) zona(c, 'venados', i * 48, 0, { tipo: 'franja', ax: 0, ay: -110, bx: 0, by: 110, ancho: 20 }, 0.6);
  else if (idAtaque === 'jabali') zona(c, 'jabali', j.x, j.y, { tipo: 'franja', ax: 0, ay: 0, bx: dir.x * 180, by: dir.y * 180, ancho: 16 }, 0.6);
  else if (idAtaque === 'conejos') {
    j.estado = 'ACTIVO';
    for (let i = 0; i < 5; i++) c.invocaciones.push({ id: i + 1, dueno: 'conejos', tipo: 'conejo', x: -50 + i * 25, y: -10 + (i % 2) * 14, vx: 70, vy: 0, radio: 4, vidaMs: 3000, dano: 8, solida: false });
  }
}

const estadoInicial = pose ? crearCombate(cfg, mejoras, seed) : undefined;
if (estadoInicial && pose) colocar(estadoInicial, pose);
void base;

const host = document.getElementById('mundo') as HTMLElement;
const arena = montarArena({
  padre: host, cfg, mejoras, semilla: seed, ui, estadoInicial,
  leerJoystick: () => ({ dx: joy.input.dx, dy: joy.input.dy }),
  alTerminar: () => undefined,
  manual: manual || !!pose,
});
if (estadoInicial && estadoInicial.eventos.length) arena.inyectarEventos([...estadoInicial.eventos]);

(window as unknown as { arena: unknown }).arena = {
  paso: (n: number, e?: Record<string, unknown>) => arena.paso(n, e),
  estado: () => JSON.parse(JSON.stringify(arena.estado())),
  inyectar: (e: never[]) => arena.inyectarEventos(e),
  listo: true,
};

// Pose de disparo: se repite el evento para que fogonazo, perdigones y pose estén visibles al capturar.
if (pose === 'disparo') {
  setInterval(() => arena.inyectarEventos([{ t: 'disparo', x: 0, y: 70, dir: { x: 0, y: -1 }, cartuchos: 1 }]), 90);
}
