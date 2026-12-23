import type { AgentState, CubicleSlot, OfficeState, RoomId } from './types';

/** Each room uses the first `desks` cubicles and shows the agents who sit at them. */
export const ROOMS: Record<RoomId, { label: string; desks: number }> = {
  cabin: { label: 'Cabin', desks: 6 },
  lodge: { label: 'Lodge', desks: 12 },
  /** The Lodge again, with a whole world outside its door. */
  valley: { label: 'Valley', desks: 12 },
};

export const desksIn = (s: OfficeState): CubicleSlot[] => s.cubicles.slice(0, ROOMS[s.room].desks);

export function crewIn(s: OfficeState): AgentState[] {
  const ids = new Set(desksIn(s).map((d) => d.id));
  return s.agents.filter((a) => !a.deskId || ids.has(a.deskId));
}
