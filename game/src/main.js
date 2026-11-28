import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createGame, stepGame } from './world.js';
import { createRenderer } from './render.js';
import { createRng } from './random.js';
import { stageShot } from './shots.js';

document.addEventListener('DOMContentLoaded', () => {
  window.onerror = (msg, src, line, col, err) => {
    window.__shotError = { msg, src, line, col, err: err ? err.toString() : null };
  };

  const canvas = document.getElementById('game');
  if (!canvas) return;

  const urlParams = new URLSearchParams(window.location.search);
  const seedParam = urlParams.get('seed');
  const seed = seedParam ? parseInt(seedParam, 10) : 1337;
  const shotParam = urlParams.get('shot');

  const rng = createRng(seed);
  const input = createInput(canvas);
  const audio = createAudio();
  const game = createGame(rng);
  const renderer = createRenderer(canvas);

  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: rng.range(0, 1280),
      y: rng.range(0, 500),
      radius: rng.range(0.6, 2.0),
      baseAlpha: rng.range(0.3, 0.9),
      speed: rng.range(0.2, 0.9),
      phase: rng.range(0, 6.28),
      dim: rng.next() < 0.5
    });
  }

  const fireflies = [];
  for (let i = 0; i < 45; i++) {
    fireflies.push({
      x: rng.range(80, 1200),
      y: rng.range(120, 640),
      radius: rng.range(1.5, 3),
      alpha: rng.range(0.3, 0.8)
    });
  }

  const flat = {
    keys: { Enter: false, Space: false, KeyR: false, KeyM: false, Escape: false },
    pointer: { pressed: false, down: false, x: 0, y: 0 },
    selectRing1: false,
    selectRing2: false,
    selectRing3: false,
    nextRing: false,
    pointerDown: false,
    pointerX: 0,
    pointerY: 0,
    nudgeLeftPressed: false,
    nudgeRightPressed: false,
    nudgeLeftHeld: false,
    nudgeRightHeld: false,
    selectedRing: 0
  };

  let simTime = 0;
  let lastPointerDownState = false;

  const updateFlatInput = () => {
    const raw = input.getState();

    flat.keys.Enter = !!raw.actions.begin;
    flat.keys.Space = !!raw.actions.begin;
    flat.keys.KeyR = !!raw.actions.restart;
    flat.keys.KeyM = !!raw.actions.mute;
    flat.keys.Escape = !!raw.actions.esc;

    flat.selectRing1 = !!raw.actions.select1;
    flat.selectRing2 = !!raw.actions.select2;
    flat.selectRing3 = !!raw.actions.select3;
    flat.nextRing = !!raw.actions.cycleSelect;

    flat.nudgeLeftPressed = !!raw.actions.nudgeLeft;
    flat.nudgeRightPressed = !!raw.actions.nudgeRight;
    flat.nudgeLeftHeld = !!raw.keysHeld.left;
    flat.nudgeRightHeld = !!raw.keysHeld.right;

    flat.pointerDown = !!raw.pointerDown;
    flat.pointerX = raw.pointerX;
    flat.pointerY = raw.pointerY;

    flat.pointer.down = flat.pointerDown;
    flat.pointer.x = flat.pointerX;
    flat.pointer.y = flat.pointerY;

    if (flat.pointerDown && !lastPointerDownState) {
      flat.pointer.pressed = true;
    } else {
      flat.pointer.pressed = false;
    }
    lastPointerDownState = flat.pointerDown;

    flat.selectedRing = raw.selectedRing;
  };

  const runShot = (shotName) => {
    stageShot(game, shotName);
    updateFlatInput();
    const getView = () => ({
      world: game,
      puzzle: game.puzzle,
      stars,
      fireflies,
      simTime,
      selectedRing: game.puzzle.selectedIndex,
      breathState: {
        radiusFactor: game.isBreathIn ? game.breathPhase : 1 - game.breathPhase,
        phaseText: game.isBreathIn ? 'Breathe in' : 'Breathe out',
        breathCount: Math.min(3, game.breathCycleCount + 1)
      }
    });
    renderer.draw(getView());
    renderer.draw(getView());
    window.__shotReady = true;
  };

  if (shotParam) {
    try {
      runShot(shotParam);
    } catch (err) {
      window.__shotError = { msg: err.message, src: '', line: 0, col: 0, err: err.toString() };
    }
    return;
  }

  let lastTime = performance.now();

  const loop = (currentTime) => {
    let frameDt = (currentTime - lastTime) / 1000;
    lastTime = currentTime;
    if (frameDt > 0.25) frameDt = 0.25;
    if (frameDt < 0) frameDt = 0;

    const fixedDt = 1 / 60;
    let steps = Math.floor(frameDt / fixedDt);
    if (steps < 1) steps = 1;
    if (steps > 5) steps = 5;
    const dt = fixedDt;

    for (let s = 0; s < steps; s++) {
      updateFlatInput();

      if (flat.pointer.pressed || flat.keys.Enter || flat.keys.Space || flat.keys.KeyR || flat.keys.KeyM || flat.keys.Escape || flat.selectRing1 || flat.selectRing2 || flat.selectRing3 || flat.nextRing || flat.nudgeLeftPressed || flat.nudgeRightPressed) {
        audio.unlock();
      }

      stepGame(game, flat, dt);

      if (game.events && game.events.length > 0) {
        for (let i = 0; i < game.events.length; i++) {
          const ev = game.events[i];
          if (ev === 'EVENT_SETTLE') {
            audio.settleChime();
          } else if (ev === 'EVENT_BREATH_IN' || ev === 'EVENT_BREATH_OUT') {
            audio.breathTone(game.breathPhase);
          }
        }
      }

      audio.setVolume(game.volume);

      if (flat.keys.KeyM) {
        audio.setMuted(!audio.muted());
      }

      flat.keys.Enter = false;
      flat.keys.Space = false;
      flat.keys.KeyR = false;
      flat.keys.KeyM = false;
      flat.keys.Escape = false;
      flat.selectRing1 = false;
      flat.selectRing2 = false;
      flat.selectRing3 = false;
      flat.nextRing = false;
      flat.nudgeLeftPressed = false;
      flat.nudgeRightPressed = false;
      flat.pointer.pressed = false;

      input.clearActions();

      simTime += dt;
    }

    const view = {
      world: game,
      puzzle: game.puzzle,
      stars,
      fireflies,
      simTime,
      selectedRing: game.puzzle.selectedIndex,
      breathState: {
        radiusFactor: game.isBreathIn ? game.breathPhase : 1 - game.breathPhase,
        phaseText: game.isBreathIn ? 'Breathe in' : 'Breathe out',
        breathCount: Math.min(3, game.breathCycleCount + 1)
      }
    };

    renderer.draw(view);
    requestAnimationFrame(loop);
  };

  requestAnimationFrame((time) => {
    lastTime = time;
    requestAnimationFrame(loop);
  });
});
