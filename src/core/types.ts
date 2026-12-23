export const STATUSES = ['idle', 'working', 'walking', 'needs_input', 'error'] as const;
export type AgentStatus = (typeof STATUSES)[number];

export type Hat = 'santa' | 'beanie' | 'bear' | 'headphones' | 'elf' | 'antlers';
export type RoomId = 'cabin' | 'lodge' | 'valley';

export interface AgentLook {
  skin: string;
  hair: string;
  shirt: string;
  accent: string;
  hat: Hat;
  /** Hair style, for the solid crew. */
  cut?: 'short' | 'bob' | 'braids' | 'curls';
  /** Recolours the santa, beanie and elf hats. */
  hatColour?: string;
}

/** What a backend knows about an agent. Position and animation live in the scene, never here. */
export interface AgentState {
  id: string;
  name: string;
  role: string;
  look: AgentLook;
  status: AgentStatus;
  deskId: string | null;
  task: string | null;
  /** Latest line from the agent: a question when needs_input, a reason when error. */
  message: string | null;
}

export interface CubicleSlot {
  id: string;
  label: string;
  col: number;
  row: number;
  enabled: boolean;
}

export interface DecorConfig {
  christmas: boolean;
}

export type CritterSpecies = 'reindeer' | 'cat';
/** Versions of a species' model. Same animal and brain, different drawing method. */
export type CritterModel = 'v1' | 'v2';
export type CritterAction = 'walk' | 'graze' | 'look' | 'rest' | 'run' | 'sit' | 'groom' | 'loaf' | 'sleep' | 'stretch' | 'play' | 'knead' | 'purr';
/** Named places an animal can head for. Each room decides where they are. */
export type CritterPlace = 'roam' | 'fire' | 'rug' | 'tree' | 'desk' | 'coffee';

/** An animal. Deliberately unrelated to AgentState: critters never take tasks. */
export interface CritterState {
  id: string;
  /** Shown in the bubble overhead. */
  name: string;
  species: CritterSpecies;
  model: CritterModel;
  action: CritterAction;
  /** Which part of the room it is heading for. */
  place: CritterPlace;
  /** Where it is walking to, 0..1 across its yard, or a nudge within its place. */
  goal: { x: number; y: number };
}

export interface OfficeState {
  agents: AgentState[];
  critters: CritterState[];
  cubicles: CubicleSlot[];
  decor: DecorConfig;
  room: RoomId;
  selectedId: string | null;
}

export interface AgentCommand {
  agentId: string;
  text: string;
}

/** Who caused a change, so a brain can yield to the user. */
export type Source = 'user' | 'brain';
export type AgentPatch = Partial<Pick<AgentState, 'status' | 'task' | 'message'>>;
