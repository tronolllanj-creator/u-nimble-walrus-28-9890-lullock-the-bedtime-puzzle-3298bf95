function setLanternAtMoon(ring) {
  ring.angle = -90 - ring.lanternIndex * (360 / ring.glyphCount);
  ring.settled = true;
}

function setLanternNearMoon(ring, degOff) {
  ring.angle = -90 - ring.lanternIndex * (360 / ring.glyphCount) + degOff;
  ring.settled = false;
}

function setLanternAway(ring, deg) {
  ring.angle = deg;
  ring.settled = false;
}

export function stageShot(game, shot) {
  const rings = game.puzzle.rings;

  if (shot === 'start') {
    game.state = 'TITLE';
    game.dim = 0.10;
    game.volume = 1.0;
    game.progress = 0;
    setLanternAway(rings[0], 45);
    setLanternAway(rings[1], 120);
    setLanternAway(rings[2], 200);
  } else if (shot === 'play') {
    game.state = 'PLAY';
    game.progress = 0.55;
    game.dim = 0.10 + 0.75 * 0.55;
    game.volume = 1.0 - 0.75 * 0.55;
    setLanternAtMoon(rings[0]);
    setLanternNearMoon(rings[1], 15);
    setLanternAway(rings[2], 140);
  } else if (shot === 'dim') {
    game.state = 'PLAY';
    game.progress = 0.85;
    game.dim = 0.10 + 0.75 * 0.85;
    game.volume = 1.0 - 0.75 * 0.85;
    setLanternAtMoon(rings[0]);
    setLanternAtMoon(rings[1]);
    setLanternAway(rings[2], 75);
  } else if (shot === 'breath') {
    game.state = 'BREATH';
    game.progress = 1.0;
    game.dim = 0.85;
    game.volume = 0.25;
    game.breathTime = 2.0;
    game.breathPhase = 0.5;
    game.isBreathIn = true;
    game.breathCycleCount = 0;
    setLanternAtMoon(rings[0]);
    setLanternAtMoon(rings[1]);
    setLanternAtMoon(rings[2]);
  }
}
