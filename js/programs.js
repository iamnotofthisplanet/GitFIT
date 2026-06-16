/* Training programs. Each is a weekly schedule of day templates.
   The engine fills each day's blocks with concrete exercises from the library,
   seeded by date and filtered by the user's available equipment.

   block: { group:'chest', n:2 }            -> pick n strength moves from a muscle group
          { cardio:'HIIT'|'LISS'|'finisher'|'recovery', dur?:secondsOverride }
   day:   { key, focus, kind, icon, sub, blocks, note } */
window.GF = window.GF || {};

GF.PROGRAMS = {
  muscle: {
    id: 'muscle', name: 'Hypertrophy', tagline: 'Build muscle', icon: 'muscle', accent: 'lime',
    desc: 'A machine-focused muscle-building split. Moderate-heavy loads, 8–15 reps, progressive overload every week.',
    schedule: [
      { key: 'push', focus: 'Push Day', kind: 'strength', icon: 'dumbbell', sub: 'Chest · Shoulders · Triceps',
        note: 'Push hard on the first move while you’re fresh.',
        blocks: [{ group: 'chest', n: 2 }, { group: 'shoulders', n: 2 }, { group: 'triceps', n: 2 }] },
      { key: 'pull', focus: 'Pull Day', kind: 'strength', icon: 'bolt', sub: 'Back · Rear delts · Biceps',
        note: 'Lead every rep with the elbows to feel the back.',
        blocks: [{ group: 'back', n: 3 }, { group: 'shoulders', n: 1 }, { group: 'biceps', n: 2 }] },
      { key: 'legs', focus: 'Leg Day', kind: 'strength', icon: 'muscle', sub: 'Quads · Hams · Glutes · Calves',
        note: 'Full depth and control beats heavier and sloppy.',
        blocks: [{ group: 'quads', n: 2 }, { group: 'hamstrings', n: 1 }, { group: 'glutes', n: 1 }, { group: 'calves', n: 1 }] },
      { key: 'upper', focus: 'Upper Body', kind: 'strength', icon: 'dumbbell', sub: 'Chest · Back · Shoulders · Arms',
        note: 'Balanced upper-body volume to fill out the torso.',
        blocks: [{ group: 'chest', n: 1 }, { group: 'back', n: 2 }, { group: 'shoulders', n: 1 }, { group: 'biceps', n: 1 }, { group: 'triceps', n: 1 }] },
      { key: 'lower', focus: 'Lower Body', kind: 'strength', icon: 'muscle', sub: 'Legs · Glutes · Calves',
        note: 'Drive through the heels and own the negatives.',
        blocks: [{ group: 'quads', n: 2 }, { group: 'hamstrings', n: 2 }, { group: 'glutes', n: 1 }, { group: 'calves', n: 1 }] },
      { key: 'recovery', focus: 'Recovery + Core', kind: 'recovery', icon: 'yoga', sub: 'Easy cardio · Abs',
        note: 'Light day. Move, breathe, train the core.',
        blocks: [{ cardio: 'recovery' }, { group: 'core', n: 2 }] },
    ],
  },

  stamina: {
    id: 'stamina', name: 'Stamina Engine', tagline: 'Cardio & endurance', icon: 'run', accent: 'cyan',
    desc: 'Build a bigger engine with machine intervals, steady-state cardio and conditioning circuits.',
    schedule: [
      { key: 'intervals', focus: 'Interval Session', kind: 'cardio', icon: 'fire', sub: 'HIIT · VO₂ builder',
        note: 'Hard bursts, full recoveries. Quality over grinding.',
        blocks: [{ cardio: 'HIIT' }, { group: 'core', n: 2 }] },
      { key: 'tempo', focus: 'Tempo Cardio', kind: 'cardio', icon: 'heart', sub: 'Sustained effort',
        note: 'Hold a “comfortably hard” pace the whole way.',
        blocks: [{ cardio: 'LISS', dur: 1500 }, { group: 'calves', n: 1 }] },
      { key: 'circuit', focus: 'Conditioning Circuit', kind: 'hybrid', icon: 'bolt', sub: 'Full-body · short rest',
        note: 'Move between machines with minimal rest. Keep the heart rate up.',
        blocks: [{ group: 'quads', n: 1 }, { group: 'back', n: 1 }, { group: 'chest', n: 1 }, { cardio: 'finisher' }] },
      { key: 'long', focus: 'Long Steady Cardio', kind: 'cardio', icon: 'run', sub: 'Aerobic base',
        note: 'Easy, conversational pace. This is where the engine grows.',
        blocks: [{ cardio: 'LISS', dur: 1800 }] },
      { key: 'mixed', focus: 'Mixed Intervals', kind: 'cardio', icon: 'fire', sub: 'Pyramids · core',
        note: 'Vary the work intervals to keep the body guessing.',
        blocks: [{ cardio: 'HIIT' }, { group: 'core', n: 2 }] },
      { key: 'recovery', focus: 'Recovery Walk', kind: 'recovery', icon: 'yoga', sub: 'Flush & reset',
        note: 'Gentle movement to recover for the next push.',
        blocks: [{ cardio: 'recovery' }] },
    ],
  },

  fatloss: {
    id: 'fatloss', name: 'Lean Recomp', tagline: 'Lose fat, keep muscle', icon: 'fire', accent: 'orange',
    desc: 'Strength to hold muscle + cardio finishers to torch calories. Higher density, short rest, big burn.',
    schedule: [
      { key: 'full1', focus: 'Full-Body Burn A', kind: 'hybrid', icon: 'bolt', sub: 'Strength + HIIT finisher',
        note: 'Lift with purpose, then empty the tank on the finisher.',
        blocks: [{ group: 'quads', n: 1 }, { group: 'back', n: 1 }, { group: 'chest', n: 1 }, { group: 'core', n: 1 }, { cardio: 'finisher' }] },
      { key: 'hiit', focus: 'HIIT + Core', kind: 'cardio', icon: 'fire', sub: 'Max calorie burn',
        note: 'Go hard on the intervals — afterburn does the rest.',
        blocks: [{ cardio: 'HIIT' }, { group: 'core', n: 2 }] },
      { key: 'upper', focus: 'Upper Strength + Cardio', kind: 'hybrid', icon: 'dumbbell', sub: 'Push/pull + steady cardio',
        note: 'Keep rest short to stay in the burn zone.',
        blocks: [{ group: 'chest', n: 1 }, { group: 'back', n: 1 }, { group: 'shoulders', n: 1 }, { group: 'triceps', n: 1 }, { cardio: 'LISS', dur: 900 }] },
      { key: 'lower', focus: 'Lower Strength + Cardio', kind: 'hybrid', icon: 'muscle', sub: 'Legs + incline walk',
        note: 'Big muscles, big burn. Finish on the incline.',
        blocks: [{ group: 'quads', n: 1 }, { group: 'hamstrings', n: 1 }, { group: 'glutes', n: 1 }, { cardio: 'LISS', dur: 900 }] },
      { key: 'circuit', focus: 'Metabolic Circuit', kind: 'hybrid', icon: 'bolt', sub: 'Density · supersets',
        note: 'Rotate machines with little rest. Chase the pump and the sweat.',
        blocks: [{ group: 'shoulders', n: 1 }, { group: 'biceps', n: 1 }, { group: 'quads', n: 1 }, { cardio: 'finisher' }] },
      { key: 'recovery', focus: 'Recovery + Steps', kind: 'recovery', icon: 'yoga', sub: 'Walk + core',
        note: 'Active recovery still burns — keep moving.',
        blocks: [{ cardio: 'recovery' }, { group: 'core', n: 1 }] },
    ],
  },

  hybrid: {
    id: 'hybrid', name: 'Hybrid Athlete', tagline: 'Strong + conditioned', icon: 'crown', accent: 'violet',
    desc: 'The best of both worlds — alternating muscle-building and engine-building days for an all-round athlete.',
    schedule: [
      { key: 'upper', focus: 'Upper Strength', kind: 'strength', icon: 'dumbbell', sub: 'Chest · Back · Shoulders · Arms',
        note: 'Build the upper body with solid, controlled reps.',
        blocks: [{ group: 'chest', n: 1 }, { group: 'back', n: 2 }, { group: 'shoulders', n: 1 }, { group: 'triceps', n: 1 }] },
      { key: 'engine', focus: 'Engine Builder', kind: 'cardio', icon: 'fire', sub: 'Intervals + core',
        note: 'Spike the heart rate and build conditioning.',
        blocks: [{ cardio: 'HIIT' }, { group: 'core', n: 2 }] },
      { key: 'lower', focus: 'Lower Strength', kind: 'strength', icon: 'muscle', sub: 'Quads · Hams · Glutes · Calves',
        note: 'Train legs hard — they drive everything.',
        blocks: [{ group: 'quads', n: 2 }, { group: 'hamstrings', n: 1 }, { group: 'glutes', n: 1 }, { group: 'calves', n: 1 }] },
      { key: 'tempo', focus: 'Tempo + Core', kind: 'cardio', icon: 'heart', sub: 'Steady engine',
        note: 'Hold a strong, steady pace and finish the core.',
        blocks: [{ cardio: 'LISS', dur: 1200 }, { group: 'core', n: 2 }] },
      { key: 'full', focus: 'Full-Body Power', kind: 'hybrid', icon: 'bolt', sub: 'Compound focus + finisher',
        note: 'Hit the big movers, then a short conditioning finisher.',
        blocks: [{ group: 'quads', n: 1 }, { group: 'back', n: 1 }, { group: 'chest', n: 1 }, { cardio: 'finisher' }] },
      { key: 'recovery', focus: 'Recovery', kind: 'recovery', icon: 'yoga', sub: 'Mobility + walk',
        note: 'Recharge so you can attack the next week.',
        blocks: [{ cardio: 'recovery' }, { group: 'core', n: 1 }] },
    ],
  },
};

GF.PROGRAM_LIST = ['muscle', 'stamina', 'fatloss', 'hybrid'];

/* Suggest a program from the user's selected goals. */
GF.suggestProgram = function (goals) {
  if (goals.muscle && !goals.lose && !goals.stamina) return 'muscle';
  if (goals.stamina && !goals.muscle) return 'stamina';
  if (goals.lose && !goals.muscle) return 'fatloss';
  if (goals.lose && goals.muscle) return 'fatloss';
  if (goals.muscle && goals.stamina) return 'hybrid';
  return 'hybrid';
};
