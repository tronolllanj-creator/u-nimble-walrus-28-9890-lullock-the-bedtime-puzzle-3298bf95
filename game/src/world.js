import { createPuzzle, stepPuzzle } from './puzzle.js';

export const STATES = {
  TITLE: 'TITLE',
  PLAY: 'PLAY',
  BREATH: 'BREATH',
  REST: 'REST'
};

export const EVENTS = {
  SETTLE: 'EVENT_SETTLE',
  BREATH_IN: 'EVENT_BREATH_IN',
  BREATH_OUT: 'EVENT_BREATH_OUT',
  REST: 'EVENT_REST'
};

export function createGame(rng) {
  return {
    state: STATES.TITLE,
    puzzle: createPuzzle(rng),
    dim: 0.10,
    volume: 1.0,
    targetDim: 0.10,
    targetVolume: 1.0,
    progress: 0,
    breathCycleCount: 0,
    breathTime: 0,
    breathPhase: 0, // 0..1 (0..0.4 in, 0.4..1.0 out)
    isBreathIn: true,
    events: [],
    rng: rng
  };
}

export function stepGame(game, input, dt) {
  game.events = [];
  
  // Audio unlock and general mute handling are done in main, but we note input
  if (input.keys.KeyM) {
    input.keys.KeyM = false;
    // Mute toggle handled externally via audio.js state, but we can track intent
  }

  switch (game.state) {
    case STATES.TITLE: {
      if (input.keys.Enter || input.keys.Space || input.pointer.pressed) {
        input.keys.Enter = false;
        input.keys.Space = false;
        input.pointer.pressed = false;
        game.state = STATES.PLAY;
      }
      if (input.keys.KeyR) {
        input.keys.KeyR = false;
        game.puzzle = createPuzzle(game.rng);
        game.progress = 0;
      }
      // Dial drifts slowly on title
      stepPuzzle(game.puzzle, input, dt, []);
      break;
    }

    case STATES.PLAY: {
      if (input.keys.Escape) {
        input.keys.Escape = false;
        game.state = STATES.TITLE;
        break;
      }
      if (input.keys.KeyR) {
        input.keys.KeyR = false;
        game.puzzle = createPuzzle(game.rng);
        game.progress = 0;
        break;
      }

      // Step puzzle simulation and collect settle events
      const puzzleEvents = [];
      stepPuzzle(game.puzzle, input, dt, puzzleEvents);
      for (const e of puzzleEvents) {
        if (e.type === 'SETTLE') game.events.push(EVENTS.SETTLE);
      }

      game.progress = game.puzzle.progress;

      // Dim eases toward 0.10 + 0.75 * progress at 0.25/s
      game.targetDim = 0.10 + 0.75 * game.progress;
      // Volume eases toward 1.0 - 0.75 * progress
      game.targetVolume = 1.0 - 0.75 * game.progress;

      const rate = 0.25 * dt;
      game.dim += (game.targetDim - game.dim) * Math.min(1, rate * 4); // smoothed
      game.volume += (game.targetVolume - game.volume) * Math.min(1, rate * 4);

      // Check if all lanterns settled
      if (game.puzzle.rings.filter((r) => r.settled).length >= 3 || game.progress >= 0.999) {
        game.state = STATES.BREATH;
        game.breathTime = 0;
        game.breathCycleCount = 0;
        game.breathPhase = 0;
        game.isBreathIn = true;
        game.events.push(EVENTS.BREATH_IN);
      }
      break;
    }

    case STATES.BREATH: {
      // Dim holds at deepest, volume at quietest
      game.targetDim = 0.85;
      game.targetVolume = 0.25;
      game.dim += (game.targetDim - game.dim) * 0.05;
      game.volume += (game.targetVolume - game.volume) * 0.05;

      // Three breaths: 4s in, 6s out each (10s total per breath, 30s total)
      const breathDuration = 10.0;
      const prevPhase = game.breathPhase;
      const prevIsIn = game.isBreathIn;

      game.breathTime += dt;
      const cycleTime = game.breathTime % breathDuration;
      
      if (cycleTime < 4.0) {
        game.breathPhase = cycleTime / 4.0;
        game.isBreathIn = true;
        if (!prevIsIn) {
          game.events.push(EVENTS.BREATH_IN);
        }
      } else {
        game.breathPhase = (cycleTime - 4.0) / 6.0;
        game.isBreathIn = false;
        if (prevIsIn) {
          game.events.push(EVENTS.BREATH_OUT);
        }
      }

      const currentCycle = Math.floor(game.breathTime / breathDuration);
      if (currentCycle > game.breathCycleCount) {
        game.breathCycleCount = currentCycle;
        if (game.breathCycleCount >= 3) {
          game.state = STATES.REST;
          game.events.push(EVENTS.REST);
        }
      }

      if (input.keys.Escape) {
        input.keys.Escape = false;
        game.state = STATES.TITLE;
      }
      break;
    }

    case STATES.REST: {
      game.targetDim = 0.90;
      game.targetVolume = 0.1;
      game.dim += (game.targetDim - game.dim) * 0.05;
      game.volume += (game.targetVolume - game.volume) * 0.05;

      if (input.keys.KeyR || input.pointer.pressed) {
        input.keys.KeyR = false;
        input.pointer.pressed = false;
        game.puzzle = createPuzzle(game.rng);
        game.progress = 0;
        game.state = STATES.PLAY;
      }
      if (input.keys.Escape) {
        input.keys.Escape = false;
        game.state = STATES.TITLE;
      }
      break;
    }
  }
}
