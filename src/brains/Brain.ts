import type { OfficeStore } from '../core/store';

/**
 * Whatever decides what characters do. There are two kinds, and they never mix:
 *
 * - Agent brains drive agents. The demo NPC brain is one; an OpenCode or
 *   OpenRouter bridge is another. They read commands with store.onCommand and
 *   report with store.patchAgent(id, patch, 'brain'). Run one at a time.
 * - The critter brain drives every animal with store.patchCritter. It always
 *   runs alongside, whichever agent brain is in charge.
 *
 * A brain never touches the scene or the UI, so any brain can be removed
 * without changing either.
 */
export interface Brain {
  /** Stable identifier, unique to each brain. */
  readonly id: string;
  readonly name: string;
  /** Start driving the store. Returns a function that stops and cleans up. */
  start(store: OfficeStore): () => void;
}
