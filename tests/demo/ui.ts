// Demo suelta de la interfaz del combate sobre un fondo vacío, con una vista falsa.
import './ui.css';
import { createJoystick } from '../../src/ui/joystick';
import { crearUiCombate, type UiCombate, type VistaCombate } from '../../src/ui/combate';

const app = document.getElementById('app') as HTMLElement;
const lectura = document.getElementById('lectura') as HTMLElement;
const joy = createJoystick(app);
const ui: UiCombate = crearUiCombate(app, {
  combatesJugados: 0, rayasTotal: 20,
  etiquetas: { disparar: 'DISPARO', rodar: 'RODAR', frasco: 'Frasco' }, onPausa: () => {},
});

const vista: VistaCombate = {
  vida: 6, vidaMax: 10, stamina: 2.5, staminaMax: 4, cartuchos: 1, cartuchosMax: 2, recargando: false, frascos: 3,
  rayasJefe: 13, rayasTotal: 20, restoRaya: 0.6, fase: 'Fase de prueba',
  faltaStamina: { rodar: 0, disparar: 0 },
};

const total = { rodar: 0, frasco: 0, disparar: 0, ultima: { rodar: false, disparar: false, frasco: false }, joy: { dx: 0, dy: 0 } };
const demo = {
  ui, vista, total,
  ajustar(p: Partial<VistaCombate>): void { Object.assign(vista, p); ui.pintar(vista); },
  caidaFin: 0,
  caida(): void {
    demo.caidaFin = 0;
    ui.pantallaCaida({ palabra: 'Palabra de prueba', icono: Array.from({ length: 16 }, (_, y) => '.'.repeat(4) + (y > 3 && y < 12 ? '#'.repeat(8) : '.'.repeat(8)) + '.'.repeat(4)), onFin: () => { demo.caidaFin = performance.now(); } });
  },
};
(window as unknown as { demoUi: typeof demo }).demoUi = demo;

ui.pintar(vista);
ui.mostrar();
function ciclo(): void {
  const e = ui.leerEntrada();
  if (e.rodar) total.rodar++;
  if (e.frasco) total.frasco++;
  if (e.disparar) total.disparar++;
  total.ultima = e;
  total.joy = { dx: Math.round(joy.input.dx * 100) / 100, dy: Math.round(joy.input.dy * 100) / 100 };
  lectura.textContent = `rodar ${total.rodar}  frasco ${total.frasco}  disparar(frames) ${total.disparar}\nultima ${JSON.stringify(e)}\njoy ${JSON.stringify(total.joy)}`;
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);
