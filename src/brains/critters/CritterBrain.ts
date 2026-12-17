import type { CritterAction, CritterSpecies } from '../../core/types';
import type { Brain } from '../Brain';

interface Habit { weight: number; secs: [number, number] }

/** Temperament per species. Add a row here to give a new animal a mind. */
const HABITS: Record<CritterSpecies, Record<CritterAction, Habit>> = {
  reindeer: {
    walk: { weight: 5, secs: [6, 13] },
    graze: { weight: 3, secs: [5, 9] },
    look: { weight: 2, secs: [2.5, 5] },
    rest: { weight: 1, secs: [9, 15] },
  },
};

/** One central brain for every animal. It never reads or changes agents. */
export class CritterBrain implements Brain {
  readonly id = 'critters';
  readonly name = 'Critters';

  start: Brain['start'] = (store) => {
    const timers = new Map<string, number>();

    const decide = (id: string) => {
      const critter = store.get().critters.find((c) => c.id === id);
      if (!critter) return;
      const habits = HABITS[critter.species];
      // Never repeat an action, except walking on to somewhere new.
      const options = (Object.keys(habits) as CritterAction[]).filter((a) => a === 'walk' || a !== critter.action);
      let roll = Math.random() * options.reduce((sum, a) => sum + habits[a].weight, 0);
      const action = options.find((a) => (roll -= habits[a].weight) < 0) ?? 'walk';
      store.patchCritter(id, action === 'walk' ? { action, goal: { x: Math.random(), y: Math.random() } } : { action });
      const [lo, hi] = habits[action].secs;
      timers.set(id, window.setTimeout(() => decide(id), (lo + Math.random() * (hi - lo)) * 1000));
    };

    store.get().critters.forEach((c) => decide(c.id));
    return () => timers.forEach((t) => clearTimeout(t));
  };
}
