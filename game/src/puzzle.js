const RING_CONFIGS = [
  { radius: 250, driftRate: 0.6, glyphCount: 16, colorKey: 'ring1' },
  { radius: 185, driftRate: -0.4, glyphCount: 12, colorKey: 'ring2' },
  { radius: 120, driftRate: 0.25, glyphCount: 8, colorKey: 'ring3' }
];

const SETTLE_THRESHOLD = 6;
const MOON_ANGLE = -90;
const KEY_NUDGE_RATE = 12;
const KEY_TAP_NUDGE = 0.5;

export function createPuzzle(rng) {
  const rings = RING_CONFIGS.map((cfg, index) => {
    // Seed initial angles pseudo-randomly between 0 and 360 using rng
    const angle = rng.next() * 360;
    const lanternIndex = Math.floor(rng.next() * cfg.glyphCount);
    
    return {
      radius: cfg.radius,
      driftRate: cfg.driftRate,
      glyphCount: cfg.glyphCount,
      colorKey: cfg.colorKey,
      angle,
      lanternIndex,
      lanternOffset: lanternIndex * (360 / cfg.glyphCount),
      settled: false,
      dragging: false,
      dragStartAngle: 0,
      dragStartRingAngle: 0
    };
  });

  return {
    rings,
    selectedIndex: 0,
    ripples: [],
    progress: 0
  };
}

function normalizeAngle(angle) {
  let a = angle % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

function getLanternGlobalAngle(ring) {
  const slice = 360 / ring.glyphCount;
  return ring.angle + ring.lanternIndex * slice;
}

export function stepPuzzle(puzzle, input, dt, events) {
  let settledCount = 0;
  let unsettledAngleErrorSum = 0;

  // Handle ring selection via keyboard (1, 2, 3 or Tab)
  if (input.selectRing1) puzzle.selectedIndex = 0;
  if (input.selectRing2) puzzle.selectedIndex = 1;
  if (input.selectRing3) puzzle.selectedIndex = 2;
  if (input.nextRing) {
    puzzle.selectedIndex = (puzzle.selectedIndex + 1) % 3;
  }

  // Handle pointer / drag interactions
  const centerX = 640;
  const centerY = 380;

  if (input.pointerDown) {
    const dx = input.pointerX - centerX;
    const dy = input.pointerY - centerY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const pointerAngle = Math.atan2(dy, dx) * (180 / Math.PI);

    if (!puzzle.activeDragRing) {
      // Find closest ring by radius
      let bestIndex = 0;
      let bestDiff = 9999;
      for (let i = 0; i < puzzle.rings.length; i++) {
        const diff = Math.abs(puzzle.rings[i].radius - dist);
        if (diff < bestDiff && diff < 45) {
          bestDiff = diff;
          bestIndex = i;
        }
      }
      if (bestDiff < 45) {
        puzzle.activeDragRing = bestIndex;
        puzzle.selectedIndex = bestIndex;
        const ring = puzzle.rings[bestIndex];
        if (!ring.settled) {
          ring.dragging = true;
          ring.dragStartAngle = pointerAngle;
          ring.dragStartRingAngle = ring.angle;
        }
      }
    } else {
      // Continue drag
      const ring = puzzle.rings[puzzle.activeDragRing];
      if (ring && !ring.settled && ring.dragging) {
        const angleDiff = pointerAngle - ring.dragStartAngle;
        ring.angle = ring.dragStartRingAngle + angleDiff;
      }
    }
  } else {
    // Release drag
    if (puzzle.activeDragRing !== undefined) {
      const ring = puzzle.rings[puzzle.activeDragRing];
      if (ring) {
        ring.dragging = false;
      }
      puzzle.activeDragRing = undefined;
    }
  }

  // Handle keyboard nudge for selected ring
  const selectedRing = puzzle.rings[puzzle.selectedIndex];
  if (selectedRing && !selectedRing.settled && !selectedRing.dragging) {
    if (input.nudgeLeftPressed) {
      selectedRing.angle -= KEY_TAP_NUDGE;
    }
    if (input.nudgeRightPressed) {
      selectedRing.angle += KEY_TAP_NUDGE;
    }
    if (input.nudgeLeftHeld) {
      selectedRing.angle -= KEY_NUDGE_RATE * dt;
    }
    if (input.nudgeRightHeld) {
      selectedRing.angle += KEY_NUDGE_RATE * dt;
    }
  }

  // Update ripples
  for (let i = puzzle.ripples.length - 1; i >= 0; i--) {
    const rip = puzzle.ripples[i];
    rip.radius += dt * 60;
    rip.alpha -= dt * 0.5;
    if (rip.alpha <= 0 || rip.radius > 350) {
      puzzle.ripples.splice(i, 1);
    }
  }

  // Step rings and check settle states
  for (let i = 0; i < puzzle.rings.length; i++) {
    const ring = puzzle.rings[i];

    if (!ring.settled) {
      if (!ring.dragging && !(i === puzzle.selectedIndex && (input.nudgeLeftHeld || input.nudgeRightHeld || input.nudgeLeftPressed || input.nudgeRightPressed))) {
        ring.angle += ring.driftRate * dt;
      }

      // Check settle condition
      const lanternGlobal = getLanternGlobalAngle(ring);
      const error = Math.abs(normalizeAngle(lanternGlobal - MOON_ANGLE));

      if (error <= SETTLE_THRESHOLD) {
        ring.settled = true;
        ring.dragging = false;
        // Snap exactly to target
        const targetRingAngle = MOON_ANGLE - (ring.lanternIndex * (360 / ring.glyphCount));
        ring.angle = targetRingAngle;

        events.push({
          type: 'SETTLE',
          ringIndex: i,
          x: centerX,
          y: centerY,
          radius: ring.radius
        });

        puzzle.ripples.push({
          radius: ring.radius * 0.8,
          alpha: 0.8
        });
      } else {
        unsettledAngleErrorSum += Math.min(180, error);
      }
    } else {
      settledCount++;
    }
  }

  // Calculate progress: (settledCount + sum over unsettled of (1 - angleError/180)) / 3
  let unsettledScore = 0;
  for (let i = 0; i < puzzle.rings.length; i++) {
    const ring = puzzle.rings[i];
    if (!ring.settled) {
      const lanternGlobal = getLanternGlobalAngle(ring);
      const error = Math.abs(normalizeAngle(lanternGlobal - MOON_ANGLE));
      unsettledScore += Math.max(0, 1 - (error / 180));
    }
  }

  puzzle.progress = (settledCount + unsettledScore) / 3;
  if (puzzle.progress > 1) puzzle.progress = 1;
  if (puzzle.progress < 0) puzzle.progress = 0;

  if (settledCount === 3) {
    events.push({ type: 'ALL_SETTLED' });
  }

  return puzzle;
}
