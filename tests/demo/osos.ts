// Demo suelta de los osos (vista e interfaz). Parámetros:
//   ?m=poses                      15 poses × 3 aspectos, todos los frames.
//   ?m=estados&oso=pardo_a        un oso en cada estado y ataque (frameDeOso).
//   ?m=aviso&ataque=zarpazo|embestida|aplastar&oso=pardo_a|pardo_b|cano&fijado=0|1&t=0.6&iz=1
//   ?m=efectos                    garra, onda, golpe abierto, golpe en la piel, choque, disparo, vaho y estrellas.
//   ?m=hud                        botones y barra del monte con una pelea de fondo (&primera=1 para las etiquetas).
import './osos.css';
import * as Phaser from 'phaser';
import combateJson from '../../data/combate.json';
import ososJson from '../../data/osos.json';
import { cargarConfig } from '../../src/game/combate/config';
import { cargarConfigOsos } from '../../src/game/osos/config';
import type { AtaqueOso, EstadoMonte, EstadoOso, EventoMonte, FormaAviso, IdOso } from '../../src/game/osos/tipos';
import { posesOso } from '../../src/render/osos/matrices_oso';
import { ORIGENES_OSO, registrarTexturasOsos } from '../../src/render/osos/registro';
import { ASPECTOS, ASPECTO_DE_ID, claveOso, frameDeOso, POSES } from '../../src/render/osos/sprites_oso';
import { VistaOsos } from '../../src/render/osos/vista_osos';
import { crearUiMonte, vistaDeMonte } from '../../src/ui/monte';
import { crearMonteDemo } from './osos_estado';

const q = new URLSearchParams(location.search);
const modo = q.get('m') ?? 'poses';
const cfg = cargarConfigOsos(ososJson);
const combate = cargarConfig(combateJson);
const reloj0 = Number(q.get('reloj') ?? 0);

/** Un cuadro de la demo: lo que dibuja cada modo. */
interface Modo { crear(s: Phaser.Scene): void; cuadro?(reloj: number): void }

function poses(s: Phaser.Scene): void {
  registrarTexturasOsos(s);
  let x0 = 4;
  for (const a of ASPECTOS) {
    let y = 4;
    for (const p of POSES) {
      const tam = posesOso({})[p];
      let x = x0;
      tam.forEach((f, i) => {
        const o = ORIGENES_OSO.get(claveOso(a, p)) ?? [0.5, 1];
        const w = f[0].length;
        s.add.image(x + w * o[0], y + 40 * o[1] + 0, claveOso(a, p), i).setOrigin(o[0], o[1]).setScale(a === 'cano' ? 1.15 : 1);
        x += w + 2;
      });
      y += 42;
    }
    x0 += 90;
  }
}

function estados(s: Phaser.Scene): void {
  registrarTexturasOsos(s);
  const id = (q.get('oso') ?? 'pardo_a') as IdOso;
  const lista: Array<[EstadoOso, AtaqueOso | null, number]> = [
    ['DEAMBULAR', null, 0], ['DEAMBULAR', null, 500], ['ALERTA', null, 0], ['ACECHO', null, 0], ['AVISO', 'zarpazo', 0], ['ACTIVO', 'zarpazo', 0],
    ['AVISO', 'embestida', 0], ['ACTIVO', 'embestida', 0], ['RECUPERACION', 'embestida', 0], ['RECUPERACION', 'zarpazo', 0], ['AVISO', 'aplastar', 0],
    ['ACTIVO', 'aplastar', 0], ['ATURDIDO', null, 0], ['FURIA', null, 0], ['RETIRADA', null, 0], ['MUERTO', null, 0],
  ];
  lista.forEach(([estado, ataque, pausaMs], i) => {
    const f = frameDeOso({ id, estado, ataque, pausaMs, tEstado: 0, golpeIdx: 0 }, reloj0);
    const o = ORIGENES_OSO.get(f.textura) ?? [0.5, 1];
    s.add.image(46 + (i % 3) * 90, 62 + Math.floor(i / 3) * 62, f.textura, f.frame).setOrigin(o[0], o[1]).setScale(id === 'cano' ? 1.15 : 1);
  });
}

/** Escena del monte con una pelea armada a mano y la vista real. */
function monte(s: Phaser.Scene): { m: EstadoMonte; vista: VistaOsos; eventos: EventoMonte[] } {
  const m = crearMonteDemo(cfg, combate);
  const vista = new VistaOsos(s, { cfg, combate, reducirMovimiento: true });
  return { m, vista, eventos: [] };
}

function aviso(s: Phaser.Scene): Modo {
  const { m, vista, eventos } = monte(s);
  const id = (q.get('oso') ?? 'pardo_a') as IdOso, ataque = (q.get('ataque') ?? 'zarpazo') as AtaqueOso;
  const o = m.osos.find(v => v.id === id)!, A = cfg.ataques;
  const avisoMs = A[ataque].aviso_ms, t = Number(q.get('t') ?? 0.6), fijado = q.get('fijado') === '1';
  o.x = 138; o.y = ataque === 'embestida' ? 170 : 250; o.estado = 'AVISO'; o.ataque = ataque; o.tEstado = avisoMs * t; o.fijado = fijado;
  m.jugador.x = ataque === 'zarpazo' ? 150 : ataque === 'embestida' ? 190 : 138;
  m.jugador.y = ataque === 'zarpazo' ? 270 : ataque === 'embestida' ? 300 : 280;
  const dir = { x: m.jugador.x - o.x, y: m.jugador.y - o.y };
  const l = Math.hypot(dir.x, dir.y);
  o.mira = { x: dir.x / l, y: dir.y / l }; o.dirAtaque = o.mira;
  const t5 = cfg.tipos[o.tipo];
  const forma: FormaAviso = ataque === 'zarpazo' ? { tipo: 'cono', x: o.x, y: o.y, dir: o.mira, radio: A.zarpazo.radio_px, grados: A.zarpazo.cono_grados }
    : ataque === 'embestida' ? { tipo: 'franja', x: o.x, y: o.y, dir: o.mira, largo: A.embestida.largo_px, ancho: A.embestida.ancho_px }
    : { tipo: 'circulo', x: o.x, y: o.y, radio: A.aplastar.radio_px[o.tipo] };
  void t5;
  eventos.push({ t: 'oso_aviso', oso: id, ataque, forma, ms: avisoMs });
  m.jugador.mira = { x: -o.mira.x, y: -o.mira.y };
  return { crear: () => undefined, cuadro: r => { vista.sync(m, r, eventos.splice(0)); } };
}

function efectos(s: Phaser.Scene): Modo {
  const { m, vista } = monte(s);
  const [a, b, c] = m.osos;
  a.x = 70; a.y = 120; b.x = 190; b.y = 120; c.x = 130; c.y = 260; c.estado = 'ATURDIDO';
  a.estado = 'RECUPERACION'; a.ataque = 'zarpazo'; b.estado = 'FURIA'; b.furiaUsada = true; b.mira = { x: -1, y: 0 };
  m.jugador.x = 130; m.jugador.y = 400; m.jugador.mira = { x: 0, y: -1 };
  let ult = -1000;
  return { crear: () => undefined, cuadro: r => {
    const ev: EventoMonte[] = [];
    if (r - ult > 500) {
      ult = r;
      ev.push({ t: 'oso_activo', oso: 'pardo_a', ataque: 'zarpazo', x: 70, y: 120, dir: { x: 1, y: 0 }, golpe: 0 },
        { t: 'oso_golpeado', oso: 'pardo_b', x: 190, y: 120, abierto: true, dano: 5 },
        { t: 'oso_golpeado', oso: 'cano', x: 130, y: 260, abierto: false, dano: 2 },
        { t: 'oso_choque', oso: 'cano', x: 130, y: 260, contraArbol: true },
        { t: 'oso_activo', oso: 'cano', ataque: 'aplastar', x: 130, y: 300, dir: { x: 0, y: 1 }, golpe: 0 },
        { t: 'disparo', x: 130, y: 400, dir: { x: 0, y: -1 }, cartuchos: 1 });
    }
    vista.sync(m, r, ev);
  } };
}

function hud(s: Phaser.Scene): Modo {
  const { m, vista } = monte(s);
  const [a, b, c] = m.osos;
  a.x = 80; a.y = 230; a.estado = 'ACECHO'; b.x = 200; b.y = 190; b.estado = 'ALERTA'; c.x = 60; c.y = 80;
  m.jugador.x = 140; m.jugador.y = 330; m.jugador.vida = 62; m.jugador.stamina = 2.4 * 25; m.jugador.cartuchos = 1;
  const raiz = document.getElementById('app') as HTMLElement;
  const fila = document.getElementById('fila3') as HTMLElement;
  const ui = crearUiMonte(raiz, { etiquetas: { disparar: 'DISPARO', rodar: 'RODAR', frasco: 'Frasco' }, primeraVez: q.get('primera') === '1', filaBarra: fila,
    etiquetaBarra: v => `Vida ${Math.round(v.vida)}`, });
  ui.mostrar();
  return { crear: () => undefined, cuadro: r => { vista.sync(m, r); ui.pintar(vistaDeMonte(m.jugador, combate)); } };
}

const hacer: Record<string, (s: Phaser.Scene) => Modo | void> = { poses, estados, aviso, efectos, hud };
void ASPECTO_DE_ID;

class Demo extends Phaser.Scene {
  private modo: Modo | void = undefined;
  private reloj = reloj0;
  create(): void {
    this.cameras.main.setBackgroundColor('#c9d2da');
    this.modo = (hacer[modo] ?? poses)(this);
    (window as unknown as { demo: unknown }).demo = { listo: true };
  }
  update(_t: number, dt: number): void {
    this.reloj += Math.min(100, dt);
    this.modo?.cuadro?.(this.reloj);
  }
}

const host = document.getElementById('mundo') as HTMLElement;
const r = host.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
const k = Math.max(1, Math.floor((r.width * dpr) / 270));
new Phaser.Game({
  type: Phaser.WEBGL, parent: host, width: Math.floor((r.width * dpr) / k), height: Math.floor((r.height * dpr) / k), pixelArt: true, roundPixels: true,
  antialias: false, backgroundColor: '#c9d2da', scale: { mode: Phaser.Scale.NONE, zoom: k / dpr },
  input: { mouse: false, touch: false, keyboard: false, gamepad: false }, audio: { noAudio: true }, banner: false, fps: { target: 60 }, scene: [Demo],
});
