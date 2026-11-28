const PALETTE = {
  nightTop: '#1b2340',
  nightMid: '#2c355e',
  nightLow: '#3d4a7a',
  horizon: '#6b7ba8',
  moon: '#f5e9c8',
  moonGlow: 'rgba(245,233,200,0.35)',
  star: '#e8ecf7',
  starDim: '#9aa5c4',
  ring1: '#c9a86a',
  ring2: '#8fb8a8',
  ring3: '#b08fb8',
  lantern: '#ffd98a',
  lanternGlow: 'rgba(255,217,138,0.45)',
  settled: '#a8d8a8',
  text: '#eef1f8',
  muted: '#aab3cc',
  panel: '#232c4a',
  panelEdge: '#4a5578',
  breath: '#cfe3d8',
  dimOverlay: '#0a0e22'
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const logicalWidth = 1280;
  const logicalHeight = 720;
  let currentScale = 1;
  let currentOffsetX = 0;
  let currentOffsetY = 0;

  function resize() {
    const parent = canvas.parentElement || document.body;
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;

    const scaleX = width / logicalWidth;
    const scaleY = height / logicalHeight;
    currentScale = Math.min(scaleX, scaleY);

    canvas.width = Math.round(logicalWidth * currentScale);
    canvas.height = Math.round(logicalHeight * currentScale);

    currentOffsetX = (canvas.width - logicalWidth * currentScale) / 2;
    currentOffsetY = (canvas.height - logicalHeight * currentScale) / 2;
  }

  window.addEventListener('resize', resize);
  resize();

  function view() {
    return {
      scale: currentScale,
      x: currentOffsetX,
      y: currentOffsetY
    };
  }

  function drawSky(dim) {
    const grad = ctx.createLinearGradient(0, 0, 0, logicalHeight);
    grad.addColorStop(0, PALETTE.nightTop);
    grad.addColorStop(0.5, PALETTE.nightMid);
    grad.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    ctx.fillStyle = PALETTE.dimOverlay;
    ctx.globalAlpha = dim;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);
    ctx.globalAlpha = 1.0;
  }

  function drawStars(stars, dim, simTime) {
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = Math.sin(simTime * s.speed + s.phase);
      const baseAlpha = s.baseAlpha;
      const alpha = Math.max(0.1, baseAlpha * (0.5 + 0.5 * dim) * (0.6 + 0.4 * twinkle));
      ctx.fillStyle = s.dim ? PALETTE.starDim : PALETTE.star;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }

  function drawFireflies(fireflies, dim) {
    const count = Math.floor(fireflies.length * (1.0 - dim * 0.7));
    for (let i = 0; i < count; i++) {
      const f = fireflies[i];
      ctx.fillStyle = PALETTE.lantern;
      ctx.globalAlpha = f.alpha * (1.0 - dim * 0.4);
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }

  function drawMoon() {
    const mx = logicalWidth / 2;
    const my = 120;
    const r = 36;

    ctx.fillStyle = PALETTE.moonGlow;
    ctx.beginPath();
    ctx.arc(mx, my, r * 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRings(puzzle, selectedRing) {
    const cx = logicalWidth / 2;
    const cy = 380;
    const ringsData = [
      { radius: 250, color: PALETTE.ring1, ringIdx: 0, glyphs: 12 },
      { radius: 185, color: PALETTE.ring2, ringIdx: 1, glyphs: 10 },
      { radius: 120, color: PALETTE.ring3, ringIdx: 2, glyphs: 8 }
    ];

    for (let i = 0; i < ringsData.length; i++) {
      const rd = ringsData[i];
      const ringState = puzzle.rings[rd.ringIdx];
      const angleDeg = ringState.angle;
      const angleRad = (angleDeg * Math.PI) / 180;

      ctx.strokeStyle = rd.color;
      ctx.lineWidth = selectedRing === rd.ringIdx ? 4 : 2;
      ctx.globalAlpha = ringState.settled ? 0.9 : 0.7;
      ctx.beginPath();
      ctx.arc(cx, cy, rd.radius, 0, Math.PI * 2);
      ctx.stroke();

      for (let g = 0; g < rd.glyphs; g++) {
        const ga = angleRad + (g * Math.PI * 2) / rd.glyphs;
        const gx = cx + Math.cos(ga) * rd.radius;
        const gy = cy + Math.sin(ga) * rd.radius;
        ctx.fillStyle = rd.color;
        ctx.beginPath();
        ctx.arc(gx, gy, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      const la = angleRad + (ringState.lanternOffset * Math.PI) / 180;
      const lx = cx + Math.cos(la) * rd.radius;
      const ly = cy + Math.sin(la) * rd.radius;

      ctx.fillStyle = ringState.settled ? PALETTE.settled : PALETTE.lanternGlow;
      ctx.beginPath();
      ctx.arc(lx, ly, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = ringState.settled ? PALETTE.settled : PALETTE.lantern;
      ctx.beginPath();
      ctx.arc(lx, ly, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }

  function drawTitleScreen(dim) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'normal 64px serif';
    ctx.textAlign = 'center';
    ctx.fillText('LULLOCK', logicalWidth / 2, 240);

    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'normal 20px serif';
    ctx.fillText('a bedtime puzzle that dims you to sleep', logicalWidth / 2, 280);

    ctx.fillStyle = PALETTE.text;
    ctx.font = 'normal 18px serif';
    ctx.fillText('drag a ring, or press Enter to begin', logicalWidth / 2, 540);

    ctx.font = 'normal 14px serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Controls: 1/2/3 select ring, Left/Right nudge, Enter begin, R restart, M mute, Esc title', logicalWidth / 2, 660);
  }

  function drawPlayHud(puzzle, selectedRing, dim) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'normal 15px serif';
    ctx.textAlign = 'center';
    ctx.fillText('three lanterns, one quiet moon', logicalWidth / 2, 650);

    if (selectedRing !== null) {
      ctx.fillText(`selected ring: ${selectedRing + 1}`, logicalWidth / 2, 680);
    }
  }

  function drawBreathScreen(breathState) {
    const cx = logicalWidth / 2;
    const cy = 380;
    const maxR = 140;
    const minR = 60;
    const r = minR + (maxR - minR) * breathState.radiusFactor;

    ctx.strokeStyle = PALETTE.breath;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.moon;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    ctx.fillStyle = PALETTE.text;
    ctx.font = 'normal 28px serif';
    ctx.textAlign = 'center';
    ctx.fillText(breathState.phaseText, cx, cy + 8);

    ctx.font = 'normal 16px serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`breath ${breathState.breathCount} of 3`, cx, cy + 50);
  }

  function drawRestScreen() {
    const cx = logicalWidth / 2;
    const cy = 380;

    ctx.fillStyle = PALETTE.text;
    ctx.font = 'normal 48px serif';
    ctx.textAlign = 'center';
    ctx.fillText('Rest now.', cx, cy - 20);

    ctx.font = 'normal 18px serif';
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Lullock is done. Close your eyes.', cx, cy + 20);

    ctx.font = 'normal 15px serif';
    ctx.fillText('Press R to play again, or Esc for title.', cx, cy + 70);
  }

  function draw(game) {
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);

    const dim = game.world.dim;
    drawSky(dim);
    drawStars(game.stars, dim, game.simTime);
    drawFireflies(game.fireflies, dim);

    if (game.world.state !== 'REST') {
      drawMoon();
      drawRings(game.puzzle, game.selectedRing);
    }

    if (game.world.state === 'TITLE') {
      drawTitleScreen(dim);
    } else if (game.world.state === 'PLAY') {
      drawPlayHud(game.puzzle, game.selectedRing, dim);
    } else if (game.world.state === 'BREATH') {
      drawBreathScreen(game.breathState);
    } else if (game.world.state === 'REST') {
      drawMoon();
      drawRestScreen();
    }
  }

  return {
    draw,
    view
  };
}
