/* Exercise library + weekly training split.
   Bodyweight-first so it works with zero equipment, with progression baked in.
   type: 'reps' | 'time' (seconds) | 'hold' (seconds)
   met: metabolic equivalent for calorie estimates. */
window.GF = window.GF || {};

GF.LIBRARY = [
  // ---- PUSH / upper ----
  { id: 'pushup', name: 'Push-ups', cat: 'push', type: 'reps', base: 8, met: 4.0, muscles: ['Chest', 'Triceps', 'Shoulders'],
    steps: ['Plank position, hands just wider than shoulders.', 'Lower until chest nearly touches the floor.', 'Drive back up, keeping a straight line head-to-heels.'], tip: 'Drop to your knees to keep good form when you fatigue.' },
  { id: 'inclinepush', name: 'Incline Push-ups', cat: 'push', type: 'reps', base: 10, met: 3.8, muscles: ['Chest', 'Triceps'],
    steps: ['Hands on a couch, bench or counter.', 'Lower chest to the edge.', 'Push back up under control.'], tip: 'The higher the surface, the easier — great for building up.' },
  { id: 'pikepush', name: 'Pike Push-ups', cat: 'push', type: 'reps', base: 6, met: 4.5, muscles: ['Shoulders', 'Triceps'],
    steps: ['Downward-dog shape, hips high.', 'Lower the crown of your head toward the floor.', 'Press back up.'], tip: 'This is your shoulder strength builder toward handstands.' },
  { id: 'dips', name: 'Chair Dips', cat: 'push', type: 'reps', base: 8, met: 4.0, muscles: ['Triceps', 'Chest'],
    steps: ['Hands on a sturdy chair edge, legs out front.', 'Bend elbows to lower your hips.', 'Press back up to lockout.'], tip: 'Bend your knees to scale it down.' },

  // ---- PULL ----
  { id: 'superman', name: 'Supermans', cat: 'pull', type: 'reps', base: 12, met: 3.5, muscles: ['Lower back', 'Glutes'],
    steps: ['Lie face down, arms extended forward.', 'Lift arms, chest and legs together.', 'Squeeze, then lower with control.'], tip: 'Keep your neck neutral — look at the floor.' },
  { id: 'rows', name: 'Towel/Door Rows', cat: 'pull', type: 'reps', base: 10, met: 4.0, muscles: ['Back', 'Biceps'],
    steps: ['Loop a towel around a sturdy door handle.', 'Lean back with straight arms.', 'Pull your chest toward the door, squeeze the back.'], tip: 'Walk your feet forward to make it harder.' },
  { id: 'reversesnow', name: 'Reverse Snow Angels', cat: 'pull', type: 'reps', base: 12, met: 3.2, muscles: ['Upper back', 'Rear delts'],
    steps: ['Lie face down, arms by your sides.', 'Lift arms and sweep them overhead.', 'Reverse the motion slowly.'], tip: 'Keep arms hovering off the floor the whole time.' },
  { id: 'birddog', name: 'Bird Dogs', cat: 'pull', type: 'reps', base: 12, met: 3.0, muscles: ['Back', 'Core'],
    steps: ['On all fours, flat back.', 'Extend opposite arm and leg.', 'Pause, return, switch sides.'], tip: 'Move slow — anti-rotation is the point.' },

  // ---- LEGS ----
  { id: 'squat', name: 'Bodyweight Squats', cat: 'legs', type: 'reps', base: 12, met: 5.0, muscles: ['Quads', 'Glutes'],
    steps: ['Feet shoulder-width, toes slightly out.', 'Sit back and down, chest tall.', 'Drive through your heels to stand.'], tip: 'Imagine sitting into a chair behind you.' },
  { id: 'lunge', name: 'Reverse Lunges', cat: 'legs', type: 'reps', base: 10, met: 5.0, muscles: ['Quads', 'Glutes'],
    steps: ['Step one foot back into a lunge.', 'Lower the back knee toward the floor.', 'Drive up and switch (count both legs).'], tip: 'Stepping back is kinder on the knees than stepping forward.' },
  { id: 'glutebridge', name: 'Glute Bridges', cat: 'legs', type: 'reps', base: 14, met: 3.8, muscles: ['Glutes', 'Hamstrings'],
    steps: ['Lie on your back, knees bent, feet flat.', 'Drive hips up, squeeze glutes hard.', 'Lower slowly.'], tip: 'Pause for 2s at the top for extra burn.' },
  { id: 'calfraise', name: 'Calf Raises', cat: 'legs', type: 'reps', base: 16, met: 3.5, muscles: ['Calves'],
    steps: ['Stand tall, balls of feet on an edge if possible.', 'Rise onto your toes.', 'Lower slowly below the step.'], tip: 'Hold a wall for balance and go slow.' },
  { id: 'wallsit', name: 'Wall Sit', cat: 'legs', type: 'hold', base: 30, met: 4.0, muscles: ['Quads'],
    steps: ['Back flat against a wall.', 'Slide down to 90° knees.', 'Hold and breathe.'], tip: 'Thighs parallel to the floor is the gold standard.' },
  { id: 'bulgarian', name: 'Split Squats', cat: 'legs', type: 'reps', base: 8, met: 5.5, muscles: ['Quads', 'Glutes'],
    steps: ['One foot back on a chair/couch.', 'Lower straight down on the front leg.', 'Drive up; switch legs (count both).'], tip: 'A serious single-leg builder — take your time.' },

  // ---- CORE ----
  { id: 'plank', name: 'Plank', cat: 'core', type: 'hold', base: 30, met: 3.3, muscles: ['Core'],
    steps: ['Forearms down, body in a straight line.', 'Brace abs and glutes.', 'Hold without sagging hips.'], tip: 'Squeeze your glutes to protect your lower back.' },
  { id: 'mountain', name: 'Mountain Climbers', cat: 'core', type: 'time', base: 30, met: 8.0, muscles: ['Core', 'Cardio'],
    steps: ['Top of a push-up.', 'Drive knees to chest one at a time, fast.', 'Keep hips low.'], tip: 'Doubles as a cardio burst.' },
  { id: 'deadbug', name: 'Dead Bugs', cat: 'core', type: 'reps', base: 12, met: 3.0, muscles: ['Core'],
    steps: ['On your back, arms up, knees at 90°.', 'Lower opposite arm and leg.', 'Return and switch.'], tip: 'Press your lower back into the floor the whole time.' },
  { id: 'bicycle', name: 'Bicycle Crunches', cat: 'core', type: 'reps', base: 16, met: 5.0, muscles: ['Abs', 'Obliques'],
    steps: ['On your back, hands by ears.', 'Bring opposite elbow to knee.', 'Pedal smoothly side to side.'], tip: 'Quality twist beats speed.' },
  { id: 'legraise', name: 'Leg Raises', cat: 'core', type: 'reps', base: 10, met: 4.0, muscles: ['Lower abs'],
    steps: ['Lie flat, legs straight.', 'Raise legs to vertical.', 'Lower slowly without touching the floor.'], tip: 'Bend the knees to make it easier.' },
  { id: 'sideplank', name: 'Side Plank', cat: 'core', type: 'hold', base: 25, met: 3.3, muscles: ['Obliques'],
    steps: ['On one forearm, body stacked sideways.', 'Lift hips into a straight line.', 'Hold, then switch sides.'], tip: 'Drop the bottom knee to scale down.' },

  // ---- CARDIO / HIIT ----
  { id: 'jumpingjack', name: 'Jumping Jacks', cat: 'cardio', type: 'time', base: 40, met: 8.0, muscles: ['Full body', 'Cardio'],
    steps: ['Feet together, arms down.', 'Jump feet wide, arms overhead.', 'Find a steady rhythm.'], tip: 'Step side-to-side instead of jumping for low-impact.' },
  { id: 'highknees', name: 'High Knees', cat: 'cardio', type: 'time', base: 30, met: 8.0, muscles: ['Cardio', 'Quads'],
    steps: ['Run in place.', 'Drive knees up to hip height.', 'Pump your arms.'], tip: 'Stay on the balls of your feet.' },
  { id: 'buttkick', name: 'Butt Kicks', cat: 'cardio', type: 'time', base: 30, met: 7.0, muscles: ['Cardio', 'Hamstrings'],
    steps: ['Jog in place.', 'Kick heels toward your glutes.', 'Quick, light steps.'], tip: 'Great hamstring activator and heart-rate raiser.' },
  { id: 'burpee', name: 'Burpees', cat: 'cardio', type: 'reps', base: 6, met: 9.0, muscles: ['Full body', 'Cardio'],
    steps: ['Squat, hands down, jump feet back.', 'Optional push-up.', 'Jump feet in and explode up.'], tip: 'Step the legs back instead of jumping to scale it.' },
  { id: 'skater', name: 'Skater Hops', cat: 'cardio', type: 'time', base: 30, met: 7.5, muscles: ['Cardio', 'Glutes'],
    steps: ['Leap sideways onto one leg.', 'Swing the other leg behind.', 'Bound side to side.'], tip: 'Reach for the floor to deepen each hop.' },
  { id: 'squatjump', name: 'Squat Jumps', cat: 'cardio', type: 'reps', base: 10, met: 8.0, muscles: ['Quads', 'Cardio'],
    steps: ['Drop into a squat.', 'Explode up into a jump.', 'Land soft and repeat.'], tip: 'Remove the jump for a low-impact pulse squat.' },
  { id: 'shadowbox', name: 'Shadow Boxing', cat: 'cardio', type: 'time', base: 45, met: 7.0, muscles: ['Cardio', 'Shoulders'],
    steps: ['Light on your feet, hands up.', 'Throw jabs, crosses, hooks.', 'Keep moving and breathing.'], tip: 'A fun way to burn — let loose.' },
  { id: 'jumprope', name: 'Jump Rope (or mime it)', cat: 'cardio', type: 'time', base: 45, met: 9.0, muscles: ['Cardio', 'Calves'],
    steps: ['Small hops on the balls of your feet.', 'Spin wrists in small circles.', 'Find a relaxed rhythm.'], tip: 'No rope? Mimic the motion — it still counts.' },

  // ---- MOBILITY / RECOVERY ----
  { id: 'catcow', name: 'Cat–Cow', cat: 'mobility', type: 'time', base: 40, met: 2.3, muscles: ['Spine'],
    steps: ['On all fours.', 'Arch and round your spine slowly.', 'Sync with your breath.'], tip: 'Move with your breath, never force it.' },
  { id: 'worldgreatest', name: "World's Greatest Stretch", cat: 'mobility', type: 'time', base: 40, met: 2.5, muscles: ['Hips', 'Spine'],
    steps: ['Step into a deep lunge.', 'Drop the elbow inside the front foot.', 'Rotate the opposite arm to the sky.'], tip: 'A full-body unlock — switch sides halfway.' },
  { id: 'childpose', name: "Child's Pose", cat: 'mobility', type: 'hold', base: 40, met: 2.0, muscles: ['Back', 'Hips'],
    steps: ['Kneel and sit back onto your heels.', 'Reach your arms forward.', 'Breathe into your back.'], tip: 'Your reset button — relax fully.' },
  { id: 'hipcircle', name: 'Hip Circles', cat: 'mobility', type: 'time', base: 30, met: 2.5, muscles: ['Hips'],
    steps: ['Hands on hips, feet wide.', 'Circle the hips slowly.', 'Reverse direction halfway.'], tip: 'Loosen up before any leg day.' },
  { id: 'shoulderroll', name: 'Shoulder & Neck Rolls', cat: 'mobility', type: 'time', base: 30, met: 2.0, muscles: ['Shoulders', 'Neck'],
    steps: ['Stand or sit tall.', 'Roll shoulders back in big circles.', 'Add slow neck half-circles.'], tip: 'Melts desk tension — breathe slow.' },
  { id: 'deepsquat', name: 'Deep Squat Hold', cat: 'mobility', type: 'hold', base: 30, met: 2.6, muscles: ['Hips', 'Ankles'],
    steps: ['Sink into a deep squat, heels down.', 'Use elbows to gently push knees out.', 'Relax and breathe into the hips.'], tip: 'Hold a doorframe for balance if needed.' },
  { id: 'walk', name: 'Brisk Walk', cat: 'mobility', type: 'time', base: 600, met: 3.5, muscles: ['Cardio', 'Recovery'],
    steps: ['Head out the door or march in place.', 'Keep a pace where you can still talk.', 'Swing your arms naturally.'], tip: 'Active recovery keeps the streak alive without strain.' },
];

GF.byId = GF.LIBRARY.reduce((m, e) => ((m[e.id] = e), m), {});

/* 7-day rotating split. Each day pulls N exercises from the listed categories.
   kind drives the visual theme; minutes is the rough session length. */
GF.SPLIT = [
  { key: 'push',     focus: 'Upper Body Power',   kind: 'strength', icon: 'dumbbell', minutes: 28,
    pools: ['push', 'push', 'pull', 'core', 'cardio'], sub: 'Chest · Shoulders · Arms' },
  { key: 'hiit',     focus: 'HIIT Burn',          kind: 'cardio',   icon: 'fire', minutes: 22,
    pools: ['cardio', 'cardio', 'core', 'cardio', 'legs'], sub: 'Torch calories · Build engine' },
  { key: 'legs',     focus: 'Lower Body Strength',kind: 'strength', icon: 'muscle', minutes: 30,
    pools: ['legs', 'legs', 'legs', 'core', 'cardio'], sub: 'Quads · Glutes · Hamstrings' },
  { key: 'stamina',  focus: 'Stamina Builder',    kind: 'cardio',   icon: 'run', minutes: 26,
    pools: ['cardio', 'cardio', 'cardio', 'legs', 'core'], sub: 'Steady engine · Endurance' },
  { key: 'fullpull', focus: 'Full-Body & Back',   kind: 'strength', icon: 'bolt', minutes: 30,
    pools: ['pull', 'push', 'legs', 'pull', 'core'], sub: 'Back · Pull · Total body' },
  { key: 'core',     focus: 'Core & Conditioning',kind: 'core',     icon: 'target', minutes: 24,
    pools: ['core', 'core', 'cardio', 'core', 'legs'], sub: 'Abs · Obliques · Engine' },
  { key: 'recovery', focus: 'Active Recovery',    kind: 'recovery', icon: 'yoga', minutes: 18,
    pools: ['mobility', 'mobility', 'mobility', 'walk', 'mobility'], sub: 'Mobility · Reset · Breathe' },
];
