// Tres íconos de la ofrenda (R8d): se distinguen por la silueta, no solo por el color (ronda 8, punto 4).
// Hato de leña atado (ancho y bajo), tronco blanco con lágrima roja (alto y delgado) y carne con la huella del oso.
// Se usan en el círculo de la ofrenda y en cualquier costo con estas claves (la cabaña). Solo claves de PAL2.
import { ellipse, grid, outline, px, rect, toRows } from './pixel';

/** Leña cualquiera: tres troncos atados con una cuerda amarilla. 12×9. */
export const OFR_LENA: string[] = [
  '..kkkkkkkk..',
  '.kttrrrmmck.',
  '.kkkkkkkkkk.',
  'kttrrkykmmck',
  'ktrrmkykmcck',
  'kkkkkkkkkkkk',
  'kttrrkykmmck',
  'ktrmmkykmcck',
  '.kkkkkkkkkk.',
];

/** Madera blanca: tronco blanco con la lágrima roja de los árboles con cara. 12×12. */
export const OFR_MADERA: string[] = [
  '...kkkkkk...',
  '..kxxjjjjk..',
  '.kxjqqqqjjk.',
  '.kkkkkkkkkk.',
  '..kxjjjjjqk.',
  '..kxjjejjqk.',
  '..kxjjdjjqk.',
  '..kxjdedjqk.',
  '..kxjdeedqk.',
  '..kxjjddjqk.',
  '..kxjjjjjqk.',
  '..kkkkkkkkk.',
];

/** Carne de oso: pieza grande oscura con hueso y, al lado, la huella de la garra con tres uñas. 17×11. */
function carneOso(): string[] {
  const g = grid(17, 11);
  ellipse(g, 5.5, 5.5, 5.5, 4.5, 'd');
  ellipse(g, 5.5, 4.5, 4.5, 3.4, 'e');
  rect(g, 3, 2, 2, 2, 'x');
  rect(g, 2, 7, 7, 1, 'd');
  // hueso que asoma por abajo a la izquierda
  rect(g, 0, 9, 3, 1, 'w'); px(g, 0, 8, 'w'); px(g, 0, 10, 'w');
  // huella: almohadilla y tres uñas largas hacia arriba
  ellipse(g, 13.5, 7.5, 3, 2.5, 'm');
  rect(g, 11, 2, 1, 3, 'w'); rect(g, 13, 1, 1, 4, 'w'); rect(g, 15, 2, 1, 3, 'w');
  rect(g, 11, 5, 1, 1, 'm'); rect(g, 13, 5, 1, 1, 'm'); rect(g, 15, 5, 1, 1, 'm');
  outline(g, 'k');
  return toRows(g);
}
export const OFR_CARNE_OSO: string[] = carneOso();

/** Clave de costo (balance.json) a la clave de textura del ícono propio. */
export const ICONO_OFRENDA: Record<string, string> = {
  firewood_any: 'ofr_lena',
  wood_ancient: 'ofr_madera',
  meat_bear: 'ofr_carne_oso',
};
