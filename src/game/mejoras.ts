// Mejoras: círculos de compra en el suelo de la base. Pararse encima va pagando monedas y madera;
// el pago parcial se guarda (design/spec-maqueta.md, "Mejoras").
import { dist } from './estado';
import type { GameData, State, Upgrade, UpgradeProgress } from './tipos';

export type UpgradeStatus = 'available' | 'locked' | 'bought';

export function isBought(state: State, id: string): boolean {
  return state.upgrades.bought.includes(id);
}

export function isAvailable(state: State, up: Upgrade): boolean {
  return !isBought(state, up.id) && up.requires.every(r => isBought(state, r));
}

/** Las disponibles (requires cumplidos) más la siguiente bloqueada, que se ve en gris. */
export function visibleUpgrades(state: State, data: GameData): { up: Upgrade; status: UpgradeStatus }[] {
  const out: { up: Upgrade; status: UpgradeStatus }[] = [];
  let lockedShown = false;
  for (const up of data.balance.upgrades) {
    if (isBought(state, up.id)) continue;
    if (isAvailable(state, up)) out.push({ up, status: 'available' });
    else if (!lockedShown) {
      out.push({ up, status: 'locked' });
      lockedShown = true;
    }
  }
  return out;
}

export function progressOf(state: State, id: string): UpgradeProgress {
  return state.upgrades.progress[id] ?? { coins: 0, wood: 0, accC: 0, accW: 0 };
}

/** Fracción pagada (0 a 1) sobre el costo total en monedas y madera. */
export function fraction(state: State, up: Upgrade): number {
  const p = progressOf(state, up.id);
  const total = up.coins + up.wood;
  return total === 0 ? 1 : (p.coins + p.wood) / total;
}

export function circlePos(data: GameData, id: string): [number, number] | undefined {
  return data.layout.upgrade_circles[id];
}

/** Paga la mejora disponible sobre la que está parado el jugador. Devuelve el id si se completó. */
export function updateUpgrades(state: State, data: GameData, dt: number): string | null {
  const pl = state.player;
  for (const { up, status } of visibleUpgrades(state, data)) {
    if (status !== 'available') continue;
    const pos = circlePos(data, up.id);
    if (!pos || dist(pl.x, pl.y, pos[0], pos[1]) > data.layout.buy.radius) continue;

    const p = (state.upgrades.progress[up.id] ??= { coins: 0, wood: 0, accC: 0, accW: 0 });
    const fill = data.layout.buy.fill_s;
    p.accC += (up.coins / fill) * dt;
    p.accW += (up.wood / fill) * dt;
    while (p.accC >= 1 && p.coins < up.coins && state.coins > 0) {
      p.accC -= 1; p.coins++; state.coins--; state.idleT = 0;
    }
    while (p.accW >= 1 && p.wood < up.wood) {
      const i = state.carry.lastIndexOf('wood');
      if (i < 0) break;
      state.carry.splice(i, 1);
      p.accW -= 1; p.wood++; state.idleT = 0;
    }
    // Sin recursos no se acumula crédito: al volver a tenerlos paga a ritmo normal, no de golpe.
    p.accC = Math.min(p.accC, 1);
    p.accW = Math.min(p.accW, 1);

    if (p.coins >= up.coins && p.wood >= up.wood) {
      state.upgrades.bought.push(up.id);
      state.events.push({ t: 'buy', id: up.id });
      return up.id;
    }
    return null; // un solo círculo a la vez
  }
  return null;
}
