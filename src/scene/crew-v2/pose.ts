import type { AgentLook } from '../../core/types';

/** What the crew body tells its model. Every weight is 0..1 and eased, so poses blend. */
export interface CrewPose {
  t: number;
  /** Steps taken, in whole cycles of both feet. */
  phase: number;
  /** Ground covered by one cycle, so a planted foot stays planted. */
  gait: number;
  walk: number;
  sit: number;
  /** Hands on a desk keyboard. */
  type: number;
  /** Working away from the desk, on a laptop. */
  laptop: number;
  mug: number;
  /** Hands held out to a fire. */
  warm: number;
  ask: number;
  upset: number;
  /** Where the head turns, in radians. Added to an idle glance. */
  look: number;
  /** Heading in radians. 0 faces right, positive turns toward the viewer. */
  yaw: number;
  /** Hold still: no waving or shaking. */
  calm: boolean;
  christmas: boolean;
}

export const CREW_REST: CrewPose = { t: 1, phase: 0, gait: 34, walk: 0, sit: 0, type: 0, laptop: 0, mug: 0, warm: 0, ask: 0, upset: 0, look: 0, yaw: Math.PI / 2, calm: false, christmas: true };

export const HATS: AgentLook['hat'][] = ['santa', 'beanie', 'bear', 'headphones', 'elf', 'antlers'];
export const HAT_COLOURS: Record<AgentLook['hat'], string> = { santa: '#d0433c', beanie: '#58b09b', bear: '#c9926a', headphones: '#f2c14e', elf: '#4d9a5c', antlers: '#c8403a' };
export const CUTS = ['short', 'bob', 'braids', 'curls'] as const;
