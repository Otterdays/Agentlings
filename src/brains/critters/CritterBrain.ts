import type { CritterAction, CritterPlace, CritterSpecies, CritterState } from '../../core/types';
import type { Brain } from '../Brain';

interface Habit {
  weight: number;
  secs: [number, number];
  /** Actions that travel: where they may head, listed twice to favour a place. */
  to?: CritterPlace[];
  /** What tends to come straight after. */
  then?: CritterAction[];
}

/** Temperament per species. Add a row here to give a new animal a mind. */
const HABITS: Record<CritterSpecies, Partial<Record<CritterAction, Habit>>> = {
  reindeer: {
    walk: { weight: 5, secs: [6, 13], to: ['roam'] },
    graze: { weight: 3, secs: [5, 9] },
    look: { weight: 2, secs: [2.5, 5] },
    rest: { weight: 1, secs: [9, 15] },
  },
  cat: {
    walk: { weight: 8, secs: [9, 15], to: ['fire', 'fire', 'rug', 'tree', 'desk', 'desk', 'coffee', 'roam'], then: ['sit', 'sit', 'look', 'groom', 'loaf', 'play', 'knead'] },
    run: { weight: 1, secs: [4, 7], to: ['roam'], then: ['play', 'run', 'sit', 'look'] },
    sit: { weight: 3, secs: [5, 9], then: ['groom', 'look', 'loaf', 'walk'] },
    groom: { weight: 2, secs: [5, 9] },
    look: { weight: 2, secs: [3, 6] },
    loaf: { weight: 2, secs: [9, 16], then: ['sleep', 'sleep', 'walk'] },
    sleep: { weight: 1, secs: [18, 32], then: ['stretch'] },
    stretch: { weight: 1, secs: [2.5, 3.5] },
    play: { weight: 2, secs: [7, 12] },
    knead: { weight: 1, secs: [5, 8], then: ['loaf', 'sleep'] },
    // Only ever because someone petted it.
    purr: { weight: 0, secs: [4, 5], then: ['sit', 'look', 'loaf'] },
  },
};

const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** One central brain for every animal. It never reads or changes agents. */
export class CritterBrain implements Brain {
  readonly id = 'critters';
  readonly name = 'Critters';

  start: Brain['start'] = (store) => {
    const timers = new Map<string, number>();
    const get = (id: string) => store.get().critters.find((c) => c.id === id);

    const act = (critter: CritterState, action: CritterAction) => {
      const { id, species } = critter, habit = HABITS[species][action]!;
      store.patchCritter(id, habit.to ? { action, place: pick(habit.to), goal: { x: Math.random(), y: Math.random() } } : { action });
      const [lo, hi] = habit.secs;
      clearTimeout(timers.get(id));
      timers.set(id, window.setTimeout(() => decide(id), (lo + Math.random() * (hi - lo)) * 1000));
    };

    const decide = (id: string) => {
      const critter = get(id);
      if (!critter) return;
      const habits = HABITS[critter.species], next = habits[critter.action]?.then;
      // Never repeat an action, except going on to somewhere new.
      const options = (Object.keys(habits) as CritterAction[]).filter((a) => habits[a]!.to || a !== critter.action);
      let roll = Math.random() * options.reduce((sum, a) => sum + habits[a]!.weight, 0);
      act(critter, next && Math.random() < 0.75 ? pick(next) : options.find((a) => (roll -= habits[a]!.weight) < 0) ?? 'walk');
    };

    const petted = store.onPet((id) => {
      const critter = get(id);
      if (critter && HABITS[critter.species].purr) act(critter, 'purr');
    });
    store.get().critters.forEach((c) => decide(c.id));
    return () => { petted(); timers.forEach((t) => clearTimeout(t)); };
  };
}
