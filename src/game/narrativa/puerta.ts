// Puerta de la arena: línea según caídas y rayas. Lógica pura.
import { textos } from './textos';

export interface LineaPuerta {
  /** Texto a mostrar; cadena vacía si no hay línea. */
  texto: string;
  /** Nivel de letra torcida: 0 perfecta, 1 se tuerce, 2 casi la del jugador. */
  torcido: 0 | 1 | 2;
}

function nivelTorcido(caidas: number): 0 | 1 | 2 {
  const c = textos().puerta.torcido;
  if (caidas >= c.casi_tuya_desde_caida) return 2;
  if (caidas >= c.desde_caida) return 1;
  return 0;
}

/**
 * Línea de la puerta. `caidasAlComprarCabana` es el número de caídas que llevaba el
 * jugador al comprarla (null si no la tiene). La variante vale solo en la caída siguiente.
 */
export function lineaPuerta(caidas: number, tieneCabana: boolean, caidasAlComprarCabana: number | null): LineaPuerta {
  const p = textos().puerta;
  const torcido = nivelTorcido(caidas);
  if (tieneCabana && caidasAlComprarCabana !== null && caidas === caidasAlComprarCabana + 1) {
    return { texto: p.cabana.linea_siguiente_caida, torcido };
  }
  if (caidas === p.veinte.caidas) return { texto: p.veinte.linea, torcido };
  if (caidas >= p.desde_vacia) return { texto: p.linea_vacia, torcido };
  return { texto: p.lineas[Math.max(0, caidas)], torcido };
}

export interface RayasPuerta {
  total: number;
  /** Manojos completos de cinco. */
  manojos: number;
  /** Rayas sueltas del manojo en curso (0 a 4). */
  sueltas: number;
}

/** Una raya por caída, en manojos de cinco. */
export function rayasPuerta(caidas: number): RayasPuerta {
  const total = Math.max(0, Math.floor(caidas));
  return { total, manojos: Math.floor(total / 5), sueltas: total % 5 };
}
