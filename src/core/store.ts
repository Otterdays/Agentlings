import { crewIn } from './rooms';
import type { AgentCommand, AgentPatch, CritterState, DecorConfig, OfficeState, RoomId, Source } from './types';

type Listener = (s: OfficeState) => void;
type PatchListener = (agentId: string, patch: AgentPatch, source: Source) => void;

/** Single source of truth. UI, scene and brains only meet here. */
export class OfficeStore {
  private listeners = new Set<Listener>();
  private patchListeners = new Set<PatchListener>();
  private commandListeners = new Set<(c: AgentCommand) => void>();

  private petListeners = new Set<(critterId: string) => void>();

  constructor(private state: OfficeState) {}

  get = () => this.state;

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  onAgentPatch(fn: PatchListener) {
    this.patchListeners.add(fn);
    return () => void this.patchListeners.delete(fn);
  }

  /** The command hook. A real backend listens here to receive tasks. */
  onCommand(fn: (c: AgentCommand) => void) {
    this.commandListeners.add(fn);
    return () => void this.commandListeners.delete(fn);
  }

  patchAgent(id: string, patch: AgentPatch, source: Source) {
    this.set({ agents: this.state.agents.map((a) => (a.id === id ? { ...a, ...patch } : a)) });
    this.patchListeners.forEach((fn) => fn(id, patch, source));
  }

  /** The user petted an animal. The critter brain listens. */
  onPet(fn: (critterId: string) => void) {
    this.petListeners.add(fn);
    return () => void this.petListeners.delete(fn);
  }

  pet(id: string) {
    this.petListeners.forEach((fn) => fn(id));
  }

  /** Only the critter brain calls this. Agent listeners are not told. */
  patchCritter(id: string, patch: Partial<Pick<CritterState, 'action' | 'goal' | 'place'>>) {
    this.set({ critters: this.state.critters.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
  }

  setCubicle(id: string, enabled: boolean) {
    this.set({ cubicles: this.state.cubicles.map((c) => (c.id === id ? { ...c, enabled } : c)) });
  }

  setDecor(patch: Partial<DecorConfig>) {
    this.set({ decor: { ...this.state.decor, ...patch } });
  }

  setRoom(room: RoomId) {
    const visible = crewIn({ ...this.state, room }).some((a) => a.id === this.state.selectedId);
    this.set({ room, selectedId: visible ? this.state.selectedId : null });
  }

  select(id: string | null) {
    if (id !== this.state.selectedId) this.set({ selectedId: id });
  }

  sendCommand(agentId: string, text: string) {
    this.commandListeners.forEach((fn) => fn({ agentId, text }));
  }

  private set(patch: Partial<OfficeState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((fn) => fn(this.state));
  }
}
