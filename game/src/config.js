export const CONFIG = {
  field: { width: 1280, height: 720 },
  dial: {
    cx: 640,
    cy: 380,
    radii: [250, 185, 120],
    driftRates: [0.6, -0.4, 0.25],
    settleTolerance: 6.0,
    nudgeSpeed: 0.5,
    maxNudgeSpeed: 12.0
  },
  world: {
    dimRange: [0.10, 0.85],
    volumeRange: [1.0, 0.25],
    easeRate: 0.25
  },
  breath: {
    inSeconds: 4.0,
    outSeconds: 6.0,
    count: 3
  },
  particles: {
    stars: 120,
    fireflies: 45
  },
  palette: {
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
  }
};
