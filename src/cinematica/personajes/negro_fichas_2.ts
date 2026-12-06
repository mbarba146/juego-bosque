// Láminas del hombre de negro (encargo V06), segunda parte: súplica, brasa, cambios, astas y siluetas.
import { limpiar, linea, rect, tramado } from '../nucleo/bufer';
import { luzBase, luzRedonda, parpadeo, sombraPared } from '../nucleo/luz';
import { emi, siluetaDe } from '../nucleo/paleta_cine';
import type { Fichas, Lienzo } from '../nucleo/tipos';
import { ancla, caballero, disolver, ESTIRON, hambriento, POSES_CABALLERO, POSES_HAMBRIENTO, sombraAstas, sombraSube } from './negro';

const SUELOS = [209, 433];
function fondo(l: Lienzo): void {
  limpiar(l, 'j');
  tramado(l, 0, 210, 207, 14, 'j', 'q', 6);
  rect(l, 0, 224, 207, 224, 'c');
  for (let x = 20; x < 207; x += 46) rect(l, x, 224, 1, 210, 'p');
  rect(l, 0, 434, 207, 14, 'p');
}
const NEGRO = siluetaDe('k'), HILO = emi('t');
const SOLO_K = { remapa: NEGRO }, SOLO_K_H = { remapa: NEGRO, traje: 2 as const };

export const FICHAS_2: Fichas = {
  /** P6.9: cabeza caída y la mano que suplica (3), con filo de luz; al lado, `ofrece`: es el mismo gesto, desde el suelo. */
  suplica(l, t) {
    fondo(l);
    for (const y of SUELOS) {
      hambriento(l, 'cabeza_caida', 36, y - 64, { brasa: 1, t }); hambriento(l, 'suplica_1', 104, y - 64, { brasa: 1, t });
      hambriento(l, 'suplica_2', 166, y - 64, { brasa: 1, t });
      hambriento(l, 'suplica_3', 40, y, { brasa: 1, t, tiembla: true, filo: y > 300 ? 1 : 0 });
      rect(l, 131, y - 6, 20, 6, 'm'); caballero(l, 'ofrece', 156, y, { filo: y > 300 ? 1 : 0 });
    }
  },
  /** La brasa en sus 4 estados (apagada, baja, media, viva) y, abajo, el pecho abierto y las manos que no la retienen. */
  brasa(l, t) {
    fondo(l);
    for (const y of SUELOS) {
      for (let e = 0; e < 4; e++) hambriento(l, 'rodillas_a', 28 + e * 50, y - 60, { brasa: e, t });
      hambriento(l, 'pecho_abierto', 40, y, { brasa: 0, t }); hambriento(l, 'aprieta_a', 104, y, { brasa: 2, t }); hambriento(l, 'aprieta_b', 166, y, { brasa: 2, t });
    }
  },
  /** P6.3: hunde las manos, la sombra sube (6 pasos) y el estirón (5), sobre nieve. */
  cambios(l) {
    limpiar(l, 'j');
    for (let n = 0; n <= 6; n++) sombraSube(l, 18 + n * 29, 60, n);
    hambriento(l, 'hunde', 40, 130); sombraSube(l, 56, 130, 1);
    hambriento(l, 'alza', 120, 130); sombraSube(l, 142, 130, 5);
    hambriento(l, 'encorvado', 14, 250);
    ESTIRON.forEach((_, i) => caballero(l, `estiron_${i + 1}`, 46 + i * 36, 250, i < 2 ? SOLO_K : undefined));
    for (let i = 0; i < 4; i++) disolver(l, POSES_CABALLERO.sale_2, 24 + i * 50, 352, 1 + i * 2, 'humo', 1);
    for (let i = 0; i < 4; i++) disolver(l, POSES_HAMBRIENTO.pecho_abierto[2], 40 + i * 50, 440, 1 + i * 2, 'ceniza', -1);
  },
  /** Lo mismo que se deshace, sobre pared oscura: humo (arriba) y ceniza (abajo), pasos 0 a 8 según `t` (ms / 100). */
  deshacer(l, t) {
    limpiar(l, 'c'); rect(l, 0, 224, 207, 224, 'j');
    const n = Math.floor(t / 100);
    disolver(l, POSES_CABALLERO.sale_2, 100, 200, n, 'humo', 1);
    disolver(l, POSES_HAMBRIENTO.pecho_abierto[2], 120, 400, n, 'ceniza', -1);
  },
  /** P3.5: la sombra de pared ×2 del caballero sentado y sus astas, que se ramifican en 5 pasos (paso = t / 100). */
  astas(l, t) {
    limpiar(l, 'm');
    for (let y = 30; y < 330; y += 30) rect(l, 0, y, 207, 1, 'c');
    rect(l, 0, 330, 207, 118, 'u');
    rect(l, 131, 324, 20, 6, 'c');
    const p = caballero(l, 'sentado_vaso', 156, 330, { espejo: true, manta: true, vaso: 'lleno', filo: 1, filoClave: 'd' });
    luzBase(l, 1); luzRedonda(l, 40, 320, 190 + parpadeo(t));
    const w = p.m[0].length, sx = 150 - (w - 1 - p.ax) * 2, sy = 300 - p.ay * 2;
    sombraPared(l, p.m, sx, sy, { escala: 2, espejo: true });
    const c = ancla(p, 'cabeza', 0, 0, true);
    sombraAstas(l, Math.floor(t / 100), 150 + c[0] * 2, 300 + c[1] * 2 + 4, 2);
  },
  /** V15 R10 · P6.8–P6.9: la cara, mirar el aro, los dos tirones (hilo de prueba recto), la caída y la cabeza baja. */
  giro(l, t) {
    fondo(l);
    for (const y of SUELOS) {
      ['rodillas_a', 'mira_abajo', 'cabeza_baja'].forEach((n, i) => hambriento(l, n, 30 + i * 66, y - 128, { brasa: 1, t }));
      ['tirar_hilo_1', 'tirar_hilo_2'].forEach((n, i) => {
        const x = 34 + i * 96, p = hambriento(l, n, x, y - 64, { brasa: 1, t });
        const m = ancla(p, 'manos', x, y - 64), mx = m[0], my = m[1], c = ancla(p, 'pecho', x, y - 64);
        linea(l, c[0] + 3, c[1], mx, my, HILO); linea(l, mx, my, x + 80, my - 6 + i * 6, HILO);
      });
      ['cae_bruces_1', 'cae_bruces_2', 'cae_bruces_3'].forEach((n, i) => hambriento(l, n, 24 + i * 68, y, { brasa: 1, t }));
    }
  },
  /** V15 B12: `ofrece` (P3.6), `ofrece_pie` (P5.5) y `tiende_suelo` (P6.9) lado a lado; abajo, las mismas en silueta. */
  mano_tendida(l, t) {
    limpiar(l, 'j'); rect(l, 0, 224, 207, 224, 'f');
    [200, 424].forEach((y, k) => {
      const o = k ? SOLO_K : undefined;
      rect(l, 15, y - 6, 20, 6, 'm'); caballero(l, 'ofrece', 40, y, o); caballero(l, 'ofrece_pie', 104, y, o);
      hambriento(l, 'tiende_suelo', 150, y, k ? SOLO_K_H : { brasa: 1, t });
    });
  },
  /** V15 · P5.6: los tres tamaños en el claro M (astas ~155, caballero 96, hambriento de rodillas) y, abajo, en silueta. */
  tres_tamanos(l, t) {
    limpiar(l, 'j'); rect(l, 0, 224, 207, 224, 'f');
    [212, 436].forEach((y, k) => {
      caballero(l, 'astado', 40, y, k ? SOLO_K : undefined); caballero(l, 'de_pie', 104, y, k ? SOLO_K : undefined);
      hambriento(l, 'rodillas_a', 160, y, k ? SOLO_K_H : { brasa: 1, t });
    });
  },
  /** V15 B14 · P6.3: la sombra lo envuelve (3), tiembla y toca a la puerta (2). Arriba en claro, abajo en silueta. */
  envuelve(l) {
    limpiar(l, 'j'); rect(l, 0, 224, 207, 224, 'f');
    [200, 424].forEach((y, k) => {
      ['envuelve_1', 'envuelve_2', 'envuelve_3'].forEach((n, i) => caballero(l, n, 34 + i * 66, y - 104, k ? SOLO_K : undefined));
      ['carga', 'toca_1', 'toca_2'].forEach((n, i) => caballero(l, n, 34 + i * 66, y, k ? SOLO_K : undefined));
    });
  },
  /** V15 B13 · P6.2: el gateo nuevo (6) y la caída con su ancla `pecho` (la brasa se ve tendido); abajo, en silueta. */
  gateo(l, t) {
    limpiar(l, 'j'); rect(l, 0, 224, 207, 224, 'f');
    [208, 432].forEach((y, k) => {
      for (let i = 0; i < 6; i++) hambriento(l, `gatear_${i + 1}`, 28 + (i % 3) * 68, y - 110 + Math.floor(i / 3) * 50, k ? SOLO_K_H : { brasa: 1, t });
      ['cae_2', 'cae_3', 'cae_mira'].forEach((n, i) => hambriento(l, n, 24 + i * 68, y, k ? SOLO_K_H : { brasa: 1, t }));
    });
  },
  /** V15 B25: soplar la lumbre (3) y dejar el venado doblando las rodillas (3); abajo, en silueta. */
  sopla_dejar(l, t) {
    limpiar(l, 'j'); rect(l, 0, 224, 207, 224, 'f');
    [208, 432].forEach((y, k) => {
      ['sopla_1', 'sopla_2', 'sopla_3'].forEach((n, i) => hambriento(l, n, 24 + i * 68, y - 110, k ? SOLO_K_H : { brasa: 1, t }));
      ['dejar_1', 'dejar_2', 'dejar_3'].forEach((n, i) => caballero(l, n, 30 + i * 62, y, k ? SOLO_K : undefined));
    });
  },
  /** Solo contornos, en negro liso: cada gesto del guion debe distinguirse sin nada más. */
  siluetas(l) {
    limpiar(l, 'j');
    ['de_pie', 'reverencia_3', 'dedo', 'beber', 'inclina'].forEach((n, i) => caballero(l, n, 20 + i * 43, 98, SOLO_K));
    ['sentado_vaso', 'senala_abajo', 'senala_fondo'].forEach((n, i) => caballero(l, n, 34 + i * 66, 160, SOLO_K));
    ['palma_pecho', 'ofrece', 'tirita_a'].forEach((n, i) => caballero(l, n, 34 + i * 66, 222, SOLO_K));
    const h = ['rodillas_a', 'encorvado', 'gatas_2', 'cae_mira', 'plato', 'come_3', 'sopla_2', 'jala_1', 'jala_2', 'aprieta_a', 'desploma_3',
      'tira_3', 'cabeza_caida', 'suplica_3', 'pecho_abierto', 'alza'];
    h.forEach((n, i) => hambriento(l, n, 20 + (i % 4) * 52, 278 + Math.floor(i / 4) * 56, SOLO_K_H));
  },
};
